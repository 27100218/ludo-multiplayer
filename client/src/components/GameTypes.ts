// src/components/GameTypes.ts
// Shared TypeScript types for the game — used by multiple components.

export interface Token {
  id: number;
  steps: number; // -1=home, 1-51=main track, 52-56=stretch, 57=finished
}

export interface PlayerState {
  userId: string;
  username: string;
  color: string;
  tokens: Token[];
  isAI: boolean;
  finishRank?: number;
  captures: number;
  turnsTaken: number;
  sixesRolled: number;
}

export interface ChatMessage {
  sender: string;
  color: string;
  text: string;
  time: string;
}

export interface LogEntry {
  time: string;
  color: string;
  text: string;
  type: string;
}

export interface GameState {
  gameId: string;
  players: PlayerState[];
  currentTurn: number;
  diceValue: number | null;
  diceRolled: boolean;
  status: string;
  chatMessages: ChatMessage[];
  gameLog: LogEntry[];
  finishedCount: number;
}
