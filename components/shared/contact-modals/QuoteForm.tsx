"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  productName: z.string().min(2, "Vui lòng nhập tên sản phẩm/dịch vụ"),
  name: z.string().min(2, "Vui lòng nhập họ tên"),
  phone: z.string().min(9, "Số điện thoại không hợp lệ"),
  email: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export function QuoteForm({ defaultProductName, onSubmitted }: { defaultProductName?: string; onSubmitted: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { productName: defaultProductName ?? "", name: "", phone: "", email: "" },
  });

  const onSubmit = async (values: FormValues) => {
    console.log("[quote-form]", values);
    onSubmitted();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
      <div>
        <Label htmlFor="quote-product">Sản phẩm / dịch vụ *</Label>
        <Input id="quote-product" placeholder="Trà sữa nướng" {...register("productName")} />
        {errors.productName ? <p className="mt-1 text-xs text-destructive">{errors.productName.message}</p> : null}
      </div>
      <div>
        <Label htmlFor="quote-name">Họ tên *</Label>
        <Input id="quote-name" placeholder="Nguyễn Văn A" {...register("name")} />
        {errors.name ? <p className="mt-1 text-xs text-destructive">{errors.name.message}</p> : null}
      </div>
      <div>
        <Label htmlFor="quote-phone">Số điện thoại *</Label>
        <Input id="quote-phone" placeholder="09xxxxxxxx" {...register("phone")} />
        {errors.phone ? <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p> : null}
      </div>
      <div>
        <Label htmlFor="quote-email">Email</Label>
        <Input id="quote-email" placeholder="email@vidu.com" {...register("email")} />
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full rounded-full">
        Gửi yêu cầu
      </Button>
    </form>
  );
}
