const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const usersFile = path.join(__dirname, "../storage/users.json");

router.get("/", (req, res) => {
  try {
    const users = JSON.parse(
      fs.readFileSync(usersFile, "utf8")
    );

    const leaderboard = users.map((user) => ({
      name: user.name,
      points: Number(user.points) || 0
    }));

    leaderboard.sort((a, b) => b.points - a.points);

    const rankedLeaderboard = leaderboard.map((user, index) => ({
      rank: index + 1,
      name: user.name,
      points: user.points
    }));

    res.json({
      leaderboard: rankedLeaderboard
    });

  } catch (error) {
    console.error("Leaderboard error:", error);

    res.status(500).json({
      message: "Unable to load leaderboard"
    });
  }
});

module.exports = router;