import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { HobbySection } from "@/components/hobby-section";
import { buildHobbies } from "@/content/hobbies";

export const metadata: Metadata = {
  title: "Build Projects",
  description:
    "Arcade cabinet, virtual pinball machine, and a working woodworking shop.",
};

export default function BuildHobbiesPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-16">
      <PageHeader
        eyebrow="Hobbies"
        title="Build Projects"
        intro="Long-running projects that occupy the shop and the basement."
      />

      <div className="flex flex-col gap-16">
        {buildHobbies.entries.map((entry) => (
          <HobbySection key={entry.title} entry={entry} />
        ))}
      </div>
    </Container>
  );
}
