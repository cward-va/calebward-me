import type { Metadata } from "next";
import { Container } from "@/components/container";
import { games } from "@/content/games";

export const metadata: Metadata = {
  title: "Board Games",
  description: games.description,
};

export default function BoardGamesPage() {
  return (
    <Container className="py-16 sm:py-24">
      <article className="flex flex-col gap-6 max-w-prose">
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight">
          {games.title}
        </h1>
        <p className="text-brand-text">{games.description}</p>
        <p className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-surface px-3 py-1 text-sm text-brand-text-muted self-start">
          {games.status}
        </p>
      </article>
    </Container>
  );
}
