import assert from "node:assert/strict";
import type { Page } from "playwright";
import type { HealingActions } from "../core/healing/healingActions";

export class DemoPage {
  constructor(
    private readonly page: Page,
    private readonly healing: HealingActions
  ) {}

  async openInlineDemo() {
    await this.page.setContent(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Demo</title>
        </head>
        <body>
          <button data-testid="submit-v2">Submit</button>
          <div id="status" data-testid="status">idle</div>
          <script>
            document.querySelector('button')?.addEventListener('click', () => {
              const status = document.querySelector('#status');
              if (status) status.textContent = 'clicked';
            });
          </script>
        </body>
      </html>
    `);
  }

  async clickSubmit() {
    await this.healing.click("DemoPage.submitButton");
  }

  async expectStatus(expected: string) {
    const status = await this.healing.locator("DemoPage.status");
    const value = (await status.textContent())?.trim() ?? "";
    assert.equal(value, expected);
  }
}
