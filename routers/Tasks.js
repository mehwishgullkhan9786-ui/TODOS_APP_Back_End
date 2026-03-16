import express from "express";
import Task from "../modules/Task.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();


router.get("/", authMiddleware, async (req, res) => {
  const tasks = await Task.find({ user: req.user.id });
  res.json(tasks);
});


router.post("/", authMiddleware, async (req, res) => {
  const { text, category } = req.body;
  console.log("V4-SERVER-RECEIVE:", { text, category });
  const task = new Task({ text, category, user: req.user.id });
  await task.save();
  res.status(201).json(task);
});


router.put("/:id", authMiddleware, async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
  if (!task) return res.status(404).json({ message: "Task not found" });
  task.text = req.body.text ?? task.text;
  task.category = req.body.category ?? task.category;
  if (req.body.completed !== undefined) task.completed = req.body.completed;
  await task.save();
  res.json(task);
});


router.delete("/:id", authMiddleware, async (req, res) => {
    console.log("delete request",req.params.id);
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  console.log("task deleted",task);

  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ message: "Task deleted" });
});

export default router;