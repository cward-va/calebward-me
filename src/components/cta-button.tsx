import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary";

export function CtaButton({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center rounded-md px-5 h-11 text-sm font-medium transition-colors";

  const styles =
    variant === "primary"
      ? "bg-brand-accent text-white hover:opacity-90"
      : "border border-brand-border bg-brand-surface text-brand-text hover:bg-[color-mix(in_oklab,var(--brand-accent)_8%,var(--brand-surface))]";

  return (
    <Link href={href} className={cn(base, styles, className)}>
      {children}
    </Link>
  );
}
