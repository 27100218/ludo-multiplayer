# Ludo: Real-Time Multiplayer Game (MERN and Socket.IO)

A full stack, real time multiplayer Ludo game. Players sign up, join a lobby, and play live games with synchronised dice rolls, turn order, and in game chat, all kept in sync across every player's browser over WebSockets. It is built as two apps that talk to each other: a **React and Vite** client and an **Express and MongoDB** server connected through **Socket.IO**.

> Advanced Programming course project · Spring 2026

## Features

- Real time multiplayer gameplay over Socket.IO, so dice rolls and moves update instantly for everyone in the room
- User accounts with sign up, login, and editable profiles (JWT based auth)
- Game lobbies so players can create and join matches
- In game chat between players
- Leaderboard and match history backed by MongoDB
- Full game board, dice panel, and player cards rendered on the client

## Tech stack

**Client:** React 18 · TypeScript · Vite · React Router · Socket.IO client
**Server:** Node.js · Express · TypeScript · MongoDB · Mongoose · Socket.IO · JWT

## Project structure

```
ludo-multiplayer/
├── client/                  # React + Vite front end
│   └── src/
│       ├── pages/           # Landing, Login, Signup, Home, Lobby, Game,
│       │                    # Leaderboard, History, UpdateProfile
│       ├── components/      # LudoBoard, DicePanel, PlayerCard, ChatBox, Navbar
│       ├── context/         # AuthContext
│       └── socket.ts        # Socket.IO client setup
└── server/                  # Express API + Socket.IO + MongoDB
    ├── controllers/         # authController, gameController
    ├── models/              # User, Game (Mongoose schemas)
    ├── routes/              # authRoutes, gameRoutes
    └── utils/
```

## Getting started

You need two terminals, one for the server and one for the client.

**1. Server**
```bash
cd server
npm install
cp config.env.example config.env   # then fill in your MongoDB URI
npm start
```

**2. Client**
```bash
cd client
npm install
npm run dev
```

The client runs on Vite's dev server (http://localhost:5173 by default) and connects to the server on whatever `PORT` you set in `config.env`.

## Environment variables

The server reads a `config.env` file. Copy the example and fill in your own values:

```
PORT=8000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/ludo
NODE_ENV=development
```

`config.env` is git ignored, so your real database credentials never get committed. Only `config.env.example` (a safe placeholder) is tracked.

## Author

[Muhammad Yahya Rahim](https://github.com/27100218)
