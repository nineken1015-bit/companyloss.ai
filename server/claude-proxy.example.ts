/**
 * Claude API-ийн прокси серверийн ЖИШЭЭ. MVP-д ажиллуулах шаардлагагүй.
 *
 *   npm i express @anthropic-ai/sdk && npm i -D tsx @types/express
 *   ANTHROPIC_API_KEY=... npx tsx server/claude-proxy.example.ts
 *
 * Production-д гаргахаас өмнө: нэвтрэлт, хүсэлтийн хязгаар (rate limit), оролтын шалгалт нэмнэ.
 */
import Anthropic from "@anthropic-ai/sdk";
import express from "express";

const client = new Anthropic(); // ANTHROPIC_API_KEY орчны хувьсагчаас уншина
const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-5-6";

const object = (properties: Record<string, unknown>) => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});
const text = { type: "string" };
const findings = { type: "array", items: object({ title: text, detail: text }) };
const schema = object({
  riskAssessment: text,
  causes: findings,
  hiddenExpenses: findings,
  improvements: findings,
  plan: { type: "array", items: object({ week: { type: "integer" }, theme: text, tasks: { type: "array", items: text } }) },
});

const SYSTEM = `Чи Монголын жижиг, дунд бизнесийн санхүүгийн зөвлөх.
Өгсөн тоо, хариулт дээр үндэслэн зөвхөн монгол хэлээр дүгнэлт гарга.
Шинэ тоо, статистик бүү зохио: бүх мөнгөн дүнг систем тооцсон.
plan нь яг 4 долоо хоногтой байна.`;

const app = express();
app.use(express.json({ limit: "100kb" }));

app.post("/api/analyze", async (req, res) => {
  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { format: { type: "json_schema", schema } },
      messages: [{ role: "user", content: JSON.stringify(req.body) }],
    });
    const block = message.content.find((b) => b.type === "text");
    if (message.stop_reason !== "end_turn" || !block || block.type !== "text") {
      res.status(502).json({ error: `Бүрэн хариу ирсэнгүй: ${message.stop_reason}` });
      return;
    }
    res.json(JSON.parse(block.text));
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "AI үйлчилгээ түр ажиллахгүй байна" });
  }
});

app.listen(8787, () => console.log("Claude proxy: http://localhost:8787"));
