
//main game flow starts here

import { Server, Socket } from "socket.io";
import http from "http";
import mongoose from "mongoose";
import { config } from "dotenv";
import { app } from "./app.js";
import {
  RoomState, PlayerState, Color,
  freshTokens, getValidMoves, applyMove,
  getCoinsForRank, nowTime,
  COLOR_OFFSET,
} from "./utils/gameLogic.js";
import { rollDice } from "./utils/diceRoller.js";
import { aiPickToken } from "./utils/aiPlayer.js";
import { User } from "./models/User.js";
import { Game } from "./models/Game.js";


config({ path: "./config.env" });


const MONGO_URI = process.env.MONGO_URI || "";
if (MONGO_URI) {
  mongoose
    .connect(MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch((err) => console.error("MongoDB error:", err));
} else {
  console.warn("No MONGO_URI found -- database features disabled");
}


const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"], credentials: false },
});


const rooms = new Map<string, RoomState>();


const socketToRoom = new Map<string, { roomId: string; color: Color }>();

// Clockwise from board positions
const COLORS: Color[] = ["red", "blue", "yellow", "green"];


const TURN_TIMER_MS = 20_000;

// functions

function generateRoomId(): string {
  return "LUDO-" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

function broadcastState(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;
  io.to(roomId).emit("game:state", sanitizeRoom(room));
}


function sanitizeRoom(room: RoomState) {
  const { turnTimer, ...safe } = room;
  return safe;
}


function nextTurn(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room || room.status !== "playing") return;

  
  if (room.turnTimer) clearTimeout(room.turnTimer);

 
  room.players[room.currentTurn].turnsTaken += 1;

 
  let next = (room.currentTurn + 1) % room.players.length;
  let skipped = 0;
  while (
    room.players[next].tokens.every((t) => t.steps === 57) &&
    skipped < room.players.length
  ) {
    next = (next + 1) % room.players.length;
    skipped += 1;
  }
  room.currentTurn = next;
  room.diceValue = null;
  room.diceRolled = false;
  room.turnNumber += 1;

  const nextPlayer = room.players[room.currentTurn];

  
  const positionSummary = room.players.map((p) => {
    const home    = p.tokens.filter((t) => t.steps === -1).length;
    const board   = p.tokens.filter((t) => t.steps > 0 && t.steps < 52).length;
    const stretch = p.tokens.filter((t) => t.steps >= 52 && t.steps < 57).length;
    const fin     = p.tokens.filter((t) => t.steps === 57).length;
    return `${p.color}(H:${home} B:${board} S:${stretch} F:${fin})`;
  }).join(" | ");

  room.gameLog.push({
    time: nowTime(),
    color: "system",
    text: `-- Turn ${room.turnNumber}: ${nextPlayer.username} (${nextPlayer.color}) to roll | ${positionSummary}`,
    type: "system",
  });

  broadcastState(roomId);
  startTurnTimer(roomId);
}


function startTurnTimer(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room) return;

  
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }

  room.turnTimer = setTimeout(() => {
    const current = rooms.get(roomId);
    if (!current || current.status !== "playing") return;

    const playerIdx = current.currentTurn;
    const player = current.players[playerIdx];

   
    if (!current.diceRolled) {
      const dice = rollDice();
      current.diceValue = dice;
      current.diceRolled = true;

      current.gameLog.push({
        time: nowTime(),
        color: player.color,
        text: `T${current.turnNumber} ${player.username} TIMEOUT auto-rolled ${dice}`,
        type: "roll",
      });

      io.to(roomId).emit("dice:result", { dice, playerColor: player.color });

      const tokenId = aiPickToken(player, dice);
      if (tokenId !== -1) {
        handleTokenMove(roomId, playerIdx, tokenId);
      } else {
       
        nextTurn(roomId);
      }
      return;
    }

   
    const dice = current.diceValue!;

    current.gameLog.push({
      time: nowTime(),
      color: player.color,
      text: `T${current.turnNumber} ${player.username} TIMEOUT auto-picked token (rolled ${dice})`,
      type: "roll",
    });

    const tokenId = aiPickToken(player, dice);
    if (tokenId !== -1) {
      handleTokenMove(roomId, playerIdx, tokenId);
    } else {
      nextTurn(roomId);
    }
  }, TURN_TIMER_MS);
}


function handleTokenMove(roomId: string, playerIdx: number, tokenId: number): void {
  const room = rooms.get(roomId);
  if (!room) return;

  const player = room.players[playerIdx];
  const dice = room.diceValue!;

  
  const valid = getValidMoves(player, dice);
  if (!valid.includes(tokenId)) {
    io.to(roomId).emit("error", { message: "Invalid move" });
    return;
  }

  // Capture old position before the move for the debug log
  const oldSteps = player.tokens[tokenId].steps;
  const posLabel = (steps: number) =>
    steps === -1  ? "Home"    :
    steps === 57  ? "Finish"  :
    steps >= 52   ? `Stretch-${steps - 51}` :
                    `Track-${steps}`;

 
  const result = applyMove(room, playerIdx, tokenId);

  const tokenLabel = `${player.color[0].toUpperCase()}${tokenId + 1}`;
  const newSteps = player.tokens[tokenId].steps;

  
  room.gameLog.push({
    time: nowTime(),
    color: player.color,
    text: `T${room.turnNumber} ${player.username} moved ${tokenLabel} (rolled ${dice}) ${posLabel(oldSteps)} -> ${posLabel(newSteps)}`,
    type: "move",
  });

  // Log a capture if it happened
  if (result.captured) {
    player.captures += 1;
    const capColor = result.capturedColor!;
    const capTokenLabel = result.capturedTokenId !== undefined
      ? ` ${capColor[0].toUpperCase()}${result.capturedTokenId + 1}`
      : "";
    const capMsg = `T${room.turnNumber} CAPTURE: ${player.username}'s ${tokenLabel} captured ${capColor}${capTokenLabel} at Track-${newSteps} -- sent back to Home`;
    room.gameLog.push({ time: nowTime(), color: player.color, text: capMsg, type: "capture" });
    room.chatMessages.push({ sender: "System", color: "system", text: capMsg, time: nowTime() });
    io.to(roomId).emit("chat:message", room.chatMessages[room.chatMessages.length - 1]);
  }

  // Log a finish if it happened
  if (result.finished) {
    const finMsg = `T${room.turnNumber} ${player.username} finished ${tokenLabel}! [FINISH]`;
    room.gameLog.push({ time: nowTime(), color: player.color, text: finMsg, type: "finish" });

    if (result.allFinished) {
      const allMsg = `T${room.turnNumber} ${player.username} (${player.color}) FINISHED ALL TOKENS - Rank #${player.finishRank}`;
      room.chatMessages.push({ sender: "System", color: "system", text: allMsg, time: nowTime() });
      io.to(roomId).emit("chat:message", room.chatMessages[room.chatMessages.length - 1]);
    }
  }

  
  const allPlayersFinished = room.players.every((p) =>
    p.tokens.every((t) => t.steps === 57)
  );
  const finishedPlayers = room.players.filter((p) => p.finishRank !== undefined);

 
  if (allPlayersFinished || finishedPlayers.length === room.players.length - 1) {
    // Assign last place rank to the remaining player
    room.players.forEach((p) => {
      if (p.finishRank === undefined) {
        room.finishedCount += 1;
        p.finishRank = room.finishedCount;
      }
    });

    endGame(roomId);
    return;
  }

  
  if (dice === 6) {
    player.sixesRolled += 1;
    room.diceValue = null;
    room.diceRolled = false;
    broadcastState(roomId);
    io.to(roomId).emit("extra:turn", { playerColor: player.color });
    if (room.turnTimer) clearTimeout(room.turnTimer);
    startTurnTimer(roomId);
  } else {
    broadcastState(roomId);
    nextTurn(roomId);
  }

  //handle their turn automatically
  scheduleAITurn(roomId);
}


function scheduleAITurn(roomId: string): void {
  const room = rooms.get(roomId);
  if (!room || room.status !== "playing") return;

  const player = room.players[room.currentTurn];
  if (!player.isAI) return;

  setTimeout(() => {
    const r = rooms.get(roomId);
    if (!r || r.status !== "playing") return;
    if (!player.isAI) return;
    const dice = rollDice();
    r.diceValue = dice;
    r.diceRolled = true;

    io.to(roomId).emit("dice:result", { dice, playerColor: player.color });

    const tokenId = aiPickToken(player, dice);
    if (tokenId !== -1) {
      handleTokenMove(roomId, r.currentTurn, tokenId);
    } else {
      nextTurn(roomId);
    }
  }, 1500);
}


async function endGame(roomId: string): Promise<void> {
  const room = rooms.get(roomId);
  if (!room) return;

  if (room.turnTimer) clearTimeout(room.turnTimer);
  room.status = "finished";

  const totalPlayers = room.players.length;

  // Build final standings with coins
  const standings = room.players.map((p) => ({
    username: p.username,
    color: p.color,
    rank: p.finishRank ?? totalPlayers,
    coinsEarned: getCoinsForRank(totalPlayers, p.finishRank ?? totalPlayers),
  }));

 
  room.gameLog.push({
    time: nowTime(),
    color: "system",
    text: `=== GAME OVER after ${room.turnNumber} turns ===`,
    type: "system",
  });
  standings
    .sort((a, b) => a.rank - b.rank)
    .forEach((s) => {
      room.gameLog.push({
        time: nowTime(),
        color: "system",
        text: `  #${s.rank} ${s.username} (${s.color}) +${s.coinsEarned} coins`,
        type: "system",
      });
    });

  io.to(roomId).emit("game:over", { standings });

  // Persist to MongoDB
  try {
    const gamePlayers = room.players.map((p) => ({
      user_id: p.userId !== "guest" ? new mongoose.Types.ObjectId(p.userId) : undefined,
      username: p.username,
      color: p.color,
      rank: p.finishRank ?? totalPlayers,
      coins_earned: getCoinsForRank(totalPlayers, p.finishRank ?? totalPlayers),
    }));

    await Game.create({
      total_players: totalPlayers,
      players: gamePlayers,
      status: "finished",
      started_at: room.startedAt ?? new Date(),
      finished_at: new Date(),
    });

   
    for (const p of standings) {
      const inc: Record<string, number> = { total_played: 1 };
      if (p.coinsEarned > 0) inc.coins = p.coinsEarned;
      if (p.rank === 1) inc.total_wins = 1;
      await User.findOneAndUpdate({ username: p.username }, { $inc: inc });
    }
  } catch (err) {
    console.error("Error saving game results:", err);
  }
}



io.on("connection", (socket: Socket) => {
  console.log("Connected:", socket.id);

  
  socket.on("room:join", (data: { roomId?: string; username: string; userId: string }) => {
    let roomId = data.roomId?.trim();

    // Create a new room if no roomId given or the room doesn't exist
    if (!roomId || !rooms.has(roomId)) {
      roomId = generateRoomId();
      rooms.set(roomId, {
        gameId: roomId,
        players: [],
        currentTurn: 0,
        diceValue: null,
        diceRolled: false,
        turnTimer: null,
        finishedCount: 0,
        status: "waiting",
        chatMessages: [],
        gameLog: [],
        turnNumber: 0,
      });
    }

    const room = rooms.get(roomId)!;

    
    const existingPlayer = room.players.find((p) => p.userId === data.userId);
    if (existingPlayer) {
      // If the player intentionally clicked "Leave Game" they may not rejoin.
      if (existingPlayer.leftPermanently) {
        socket.emit("error", { message: "Game already in progress" });
        return;
      }

      socket.join(roomId);
      socketToRoom.set(socket.id, { roomId, color: existingPlayer.color });

      if (room.status === "playing") {
        
        const wasAI = existingPlayer.isAI;
        existingPlayer.isAI = false;

        
        socket.emit("room:joined", {
          roomId,
          color: existingPlayer.color,
          playerCount: room.players.length,
        });

        
        socket.emit("game:start", {
          gameId: roomId,
          players: room.players.map((p) => ({ username: p.username, color: p.color })),
        });

        // Send current board state
        socket.emit("game:state", sanitizeRoom(room));

        
        if (wasAI) {
          const reconnectMsg = `${existingPlayer.username} reconnected`;
          room.chatMessages.push({ sender: "System", color: "system", text: reconnectMsg, time: nowTime() });
          io.to(roomId).emit("chat:message", room.chatMessages[room.chatMessages.length - 1]);
          broadcastState(roomId);
          console.log(`${data.username} reconnected to game ${roomId} as ${existingPlayer.color}`);
        }
      } else {
        // Lobby duplicatejoin suppression
        socket.emit("room:joined", {
          roomId,
          color: existingPlayer.color,
          playerCount: room.players.length,
        });
        io.to(roomId).emit("lobby:update", {
          players: room.players.map((p) => ({ username: p.username, color: p.color })),
          roomId,
        });
        console.log(`${data.username} re-joined lobby ${roomId} as ${existingPlayer.color} (duplicate suppressed)`);
      }
      return;
    }

    
    if (room.status !== "waiting") {
      socket.emit("error", { message: "Game already in progress" });
      return;
    }

    // Max 4 players
    if (room.players.length >= 4) {
      socket.emit("error", { message: "Room is full" });
      return;
    }

    
    const color = COLORS[room.players.length];

    const player: PlayerState = {
      userId: data.userId,
      username: data.username,
      color,
      tokens: freshTokens(),
      isAI: false,
      captures: 0,
      turnsTaken: 0,
      sixesRolled: 0,
    };

    room.players.push(player);
    socket.join(roomId);
    socketToRoom.set(socket.id, { roomId, color });

    
    socket.emit("room:joined", { roomId, color, playerCount: room.players.length });

    
    io.to(roomId).emit("lobby:update", {
      players: room.players.map((p) => ({ username: p.username, color: p.color })),
      roomId,
    });

    console.log(`${data.username} joined room ${roomId} as ${color}`);
  });

 
  socket.on("game:start", (data: { roomId: string }) => {
    const room = rooms.get(data.roomId);
    if (!room) return;
    if (room.players.length < 2) {
      socket.emit("error", { message: "Need at least 2 players to start" });
      return;
    }

    room.status = "playing";
    room.startedAt = new Date();
    room.turnNumber = 0;

    // Opening debug log entry
    const playerList = room.players.map(p => p.username + "(" + p.color + ")").join(", ");
    room.gameLog.push({
      time: nowTime(),
      color: "system",
      text: "=== GAME STARTED === " + room.players.length + " players: " + playerList + " | Timer: " + (TURN_TIMER_MS / 1000) + "s",
      type: "system",
    });
    room.gameLog.push({
      time: nowTime(),
      color: "system",
      text: `-- Turn 0: ${room.players[0].username} (${room.players[0].color}) to roll first`,
      type: "system",
    });

    // Tell all clients to navigate to the game page
    io.to(data.roomId).emit("game:start", {
      gameId: data.roomId,
      players: room.players.map((p) => ({ username: p.username, color: p.color })),
    });

    broadcastState(data.roomId);
    startTurnTimer(data.roomId);
    console.log(`Game started in room ${data.roomId} with ${room.players.length} players (timer: ${TURN_TIMER_MS}ms)`);
  });

  
  socket.on("game:sync", (data: { roomId: string }) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "playing") return;
    socket.emit("game:state", sanitizeRoom(room));
  });

  
  socket.on("dice:roll", (data: { roomId: string; color: Color }) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "playing") return;

    const playerIdx = room.players.findIndex((p) => p.color === data.color);
    if (playerIdx !== room.currentTurn) return; // not your turn
    if (room.diceRolled) return; // already rolled this turn

    // Clear the auto-roll timer since the player rolled in time
    if (room.turnTimer) clearTimeout(room.turnTimer);

    const dice = rollDice();
    room.diceValue = dice;
    room.diceRolled = true;

    room.gameLog.push({
      time: nowTime(),
      color: data.color,
      text: `T${room.turnNumber} ${room.players[playerIdx].username} rolled ${dice}${dice === 6 ? " (6 = extra turn after move)" : ""}`,
      type: "roll",
    });

    io.to(data.roomId).emit("dice:result", { dice, playerColor: data.color });

    
    const valid = getValidMoves(room.players[playerIdx], dice);
    if (valid.length === 0) {
      room.gameLog.push({
        time: nowTime(),
        color: data.color,
        text: `T${room.turnNumber} ${room.players[playerIdx].username} no valid moves (need 6 to exit Home) - turn passes`,
        type: "system",
      });
      broadcastState(data.roomId);
      setTimeout(() => nextTurn(data.roomId), 500);
    } else {
      broadcastState(data.roomId);
      
      startTurnTimer(data.roomId);
    }
  });

  
  socket.on("token:move", (data: { roomId: string; color: Color; tokenId: number }) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "playing") return;
    if (!room.diceRolled || room.diceValue === null) return;

    const playerIdx = room.players.findIndex((p) => p.color === data.color);
    if (playerIdx !== room.currentTurn) return; // not your turn

    if (room.turnTimer) clearTimeout(room.turnTimer);

    handleTokenMove(data.roomId, playerIdx, data.tokenId);
  });

  
  socket.on("chat:send", (data: { roomId: string; sender: string; color: Color; text: string }) => {
    const room = rooms.get(data.roomId);
    if (!room) return;

    const msg = {
      sender: data.sender,
      color: data.color,
      text: data.text,
      time: nowTime(),
    };

    room.chatMessages.push(msg);
    io.to(data.roomId).emit("chat:message", msg);
  });

  
  socket.on("room:leave", (data: { roomId: string; color: Color }) => {
    handleLeave(socket, data.roomId, data.color, true);
  });

  
  socket.on("disconnect", () => {
    const info = socketToRoom.get(socket.id);
    if (info) {
      handleLeave(socket, info.roomId, info.color, false);
      socketToRoom.delete(socket.id);
    }
    console.log("Disconnected:", socket.id);
  });
});


function handleLeave(socket: Socket, roomId: string, color: Color, permanent: boolean): void {
  const room = rooms.get(roomId);
  if (!room) return;

  const player = room.players.find((p) => p.color === color);
  if (!player) return;

  if (room.status === "playing") {
    // Turn control over to AI for the rest of the game
    player.isAI = true;
    if (permanent) {
      player.leftPermanently = true;
    }
    const leaveType = permanent ? "left the game" : "disconnected";
    const msg = `${player.username} ${leaveType} -- AI is now controlling their tokens`;
    room.chatMessages.push({ sender: "System", color: "system", text: msg, time: nowTime() });
    io.to(roomId).emit("chat:message", room.chatMessages[room.chatMessages.length - 1]);
    broadcastState(roomId);

    
    if (room.players[room.currentTurn].color === color) {
      scheduleAITurn(roomId);
    }
  } else {
    
    room.players = room.players.filter((p) => p.color !== color);
    const lobbyPlayers = room.players.map((p) => ({ username: p.username, color: p.color }));
    io.to(roomId).emit("lobby:update", { players: lobbyPlayers, roomId });
  }

  socket.leave(roomId);
}

// start the server
const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
