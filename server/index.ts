import "dotenv/config";
import express from "express";
import OpenAI from "openai";

const app = express();
const PORT = 3001;

app.use(express.json());

if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    "OPENAI_API_KEY is missing from the .env file",
  );
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface CoinAnalysisData {
  name: string;
  currentPrice: number;
  marketCap: number;
  volume24h: number;
  change30d: number;
  change60d: number;
  change200d: number;
}

app.post(
  "/api/ai/recommendation",
  async (req, res) => {
    try {
      const coin =
        req.body as CoinAnalysisData;

      if (
        !coin ||
        typeof coin.name !== "string" ||
        typeof coin.currentPrice !== "number"
      ) {
        res.status(400).json({
          error: "Invalid coin data",
        });

        return;
      }

      const completion =
        await openai.chat.completions.create({
          model:
            process.env.OPENAI_MODEL ??
            "gpt-5-mini",

          messages: [
            {
              role: "developer",
              content: `
You analyze cryptocurrency market data
for an educational student project.

Base your assessment ONLY on the supplied data.

Return exactly two fields in this format:

RECOMMENDATION: BUY

or

RECOMMENDATION: DO_NOT_BUY

Then:

EXPLANATION: one concise paragraph explaining
the reasoning.

Do not add headings, markdown, or any other text.
`,
            },
            {
              role: "user",
              content: `
Analyze this cryptocurrency:

Name: ${coin.name}
Current price USD: ${coin.currentPrice}
Market cap USD: ${coin.marketCap}
24h volume USD: ${coin.volume24h}
30 day change: ${coin.change30d}%
60 day change: ${coin.change60d}%
200 day change: ${coin.change200d}%
`,
            },
          ],
        });

      const text =
        completion.choices[0]?.message.content?.trim();

      if (!text) {
        throw new Error(
          "OpenAI returned an empty response",
        );
      }

      const recommendationMatch =
        text.match(
          /RECOMMENDATION:\s*(BUY|DO_NOT_BUY)/i,
        );

      const explanationMatch =
        text.match(
          /EXPLANATION:\s*([\s\S]+)/i,
        );

      if (
        !recommendationMatch ||
        !explanationMatch
      ) {
        throw new Error(
          "OpenAI returned an unexpected response format",
        );
      }

      res.json({
        recommendation:
          recommendationMatch[1].toUpperCase(),

        explanation:
          explanationMatch[1].trim(),
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate recommendation",
      });
    }
  },
);

app.listen(PORT, () => {
  console.log(
    `AI server running on http://localhost:${PORT}`,
  );
});