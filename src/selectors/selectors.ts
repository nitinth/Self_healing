import type { SelectorRepository } from "../core/healing/types";

export const selectors: SelectorRepository = {
  "DemoPage.submitButton": {
    primary: { kind: "testId", value: "submit-v1" }
  },
  "DemoPage.status": {
    primary: { kind: "testId", value: "status" },
    fallbacks: [{ kind: "css", value: "#status" }]
  }
};
