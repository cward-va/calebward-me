import Image from "next/image";
import { cn } from "@/lib/utils";

type Aspect = "16/9" | "1/1";

export function PhotoPlaceholder({
  label,
  src,
  alt,
  aspect = "16/9",
  className,
  rounded = "rounded-lg",
}: {
  label: string;
  src?: string;
  alt?: string;
  aspect?: Aspect;
  className?: string;
  rounded?: string;
}) {
  const aspectClass = aspect === "1/1" ? "aspect-square" : "aspect-video";

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden border border-brand-border bg-brand-surface",
        aspectClass,
        rounded,
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt ?? label}
          fill
          sizes="(max-width: 768px) 100vw, 768px"
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_oklab,var(--brand-border)_45%,var(--brand-surface))]">
          <span className="text-sm font-medium text-brand-text-muted">
            {label}
          </span>
        </div>
      )}
    </div>
  );
}

export function AvatarPlaceholder({
  initials,
  src,
  alt,
  size = 128,
  className,
}: {
  initials: string;
  src?: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full border border-brand-border bg-brand-surface",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt={alt ?? initials}
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_oklab,var(--brand-accent)_12%,var(--brand-surface))]">
          <span
            className="font-medium text-brand-accent"
            style={{ fontSize: size * 0.36 }}
          >
            {initials}
          </span>
        </div>
      )}
    </div>
  );
}
