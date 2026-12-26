const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");

const predictionsFile = path.join(
  __dirname,
  "../storage/predictions.json"
);

router.get("/", (req, res) => {
  const runs = Number(req.query.runs);
  const wickets = Number(req.query.wickets);
  const overs = Number(req.query.overs);
  const target = Number(req.query.target);

  if (
    !Number.isFinite(runs) ||
    !Number.isInteger(wickets) ||
    !Number.isFinite(overs) ||
    !Number.isFinite(target) ||
    runs < 0 || wickets < 0 || wickets > 10 ||
    overs < 0 || overs > 20 ||
    target <= 0
  ) {
    return res.status(400).json({
      error: "Please provide valid match details."
    });
  }

  const runsNeeded = Math.max(0, target - runs);
  const oversLeft = Math.max(0, 20 - overs);

  let winProbability = 50;

  if (runsNeeded === 0) {
    winProbability = 100;
  } else if (oversLeft === 0 || wickets === 10) {
    winProbability = 0;
  } else {
    const requiredRate = runsNeeded / oversLeft;
    winProbability = 70 - (requiredRate * 5) - (wickets * 4);
    winProbability = Math.max(5, Math.min(95, winProbability));
  }

  res.json({
    runs,
    wickets,
    target,
    runsNeeded,
    estimatedWinProbability: Math.round(winProbability),
    note: "Basic demo estimate, not a trained AI prediction."
  });
});

router.post("/", authMiddleware, (req, res) => {
  try {
    const {
      matchId,
      predictedWinner,
      predictedRuns,
      predictedWickets
    } = req.body;

    if (!matchId || !predictedWinner) {
      return res.status(400).json({
        message: "Match ID and predicted winner are required."
      });
    }

    const predictions = JSON.parse(
      fs.readFileSync(predictionsFile, "utf8")
    );
    const existingPrediction = predictions.find(
  (prediction) =>
    prediction.userId === req.user.id &&
    prediction.matchId === matchId
);

if (existingPrediction) {
  return res.status(409).json({
    message: "You have already submitted a prediction for this match."
  });
}
    const newPrediction = {
      id: Date.now().toString(),
      userId: req.user.id,
      matchId,
      predictedWinner,
      predictedRuns: Number.isFinite(Number(predictedRuns))
        ? Number(predictedRuns)
        : null,
      predictedWickets: Number.isFinite(Number(predictedWickets))
        ? Number(predictedWickets)
        : null,
      createdAt: new Date().toISOString()
    };

    predictions.push(newPrediction);

    fs.writeFileSync(
      predictionsFile,
      JSON.stringify(predictions, null, 2)
    );

    res.status(201).json({
      message: "Prediction saved successfully!",
      prediction: newPrediction
    });

  } catch (error) {
    console.error("Prediction error:", error);

    res.status(500).json({
      message: "Unable to save prediction."
    });
  }
});
router.get("/my", authMiddleware, (req, res) => {
  try {
    const predictions = JSON.parse(
      fs.readFileSync(predictionsFile, "utf8")
    );

    const myPredictions = predictions.filter(
      (prediction) => prediction.userId === req.user.id
    );

    res.json({
      predictions: myPredictions
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch predictions."
    });
  }
});
module.exports = router;