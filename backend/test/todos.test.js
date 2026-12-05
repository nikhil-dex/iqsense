import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/app.js";

test("todo CRUD and input validation", async () => {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/todos`;
  const send = (method, path = "", body) => fetch(url + path, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  try {
    assert.deepEqual(await (await send("GET")).json(), []);
    assert.equal((await send("POST", "", { title: " " })).status, 400);
    const created = await send("POST", "", { title: "Practice CI" });
    assert.equal(created.status, 201);
    const todo = await created.json();
    assert.equal(todo.completed, false);
    const path = "/" + todo.id;
    assert.equal((await send("PATCH", path, { completed: "yes" })).status, 400);
    const updated = await send("PATCH", path, { title: "Practice CD", completed: true });
    assert.deepEqual(await updated.json(), { ...todo, title: "Practice CD", completed: true });
    assert.equal((await send("DELETE", path)).status, 204);
    assert.deepEqual(await (await send("GET")).json(), []);
    assert.equal((await send("DELETE", path)).status, 404);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
