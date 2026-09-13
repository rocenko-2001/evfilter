import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFilters,
  chunkRange,
  filtersToCsv,
  parseBlockNumber,
  parseRange,
  serializeJsonl,
} from "../src/filter.ts";
import { parseArgs, run } from "../src/cli.ts";

test("parse decimal and hex block numbers", () => {
  assert.equal(parseBlockNumber("18000000"), 18000000);
  assert.equal(parseBlockNumber("0x10"), 16);
  assert.throws(() => parseBlockNumber("-1"));
  assert.throws(() => parseBlockNumber("0xzz"));
});

test("parse block range and reject inverted windows", () => {
  assert.deepEqual(parseRange("10-12"), { from: 10, to: 12 });
  assert.deepEqual(parseRange("0x10-0x12"), { from: 16, to: 18 });
  assert.throws(() => parseRange("12-10"));
  assert.throws(() => parseRange("12"));
});

test("chunk ranges include partial tail", () => {
  assert.deepEqual(chunkRange({ from: 100, to: 106 }, 3), [
    { from: 100, to: 102 },
    { from: 103, to: 105 },
    { from: 106, to: 106 },
  ]);
  assert.throws(() => chunkRange({ from: 1, to: 2 }, 0));
});

test("build filters for jsonl output", () => {
  const filters = buildFilters(
    { from: 18000000, to: 18001000 },
    { chunkSize: 500, topics: ["0xDD"] },
  );
  assert.equal(filters.length, 3);
  assert.deepEqual(filters[0], {
    fromBlock: "0x112a880",
    toBlock: "0x112aa73",
    topics: ["0xdd"],
  });
  assert.equal(filters[2].toBlock, "0x112ac68");
});

test("max chunks guard stops oversized jobs", () => {
  assert.throws(() => buildFilters({ from: 1, to: 10 }, { chunkSize: 2, maxChunks: 3 }));
});

test("serialize jsonl and csv", () => {
  const filters = [
    { fromBlock: "0x1", toBlock: "0x2", address: "0xabc", topics: ["0xdd"] },
  ];
  assert.match(serializeJsonl(filters), /"fromBlock":"0x1"/);
  assert.match(filtersToCsv(filters), /^from_block,to_block,address,topic_count/);
});

test("cli parses repeatable topics and formats", () => {
  const options = parseArgs([
    "18000000-18001000",
    "--topic",
    "0xaa",
    "--topic",
    "0xbb",
    "--format",
    "csv",
    "--chunk",
    "250",
  ]);
  assert.equal(options.rangeText, "18000000-18001000");
  assert.deepEqual(options.topics, ["0xaa", "0xbb"]);
  assert.equal(options.format, "csv");
  assert.equal(options.chunkSize, 250);
});

test("cli run writes jsonl", () => {
  const out: string[] = [];
  const err: string[] = [];
  const code = run(
    ["10-11"],
    { write: (chunk) => { out.push(chunk); } },
    { write: (chunk) => { err.push(chunk); } },
  );
  assert.equal(code, 0);
  assert.equal(err.length, 0);
  assert.match(out.join(""), /"fromBlock":"0xa"/);
});

test("cli run returns two on invalid range", () => {
  const out: string[] = [];
  const err: string[] = [];
  const code = run(
    ["12-10"],
    { write: (chunk) => { out.push(chunk); } },
    { write: (chunk) => { err.push(chunk); } },
  );
  assert.equal(code, 2);
  assert.match(err.join(""), /range start exceeds end/);
});
