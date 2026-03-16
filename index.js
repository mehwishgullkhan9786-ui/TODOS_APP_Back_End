import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import authRouter from "./routers/Auth.js";
import tasksRouter from "./routers/Tasks.js";
import User from "./modules/User.js";
import RolesUser from "./modules/Rolesuser.js";
import authMiddleware from "./middleware/auth.js";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());


const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

app.use("/uploads", express.static(uploadDir));

mongoose.connect("mongodb://127.0.0.1:27017/taskManager")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

app.use("/auth", authRouter);
app.use("/tasks", tasksRouter);



app.post("/users", authMiddleware, async (req, res) => {
  try {
    const user = new User(req.body);
    const savedUser = await user.save();
    res.json(savedUser);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error creating user" });
  }
});

app.get("/users", authMiddleware, async (req, res) => {
  const users = await User.find();
  res.json(users);
});

app.delete("/users/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    await User.findByIdAndDelete(id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error deleting user" });
  }
});

app.put("/users/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const updatedUser = await User.findByIdAndUpdate(id, req.body, {
      returnDocument: "after",
    });
    res.json(updatedUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/roles", authMiddleware, async (req, res) => {
  try {
    const roles = await RolesUser.find();
    res.json(roles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/roles", authMiddleware, async (req, res) => {
  try {
    const { role, description, status } = req.body;
    const newRole = new RolesUser({ role, description, status });
    await newRole.save();
    res.status(201).json(newRole);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/roles/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const updatedRole = await RolesUser.findByIdAndUpdate(id, req.body, {
      returnDocument: "after",
    });
    res.json(updatedRole);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/roles/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    await RolesUser.findByIdAndDelete(id);
    res.json({ message: "Role deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(5000, () => console.log("Server running on port 5000"));