import { Given, Then, When } from "@cucumber/cucumber";
import assert from "node:assert/strict";
import type { TestWorld } from "../support/world";
import { DemoPage } from "../pages/demoPage";

function getDemoPage(world: TestWorld): DemoPage {
  assert.ok(world.page, "Playwright page not initialized");
  assert.ok(world.healing, "Healing actions not initialized");
  return new DemoPage(world.page, world.healing);
}

Given("I open the inline demo page", async function (this: TestWorld) {
  const demo = getDemoPage(this);
  await demo.openInlineDemo();
});

When("I click the submit button", async function (this: TestWorld) {
  const demo = getDemoPage(this);
  await demo.clickSubmit();
});

Then("the status should be {string}", async function (this: TestWorld, expected: string) {
  const demo = getDemoPage(this);
  await demo.expectStatus(expected);
});
