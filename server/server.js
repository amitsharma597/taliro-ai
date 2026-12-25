const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const chatRoutes = require("./routes/chatRoutes");
const { apiLimiter } = require("./middleware/rateLimiter");
const { protect } = require("./middleware/authMiddleware");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

// Needed behind a single reverse proxy (e.g., Render) so req.ip reflects the real client
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  }),
);

app.use(express.json({ limit: "1mb" }));

// Routes
app.get("/", (req, res) => {
  res.send("Welcome to Taliro AI API");
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", apiLimiter, protect, chatRoutes);

// 404 and centralized error handling (must stay last)
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error("Missing JWT_SECRET in environment variables");
    process.exit(1);
  }

  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
