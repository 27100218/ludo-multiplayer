

import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import gameRoutes from "./routes/gameRoutes.js";

export const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth",  authRoutes);
app.use("/api/stats", gameRoutes);

app.get("/", (_req, res) => {
  res.json({ message: "Ludo API is running" });
});
