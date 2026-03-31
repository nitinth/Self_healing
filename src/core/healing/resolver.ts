import type { Locator } from "playwright";
import { buildLocator } from "./locatorFactory";
import type {
  ElementDefinition,
  HealingContext,
  ResolveAttempt,
  ResolveOptions,
  ResolvedTarget,
  SelectorKey
} from "./types";

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const aChar = a.charCodeAt(i - 1);

    for (let j = 1; j <= b.length; j++) {
      const cost = aChar === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }

    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

function normalizedSimilarity(a: string, b: string): number {
  const left = a.trim().toLowerCase();
  const right = b.trim().toLowerCase();
  if (left.length === 0 && right.length === 0) return 1;
  const maxLen = Math.max(left.length, right.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(left, right);
  return 1 - dist / maxLen;
}

async function heuristicHealSpec(
  ctx: HealingContext,
  def: ElementDefinition
): Promise<ElementDefinition["primary"] | null> {
  const primary = def.primary;

  if (primary.kind === "testId") {
    const expected = primary.value;
    const testIds = await ctx.page.evaluate(() => {
      const values = Array.from(document.querySelectorAll("[data-testid]"))
        .map((el) => el.getAttribute("data-testid"))
        .filter((v): v is string => Boolean(v));
      return Array.from(new Set(values));
    });

    if (testIds.length === 0) return null;

    let best: { value: string; score: number } | null = null;
    let secondBestScore = -1;

    for (const candidate of testIds) {
      const score = normalizedSimilarity(expected, candidate);
      if (!best || score > best.score) {
        if (best) secondBestScore = Math.max(secondBestScore, best.score);
        best = { value: candidate, score };
      } else {
        secondBestScore = Math.max(secondBestScore, score);
      }
    }

    if (!best) return null;

    const margin = best.score - secondBestScore;
    if (best.score >= 0.8 && margin >= 0.05) {
      return { kind: "testId", value: best.value };
    }

    return null;
  }

  if (primary.kind === "css") {
    const selector = primary.value.trim();

    if (selector.startsWith("#") && selector.length > 1) {
      const expectedId = selector.slice(1);
      const ids = await ctx.page.evaluate(() => {
        const values = Array.from(document.querySelectorAll("[id]"))
          .map((el) => el.getAttribute("id"))
          .filter((v): v is string => Boolean(v));
        return Array.from(new Set(values));
      });

      if (ids.length === 0) return null;

      let best: { value: string; score: number } | null = null;
      let secondBestScore = -1;

      for (const candidate of ids) {
        const score = normalizedSimilarity(expectedId, candidate);
        if (!best || score > best.score) {
          if (best) secondBestScore = Math.max(secondBestScore, best.score);
          best = { value: candidate, score };
        } else {
          secondBestScore = Math.max(secondBestScore, score);
        }
      }

      if (!best) return null;

      const margin = best.score - secondBestScore;
      if (best.score >= 0.8 && margin >= 0.05) {
        return { kind: "css", value: `#${best.value}` };
      }
    }

    const testIdMatch = selector.match(/\[\s*data-testid\s*=\s*["']([^"']+)["']\s*\]/i);
    if (testIdMatch) {
      const expected = testIdMatch[1];
      const testIds = await ctx.page.evaluate(() => {
        const values = Array.from(document.querySelectorAll("[data-testid]"))
          .map((el) => el.getAttribute("data-testid"))
          .filter((v): v is string => Boolean(v));
        return Array.from(new Set(values));
      });

      let best: { value: string; score: number } | null = null;
      let secondBestScore = -1;

      for (const candidate of testIds) {
        const score = normalizedSimilarity(expected, candidate);
        if (!best || score > best.score) {
          if (best) secondBestScore = Math.max(secondBestScore, best.score);
          best = { value: candidate, score };
        } else {
          secondBestScore = Math.max(secondBestScore, score);
        }
      }

      if (!best) return null;
      const margin = best.score - secondBestScore;
      if (best.score >= 0.8 && margin >= 0.05) {
        return { kind: "testId", value: best.value };
      }
    }
  }

  return null;
}

async function isUsable(
  locator: Locator,
  options: Required<Pick<ResolveOptions, "timeoutMs" | "mustBeVisible" | "mustBeEnabled">>
): Promise<void> {
  const first = locator.first();
  await first.waitFor({ state: "attached", timeout: options.timeoutMs });

  if (options.mustBeVisible) {
    const visible = await first.isVisible({ timeout: options.timeoutMs });
    if (!visible) {
      throw new Error("Element is not visible");
    }
  }

  if (options.mustBeEnabled) {
    const enabled = await first.isEnabled({ timeout: options.timeoutMs });
    if (!enabled) {
      throw new Error("Element is not enabled");
    }
  }
}

function toErrorString(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

export async function resolveWithHealing(
  ctx: HealingContext,
  key: SelectorKey,
  def: ElementDefinition,
  options?: ResolveOptions
): Promise<ResolvedTarget> {
  const timeoutMs = options?.timeoutMs ?? 1500;
  const mustBeVisible = options?.mustBeVisible ?? true;
  const mustBeEnabled = options?.mustBeEnabled ?? false;

  const requiredOptions = { timeoutMs, mustBeVisible, mustBeEnabled };

  const attempts: ResolveAttempt[] = [];
  const orderedSpecs = [def.primary, ...(def.fallbacks ?? [])];

  for (const spec of orderedSpecs) {
    try {
      const locator = buildLocator(ctx.page, spec);
      await isUsable(locator, requiredOptions);
      attempts.push({ spec, ok: true });

      const usedIsPrimary = spec === def.primary;
      if (!usedIsPrimary) {
        ctx.logHealEvent({
          key,
          used: spec,
          primary: def.primary,
          attempts
        });
      }

      return { locator, used: spec, attempts };
    } catch (error) {
      attempts.push({ spec, ok: false, error: toErrorString(error) });
    }
  }

  const healedSpec = await heuristicHealSpec(ctx, def);
  if (healedSpec) {
    try {
      const locator = buildLocator(ctx.page, healedSpec);
      await isUsable(locator, requiredOptions);
      attempts.push({ spec: healedSpec, ok: true });

      ctx.logHealEvent({
        key,
        used: healedSpec,
        primary: def.primary,
        attempts
      });

      return { locator, used: healedSpec, attempts };
    } catch (error) {
      attempts.push({ spec: healedSpec, ok: false, error: toErrorString(error) });
    }
  }

  throw new Error(
    `Unable to resolve selector key "${key}". Tried ${attempts.length} locator(s). Last error: ${
      attempts[attempts.length - 1]?.error ?? "Unknown"
    }`
  );
}
