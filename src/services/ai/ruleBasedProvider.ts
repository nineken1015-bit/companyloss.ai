import { buildNarrative } from "../../engine/rules";
import type { AnalysisProvider } from "./types";

export const ruleBasedProvider: AnalysisProvider = {
  id: "rules",
  async generate({ input, metrics, questions, answers }) {
    return buildNarrative(input, metrics, questions, answers);
  },
};
