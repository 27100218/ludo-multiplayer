

import { Request, Response } from "express";
import mongoose from "mongoose";
import { Game } from "../models/Game.js";
import { User } from "../models/User.js";


export const getHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;


    let userObjectId: mongoose.Types.ObjectId;
    try {
      userObjectId = new mongoose.Types.ObjectId(userId);
    } catch {
      res.status(400).json({ message: "Invalid user ID" });
      return;
    }

    // Find all finished games where this user is in the players array
    const games = await Game.find({
      status: "finished",
      "players.user_id": userObjectId,
    }).sort({ finished_at: -1 }); // newest first

    res.status(200).json(games);
  } catch (err) {
    res.status(500).json({ message: "Error fetching history" });
  }
};


export const getLeaderboard = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Fetch all users, only fields we need for the leaderboard
    const users = await User.find({}, "username coins total_played");

    
    const sorted = users.sort((a, b) => {
      if (b.coins !== a.coins) return b.coins - a.coins;
      return a.total_played - b.total_played; // fewer games wins tiebreak
    });

    res.status(200).json(sorted);
  } catch (err) {
    res.status(500).json({ message: "Error fetching leaderboard" });
  }
};
