import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { about } from "@/content/about";

export const metadata: Metadata = {
  title: "About",
  description: about.bio[0],
};

export default function AboutPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-16">
      <PageHeader title="About" />

      <section className="flex flex-col gap-4 max-w-prose">
        {about.bio.map((para, idx) => (
          <p key={idx} className="text-brand-text">
            {para}
          </p>
        ))}
      </section>

      <section className="flex flex-col gap-4 max-w-prose">
        <h2 className="text-2xl font-medium text-brand-text">
          {about.personal.heading}
        </h2>
        {about.personal.paragraphs.map((para, idx) => (
          <p key={idx} className="text-brand-text">
            {para}
          </p>
        ))}
      </section>
    </Container>
  );
}
