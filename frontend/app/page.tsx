"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Todo = { id: string; title: string; completed: boolean };

function apiUrl() {
  return (process.env.NEXT_PUBLIC_API_URL || `${window.location.protocol}//${window.location.hostname}:4000`).replace(/\/$/, "") + "/api/todos";
}

async function request(path = "", method = "GET", body?: object) {
  const response = await fetch(apiUrl() + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error("Request failed. Check the backend and try again.");
  return response.status === 204 ? null : response.json();
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    request().then((data) => { if (active) setTodos(data); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function change(path: string, method: string, body?: object) {
    setBusy(true);
    setError("");
    try {
      await request(path, method, body);
      setTodos(await request());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    if (await change(editing ? "/" + editing : "", editing ? "PATCH" : "POST", { title })) {
      setTitle("");
      setEditing(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-16">
      <h1 className="text-3xl font-bold">IQSense Todo List</h1>
      <p className="mt-2 text-zinc-500">{todos.filter((todo) => todo.completed).length} of {todos.length} completed</p>
      <form onSubmit={submit} className="mt-6 flex flex-wrap gap-2">
        <input aria-label="Task title" className="min-w-0 flex-1 rounded border p-3" placeholder="Enter a task" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required disabled={busy} />
        <button className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50" disabled={busy || !title.trim()}>{editing ? "Save" : "Add"}</button>
        {editing && <button type="button" disabled={busy} onClick={() => { setEditing(null); setTitle(""); }}>Cancel</button>}
      </form>
      {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
      {busy && <p role="status" className="mt-4">Loading...</p>}
      {!busy && !error && todos.length === 0 && <p className="mt-6 text-zinc-500">No tasks yet. Add one above.</p>}
      <ul className="mt-6 space-y-2">
        {todos.map((todo) => (
          <li key={todo.id} className="flex flex-wrap items-center gap-3 rounded border p-3">
            <input type="checkbox" aria-label={`Complete ${todo.title}`} checked={todo.completed} disabled={busy} onChange={() => void change("/" + todo.id, "PATCH", { completed: !todo.completed })} />
            <span className={`min-w-0 flex-1 break-words ${todo.completed ? "line-through opacity-60" : ""}`}>{todo.title}</span>
            <button type="button" disabled={busy} className="underline" onClick={() => { setEditing(todo.id); setTitle(todo.title); }}>Edit</button>
            <button type="button" disabled={busy} className="text-red-600" onClick={async () => { if (await change("/" + todo.id, "DELETE") && editing === todo.id) { setEditing(null); setTitle(""); } }}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
