import assert from "node:assert/strict";
import { test } from "node:test";
import { createGoRuntimeLoader } from "../games/go/runtime-loader.js";

function harness(readyState = "loading", load = async () => ({ createGoRuntime() {} })) {
  const view = new EventTarget(), tasks = new Map();
  let id = 0, calls = 0;
  Object.assign(view, { document: { readyState },
    setTimeout(fn) { tasks.set(++id, fn); return id; },
    clearTimeout(key) { tasks.delete(key); } });
  const loader = createGoRuntimeLoader({ view, load() { calls++; return load(); } });
  return { view, loader, get calls() { return calls; },
    async flush() { await Promise.resolve(); await Promise.resolve(); },
    async task() { for (const fn of tasks.values()) fn(); tasks.clear(); await this.flush(); } };
}

test("warming and early input wait for a task after load, then share one import", async () => {
  const h = harness();
  const early = h.loader.get();
  await h.flush(); assert.equal(h.calls, 0);
  h.view.dispatchEvent(new Event("load"));
  await h.flush(); assert.equal(h.calls, 0, "never import inside the load handler");
  await h.task();
  assert.equal(h.calls, 1);
  const module = await early;
  assert.equal(await h.loader.get(), module);
  assert.equal(h.calls, 1);
  h.loader.dispose();
});

test("a late entry still warms automatically without waiting for user interaction", async () => {
  const h = harness("complete");
  await h.flush(); assert.equal(h.calls, 0);
  await h.task(); assert.equal(h.calls, 1);
  await h.loader.get(); h.loader.dispose();
});

test("a failed background import is retryable and concurrent actions deduplicate the retry", async () => {
  let attempt = 0;
  const h = harness("complete", async () => {
    if (++attempt === 1) throw new Error("offline");
    return { ready: true };
  });
  await h.task();
  await h.flush(); await h.flush();
  const [a, b] = await Promise.all([h.loader.get(), h.loader.get()]);
  assert.equal(a, b); assert.equal(h.calls, 2);
  h.loader.dispose();
});

test("leaving before the post-load task prevents any warm-up download", async () => {
  for (const state of ["loading", "complete"]) {
    const h = harness(state);
    h.loader.dispose();
    h.view.dispatchEvent(new Event("load"));
    await h.task(); assert.equal(h.calls, 0);
  }
});
