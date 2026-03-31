import { setWorldConstructor, World, type IWorldOptions } from "@cucumber/cucumber";
import { type Browser, chromium, type BrowserContext, type Page } from "playwright";
import type { HealEvent } from "../core/healing/types";
import { HealingActions } from "../core/healing/healingActions";

export class TestWorld extends World {
  browser: Browser | undefined;
  context: BrowserContext | undefined;
  page: Page | undefined;
  healEvents: HealEvent[] = [];
  healing: HealingActions | undefined;

  constructor(options: IWorldOptions) {
    super(options);
  }

  async init() {
    const headless = process.env.HEADLESS !== "false";
    const channel = process.env.PW_CHANNEL;
    try {
      if (channel) {
        this.browser = await chromium.launch({ headless, channel });
      } else {
        this.browser = await chromium.launch({ headless, channel: "chrome" });
      }
    } catch {
      this.browser = await chromium.launch({ headless });
    }
    this.context = await this.browser.newContext();
    this.page = await this.context.newPage();
    this.healing = new HealingActions(this.page, this.healEvents);
  }

  async dispose() {
    await this.context?.close();
    await this.browser?.close();
    this.page = undefined;
    this.context = undefined;
    this.browser = undefined;
    this.healing = undefined;
  }
}

setWorldConstructor(TestWorld);
