import type { Narrative } from "../../types";
import type { AnalysisProvider } from "./types";

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT ?? "/api/analyze";

/**
 * Өөрийн backend-ээр дамжуулан Claude API дуудна (server/claude-proxy.example.ts).
 * API түлхүүрийг хэзээ ч хөтөчийн кодод бүү хий.
 */
export const claudeProvider: AnalysisProvider = {
  id: "claude",
  async generate({ input, metrics, questions, answers }) {
    const qa = questions
      .filter((q) => q.active && answers[q.id] !== undefined)
      .map((q) => ({ category: q.category, question: q.text, answer: q.options[answers[q.id]].label }));
    // Компанийн нэрийг гадаад үйлчилгээ рүү илгээхгүй
    const { name: _name, ...figures } = input;

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: figures, metrics, qa }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) throw new Error(`AI endpoint: ${res.status}`);
    const body = (await res.json()) as Omit<Narrative, "source">;
    if (!body.riskAssessment || !Array.isArray(body.plan)) throw new Error("AI хариуны бүтэц буруу");
    return { ...body, source: "claude" };
  },
};
