

import { PlayerState, getValidMoves } from "./gameLogic.js";

// Given a dice roll, pick a random token ID from the valid moves.
// Returns -1 if there are no valid moves (turn passes automatically).
export function aiPickToken(player: PlayerState, dice: number): number {
  const valid = getValidMoves(player, dice);
  if (valid.length === 0) return -1;
  // Pick a random one
  const index = Math.floor(Math.random() * valid.length);
  return valid[index];
}
