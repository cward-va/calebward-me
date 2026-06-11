"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Disclosure({
  icon,
  label,
  defaultOpen = false,
  children,
  className,
}: {
  icon?: React.ReactNode;
  label: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Collapsible.Root
      defaultOpen={defaultOpen}
      className={cn(
        "rounded-lg border border-brand-border bg-brand-surface",
        className,
      )}
    >
      <Collapsible.Trigger
        className={cn(
          "group flex w-full items-center gap-3 px-4 py-3 text-left",
          "text-sm font-medium text-brand-text",
          "hover:bg-[color-mix(in_oklab,var(--brand-accent)_4%,var(--brand-surface))]",
          "transition-colors rounded-lg",
        )}
      >
        {icon && (
          <span className="text-brand-text-muted shrink-0">{icon}</span>
        )}
        <span className="flex-1">{label}</span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-brand-text-muted transition-transform",
            "group-data-[panel-open]:rotate-180",
          )}
        />
      </Collapsible.Trigger>
      <Collapsible.Panel
        className={cn(
          "overflow-hidden",
          "transition-[height] duration-200 ease-out",
          "h-[var(--collapsible-panel-height)] data-[ending-style]:h-0 data-[starting-style]:h-0",
        )}
      >
        <div className="border-t border-brand-border px-4 py-4 text-sm text-brand-text leading-relaxed flex flex-col gap-3">
          {children}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
