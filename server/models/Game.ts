// server/models/Game.ts
// Blueprint for a single Ludo game record stored in MongoDB.

import mongoose from "mongoose";

const gameSchema = new mongoose.Schema({
  total_players: { type: Number, required: true },

  // Array of up to 4 players in this game
  players: [
    {
      user_id:      mongoose.Schema.Types.ObjectId,
      username:     String,
      color:        { type: String, enum: ["red", "blue", "green", "yellow"] },
      rank:         Number,         // 1 = winner, 2 = second, etc.
      coins_earned: Number,
    },
  ],

  // Game lifecycle status
  status: {
    type: String,
    enum: ["waiting", "playing", "finished"],
    default: "waiting",
  },

  started_at:  Date,
  finished_at: Date,
});

export const Game = mongoose.model("Game", gameSchema);
