import type { Page } from "playwright";
import { selectors } from "../../selectors/selectors";
import { resolveWithHealing } from "./resolver";
import type { HealEvent, HealingContext, ResolveOptions, SelectorKey } from "./types";

export class HealingActions {
  private readonly ctx: HealingContext;

  constructor(page: Page, private readonly healEvents: HealEvent[]) {
    this.ctx = {
      page,
      logHealEvent: (event) => {
        this.healEvents.push(event);
      }
    };
  }

  async locator(key: SelectorKey, options?: ResolveOptions) {
    const def = selectors[key];
    if (!def) {
      throw new Error(`Unknown selector key "${key}"`);
    }
    const resolved = await resolveWithHealing(this.ctx, key, def, options);
    return resolved.locator.first();
  }

  async click(key: SelectorKey, options?: ResolveOptions) {
    const loc = await this.locator(key, { mustBeEnabled: true, ...options });
    await loc.click({ timeout: options?.timeoutMs ?? 5000 });
  }

  async fill(key: SelectorKey, value: string, options?: ResolveOptions) {
    const loc = await this.locator(key, { mustBeEnabled: true, ...options });
    await loc.fill(value, { timeout: options?.timeoutMs ?? 5000 });
  }
}
