import Image from "next/image";

type VideoBackgroundProps = {
  src?: string;
  poster: string;
  posterAlt: string;
  overlayClassName?: string;
};

/** Nền video cho Hero/Origin/Kitchen section. Chưa có video thật -> chỉ hiện ảnh poster,
 * không vỡ layout. Khi có file video, truyền `src` để phát video (ẩn, tự động lặp). */
export function VideoBackground({ src, poster, posterAlt, overlayClassName }: VideoBackgroundProps) {
  return (
    <div className="absolute inset-0 -z-10">
      {src ? (
        <video
          className="h-full w-full object-cover"
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        <Image src={poster} alt={posterAlt} fill priority className="object-cover" />
      )}
      <div className={overlayClassName ?? "absolute inset-0 bg-brand-primary-dark/60"} />
    </div>
  );
}
