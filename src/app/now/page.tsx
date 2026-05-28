import type { Metadata } from "next";
import { Container } from "@/components/container";
import { now } from "@/content/now";

export const metadata: Metadata = {
  title: "Now",
  description: "What I'm currently working on.",
};

export default function NowPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-12">
      <header className="flex flex-col gap-3">
        <p className="text-xs uppercase tracking-widest text-brand-text-muted">
          Now
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight">
          What I&apos;m up to
        </h1>
        <p className="text-sm text-brand-text-muted">
          Last updated: {now.lastUpdated}
        </p>
      </header>

      <div className="flex flex-col gap-10 max-w-prose">
        {now.sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-2">
            <h2 className="text-lg font-medium text-brand-text">
              {s.heading}
            </h2>
            <p className="text-brand-text">{s.body}</p>
          </section>
        ))}
      </div>
    </Container>
  );
}
