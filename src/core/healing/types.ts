import type { Locator, Page } from "playwright";

export type SelectorKey = string;

export type LocatorSpec =
  | { kind: "testId"; value: string }
  | { kind: "role"; role: Parameters<Page["getByRole"]>[0]; name?: string | RegExp }
  | { kind: "label"; value: string | RegExp }
  | { kind: "placeholder"; value: string | RegExp }
  | { kind: "text"; value: string | RegExp; exact?: boolean }
  | { kind: "css"; value: string }
  | { kind: "xpath"; value: string };

export type ElementDefinition = {
  primary: LocatorSpec;
  fallbacks?: LocatorSpec[];
};

export type SelectorRepository = Record<string, ElementDefinition>;

export type ResolveAttempt = {
  spec: LocatorSpec;
  ok: boolean;
  error?: string;
};

export type HealEvent = {
  key: SelectorKey;
  used: LocatorSpec;
  primary: LocatorSpec;
  attempts: ResolveAttempt[];
};

export type ResolveOptions = {
  timeoutMs?: number;
  mustBeVisible?: boolean;
  mustBeEnabled?: boolean;
};

export type HealingContext = {
  page: Page;
  logHealEvent: (event: HealEvent) => void;
};

export type ResolvedTarget = {
  locator: Locator;
  used: LocatorSpec;
  attempts: ResolveAttempt[];
};
