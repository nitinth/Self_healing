import type { Locator, Page } from "playwright";
import type { LocatorSpec } from "./types";

export function buildLocator(page: Page, spec: LocatorSpec): Locator {
  switch (spec.kind) {
    case "testId":
      return page.getByTestId(spec.value);
    case "role":
      return page.getByRole(spec.role, spec.name ? { name: spec.name } : undefined);
    case "label":
      return page.getByLabel(spec.value);
    case "placeholder":
      return page.getByPlaceholder(spec.value);
    case "text":
      return page.getByText(spec.value, spec.exact ? { exact: true } : undefined);
    case "css":
      return page.locator(spec.value);
    case "xpath":
      return page.locator(`xpath=${spec.value}`);
  }
}
