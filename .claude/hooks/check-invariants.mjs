#!/usr/bin/env node
/**
 * PostToolUse hook — chặn vi phạm quy tắc kiến trúc ngay khi file được ghi.
 *
 * Chạy sau mỗi Write/Edit. Đọc payload JSON trên stdin, kiểm file vừa ghi,
 * in ra JSON để Claude Code feed lỗi trở lại cho model sửa.
 *
 * Nguồn quy tắc: CLAUDE.md ("8 quy tắc BẤT BIẾN") + .claude/plans/demo-tea-admin/.
 * Cố tình dùng Node (không phải bash+jq): jq không có trên máy dev Windows này,
 * còn node thì luôn có vì đây là project Next.js.
 *
 * Chạy thử tay:
 *   echo '{"tool_input":{"file_path":"app/page.tsx"}}' | node .claude/hooks/check-invariants.mjs
 */

import { readFileSync } from "node:fs";

/** Tên thương hiệu không được hard-code ngoài config/brand.ts. Rebrand = sửa đúng dòng này. */
const BRAND_NAMES = ["Oolong Gia Gia", "Demo Tea"];

/* ------------------------------------------------------------------ helpers */

/** Trả về đường dẫn dạng repo-relative, dấu / — để pattern path chạy giống nhau trên Windows/POSIX. */
function toRelPath(filePath) {
  const cwd = process.cwd().replace(/\\/g, "/");
  let p = filePath.replace(/\\/g, "/");
  if (p.toLowerCase().startsWith(cwd.toLowerCase())) p = p.slice(cwd.length);
  return p.replace(/^\/+/, "");
}

/** Bỏ comment trước khi grep, để câu văn trong comment không bị tính là vi phạm. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:/])\/\/.*$/gm, "$1");
}

const startsWithAny = (rel, prefixes) => prefixes.some((p) => rel.startsWith(p));

const isServerAction = (code) => /^\s*["']use server["']/m.test(code);
const isClientComponent = (code) => /^\s*["']use client["']/m.test(code);

/** Index của `}` khớp với `{` ở openIdx, hoặc -1. */
function matchBrace(s, openIdx) {
  let depth = 0;
  for (let j = openIdx; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && --depth === 0) return j;
  }
  return -1;
}

/**
 * True nếu có redirect()/notFound() nằm THỰC SỰ bên trong một block `try{...}`.
 * Phải khớp ngoặc chứ không thể regex khoảng-cách: `redirect()` đặt ĐÚNG (ngay sau
 * try/catch) vẫn nằm gần `try` về mặt ký tự và sẽ bị báo sai.
 */
function hasRedirectInsideTry(code) {
  let i = 0;
  while ((i = code.indexOf("try", i)) !== -1) {
    const prev = i === 0 ? " " : code[i - 1];
    const brace = /^\s*\{/.exec(code.slice(i + 3));
    if (!/[\w$]/.test(prev) && brace) {
      const open = i + 3 + brace[0].length - 1;
      const end = matchBrace(code, open);
      if (end > open) {
        if (/\b(redirect|notFound)\s*\(/.test(code.slice(open + 1, end))) return true;
        i = end;
        continue;
      }
    }
    i += 3;
  }
  return false;
}

/* -------------------------------------------------------------------- rules */
/**
 * level: "block" -> feed lỗi lại cho model, bắt sửa
 *        "warn"  -> chỉ hiện cảnh báo cho người dùng, không chặn
 * when:  undefined = áp dụng mọi file .ts/.tsx đã qua filter
 */
const RULES = [
  {
    id: "no-any",
    level: "block",
    test: (code) =>
      /:\s*any\b/.test(code) ||
      /\bas\s+any\b/.test(code) ||
      /<\s*any\s*[,>]/.test(code) ||
      /,\s*any\s*>/.test(code),
    msg: "Dùng `any`. CLAUDE.md quy tắc #6: không `any`, không `as` để lách type. Khai type thật trong `types/` hoặc dùng `unknown` + narrow.",
  },
  {
    id: "middleware-renamed",
    level: "block",
    when: (rel) => rel === "middleware.ts" || rel === "src/middleware.ts",
    test: () => true,
    msg: "Next 16 đã đổi `middleware.ts` → `proxy.ts` (export tên `proxy`). Xem `.claude/plans/demo-tea-admin/03-auth.md`. Đổi tên file và tên export.",
  },
  {
    id: "no-data-netlify-in-react",
    level: "block",
    when: (rel) => startsWithAny(rel, ["app/", "components/"]),
    test: (code) => /data-netlify|netlify-honeypot/.test(code),
    msg: "`<form>` React không được mang `data-netlify`/`netlify-honeypot` — adapter Netlify sẽ FAIL BUILD. Khai form trong `public/__forms.html`. Xem `05-form-netlify.md`.",
  },
  {
    id: "no-direct-db-import",
    level: "block",
    // Server Action và Route Handler là tầng GHI -> được phép dùng db trực tiếp.
    // Rule này nhắm vào code RENDER (page/component), nơi phải đi qua lib/queries/*.
    when: (rel) =>
      startsWithAny(rel, ["app/", "components/"]) && !rel.startsWith("app/api/"),
    test: (code) =>
      !isServerAction(code) && /from\s+["']@\/lib\/db/.test(code),
    msg: "Page/component không được import `@/lib/db` trực tiếp. CLAUDE.md quy tắc #1: code render phải đọc qua `lib/queries/*` (đây cũng là đường lui nếu sau này tách BE). Server Action / Route Handler thì được.",
  },
  {
    id: "no-queries-in-client",
    level: "block",
    when: (rel) => startsWithAny(rel, ["app/", "components/"]),
    test: (code) =>
      isClientComponent(code) &&
      /from\s+["']@\/lib\/(queries|db|auth|storage)/.test(code),
    msg: "File `\"use client\"` không được import `lib/queries`/`lib/db`/`lib/auth`/`lib/storage` (server-only). Tách 2 file: `X.tsx` async server fetch data + `XClient.tsx` nhận props. Xem `02-route-group.md`.",
  },
  {
    id: "require-admin-in-server-action",
    level: "block",
    // login/actions.ts KHÔNG được có requireAdmin (chưa đăng nhập thì làm sao require)
    when: (rel) =>
      startsWithAny(rel, ["app/admin/", "lib/actions/"]) &&
      !rel.startsWith("app/admin/login/"),
    test: (code) => isServerAction(code) && !/requireAdmin/.test(code),
    msg: "Server Action trong admin thiếu `requireAdmin()`. CLAUDE.md quy tắc #2: layout KHÔNG phải ranh giới bảo mật — Server Action bị POST trực tiếp bằng curl được. `await requireAdmin()` phải là dòng đầu tiên.",
  },
  {
    id: "revalidate-after-mutation",
    level: "block",
    when: (rel) =>
      startsWithAny(rel, ["app/admin/", "lib/actions/"]) &&
      !rel.startsWith("app/admin/login/"),
    test: (code) =>
      /db\s*\.\s*(insert|update|delete)\s*\(/.test(code) &&
      !/revalidat/i.test(code),
    msg: "Có mutation DB nhưng không gọi `revalidate*()` từ `lib/cache.ts`. CLAUDE.md quy tắc #3 — quên cái này là bug 'admin sửa rồi mà web không đổi', bug số 1 dễ xảy ra nhất của dự án.",
  },
  {
    id: "redirect-outside-try",
    level: "warn",
    when: (rel) => startsWithAny(rel, ["app/", "lib/actions/"]),
    test: (code) => hasRedirectInsideTry(code),
    msg: "`redirect()`/`notFound()` nằm bên trong block `try{}`. CLAUDE.md quy tắc #4: chúng báo hiệu bằng cách THROW → `catch` sẽ nuốt và trả lỗi giả trong khi thực ra đã lưu thành công. Đưa ra NGOÀI block `try`.",
  },
  {
    id: "no-console-log",
    level: "block",
    when: (rel) => !rel.startsWith("scripts/"),
    test: (code) => /console\s*\.\s*log\s*\(/.test(code),
    msg: "Còn `console.log`. Xoá đi. Nếu thật cần log lỗi thì `console.error(error)` — và KHÔNG kèm payload form/lead (chứa PII: tên, điện thoại, email). CLAUDE.md quy tắc #8.",
  },
  {
    id: "zod-v4-api",
    level: "block",
    test: (code) => /z\s*\.\s*string\s*\(\s*\)\s*\.\s*(email|uuid|url)\s*\(/.test(code),
    msg: "Dự án dùng zod v4 → dùng `z.email()`, `z.uuid()`, `z.url()`. Dạng `z.string().email()` đã deprecated.",
  },
  {
    id: "no-hardcoded-brand",
    level: "block",
    // data/ và scripts/seed-data/ được phép: đó là NỘI DUNG (tên danh mục, bài viết), không phải chrome
    when: (rel) =>
      startsWithAny(rel, ["app/", "components/", "lib/"]) &&
      rel !== "config/brand.ts",
    test: (code) => BRAND_NAMES.some((n) => code.includes(n)),
    msg: `Hard-code tên thương hiệu (${BRAND_NAMES.join(" / ")}). CLAUDE.md quy tắc #7: luôn \`import { BRAND } from "@/config/brand"\`. Đổi brand phải là sửa 1 file config, không phải sửa component.`,
  },
  {
    id: "getstore-module-scope",
    level: "block",
    test: (code) =>
      /^(export\s+)?(const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*getStore\s*\(/m.test(code),
    msg: "`getStore()` gọi ở module scope sẽ throw `MissingBlobsEnvironmentError` — env Blobs chỉ được populate BÊN TRONG request handler. Đưa lời gọi vào trong function body. Xem `04b-upload-anh.md`.",
  },
  {
    id: "animation-constants",
    level: "warn",
    when: (rel) => startsWithAny(rel, ["app/", "components/"]),
    test: (code) => /transition\s*=\s*\{\{[^}]*\bduration\s*:\s*[\d.]/.test(code),
    msg: "Có số `duration` viết thẳng trong `transition={{...}}`. Quy ước animation: mọi hằng số (duration/easing/stagger) khai DUY NHẤT trong `lib/animations.ts`.",
  },
  {
    id: "brand-color-hardcode",
    level: "warn",
    when: (rel) =>
      startsWithAny(rel, ["app/", "components/"]) &&
      !rel.includes("opengraph-image") &&
      !rel.includes("icon.tsx"),
    test: (code) => /#(?:1B9C4B|0F7A38|4CC373|F3FBF5|FFC93C|1B3C8E|F26B21)\b/i.test(code),
    msg: "Hard-code hex màu brand trong component. Dùng class Tailwind `brand-*` (map từ CSS variable trong `app/globals.css`). Ngoại lệ duy nhất: `opengraph-image.tsx` (next/og không đọc được CSS variable).",
  },
];

/* --------------------------------------------------------------------- main */

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // payload lỗi -> không chặn gì
}

const filePath =
  payload?.tool_response?.filePath ?? payload?.tool_input?.file_path ?? "";
if (!filePath) process.exit(0);

const rel = toRelPath(filePath);

// Chỉ soi source TypeScript của mình
if (!/\.(ts|tsx)$/.test(rel)) process.exit(0);
if (
  rel.endsWith(".d.ts") ||
  startsWithAny(rel, ["node_modules/", ".next/", "components/ui/", "drizzle/"])
) {
  process.exit(0);
}

let src;
try {
  src = readFileSync(filePath, "utf8");
} catch {
  process.exit(0); // file đã bị xoá/đổi tên -> bỏ qua
}

const code = stripComments(src);
const blocks = [];
const warns = [];

for (const rule of RULES) {
  if (rule.when && !rule.when(rel)) continue;
  if (!rule.test(code, rel)) continue;
  (rule.level === "block" ? blocks : warns).push(`  • [${rule.id}] ${rule.msg}`);
}

if (blocks.length === 0 && warns.length === 0) process.exit(0);

const out = {};

if (blocks.length > 0) {
  out.decision = "block";
  out.reason =
    `Vi phạm quy tắc kiến trúc trong ${rel} — sửa trước khi đi tiếp:\n` +
    blocks.join("\n") +
    (warns.length ? `\n\nCảnh báo (kiểm lại):\n${warns.join("\n")}` : "") +
    `\n\nQuy tắc đầy đủ: CLAUDE.md + .claude/plans/demo-tea-admin/`;
} else {
  out.systemMessage = `⚠ ${rel}:\n${warns.join("\n")}`;
  out.hookSpecificOutput = {
    hookEventName: "PostToolUse",
    additionalContext: `Cảnh báo quy ước trong ${rel}:\n${warns.join("\n")}`,
  };
}

process.stdout.write(JSON.stringify(out));
