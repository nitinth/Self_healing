import { After, AfterStep, Before, Status } from "@cucumber/cucumber";
import type { TestWorld } from "./world";

Before(async function (this: TestWorld) {
  await this.init();
});

AfterStep(async function (this: TestWorld, { result }) {
  if (!this.page) return;

  if (result?.status === Status.FAILED) {
    const png = await this.page.screenshot({ fullPage: true });
    await this.attach(png, "image/png");
  }
});

After(async function (this: TestWorld, { result }) {
  if (this.healEvents.length > 0) {
    await this.attach(JSON.stringify(this.healEvents, null, 2), "application/json");
  }

  if (result?.status === Status.FAILED && this.page) {
    const url = this.page.url();
    if (url) {
      await this.attach(`Last URL: ${url}`, "text/plain");
    }
  }

  await this.dispose();
});
