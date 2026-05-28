import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { hobbiesOverview } from "@/content/hobbies";

export const metadata: Metadata = {
  title: "Hobbies",
  description: hobbiesOverview.intro,
};

export default function HobbiesPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-12">
      <PageHeader title="Hobbies" intro={hobbiesOverview.intro} />

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {hobbiesOverview.cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group block rounded-lg border border-brand-border bg-brand-surface p-6 transition-colors hover:border-brand-accent"
          >
            <h2 className="text-lg font-medium text-brand-text group-hover:text-brand-accent transition-colors">
              {card.title}
            </h2>
            <p className="mt-2 text-sm text-brand-text-muted leading-relaxed">
              {card.description}
            </p>
          </Link>
        ))}
      </section>
    </Container>
  );
}
