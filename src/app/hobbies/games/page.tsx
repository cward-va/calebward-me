import type { Metadata } from "next";
import { Calculator, Lightbulb } from "lucide-react";
import { Container } from "@/components/container";
import { Disclosure } from "@/components/disclosure";
import { GamesCatalog, type GameRaw } from "@/components/games/catalog";
import gamesData from "@/data/games.json";

const PAGE_TITLE = "The Board Game Catalog";
const PAGE_DESCRIPTION =
  "Ranked by the W.A.R.D. Score, my own take on what makes a game worth the table.";

export const metadata: Metadata = {
  title: "Board Games",
  description: PAGE_DESCRIPTION,
};

export default function BoardGamesPage() {
  const games = (gamesData.games ?? []) as unknown as GameRaw[];

  return (
    <Container className="py-12 sm:py-16 max-w-5xl flex flex-col gap-8">
      {/* Zone 1 — Always-visible intro */}
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight">
          {PAGE_TITLE}
        </h1>
        <p className="text-brand-text">{PAGE_DESCRIPTION}</p>
        <p className="text-xs uppercase tracking-widest text-brand-text-muted">
          W.A.R.D. stands for Weighted Algorithmic Rating for Depth
        </p>
      </header>

      {/* Zone 2 — "Why I built this" (collapsed by default) */}
      <Disclosure
        icon={<Lightbulb size={16} />}
        label="Why I built this"
        defaultOpen={false}
      >
        <p>
          Board Game Geek (BGG) ratings are a useful signal, but they carry a
          hidden bias. The high cost and time commitment of heavy games act as
          a filter, meaning they are primarily rated by enthusiasts who
          already love that genre. Lighter games, meanwhile, are rated by
          everyone. This asymmetry quietly inflates a game&apos;s score based
          on its complexity, independent of its actual quality.
        </p>
        <p>
          When evaluating a board game, there are generally two valid
          philosophies:
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-2">
          <li>
            <span className="font-medium">The Argument for Grandeur:</span>{" "}
            Complexity is a feature. If a sprawling, intricate game demands a
            massive time investment yet people still rate it highly, it
            should be rewarded for achieving that monumental vision.
          </li>
          <li>
            <span className="font-medium">The Argument for Elegance:</span>{" "}
            Complexity is a cost. Rules overhead and playtime are the
            &ldquo;price of admission.&rdquo; If a designer can deliver that
            same level of joy with a fraction of the rules, that efficiency
            is incredibly impressive.
          </li>
        </ul>
        <p>
          The W.A.R.D. Score accommodates both viewpoints, but my default
          settings lean toward elegance. This is not an argument against
          complex games (some of my favorites are absolute brain-burners).
          Rather, it is a belief that complexity should be earned, not a free
          pass to a higher score. By default, this algorithm neutralizes
          BGG&apos;s heavy-game bias, because a game that is excellent at low
          complexity is, in my view, more impressive than one that is merely
          good while asking a great deal of its players.
        </p>
        <p>
          Importantly, this algorithm is a mathematical lens applied to
          community data, not a direct reflection of my own rating for each
          game. For example, Codenames currently holds one of the highest
          W.A.R.D. Scores; it is a genuinely good game, but far from my
          personal favorite. Conversely, Escape from Iron Gate sits near the
          bottom, yet I consider it one of the best five or six-player games
          out there.
        </p>
        <p>
          My defaults are just a starting point. The sliders below exist to
          make the math visible and adjustable. Tweak the dials to match your
          own gaming group by pulling the scale to reward depth and grandeur,
          or pushing it to reward accessibility and elegance. And if you want
          to see how a game outside my collection stacks up, the{" "}
          <a href="#ward-calculator">calculator at the bottom of the page</a>{" "}
          scores any game using whatever slider settings you have dialed in.
          The <a href="#ward-formula">full formula</a> is laid out right
          above it.
        </p>
      </Disclosure>

      {/* Zones 3 & 4 — Controls block and table. The formula disclosure
          (Zone 5) is passed through so the catalog can render the score
          calculator (Zone 6) below it with live slider state. */}
      <GamesCatalog
        games={games}
        formulaSection={
          <Disclosure
            icon={<Calculator size={16} />}
            label="The formula, in full"
            defaultOpen={false}
          >
            <p>
              The W.A.R.D. Score starts with BGG&apos;s Bayesian Geek Rating,
              which smooths out noise from games with few ratings, and adjusts
              it by two factors: complexity and play time. Both adjustments
              are anchored so that an average game (around weight 2.5, around
              60 minutes) is left untouched. Only games toward the extremes
              get nudged.
            </p>
            <p>
              Because BGG&apos;s weight metric is itself a noisy average, the
              formula applies the same kind of Bayesian smoothing to a
              game&apos;s complexity before using it, so a game with only a
              handful of weight votes can&apos;t be miscategorized as a
              featherweight or a brick. Missing play-time data is filled in
              based on the game&apos;s complexity, since heavier games
              reliably take longer.
            </p>
            <p>
              The adjustments are deliberately gentle. The scoring multipliers
              are bounded tightly so the familiar 1–10 scale stays intact and
              no game runs away with an inflated number. Think of it as an
              opinionated lens on my collection rather than a rigorous
              predictive model.
            </p>

            <pre
              className="mt-2 overflow-x-auto rounded-md border border-brand-border bg-brand-bg p-3 text-xs leading-relaxed font-mono text-brand-text"
            >
{`W.A.R.D. Score     = Rating × (2.5 / SmoothedWeight)^α × TimeModifier
SmoothedWeight    = ((RawWeight × NumWeights) + 125) / (NumWeights + 50)
TimeModifier (≤60 min) = 1 + min(0.02, (60 − time) / 15 × 0.01) × β
TimeModifier (>60 min) = 1 − ((time − 60) / 30) × 0.01 × β

α default +0.10  (range −0.10 to +0.20)
β default  1.0   (range  0.0 to  2.0)`}
            </pre>
          </Disclosure>
        }
      />
    </Container>
  );
}
