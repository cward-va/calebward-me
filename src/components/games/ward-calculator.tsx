"use client";

import { useState } from "react";
import { displayAlpha, displayOneDecimal } from "@/lib/ward";
import { cn } from "@/lib/utils";

/**
 * Score calculator for games outside the collection. The visitor copies
 * two numbers off any game's BGG page; no API calls.
 *
 * The result follows the CURRENT Complexity slider setting (α is passed
 * in live from the catalog), so the number it produces ranks the same way
 * the table does. Two deliberate simplifications remain:
 *  - Treats the entered weight as-is (no Bayesian smoothing — visitors
 *    won't know a game's weight-vote count).
 *  - Ignores play time entirely (TimeModifier = 1).
 */
export function WardCalculator({ alpha }: { alpha: number }) {
  const [ratingInput, setRatingInput] = useState("");
  const [weightInput, setWeightInput] = useState("");

  const rating = parseFloat(ratingInput);
  const weight = parseFloat(weightInput);
  const ratingValid = Number.isFinite(rating) && rating > 0 && rating <= 10;
  const weightValid = Number.isFinite(weight) && weight >= 1 && weight <= 5;

  let ward: number | null = null;
  if (ratingValid && weightValid) {
    const raw = rating * Math.pow(2.5 / weight, alpha);
    ward = Math.max(0.0, Math.min(10.0, raw));
  }

  return (
    <section
      id="ward-calculator"
      className="scroll-mt-20 rounded-lg border border-brand-border bg-brand-surface p-5 sm:p-6 flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium text-brand-text">
          Find the custom score for your own game
        </h2>
        <p className="text-sm text-brand-text-muted max-w-prose">
          Enter any game&apos;s rating and complexity (&ldquo;weight&rdquo;)
          from its BGG page to see how it scores. The result follows your
          Complexity slider setting above (currently {displayAlpha(alpha)}),
          so it ranks the same way the table does. Play time is left out.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <CalcField
          label="BGG rating"
          hint="1–10"
          value={ratingInput}
          onChange={setRatingInput}
          invalid={ratingInput !== "" && !ratingValid}
          min={1}
          max={10}
        />
        <CalcField
          label="Complexity weight"
          hint="1–5"
          value={weightInput}
          onChange={setWeightInput}
          invalid={weightInput !== "" && !weightValid}
          min={1}
          max={5}
        />

        <div className="flex flex-col gap-1 min-w-[120px]">
          <span className="text-xs uppercase tracking-widest text-brand-text-muted">
            Custom score
          </span>
          <span
            className={cn(
              "h-10 inline-flex items-center text-2xl font-medium tabular-nums",
              ward === null ? "text-brand-text-muted" : "text-brand-accent",
            )}
          >
            {ward === null ? "—" : displayOneDecimal(ward)}
          </span>
        </div>
      </div>
    </section>
  );
}

function CalcField({
  label,
  hint,
  value,
  onChange,
  invalid,
  min,
  max,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
  min: number;
  max: number;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs uppercase tracking-widest text-brand-text-muted">
        {label}{" "}
        <span className="normal-case tracking-normal">({hint})</span>
      </span>
      <input
        type="number"
        inputMode="decimal"
        step="0.1"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={hint}
        className={cn(
          "h-10 w-32 rounded-md border bg-brand-bg px-3 text-sm text-brand-text tabular-nums",
          "outline-none transition-colors",
          "focus-visible:border-brand-accent focus-visible:ring-2 focus-visible:ring-brand-accent/30",
          invalid ? "border-destructive/60" : "border-brand-border",
        )}
        aria-invalid={invalid}
      />
    </label>
  );
}
