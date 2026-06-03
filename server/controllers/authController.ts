


import { Request, Response } from "express";
import { User } from "../models/User.js";


export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password, dob } = req.body;

   
    if (!username || !password || !dob) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    // Check if username is already taken
    const existing = await User.findOne({ username });
    if (existing) {
      res.status(400).json({ message: "Username already taken" });
      return;
    }

    
    const user = await User.create({ username, password, dob });

    
    res.status(201).json({
      message: "Account created",
      token: user._id.toString(),
      username: user.username,
      coins: user.coins,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during signup" });
  }
};


export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ message: "Username and password required" });
      return;
    }

  
    const user = await User.findOne({ username, password });
    if (!user) {
      res.status(401).json({ message: "Invalid username or password" });
      return;
    }

    res.status(200).json({
      message: "Login successful",
      token: user._id.toString(),
      username: user.username,
      coins: user.coins,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error during login" });
  }
};


export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, currentPassword, username, newPassword, dob } = req.body;

    if (!username) {
      res.status(400).json({ message: "Username is required" });
      return;
    }

    // If a current password was supplied, verify it before allowing changes
    if (currentPassword) {
      const existing = await User.findById(userId);
      if (!existing) {
        res.status(404).json({ message: "User not found" });
        return;
      }
      if (existing.password !== currentPassword) {
        res.status(401).json({ message: "Current password is incorrect" });
        return;
      }
    }

    
    const updateData: Record<string, string> = { username };
    if (newPassword) updateData.password = newPassword;
    if (dob) updateData.dob = dob;

    const updated = await User.findByIdAndUpdate(userId, updateData, { new: true });

    if (!updated) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.status(200).json({
      message: "Profile updated",
      username: updated.username,
      coins: updated.coins,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error updating profile" });
  }
};

export const getUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.params.userId).select("-password");
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
