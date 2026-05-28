"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { decodeEmail } from "@/lib/obfuscate";

// Renders a link that opens the user's mail client, but the email address
// itself never appears in the server-rendered HTML.
//
// SSR output: an <a> with NO href and the fallback/children as text.
// After hydration: href becomes `mailto:<decoded>` and is clickable.
//
// Users without JavaScript see the label but cannot click through. The
// resume and footer remain usable for everyone else.
export function ObfuscatedEmail({
  encoded,
  children,
  className,
  fallback = "Get in touch",
}: {
  encoded: string;
  children?: React.ReactNode;
  className?: string;
  fallback?: string;
}) {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const decoded = decodeEmail(encoded);
    // This is intentionally a post-hydration setState: the decode can only
    // run in the browser, and we want the rendered link to upgrade once we
    // have the address. The one extra render is the cost of keeping the
    // address out of the SSR HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (decoded) setEmail(decoded);
  }, [encoded]);

  const label = children ?? fallback;

  return (
    <a
      href={email ? `mailto:${email}` : undefined}
      className={cn(className, !email && "cursor-default")}
      aria-label={email ?? fallback}
    >
      {label}
    </a>
  );
}
