

import { Router } from "express";
import { getHistory, getLeaderboard } from "../controllers/gameController.js";

const router = Router();

router.get("/history/:userId", getHistory);
router.get("/leaderboard", getLeaderboard);

export default router;
