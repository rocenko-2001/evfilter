export interface BlockRange {
  from: number;
  to: number;
}

export type Topic = string | string[] | null;

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  address?: string;
  topics?: Topic[];
}

const DECIMAL = /^[0-9]+$/;
const HEX_QUANTITY = /^0x[0-9a-fA-F]+$/;
const HEX_TOPIC = /^0x[0-9a-fA-F]{1,64}$/;
const HEX_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

export function parseBlockNumber(value: string): number {
  const text = value.trim();
  if (text.length === 0) {
    throw new Error("block number is empty");
  }
  const parsed = DECIMAL.test(text) || HEX_QUANTITY.test(text)
    ? Number.parseInt(text, text.startsWith("0x") ? 16 : 10)
    : Number.NaN;
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`invalid block number: ${value}`);
  }
  return parsed;
}

export function toQuantity(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`invalid block quantity: ${value}`);
  }
  return `0x${value.toString(16)}`;
}

export function parseRange(value: string): BlockRange {
  const parts = value.split("-");
  if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
    throw new Error(`invalid block range: ${value}`);
  }
  const from = parseBlockNumber(parts[0]);
  const to = parseBlockNumber(parts[1]);
  if (from > to) {
    throw new Error(`range start exceeds end: ${value}`);
  }
  return { from, to };
}

export function parseTopicList(values: string[]): string[] {
  return values.map((value) => {
    if (!HEX_TOPIC.test(value)) {
      throw new Error(`invalid topic: ${value}`);
    }
    return value.toLowerCase();
  });
}

export function parseAddress(value: string | undefined): string | undefined {
  if (value === undefined || value === "") {
    return undefined;
  }
  if (!HEX_ADDRESS.test(value)) {
    throw new Error(`invalid address: ${value}`);
  }
  return value.toLowerCase();
}

export function chunkRange(range: BlockRange, size: number): BlockRange[] {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new Error(`chunk size must be a positive integer: ${size}`);
  }
  const chunks: BlockRange[] = [];
  for (let start = range.from; start <= range.to; start += size) {
    const end = Math.min(start + size - 1, range.to);
    chunks.push({ from: start, to: end });
  }
  return chunks;
}
