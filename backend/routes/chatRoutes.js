const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");

const chatFile = path.join(__dirname, "../storage/chat.json");

if (!fs.existsSync(chatFile)) {
  fs.writeFileSync(chatFile, JSON.stringify([]));
}

// Get chat messages
router.get("/", authMiddleware, (req, res) => {
  try {
    const messages = JSON.parse(fs.readFileSync(chatFile, "utf8"));
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: "Unable to load messages" });
  }
});

// Send a chat message
router.post("/", authMiddleware, (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Message cannot be empty."
      });
    }

    if (message.length > 300) {
      return res.status(400).json({
        message: "Message must be under 300 characters."
      });
    }

    const messages = JSON.parse(fs.readFileSync(chatFile, "utf8"));

    const newMessage = {
      id: Date.now().toString(),
      user: req.user.email,
      message: message.trim(),
      time: new Date().toISOString()
    };

    messages.push(newMessage);

    fs.writeFileSync(chatFile, JSON.stringify(messages, null, 2));

    res.status(201).json({
      message: "Message sent successfully!",
      chat: newMessage
    });
  } catch (error) {
    res.status(500).json({ message: "Unable to send message" });
  }
});

module.exports = router;