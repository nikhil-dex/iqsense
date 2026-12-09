import cors from "cors";
import express from "express";
import { randomUUID } from "node:crypto";

export function createApp() {
  const app = express();
  const todos = [];
  app.use(cors());
  app.use(express.json({ limit: "16kb" }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/health", (_req, res) => res.json({ status: "health is ok" }));
  app.get("/api/items", (_req, res) => res.json([
    { id: 1, name: "Item 1" }, { id: 2, name: "Item 2" },
  ]));
  app.get("/api/todos", (_req, res) => res.json(todos));
  app.post("/api/todos", (req, res) => {
    const title = req.body?.title;
    if (typeof title !== "string" || !title.trim() || title.length > 200) {
      return res.status(400).json({ error: "Title must contain 1–200 characters" });
    }
    const todo = { id: randomUUID(), title: title.trim(), completed: false };
    todos.push(todo);
    res.status(201).json(todo);
  });
  app.patch("/api/todos/:id", (req, res) => {
    const todo = todos.find((item) => item.id === req.params.id);
    if (!todo) return res.status(404).json({ error: "Task not found" });
    const { title, completed } = req.body ?? {};
    if ((title === undefined && completed === undefined) ||
        (title !== undefined && (typeof title !== "string" || !title.trim() || title.length > 200)) ||
        (completed !== undefined && typeof completed !== "boolean")) {
      return res.status(400).json({ error: "Invalid task update" });
    }
    if (title !== undefined) todo.title = title.trim();
    if (completed !== undefined) todo.completed = completed;
    res.json(todo);
  });
  app.delete("/api/todos/:id", (req, res) => {
    const index = todos.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Task not found" });
    todos.splice(index, 1);
    res.sendStatus(204);
  });
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: "Invalid request body" });
    }
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  });
  return app;
}
