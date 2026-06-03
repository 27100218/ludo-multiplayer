

import { Router } from "express";
import { signup, login, updateProfile, getUser } from "../controllers/authController.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.put("/profile", updateProfile);
router.get("/user/:userId", getUser);

export default router;
