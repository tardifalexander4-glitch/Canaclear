import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "./prompt.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
// Opus 4.8 par défaut ; passez à claude-sonnet-4-6 via MODEL pour plus de
// rapidité/coût si le temps réel devient critique sur le volume d'appels.
const MODEL = process.env.MODEL || "claude-opus-4-8";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "⚠️  ANTHROPIC_API_KEY manquante. Copiez .env.example vers .env et renseignez votre clé."
  );
}

const client = new Anthropic();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Streaming SSE : l'agent reçoit la réponse au fil de l'eau (latence minimale en appel).
app.post("/api/chat", async (req, res) => {
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : null;
  if (!messages || messages.length === 0) {
    return res.status(400).json({ error: "messages requis" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 1024,
      // Thinking désactivé + effort bas : réponses rapides et scopées pour le temps réel.
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: [
        { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
      ],
      messages,
    });

    stream.on("text", (delta) => {
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    });

    await stream.finalMessage();
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    console.error("Erreur API Claude :", err?.message || err);
    res.write(`data: ${JSON.stringify({ error: err?.message || "Erreur serveur" })}\n\n`);
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`✅ Assistant Canaclear sur http://localhost:${PORT}  (modèle : ${MODEL})`);
});
