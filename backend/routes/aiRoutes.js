const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const fs = require("fs");
const path = require("path");

const matchesFile = path.join(
  __dirname,
  "../storage/matches.json"
);

router.post("/", authMiddleware, async (req, res) => {
  const message = req.body.message;
  const matchId = req.body.matchId || "demo";

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      message: "Please enter a question."
    });
  }

  if (message.length > 500) {
    return res.status(400).json({
      message: "Question must be under 500 characters."
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      message: "Gemini API key is not configured."
    });
  }

  try {
    // Read live match data
    const matches = JSON.parse(
      fs.readFileSync(matchesFile, "utf8")
    );

    const match = matches[matchId];

    if (!match) {
      return res.status(404).json({
        message: "Match not found."
      });
    }

    // Calculate current innings score
    const balls = match.balls || [];

    const inningsNumbers = balls.map(
      ball => Number(ball.innings) || 1
    );

    const currentInnings = inningsNumbers.length
      ? Math.max(...inningsNumbers)
      : 1;

    const currentBalls = balls.filter(
      ball => (Number(ball.innings) || 1) === currentInnings
    );

    const runs = currentBalls.reduce(
      (sum, ball) => sum + (Number(ball.total) || 0),
      0
    );

    const wickets = currentBalls.filter(
      ball => Boolean(ball.wicket)
    ).length;

    const legalBalls = currentBalls.filter(
      ball => ball.legal === true
    ).length;

    const overs =
      Math.floor(legalBalls / 6) +
      "." + (legalBalls % 6);

    const runRate = legalBalls > 0
      ? (runs / (legalBalls / 6)).toFixed(2)
      : "0.00";

    const matchContext = {
      matchName: match.name,
      innings: currentInnings,
      runs,
      wickets,
      overs,
      runRate,
      result: match.result || null,
      resultConfirmed: Boolean(match.resultConfirmed)
    };

    // Connect Gemini AI
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are Krikbuzz AI, a cricket assistant.

Use the following match data provided by the application:

${JSON.stringify(matchContext, null, 2)}

Rules:
1. Answer cricket questions clearly and simply.
2. Use the supplied match data for current scores.
3. Never invent scores, statistics or results.
4. If the match result is confirmed, explain the confirmed result.
5. Do not invent a winning probability.
6. If the available information is insufficient,
   clearly explain what information is missing.

User question: ${message}
`
    });

    res.json({
      answer: response.text ||
        "Sorry, I couldn't generate an answer.",
      matchContext
    });

  } catch (error) {
    console.error("Gemini API error:", error.message);

    res.status(502).json({
      message: "AI assistant is temporarily unavailable. Please try again."
    });
  }
});

module.exports = router;