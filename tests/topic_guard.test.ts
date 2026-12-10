import test from "node:test";
import assert from "node:assert/strict";
import { parseTopicList } from "../src/filter.ts";

test("rejects topics without hex payload", () => {
  assert.throws(() => parseTopicList(["0x"]));
  assert.throws(() => parseTopicList(["0xzz"]));
});

test("normalizes topic case", () => {
  assert.deepEqual(parseTopicList(["0xDD"]), ["0xdd"]);
});
