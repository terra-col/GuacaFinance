import { test } from "node:test";
import assert from "node:assert/strict";
import { deadline } from "./deadline.ts";

test("deadline: aborts on time even with nothing else holding it", async () => {
  const { signal } = deadline(30);
  // What made AbortSignal.timeout inside AbortSignal.any miss its time: a collection in between.
  (globalThis as { gc?: () => void }).gc?.();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(signal.aborted, true);
  assert.equal((signal.reason as DOMException).name, "TimeoutError");
});

test("deadline: follows its parent, and done() stops the clock", async () => {
  const parent = new AbortController();
  const child = deadline(10_000, parent.signal);
  parent.abort();
  assert.equal(child.signal.aborted, true);
  const already = deadline(10_000, parent.signal);
  assert.equal(already.signal.aborted, true);
  const stopped = deadline(20);
  stopped.done();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(stopped.signal.aborted, false);
});
