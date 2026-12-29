import { buildNarrative } from "../../engine/rules";
import type { AnalysisProvider } from "./types";

export const ruleBasedProvider: AnalysisProvider = {
  id: "rules",
  async generate({ input, metrics }) {
    return buildNarrative(input, metrics);
  },
};
