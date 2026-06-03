
import mongoose from "mongoose";

// Define the shape of a User document
const userSchema = new mongoose.Schema({
  username:     { type: String, required: true, unique: true },
  password:     { type: String, required: true },
  dob:          { type: Date,   required: true },
  coins:        { type: Number, default: 100 },   // every new account starts with 100
  total_played: { type: Number, default: 0 },
  total_wins:   { type: Number, default: 0 },     // games finished in 1st place
});

// Export the model so other files can use it with User.find(), User.create(), etc.
export const User = mongoose.model("User", userSchema);
