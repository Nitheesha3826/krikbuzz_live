require("dotenv").config();
const authRoutes = require("./routes/authRoutes");
const express = require("express");
const router=express.Router();
const cors = require("cors");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer, WebSocket } = require("ws");
const predictionRoutes = require("./routes/predictionRoutes");
const leaderboardRoutes=require("./routes/leaderboardRoutes");
const chatRoutes=require("./routes/chatRoutes");
const aiRoutes=require("./routes/aiRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const adminMiddleware=require("./middleware/adminMiddleware");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());
app.use("/api/auth",authRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/leaderboard",leaderboardRoutes);
app.use("/api/chat",chatRoutes);
app.use("/api/ai",aiRoutes);

app.get("/api/auth/me", authMiddleware, (req, res) => {
  res.json({
    message: "Authenticated successfully!",
    user: req.user
  });
});
app.get(
  "/api/admin/dashboard",
  authMiddleware,
  adminMiddleware,
  (req, res) => {
    res.json({
      message: "Welcome to the Admin Dashboard!",
      role: req.user.role
    });
  }
);
app.get("/test", (req, res) => {
  res.send("Backend test successful!");
});
// Persistent JSON storage
const storageDir = path.join(__dirname, "storage");
const dataFile = path.join(storageDir, "matches.json");

if (!fs.existsSync(storageDir)) {
  fs.mkdirSync(storageDir, { recursive: true });
}

if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(
    dataFile,
    JSON.stringify({
      demo: {
        id: "demo",
        name: "India vs Australia",
        balls: []
      }
    }, null, 2)
  );
}

function loadData() {
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function saveData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

// Calculate scoreboard from stored balls
function getScore(match) {
  const balls = match.balls;

  const runs = balls.reduce(
    (sum, ball) => sum + ball.total,
    0
  );

  const wickets = balls.filter(
    ball => ball.wicket
  ).length;

  const legalBalls = balls.filter(
    ball => ball.legal
  ).length;

  const overs = Math.floor(legalBalls / 6);
  const remainingBalls = legalBalls % 6;

  const runRate = legalBalls === 0
    ? "0.00"
    : (runs / (legalBalls / 6)).toFixed(2);

  return {
    runs,
    wickets,
    overs: `${overs}.${remainingBalls}`,
    legalBalls,
    runRate
  };
}

// WebSocket server at /ws
const wss = new WebSocketServer({
  server,
  path: "/ws"
});

// Send missed balls before live updates
wss.on("connection", (socket, request) => {
  const url = new URL(request.url, "http://localhost");

  const matchId = url.searchParams.get("matchId") || "demo";
  const since = Number(url.searchParams.get("since") || 0);

  const data = loadData();
  const match = data[matchId];

  if (!match) {
    socket.close(1008, "Match not found");
    return;
  }

  socket.matchId = matchId;

  const missedBalls = match.balls.filter(
    ball => ball.seq > since
  );

  missedBalls.forEach(ball => {
    socket.send(JSON.stringify({
      type: "ball",
      ...ball
    }));
  });

  console.log(
    `Fan connected to ${matchId}, replayed ${missedBalls.length} balls`
  );
});

// Broadcast a new ball to connected fans
function broadcastBall(matchId, ball) {
  wss.clients.forEach(client => {
    if (
      client.readyState === WebSocket.OPEN &&
      client.matchId === matchId
    ) {
      client.send(JSON.stringify({
        type: "ball",
        ...ball
      }));
    }
  });
}

// Generate one simulated delivery
function simulateBall() {
  const data = loadData();
  const match = data.demo;

  const score = getScore(match);
  const legalBalls = score.legalBalls;

  const outcomes = [
    { runs: 0, legal: true, wicket: false, extras: 0 },
    { runs: 1, legal: true, wicket: false, extras: 0 },
    { runs: 2, legal: true, wicket: false, extras: 0 },
    { runs: 3, legal: true, wicket: false, extras: 0 },
    { runs: 4, legal: true, wicket: false, extras: 0 },
    { runs: 6, legal: true, wicket: false, extras: 0 },
    { runs: 0, legal: true, wicket: true, extras: 0 },
    { runs: 0, legal: false, wicket: false, extras: 1 }
  ];

  const result = outcomes[
    Math.floor(Math.random() * outcomes.length)
  ];

  const ball = {
    seq: match.balls.length + 1,
    innings: 1,
    overNumber: Math.floor(legalBalls / 6),
    ballInOver: (legalBalls % 6) + 1,
    runs: result.runs,
    extras: result.extras,
    total: result.runs + result.extras,
    wicket: result.wicket,
    legal: result.legal,
    timestamp: new Date().toISOString()
  };

  match.balls.push(ball);

  // Save before broadcasting
  saveData(data);

  // Broadcast to every connected fan
  broadcastBall("demo", ball);

  console.log(
    `Ball ${ball.seq}: ${ball.total} runs | Score: ${getScore(match).runs}/${getScore(match).wickets}`
  );
}

// API: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API: List matches
app.get("/api/matches", (req, res) => {
  const data = loadData();

  const matches = Object.values(data).map(match => ({
    id: match.id,
    name: match.name,
    score: getScore(match)
  }));

  res.json({ matches });
});

// API: Get balls after a sequence number
app.get("/api/matches/:id/balls", (req, res) => {
  const data = loadData();
  const match = data[req.params.id];

  if (!match) {
    return res.status(404).json({
      error: "Match not found"
    });
  }

  const since = Number(req.query.since || 0);

  const balls = match.balls.filter(
    ball => ball.seq > since
  );

  res.json({ balls });
});

// API: Get current score
app.get("/api/matches/:id/score", (req, res) => {
  const data = loadData();
  const match = data[req.params.id];

  if (!match) {
    return res.status(404).json({
      error: "Match not found"
    });
  }

  res.json({
    matchId: match.id,
    name: match.name,
    score: getScore(match)
  });
});
// Admin: Confirm match result and calculate prediction points
app.post(
  "/api/admin/result",
  authMiddleware,
  adminMiddleware,
  (req, res) => {
    console.log("Admin result API reached:",req.user);
    try {
      const { matchId, winner, totalRuns, wickets } = req.body;
      console.log("Received result:", req.body);
console.log("Value types:", {
  matchId: typeof matchId,
  winner: typeof winner,
  totalRuns: typeof totalRuns,
  wickets: typeof wickets
});
      if (
        !matchId ||
        !["India", "Australia"].includes(winner) ||
        !Number.isInteger(totalRuns) ||
        totalRuns < 0 ||
        !Number.isInteger(wickets) ||
        wickets < 0 ||
        wickets > 10
      ) {
        return res.status(400).json({
          message: "Please provide valid match result details."
        });
      }

      const data = loadData();
      const match = data[matchId];

      if (!match) {
        return res.status(404).json({
          message: "Match not found."
        });
      }

      if (match.resultConfirmed) {
        return res.status(409).json({
          message: "This match result has already been confirmed."
        });
      }

      match.result = { winner, totalRuns, wickets };
      match.resultConfirmed = true;
      saveData(data);

      const predictionsFile = path.join(
        storageDir,
        "predictions.json"
      );

      const usersFile = path.join(
        storageDir,
        "users.json"
      );

      const predictions = fs.existsSync(predictionsFile)
        ? JSON.parse(fs.readFileSync(predictionsFile, "utf8"))
        : [];

      const users = JSON.parse(
        fs.readFileSync(usersFile, "utf8")
      );

      const scoredUsers = new Set();

      predictions.forEach(prediction => {
        if (
          prediction.matchId !== matchId ||
          prediction.scored ||
          scoredUsers.has(prediction.userId)
        ) {
          return;
        }

        const user = users.find(
          item => item.id === prediction.userId
        );

        if (!user) return;

        let points = 0;

        if (prediction.predictedWinner === winner) points += 10;
        if (prediction.predictedRuns === totalRuns) points += 5;
        if (prediction.predictedWickets === wickets) points += 5;

        user.points = (Number(user.points) || 0) + points;

        prediction.scored = true;
        prediction.pointsAwarded = points;

        scoredUsers.add(prediction.userId);
      });

      fs.writeFileSync(
        predictionsFile,
        JSON.stringify(predictions, null, 2)
      );

      fs.writeFileSync(
        usersFile,
        JSON.stringify(users, null, 2)
      );

      res.json({
        message: "Match result confirmed and points calculated!",
        result: match.result
      });

    } catch (error) {
      console.error("Result confirmation error:", error);

      res.status(500).json({
        message: "Unable to confirm match result."
      });
    }
  }
);
// Start server
const PORT = 5000;

server.listen(PORT, () => {
  console.log(`Krikbuzz API running on port ${PORT}`);
  console.log("WebSocket endpoint: /ws");

  // Generate one ball every 3 seconds
  setInterval(simulateBall, 3000);
});