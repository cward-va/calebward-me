"use client";

import { useEffect, useMemo, useState } from "react";
import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Popover } from "@base-ui/react/popover";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Info,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WardCalculator } from "@/components/games/ward-calculator";
import {
  ALPHA_DEFAULT,
  BETA_DEFAULT,
  BETA_MAX,
  BETA_MIN,
  COMPLEXITY_NEUTRAL_PERCENT,
  COMPLEXITY_SLIDER_DEFAULT,
  COMPLEXITY_SLIDER_MAX,
  COMPLEXITY_SLIDER_MIN,
  alphaToSlider,
  complexityEffectAtExtremes,
  computeWard,
  displayAlpha,
  displayBeta,
  displayOneDecimal,
  sliderToAlpha,
  smoothedWeight,
} from "@/lib/ward";

// -------------------- Types --------------------

export type GameRaw = {
  id: string;
  itemType: string; // "boardgame" | "boardgameexpansion"
  name: string;
  thumbnail: string;
  yearPublished: number | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number;
  minPlayTime: number;
  maxPlayTime: number;
  average: number;
  bayesAverage: number;
  averageWeight: number;
  numWeights: number;
  mechanics: string[];
  categories: string[];
  playerCountPoll: Record<string, string>;
};

type Row = GameRaw & {
  ward: number;
  rating: number;
  smoothedWeight: number;
  effectivePlayTime: number;
  playTimeImputed: boolean;
  flags: Flag[];
};

type Flag = "cooperative" | "expansion" | "twoPlayer" | "quick" | "party";

const FLAG_META: Record<Flag, { emoji: string; label: string }> = {
  cooperative: { emoji: "🤝", label: "Cooperative" },
  expansion: { emoji: "🧩", label: "Expansion" },
  twoPlayer: { emoji: "2️⃣", label: "Two-player only" },
  quick: { emoji: "⚡", label: "Quick play" },
  party: { emoji: "🎉", label: "Party game" },
};

/** Tri-state per-flag filter: require the flag, exclude it, or neither. */
type FlagFilterMode = "include" | "exclude";
type FlagFilters = Partial<Record<Flag, FlagFilterMode>>;

// -------------------- Sort --------------------

type SortKey =
  | "name"
  | "ward"
  | "rating"
  | "players"
  | "playTime"
  | "complexity";
type SortDir = "asc" | "desc";

// -------------------- Column visibility --------------------

type ColumnKey =
  | "thumbnail"
  | "name"
  | "flags"
  | "ward"
  | "rating"
  | "players"
  | "playTime"
  | "complexity";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  thumbnail: "Image",
  name: "Name",
  flags: "Flags",
  ward: "W.A.R.D. Score",
  rating: "BGG Rating",
  players: "Player Count",
  playTime: "Play Time",
  complexity: "Complexity",
};

const DESKTOP_DEFAULT_VISIBLE: Record<ColumnKey, boolean> = {
  thumbnail: true,
  name: true,
  flags: true,
  ward: true,
  rating: true,
  players: true,
  playTime: true,
  complexity: true,
};

const MOBILE_DEFAULT_VISIBLE: Record<ColumnKey, boolean> = {
  thumbnail: true,
  name: true,
  flags: true,
  ward: true,
  rating: true,
  players: true,
  playTime: false,
  complexity: false,
};

// -------------------- Flags derivation --------------------

function deriveFlags(g: GameRaw, effectivePlayTime: number): Flag[] {
  const flags: Flag[] = [];
  if (g.mechanics.includes("Cooperative Game")) flags.push("cooperative");
  if (g.itemType === "boardgameexpansion") flags.push("expansion");
  // Exclusively two-player — NOT "supports two players". A 2–4 player
  // game does not get this flag; a 2–2 game does.
  if (g.minPlayers === 2 && g.maxPlayers === 2) flags.push("twoPlayer");
  if (effectivePlayTime > 0 && effectivePlayTime <= 30) flags.push("quick");
  if (g.categories.includes("Party Game")) flags.push("party");
  return flags;
}

// -------------------- Component --------------------

export function GamesCatalog({
  games,
  formulaSection,
}: {
  games: GameRaw[];
  // The "formula, in full" disclosure, authored by the page. It renders
  // between the table and the calculator so the calculator can sit at the
  // very bottom while still reading the live slider state held here.
  formulaSection?: React.ReactNode;
}) {
  const [alpha, setAlpha] = useState(ALPHA_DEFAULT);
  const [beta, setBeta] = useState(BETA_DEFAULT);
  const [useCommunityAverage, setUseCommunityAverage] = useState(false);
  const [selectedMechanics, setSelectedMechanics] = useState<Set<string>>(
    new Set(),
  );
  const [hideExpansions, setHideExpansions] = useState(false);
  const [flagFilters, setFlagFilters] = useState<FlagFilters>({});
  const [sortKey, setSortKey] = useState<SortKey>("ward");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [columns, setColumns] = useState<Record<ColumnKey, boolean>>(
    DESKTOP_DEFAULT_VISIBLE,
  );

  // Swap to mobile column defaults on first mount if the viewport is
  // narrow. SSR uses desktop defaults so initial markup is deterministic;
  // we override on the client only when the viewport is mobile-sized. The
  // ref guard ensures this fires exactly once and doesn't fight user
  // selections from the columns menu later.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    // Snapshot-style one-time write — not a state-sync loop, so the
    // react-hooks/set-state-in-effect rule doesn't apply meaningfully here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColumns(MOBILE_DEFAULT_VISIBLE);
  }, []);

  // Mechanics chip list: dynamically derived from the actual data, with
  // per-mechanic game counts so the controls card can surface the most
  // common ones first when collapsed.
  const { allMechanics, mechanicCounts } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of games) {
      for (const m of g.mechanics) counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return {
      allMechanics: [...counts.keys()].sort(),
      mechanicCounts: counts,
    };
  }, [games]);

  // Smoothed-weight extremes across the whole collection. Feeds the live
  // effect readout under the Complexity slider so it can phrase the impact
  // in terms of the user's actual lightest and heaviest games.
  const weightExtremes = useMemo(() => {
    let wMin = Infinity;
    let wMax = -Infinity;
    for (const g of games) {
      const sw = smoothedWeight(g.averageWeight, g.numWeights);
      if (sw < wMin) wMin = sw;
      if (sw > wMax) wMax = sw;
    }
    if (!Number.isFinite(wMin) || !Number.isFinite(wMax)) {
      // Empty collection fallback; arbitrary but doesn't matter since the
      // readout doesn't render if there are no games.
      return { wMin: 1.0, wMax: 4.0 };
    }
    return { wMin, wMax };
  }, [games]);

  // Compute WARD scores + drop games with no usable rating.
  const computed = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (const g of games) {
      const r = computeWard(
        {
          bayesAverage: g.bayesAverage,
          average: g.average,
          averageWeight: g.averageWeight,
          numWeights: g.numWeights,
          playingTime: g.playingTime,
          minPlayTime: g.minPlayTime,
          maxPlayTime: g.maxPlayTime,
        },
        alpha,
        beta,
        useCommunityAverage,
      );
      if (!r) continue;
      out.push({
        ...g,
        ward: r.ward,
        rating: r.rating,
        smoothedWeight: r.smoothedWeight,
        effectivePlayTime: r.effectivePlayTime,
        playTimeImputed: r.playTimeImputed,
        flags: deriveFlags(g, r.effectivePlayTime),
      });
    }
    return out;
  }, [games, alpha, beta, useCommunityAverage]);

  // Filter + sort.
  const visible = useMemo(() => {
    let rows = computed;

    if (hideExpansions) {
      rows = rows.filter((g) => g.itemType !== "boardgameexpansion");
    }
    // Selected mechanics narrow the list: a game must have EVERY selected
    // mechanic, so stacking chips drills down ("cooperative deck-builder")
    // rather than broadening the match.
    if (selectedMechanics.size > 0) {
      rows = rows.filter((g) =>
        [...selectedMechanics].every((m) => g.mechanics.includes(m)),
      );
    }
    // Flag filters: required flags must ALL be present, excluded flags
    // must ALL be absent.
    const activeFlagFilters = Object.entries(flagFilters) as [
      Flag,
      FlagFilterMode,
    ][];
    if (activeFlagFilters.length > 0) {
      rows = rows.filter((g) =>
        activeFlagFilters.every(([flag, mode]) =>
          mode === "include" ? g.flags.includes(flag) : !g.flags.includes(flag),
        ),
      );
    }

    const dir = sortDir === "asc" ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const cmp = (() => {
        switch (sortKey) {
          case "name":
            return a.name.localeCompare(b.name);
          case "ward":
            return a.ward - b.ward;
          case "rating":
            return a.rating - b.rating;
          case "players":
            // Sort by minPlayers, ties broken by maxPlayers.
            return (
              (a.minPlayers ?? 0) - (b.minPlayers ?? 0) ||
              (a.maxPlayers ?? 0) - (b.maxPlayers ?? 0)
            );
          case "playTime":
            return a.effectivePlayTime - b.effectivePlayTime;
          case "complexity":
            return a.smoothedWeight - b.smoothedWeight;
        }
      })();
      return cmp * dir;
    });

    return rows;
  }, [computed, hideExpansions, selectedMechanics, flagFilters, sortKey, sortDir]);

  function cycleFlagFilter(flag: Flag) {
    setFlagFilters((prev) => {
      const next = { ...prev };
      if (!next[flag]) next[flag] = "include";
      else if (next[flag] === "include") next[flag] = "exclude";
      else delete next[flag];
      return next;
    });
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      // For text columns default to ascending; for numeric default to descending.
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  function toggleMechanic(m: string) {
    setSelectedMechanics((prev) => {
      const next = new Set(prev);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });
  }

  function resetDefaults() {
    setAlpha(ALPHA_DEFAULT);
    setBeta(BETA_DEFAULT);
  }

  return (
    <div className="flex flex-col gap-8">
      <ControlsCard
        alpha={alpha}
        setAlpha={setAlpha}
        beta={beta}
        setBeta={setBeta}
        useCommunityAverage={useCommunityAverage}
        setUseCommunityAverage={setUseCommunityAverage}
        resetDefaults={resetDefaults}
        allMechanics={allMechanics}
        mechanicCounts={mechanicCounts}
        selectedMechanics={selectedMechanics}
        toggleMechanic={toggleMechanic}
        weightExtremes={weightExtremes}
      />

      <TableSection
        rows={visible}
        sortKey={sortKey}
        sortDir={sortDir}
        toggleSort={toggleSort}
        columns={columns}
        setColumns={setColumns}
        hideExpansions={hideExpansions}
        setHideExpansions={setHideExpansions}
        flagFilters={flagFilters}
        cycleFlagFilter={cycleFlagFilter}
        totalCount={computed.length}
      />

      {formulaSection && (
        <div id="ward-formula" className="scroll-mt-20">
          {formulaSection}
        </div>
      )}

      <WardCalculator alpha={alpha} />
    </div>
  );
}

// -------------------- Controls block (Zone 3) --------------------

function ControlsCard({
  alpha,
  setAlpha,
  beta,
  setBeta,
  useCommunityAverage,
  setUseCommunityAverage,
  resetDefaults,
  allMechanics,
  mechanicCounts,
  selectedMechanics,
  toggleMechanic,
  weightExtremes,
}: {
  alpha: number;
  setAlpha: (v: number) => void;
  beta: number;
  setBeta: (v: number) => void;
  useCommunityAverage: boolean;
  setUseCommunityAverage: (v: boolean) => void;
  resetDefaults: () => void;
  allMechanics: string[];
  mechanicCounts: Map<string, number>;
  selectedMechanics: Set<string>;
  toggleMechanic: (m: string) => void;
  weightExtremes: { wMin: number; wMax: number };
}) {
  // A real collection can carry 100+ distinct mechanics, which renders as
  // a wall of chips. Collapsed view shows the most common ones (still in
  // alphabetical display order); "Show all" reveals the rest. Selected
  // mechanics always stay visible so an active filter can't disappear.
  const COLLAPSED_CHIP_COUNT = 24;
  const [showAllMechanics, setShowAllMechanics] = useState(false);
  const visibleMechanics = useMemo(() => {
    if (showAllMechanics || allMechanics.length <= COLLAPSED_CHIP_COUNT) {
      return allMechanics;
    }
    const byCount = [...allMechanics].sort(
      (a, b) =>
        (mechanicCounts.get(b) ?? 0) - (mechanicCounts.get(a) ?? 0) ||
        a.localeCompare(b),
    );
    const keep = new Set(byCount.slice(0, COLLAPSED_CHIP_COUNT));
    for (const m of selectedMechanics) keep.add(m);
    return allMechanics.filter((m) => keep.has(m));
  }, [showAllMechanics, allMechanics, mechanicCounts, selectedMechanics]);
  return (
    <section className="rounded-lg border border-brand-border bg-brand-surface p-5 sm:p-6 flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ComplexitySlider
          alpha={alpha}
          setAlpha={setAlpha}
          weightExtremes={weightExtremes}
        />
        <LabeledSlider
          label="Play time"
          readout={displayBeta(beta)}
          info={
            "At its default, every 30 minutes past the first hour costs a game about one percent of its score, and quick games earn a small bonus. Pull it to zero to ignore length entirely, or push it higher if you're planning a night with a hard stop."
          }
          min={BETA_MIN}
          max={BETA_MAX}
          step={0.1}
          value={beta}
          onValueChange={setBeta}
          leftMicrocopy="Ignore length"
          rightMicrocopy="Reward brevity"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 justify-between">
        <button
          type="button"
          onClick={resetDefaults}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface",
            "px-3 py-1.5 text-sm text-brand-text",
            "hover:bg-[color-mix(in_oklab,var(--brand-accent)_8%,var(--brand-surface))] transition-colors",
          )}
        >
          <RotateCcw size={14} />
          W.A.R.D. Score Defaults
        </button>

        <ToggleRow
          label="Use community average instead"
          checked={useCommunityAverage}
          onCheckedChange={setUseCommunityAverage}
          info={
            <>
              BGG&apos;s default &ldquo;Geek Rating&rdquo; is a Bayesian
              average. It smooths out noise by pulling games with few ratings
              toward a neutral middle, which is usually what you want, but it
              can drag obscure-but-loved games down. Flip this on to score
              against the raw community average instead, which gives those
              niche favorites more credit.
            </>
          }
        />
      </div>

      {allMechanics.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-xs uppercase tracking-widest text-brand-text-muted">
            Filter by mechanic
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleMechanics.map((m) => {
              const active = selectedMechanics.has(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMechanic(m)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    active
                      ? "border-brand-accent bg-brand-accent text-white"
                      : "border-brand-border bg-brand-bg text-brand-text-muted hover:text-brand-text hover:border-brand-text-muted",
                  )}
                  aria-pressed={active}
                >
                  {m}
                </button>
              );
            })}
            {allMechanics.length > COLLAPSED_CHIP_COUNT && (
              <button
                type="button"
                onClick={() => setShowAllMechanics((v) => !v)}
                className={cn(
                  "rounded-full border border-dashed border-brand-text-muted/50 px-3 py-1 text-xs",
                  "text-brand-accent hover:border-brand-accent transition-colors",
                )}
              >
                {showAllMechanics
                  ? "Show fewer"
                  : `Show all ${allMechanics.length}`}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// -------------------- ComplexitySlider --------------------
//
// Custom slider for the Complexity (α) control. Unlike LabeledSlider, this:
//  - Maps integer 0..1000 to α linearly across [ALPHA_MIN, ALPHA_MAX], so
//    equal α distances occupy equal track distances. (The default is NOT
//    pinned to the visual center; with asymmetric bounds that would warp
//    the scale.)
//  - Draws a faint "no effect" tick at α=0 (COMPLEXITY_NEUTRAL_PERCENT
//    from the left, derived from the bounds).
//  - Draws a ghost fill from that tick to the thumb (in either direction),
//    so the user can see at a glance how far they are from "no effect" and
//    on which side.
//  - Renders a live, plain-language readout of the actual % score impact
//    on the user's lightest and heaviest games at the current α.
//
// The underlying α math and the W.A.R.D. formula are unchanged.

function ComplexitySlider({
  alpha,
  setAlpha,
  weightExtremes,
}: {
  alpha: number;
  setAlpha: (v: number) => void;
  weightExtremes: { wMin: number; wMax: number };
}) {
  const sliderValue = alphaToSlider(alpha);
  const thumbPercent = (sliderValue / COMPLEXITY_SLIDER_MAX) * 100;
  const tickPercent = COMPLEXITY_NEUTRAL_PERCENT;
  const fillLeft = Math.min(tickPercent, thumbPercent);
  const fillWidth = Math.abs(thumbPercent - tickPercent);
  const isAtDefault = sliderValue === COMPLEXITY_SLIDER_DEFAULT;

  function handleChange(v: number | readonly number[]) {
    setAlpha(sliderToAlpha(v as number));
  }

  // A spoken-friendly description of the current α — fed to the slider's
  // ARIA so screen readers don't just announce "500 of 1000".
  const valueText =
    `${displayAlpha(alpha)}` + (isAtDefault ? ", my default" : "");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-brand-text">Complexity</span>
        <InfoPopover>
          &ldquo;Heavier&rdquo; games are more complex: more rules, more
          decisions, longer to learn. &ldquo;Lighter&rdquo; games are simpler
          and quicker to pick up. By default, the W.A.R.D. Score gives lighter
          games a modest boost as outlined in the &ldquo;Why I built
          this&rdquo; section. Slide toward &ldquo;favor heavier&rdquo; to
          prefer complex games instead, or toward &ldquo;favor lighter&rdquo;
          to push the correction further.
        </InfoPopover>
        <span className="ml-auto text-sm tabular-nums text-brand-accent font-medium">
          {displayAlpha(alpha)}
        </span>
      </div>

      {/* "no effect" lives ABOVE the track, centered on the tick. Placing
          it on the opposite side from the extreme labels (which are below)
          gives the neutral marker breathing room AND lets the tick's
          vertical line visually connect the label to the track. */}
      <div className="relative h-4 text-[11px] text-brand-text-muted">
        <span
          className="absolute whitespace-nowrap"
          style={{
            left: `${tickPercent}%`,
            transform: "translateX(-50%)",
          }}
        >
          no effect
        </span>
      </div>

      <Slider.Root
        value={sliderValue}
        onValueChange={handleChange}
        min={COMPLEXITY_SLIDER_MIN}
        max={COMPLEXITY_SLIDER_MAX}
        step={1}
        largeStep={25}
        className="relative flex w-full touch-none select-none items-center py-2"
      >
        <Slider.Control className="relative flex w-full items-center">
          <Slider.Track className="relative h-1 w-full rounded-full bg-brand-border">
            {/* Ghost fill: from the no-effect tick to the thumb, in either
                direction. Intentionally at 25% opacity so it reads as a
                subtle indication, not the dominant fill. */}
            <div
              aria-hidden
              className="absolute top-0 h-full rounded-full bg-brand-accent/25 pointer-events-none"
              style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
            />
            {/* Static "no effect" tick at α=0. 1.5px wide, 14px tall,
                centered on the track, never moves. */}
            <div
              aria-hidden
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none"
              style={{
                left: `${tickPercent}%`,
                width: "1.5px",
                height: "14px",
                background:
                  "color-mix(in oklab, var(--brand-text-muted) 50%, transparent)",
              }}
            />
            <Slider.Thumb
              aria-label="Complexity adjustment"
              aria-valuetext={valueText}
              className={cn(
                "block size-[18px] rounded-full bg-brand-accent",
                "outline-none transition-transform",
                "focus-visible:ring-2 focus-visible:ring-brand-accent",
                "focus-visible:ring-offset-2 focus-visible:ring-offset-white",
                "data-[dragging]:scale-110",
              )}
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      <div className="flex items-center justify-between text-[11px] text-brand-text-muted">
        <span>Favor heavier</span>
        <span>Favor lighter</span>
      </div>

      <div className="mt-1 pt-2 border-t border-brand-border text-xs text-brand-text-muted">
        {complexityEffectMessage(alpha, weightExtremes)}
      </div>
    </div>
  );
}

/**
 * Plain-language summary of what the current α actually does to scores
 * across the user's collection. Recomputed inline on every render — cheap
 * (two Math.pow calls) and naturally batched with React's slider updates,
 * so no explicit rAF debouncing is needed.
 */
function complexityEffectMessage(
  alpha: number,
  { wMin, wMax }: { wMin: number; wMax: number },
): string {
  if (Math.abs(alpha) <= 0.01) {
    return "At this setting, complexity has no effect on scores.";
  }
  const { lightPct, heavyPct } = complexityEffectAtExtremes(alpha, wMin, wMax);
  if (alpha > 0) {
    return `At this setting, complexity shifts scores by about +${Math.abs(lightPct)}% for your lightest games and −${Math.abs(heavyPct)}% for your heaviest.`;
  }
  // α < 0: framing inverts — heavy games gain, light games lose.
  return `At this setting, complexity shifts scores by about +${Math.abs(heavyPct)}% for your heaviest games and −${Math.abs(lightPct)}% for your lightest.`;
}

function LabeledSlider({
  label,
  readout,
  info,
  min,
  max,
  step,
  value,
  onValueChange,
  leftMicrocopy,
  rightMicrocopy,
}: {
  label: string;
  readout: string;
  info: React.ReactNode;
  min: number;
  max: number;
  step: number;
  value: number;
  onValueChange: (v: number) => void;
  leftMicrocopy: string;
  rightMicrocopy: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-brand-text">{label}</span>
        <InfoPopover>{info}</InfoPopover>
        <span className="ml-auto text-sm tabular-nums text-brand-accent font-medium">
          {readout}
        </span>
      </div>

      {/* Empty above-track row — reserves vertical space so the thumb lines
          up horizontally with ComplexitySlider (which uses this row for its
          "no effect" label). */}
      <div aria-hidden className="h-4" />

      <Slider.Root
        value={value}
        onValueChange={(v) => onValueChange(v as number)}
        min={min}
        max={max}
        step={step}
        className="relative flex w-full touch-none select-none items-center py-2"
      >
        <Slider.Control className="relative flex w-full items-center">
          <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-brand-border">
            <Slider.Indicator className="absolute h-full rounded-full bg-brand-accent" />
            <Slider.Thumb
              className={cn(
                "block size-4 rounded-full bg-white",
                "border-2 border-brand-accent shadow-sm",
                "outline-none transition-shadow",
                "focus-visible:ring-2 focus-visible:ring-brand-accent/40",
                "data-[dragging]:scale-110",
              )}
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      <div className="flex items-center justify-between text-[11px] text-brand-text-muted">
        <span>{leftMicrocopy}</span>
        <span>{rightMicrocopy}</span>
      </div>
    </div>
  );
}

function InfoPopover({ children }: { children: React.ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex items-center justify-center rounded-full p-0.5",
          "text-brand-text-muted hover:text-brand-text transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40",
        )}
        aria-label="More info"
      >
        <Info size={14} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} className="z-50">
          <Popover.Popup
            className={cn(
              "max-w-xs rounded-md border border-brand-border bg-brand-surface",
              "px-3 py-2 text-xs leading-relaxed text-brand-text shadow-sm",
            )}
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function ToggleRow({
  label,
  checked,
  onCheckedChange,
  info,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  info?: React.ReactNode;
}) {
  return (
    <div className="inline-flex items-center gap-2 text-sm text-brand-text select-none">
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <Switch.Root
          checked={checked}
          onCheckedChange={onCheckedChange}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full",
            "border border-brand-border transition-colors",
            "data-[checked]:border-brand-accent data-[checked]:bg-brand-accent",
            "bg-brand-bg",
          )}
        >
          <Switch.Thumb
            className={cn(
              "block size-4 translate-x-0.5 rounded-full bg-white shadow-sm",
              "transition-transform data-[checked]:translate-x-[18px]",
            )}
          />
        </Switch.Root>
        {label}
      </label>
      {info && <InfoPopover>{info}</InfoPopover>}
    </div>
  );
}

// -------------------- Table (Zone 4) --------------------

function TableSection({
  rows,
  sortKey,
  sortDir,
  toggleSort,
  columns,
  setColumns,
  hideExpansions,
  setHideExpansions,
  flagFilters,
  cycleFlagFilter,
  totalCount,
}: {
  rows: Row[];
  sortKey: SortKey;
  sortDir: SortDir;
  toggleSort: (k: SortKey) => void;
  columns: Record<ColumnKey, boolean>;
  setColumns: (
    updater: (prev: Record<ColumnKey, boolean>) => Record<ColumnKey, boolean>,
  ) => void;
  hideExpansions: boolean;
  setHideExpansions: (v: boolean) => void;
  flagFilters: FlagFilters;
  cycleFlagFilter: (f: Flag) => void;
  totalCount: number;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="text-xs text-brand-text-muted">
          {rows.length} of {totalCount} games shown.
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleRow
            label="Hide expansions"
            checked={hideExpansions}
            onCheckedChange={setHideExpansions}
          />
          <ColumnVisibilityMenu columns={columns} setColumns={setColumns} />
        </div>
      </div>

      <FlagFilterBar flagFilters={flagFilters} cycleFlagFilter={cycleFlagFilter} />

      <div className="overflow-x-auto rounded-lg border border-brand-border bg-brand-surface">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-brand-text-muted">
            <tr className="border-b border-brand-border">
              {columns.thumbnail && (
                <th className="px-3 py-3 w-[56px]"></th>
              )}
              {columns.name && (
                <SortableTh
                  active={sortKey === "name"}
                  dir={sortDir}
                  onClick={() => toggleSort("name")}
                  className="min-w-[160px]"
                >
                  Name
                </SortableTh>
              )}
              {columns.flags && (
                <th className="px-3 py-3 whitespace-nowrap">Flags</th>
              )}
              {columns.ward && (
                <SortableTh
                  active={sortKey === "ward"}
                  dir={sortDir}
                  onClick={() => toggleSort("ward")}
                  className="text-right whitespace-nowrap"
                >
                  W.A.R.D.
                </SortableTh>
              )}
              {columns.rating && (
                <SortableTh
                  active={sortKey === "rating"}
                  dir={sortDir}
                  onClick={() => toggleSort("rating")}
                  className="text-right whitespace-nowrap"
                >
                  BGG
                </SortableTh>
              )}
              {columns.players && (
                <SortableTh
                  active={sortKey === "players"}
                  dir={sortDir}
                  onClick={() => toggleSort("players")}
                  className="whitespace-nowrap"
                  info={
                    <>
                      The box may say a game seats two to six, but the BGG
                      community votes on which counts play well.{" "}
                      <span className="font-semibold text-brand-accent">
                        Bold
                      </span>{" "}
                      counts were voted best, plain counts are recommended,
                      and counts the community voted against are hidden.
                      &ldquo;9+&rdquo; means the game seats more than eight.
                    </>
                  }
                >
                  Players
                </SortableTh>
              )}
              {columns.playTime && (
                <SortableTh
                  active={sortKey === "playTime"}
                  dir={sortDir}
                  onClick={() => toggleSort("playTime")}
                  className="text-right whitespace-nowrap"
                  info={
                    <>
                      <p>
                        Play time is a rough estimate of how long a typical
                        game runs, in minutes. Board games rarely take a fixed
                        amount of time, since so much depends on player count
                        and how prone your group is to analysis paralysis, so
                        treat this as a ballpark for planning rather than a
                        stopwatch. Where a game lists a range, that range is
                        shown; where no time is listed at all, it&apos;s
                        estimated from the game&apos;s complexity, since
                        heavier games reliably run longer.
                      </p>
                      <p className="mt-2 text-brand-text-muted">
                        * estimated from complexity where BGG lists no play
                        time.
                      </p>
                    </>
                  }
                >
                  Time
                </SortableTh>
              )}
              {columns.complexity && (
                <SortableTh
                  active={sortKey === "complexity"}
                  dir={sortDir}
                  onClick={() => toggleSort("complexity")}
                  className="text-right whitespace-nowrap"
                >
                  Weight
                </SortableTh>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={Object.values(columns).filter(Boolean).length}
                  className="px-3 py-8 text-center text-brand-text-muted"
                >
                  No games match the current filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <GameRow key={row.id} row={row} columns={columns} />
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SortableTh({
  active,
  dir,
  onClick,
  children,
  className,
  info,
}: {
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  info?: React.ReactNode;
}) {
  return (
    <th className={cn("px-3 py-3 font-medium", className)}>
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={onClick}
          className={cn(
            "inline-flex items-center gap-1 uppercase tracking-widest",
            active ? "text-brand-accent" : "text-brand-text-muted hover:text-brand-text",
          )}
        >
          {children}
          {active ? (
            dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />
          ) : (
            <ArrowUpDown size={12} className="opacity-40" />
          )}
        </button>
        {info && <InfoPopover>{info}</InfoPopover>}
      </span>
    </th>
  );
}

function GameRow({
  row,
  columns,
}: {
  row: Row;
  columns: Record<ColumnKey, boolean>;
}) {
  return (
    <tr className="border-t border-brand-border align-middle hover:bg-brand-bg/60 transition-colors">
      {columns.thumbnail && (
        <td className="px-3 py-2">
          {row.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.thumbnail}
              alt=""
              width={40}
              height={40}
              loading="lazy"
              // max-w-none: Tailwind preflight's `img { max-width: 100% }`
              // lets auto table layout crush this column to 0px when long
              // game names make the table overflow. Opt out so the thumb
              // keeps its 40px no matter how tight the table gets.
              className="size-10 max-w-none rounded object-cover"
            />
          ) : (
            <div className="size-10 rounded bg-brand-bg border border-brand-border" />
          )}
        </td>
      )}
      {columns.name && (
        <td className="px-3 py-2">
          <div className="font-medium text-brand-text">{row.name}</div>
          {row.yearPublished && (
            <div className="text-[11px] text-brand-text-muted">
              {/* BGG stores ancient games as negative years (Go: -2200). */}
              {row.yearPublished < 0
                ? `${-row.yearPublished} BC`
                : row.yearPublished}
            </div>
          )}
        </td>
      )}
      {columns.flags && (
        <td className="px-3 py-2 whitespace-nowrap">
          <div className="inline-flex gap-1">
            {row.flags.map((f) => (
              <span
                key={f}
                title={FLAG_META[f].label}
                aria-label={FLAG_META[f].label}
              >
                {FLAG_META[f].emoji}
              </span>
            ))}
          </div>
        </td>
      )}
      {columns.ward && (
        <td className="px-3 py-2 text-right tabular-nums font-medium text-brand-text">
          {displayOneDecimal(row.ward)}
        </td>
      )}
      {columns.rating && (
        <td className="px-3 py-2 text-right tabular-nums text-brand-text-muted">
          {displayOneDecimal(row.rating)}
        </td>
      )}
      {columns.players && (
        <td className="px-3 py-2 whitespace-nowrap">
          <PlayerCount row={row} />
        </td>
      )}
      {columns.playTime && (
        <td className="px-3 py-2 text-right tabular-nums text-brand-text-muted">
          <PlayTime row={row} />
        </td>
      )}
      {columns.complexity && (
        <td className="px-3 py-2 text-right tabular-nums text-brand-text-muted">
          {displayOneDecimal(row.smoothedWeight)}
        </td>
      )}
    </tr>
  );
}

/**
 * Renders the play-time cell. Display is intentionally decoupled from the
 * formula's representative value (see lib/ward.ts → representativePlayTime):
 * - real range (min ≠ max, both > 0)  → "30–90m" with en dash
 * - single number (min == max, or only one of min/max/playingTime present)
 *   → "60m"
 * - all missing                       → weight-imputed value rendered in
 *                                       secondary color with trailing "*"
 */
function PlayTime({ row }: { row: Row }) {
  const { minPlayTime, maxPlayTime, playingTime, effectivePlayTime, playTimeImputed } = row;

  if (playTimeImputed) {
    return (
      <span className="text-brand-text-muted" title="Estimated from complexity">
        {effectivePlayTime}m*
      </span>
    );
  }

  if (minPlayTime > 0 && maxPlayTime > 0 && minPlayTime !== maxPlayTime) {
    return (
      <span>
        {minPlayTime}–{maxPlayTime}m
      </span>
    );
  }

  // Equal min/max, or only one of the three time fields is present.
  const single =
    minPlayTime > 0
      ? minPlayTime
      : maxPlayTime > 0
        ? maxPlayTime
        : playingTime;

  if (single > 0) {
    return <span>{single}m</span>;
  }
  return <span>—</span>;
}

// Individual counts are listed up to this many players; anything beyond
// collapses into a single "9+" entry so big-group party games don't blow
// out the column width.
const PLAYER_COUNT_DISPLAY_CAP = 8;

function PlayerCount({ row }: { row: Row }) {
  const { minPlayers, maxPlayers, playerCountPoll } = row;
  if (!minPlayers || !maxPlayers) return <span>—</span>;

  const hasPoll = Object.values(playerCountPoll).some(
    (v) => v === "Best" || v === "Recommended",
  );

  if (!hasPoll) {
    const maxLabel =
      maxPlayers > PLAYER_COUNT_DISPLAY_CAP
        ? `${PLAYER_COUNT_DISPLAY_CAP + 1}+`
        : maxPlayers;
    return (
      <span className="text-brand-text-muted">
        {minPlayers === maxPlayers ? minPlayers : `${minPlayers}–${maxLabel}`}
      </span>
    );
  }

  const items: { label: string; status: string }[] = [];
  for (
    let n = minPlayers;
    n <= Math.min(maxPlayers, PLAYER_COUNT_DISPLAY_CAP);
    n++
  ) {
    const status = playerCountPoll[String(n)];
    if (status === "Not Recommended") continue;
    if (status === "Best" || status === "Recommended") {
      items.push({ label: String(n), status });
    }
  }

  // Collapse everything past the cap into one "9+" entry. Unlike
  // individual counts (where Not Recommended means omitted), the bucket
  // ALWAYS renders when the game supports more than the cap — "this can
  // seat a big group" is worth knowing even when the community pans it.
  // Emphasis still follows the poll: bold accent only if some count past
  // the cap polls Best; otherwise plain muted text.
  if (maxPlayers > PLAYER_COUNT_DISPLAY_CAP) {
    let agg = "Recommended";
    for (const [key, status] of Object.entries(playerCountPoll)) {
      const n = parseInt(key, 10);
      if (!Number.isFinite(n) || n <= PLAYER_COUNT_DISPLAY_CAP) continue;
      if (status === "Best") agg = "Best";
    }
    items.push({ label: `${PLAYER_COUNT_DISPLAY_CAP + 1}+`, status: agg });
  }

  if (items.length === 0) {
    return (
      <span className="text-brand-text-muted">
        {minPlayers === maxPlayers
          ? minPlayers
          : `${minPlayers}–${maxPlayers}`}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      {items.map((it, idx) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              it.status === "Best"
                ? "font-semibold text-brand-accent"
                : "text-brand-text-muted",
            )}
          >
            {it.label}
          </span>
          {idx < items.length - 1 && (
            <span className="text-brand-border" aria-hidden>
              ·
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

/**
 * Legend and filter in one. Each chip names a flag (emoji + label) and
 * cycles through three states on click:
 *   neutral  → show everything (default)
 *   include  → only games WITH this flag (accent fill)
 *   exclude  → only games WITHOUT this flag (struck through)
 * Multiple active filters combine with AND.
 */
function FlagFilterBar({
  flagFilters,
  cycleFlagFilter,
}: {
  flagFilters: FlagFilters;
  cycleFlagFilter: (f: Flag) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {(Object.keys(FLAG_META) as Flag[]).map((f) => {
        const mode = flagFilters[f];
        const { emoji, label } = FLAG_META[f];
        return (
          <button
            key={f}
            type="button"
            onClick={() => cycleFlagFilter(f)}
            title={
              mode === "include"
                ? `Showing only ${label.toLowerCase()} games. Click to exclude them instead.`
                : mode === "exclude"
                  ? `Hiding ${label.toLowerCase()} games. Click to clear.`
                  : `Click to show only ${label.toLowerCase()} games`
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
              !mode &&
                "border-brand-border bg-brand-bg text-brand-text-muted hover:text-brand-text hover:border-brand-text-muted",
              mode === "include" &&
                "border-brand-accent bg-brand-accent text-white",
              mode === "exclude" &&
                "border-destructive/50 bg-destructive/5 text-brand-text-muted",
            )}
          >
            <span aria-hidden>{emoji}</span>
            <span className={cn(mode === "exclude" && "line-through")}>
              {label}
            </span>
          </button>
        );
      })}
      <InfoPopover>
        Each flag chip is a filter: click once to show only games with that
        flag, click again to hide games with it, and a third time to clear
        it. Active filters stack, so requiring ⚡ while excluding 🧩 shows
        quick-playing base games only.
      </InfoPopover>
    </div>
  );
}

function ColumnVisibilityMenu({
  columns,
  setColumns,
}: {
  columns: Record<ColumnKey, boolean>;
  setColumns: (
    updater: (prev: Record<ColumnKey, boolean>) => Record<ColumnKey, boolean>,
  ) => void;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border border-brand-border bg-brand-surface",
          "px-3 py-1.5 text-sm text-brand-text",
          "hover:bg-[color-mix(in_oklab,var(--brand-accent)_8%,var(--brand-surface))] transition-colors",
        )}
      >
        <SlidersHorizontal size={14} />
        Columns
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="end" className="z-50">
          <Popover.Popup
            className={cn(
              "rounded-md border border-brand-border bg-brand-surface px-3 py-2 shadow-sm",
              "min-w-[180px] text-sm",
            )}
          >
            <div className="text-xs uppercase tracking-widest text-brand-text-muted mb-2">
              Show columns
            </div>
            <ul className="flex flex-col gap-1.5">
              {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((c) => (
                <li key={c}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={columns[c]}
                      onChange={(e) =>
                        setColumns((prev) => ({
                          ...prev,
                          [c]: e.target.checked,
                        }))
                      }
                      className="accent-brand-accent"
                    />
                    {COLUMN_LABELS[c]}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 pt-2 border-t border-brand-border text-[11px] text-brand-text-muted">
              Defaults are tuned for the current viewport.
            </p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

