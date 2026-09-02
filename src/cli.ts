import { pathToFileURL } from "node:url";
import { buildFilters, formatFilters, parseRange } from "./filter.ts";

export interface CliOptions {
  rangeText: string;
  topics: string[];
  address?: string;
  chunkSize: number;
  maxChunks: number;
  format: "jsonl" | "csv";
  help: boolean;
}

export interface WritableLike {
  write(chunk: string): void;
}

const USAGE = `Usage: evfilter <from>-<to> [options]

Options:
  --topic <hex>       Event topic; repeat for OR matching
  --address <hex>     Contract address (40 hex bytes)
  --chunk <blocks>    Blocks per filter (default 1000)
  --max-chunks <n>    Safety limit (default 500)
  --format <fmt>      jsonl or csv (default jsonl)
  -h, --help          Show this message
`;

function nextValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`${flag} requires a value`);
  }
  return value;
}

function positiveInteger(value: string, flag: string): number {
  if (!/^[0-9]+$/.test(value)) {
    throw new Error(`${flag} expects a positive integer`);
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(`${flag} expects a positive integer`);
  }
  return parsed;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    rangeText: "",
    topics: [],
    chunkSize: 1000,
    maxChunks: 500,
    format: "jsonl",
    help: false,
  };
  let hasRange = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
      continue;
    }
    if (arg === "--topic") {
      options.topics.push(nextValue(argv, index, arg));
      index += 1;
      continue;
    }
    if (arg === "--address") {
      options.address = nextValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--chunk") {
      options.chunkSize = positiveInteger(nextValue(argv, index, arg), arg);
      index += 1;
      continue;
    }
    if (arg === "--max-chunks") {
      options.maxChunks = positiveInteger(nextValue(argv, index, arg), arg);
      index += 1;
      continue;
    }
    if (arg === "--format") {
      const value = nextValue(argv, index, arg);
      if (value !== "jsonl" && value !== "csv") {
        throw new Error("--format expects jsonl or csv");
      }
      options.format = value;
      index += 1;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    }
    if (hasRange) {
      throw new Error(`unexpected argument: ${arg}`);
    }
    options.rangeText = arg;
    hasRange = true;
  }
  if (!options.help && !hasRange) {
    throw new Error("block range is required");
  }
  return options;
}

export function run(
  argv: string[],
  stdout: WritableLike = process.stdout,
  stderr: WritableLike = process.stderr,
): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      stdout.write(USAGE);
      return 0;
    }
    const range = parseRange(options.rangeText);
    const filters = buildFilters(range, {
      chunkSize: options.chunkSize,
      maxChunks: options.maxChunks,
      address: options.address,
      topics: options.topics,
    });
    stdout.write(formatFilters(filters, options.format));
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`evfilter: ${message}`);
    stderr.write(String.fromCharCode(10));
    return 2;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = run(process.argv.slice(2));
}
