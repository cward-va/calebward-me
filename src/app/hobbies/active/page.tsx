import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { HobbySection } from "@/components/hobby-section";
import { activeHobbies } from "@/content/hobbies";

export const metadata: Metadata = {
  title: "Active Pursuits",
  description: "Running and disc golf.",
};

export default function ActiveHobbiesPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-16">
      <PageHeader
        eyebrow="Hobbies"
        title="Active Pursuits"
        intro="Running and disc golf — two ways to clear my head and chase incremental improvement."
      />

      <div className="flex flex-col gap-16">
        {activeHobbies.entries.map((entry) => (
          <HobbySection key={entry.title} entry={entry} />
        ))}
      </div>
    </Container>
  );
}
