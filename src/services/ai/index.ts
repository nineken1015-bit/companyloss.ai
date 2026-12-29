import { claudeProvider } from "./claudeProvider";
import { ruleBasedProvider } from "./ruleBasedProvider";
import type { AnalysisContext } from "./types";

export const AI_ENABLED = import.meta.env.VITE_AI_PROVIDER === "claude";

/** AI тохируулаагүй эсвэл алдаа гарвал дүрмийн хөдөлгүүр рүү шилжинэ. */
export async function generateNarrative(context: AnalysisContext) {
  if (AI_ENABLED) {
    try {
      return await claudeProvider.generate(context);
    } catch (error) {
      console.warn("Claude-тай холбогдож чадсангүй, дүрмийн зөвлөмж ашиглав.", error);
    }
  }
  return ruleBasedProvider.generate(context);
}
