import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  intro,
  className,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-3", className)}>
      {eyebrow && (
        <p className="text-xs uppercase tracking-widest text-brand-text-muted">
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-brand-text">
        {title}
      </h1>
      {intro && (
        <p className="text-brand-text-muted max-w-prose">{intro}</p>
      )}
    </header>
  );
}
