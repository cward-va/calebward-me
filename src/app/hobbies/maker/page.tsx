import type { Metadata } from "next";
import { Container } from "@/components/container";
import { PageHeader } from "@/components/page-header";
import { HobbySection } from "@/components/hobby-section";
import { makerHobbies } from "@/content/hobbies";

export const metadata: Metadata = {
  title: "Maker & Automation",
  description:
    "3D printing, computer vision darts, home lab, and smart home automation.",
};

export default function MakerHobbiesPage() {
  return (
    <Container className="py-16 sm:py-24 flex flex-col gap-16">
      <PageHeader
        eyebrow="Hobbies"
        title="Maker & Automation"
        intro="Where the soldering iron meets the terminal window."
      />

      <div className="flex flex-col gap-16">
        {makerHobbies.entries.map((entry) => (
          <HobbySection key={entry.title} entry={entry} />
        ))}
      </div>
    </Container>
  );
}
