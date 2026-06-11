/**
 * WARD Score — Weighted Algorithmic Rating for Depth.
 *
 * Pure functions. Every bound and fallback below is intentional; do not
 * "improve" them. Round ONLY at display time — never inside the calc.
 */

export const ALPHA_DEFAULT = 0.1;
export const ALPHA_MIN = -0.1;
export const ALPHA_MAX = 0.2;

export const BETA_DEFAULT = 1.0;
export const BETA_MIN = 0.0;
export const BETA_MAX = 2.0;

const SMOOTHING_WEIGHT_VOTES = 50;
const SMOOTHING_NEUTRAL_WEIGHT = 2.5;

export type WardInputs = {
  bayesAverage: number;
  average: number;
  averageWeight: number; // raw weight from BGG
  numWeights: number;
  playingTime: number;
  minPlayTime: number;
  maxPlayTime: number;
};

/**
 * Bayesian smoothing for BGG's raw weight metric. The raw weight is an
 * unsmoothed average (unlike the rating, which BGG already smooths), so
 * games with few weight votes can be miscategorized. We add 50 dummy
 * votes of 2.5 to anchor low-vote games near neutral.
 */
export function smoothedWeight(rawWeight: number, numWeights: number): number {
  if (!rawWeight || rawWeight <= 0) return SMOOTHING_NEUTRAL_WEIGHT;
  const votes = Math.max(0, numWeights || 0);
  return (
    (rawWeight * votes + SMOOTHING_NEUTRAL_WEIGHT * SMOOTHING_WEIGHT_VOTES) /
    (votes + SMOOTHING_WEIGHT_VOTES)
  );
}

/**
 * Pick the single "representative" play-time value used by the formula,
 * the sort, and the ⚡ flag. Display logic uses different inputs — keep
 * them decoupled. Priority order:
 *
 *   1. Midpoint of min/max range when both are present and positive.
 *      Preferred over `playingtime` because BGG's `playingtime` is often
 *      just set equal to maxplaytime and skews long; the midpoint of the
 *      explicit range is more representative.
 *   2. `playingtime` when no range is present.
 *   3. Weight-based imputation when nothing is reported. Heavier games
 *      reliably take longer, so we coarsely bucket on smoothed weight.
 *
 * Returns whether the value was imputed so display can mark it.
 */
export type RepresentativePlayTime = {
  value: number;
  imputed: boolean;
};

export function representativePlayTime(
  playingTime: number,
  minPlayTime: number,
  maxPlayTime: number,
  weightForImputation: number,
): RepresentativePlayTime {
  if (minPlayTime > 0 && maxPlayTime > 0) {
    return {
      value: (minPlayTime + maxPlayTime) / 2,
      imputed: false,
    };
  }
  if (playingTime > 0) {
    return { value: playingTime, imputed: false };
  }
  let imputed: number;
  if (weightForImputation < 2.0) imputed = 30;
  else if (weightForImputation < 3.0) imputed = 60;
  else if (weightForImputation < 4.0) imputed = 90;
  else imputed = 120;
  return { value: imputed, imputed: true };
}

/**
 * Bounded continuous time modifier. Short games get up to +2% (capped —
 * no infinite reward for micro-games); long games lose ~1% per 30 minutes
 * past the first hour. β scales the magnitude.
 */
export function timeModifier(playTime: number, beta: number): number {
  if (playTime <= 60) {
    const rawBonus = ((60 - playTime) / 15) * 0.01;
    return 1.0 + Math.min(0.02, rawBonus) * beta;
  }
  return 1.0 - ((playTime - 60) / 30) * 0.01 * beta;
}

/**
 * Returns the WARD Score plus the derived inputs needed for display
 * (smoothed weight, imputed play time). Clamped to [0, 10] defensively.
 *
 * If neither rating is available, returns null — caller should drop the
 * game from the table.
 */
export type WardResult = {
  ward: number;
  rating: number;
  smoothedWeight: number;
  effectivePlayTime: number;
  playTimeImputed: boolean;
};

export function computeWard(
  inputs: WardInputs,
  alpha: number,
  beta: number,
  useCommunityAverage: boolean,
): WardResult | null {
  // Rating input: prefer the Bayesian Geek Rating; fall back to community
  // average; if both are zero/missing, the game has no usable rating.
  let rating = useCommunityAverage ? inputs.average : inputs.bayesAverage;
  if (!rating || rating <= 0) {
    rating = inputs.average;
  }
  if (!rating || rating <= 0) return null;

  const sw = smoothedWeight(inputs.averageWeight, inputs.numWeights);
  const { value: effectivePlayTime, imputed: playTimeImputed } =
    representativePlayTime(
      inputs.playingTime,
      inputs.minPlayTime,
      inputs.maxPlayTime,
      sw,
    );

  const complexityAdjustment = Math.pow(SMOOTHING_NEUTRAL_WEIGHT / sw, alpha);
  const tm = timeModifier(effectivePlayTime, beta);

  const raw = rating * complexityAdjustment * tm;
  const clamped = Math.max(0.0, Math.min(10.0, raw));

  return {
    ward: clamped,
    rating,
    smoothedWeight: sw,
    effectivePlayTime,
    playTimeImputed,
  };
}

/** Round at display time only. Avoids 7.700000000001 reaching the screen. */
export function displayOneDecimal(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1);
}

export function displayAlpha(alpha: number): string {
  const rounded = Math.round(alpha * 100) / 100;
  return (rounded >= 0 ? "+" : "") + rounded.toFixed(2);
}

export function displayBeta(beta: number): string {
  return (Math.round(beta * 10) / 10).toFixed(1) + "×";
}

// ---------------------------------------------------------------------------
// Complexity slider — linear mapping
//
// The Complexity slider uses an integer 0..1000 range mapped LINEARLY onto
// [ALPHA_MIN, ALPHA_MAX], so equal α distances always occupy equal track
// distances (0.00→0.10 measures the same as 0.10→0.20). The tradeoff is
// that ALPHA_DEFAULT does not sit at the visual center when the bounds are
// asymmetric around it; with the current values (-0.10 / +0.10 / +0.20)
// the default rests at 66.7% and the α=0 "no effect" tick at 33.3%. All
// three positions derive from the ALPHA_* constants.
// ---------------------------------------------------------------------------

export const COMPLEXITY_SLIDER_MIN = 0;
export const COMPLEXITY_SLIDER_MAX = 1000;
export const COMPLEXITY_NEUTRAL_PERCENT =
  ((0 - ALPHA_MIN) / (ALPHA_MAX - ALPHA_MIN)) * 100;

export function sliderToAlpha(sliderValue: number): number {
  const position = sliderValue / COMPLEXITY_SLIDER_MAX;
  return ALPHA_MIN + position * (ALPHA_MAX - ALPHA_MIN);
}

export function alphaToSlider(alpha: number): number {
  const position = (alpha - ALPHA_MIN) / (ALPHA_MAX - ALPHA_MIN);
  return Math.round(position * COMPLEXITY_SLIDER_MAX);
}

export const COMPLEXITY_SLIDER_DEFAULT = alphaToSlider(ALPHA_DEFAULT);

/**
 * Compute the percent-change a game at the lightest or heaviest end of the
 * collection's smoothed-weight range would see at the current α. Used by
 * the live effect readout under the Complexity slider.
 */
export function complexityEffectAtExtremes(
  alpha: number,
  wMin: number,
  wMax: number,
): { lightPct: number; heavyPct: number } {
  const lightEffect = (Math.pow(2.5 / wMin, alpha) - 1) * 100;
  const heavyEffect = (1 - Math.pow(2.5 / wMax, alpha)) * 100;
  return {
    lightPct: Math.round(lightEffect),
    heavyPct: Math.round(heavyEffect),
  };
}
