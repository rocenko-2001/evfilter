# evfilter

Build eth_getLogs filter chunks from a block window and event topics.
JSONL is the default output; `--format csv` writes a flat range summary.

```sh
npm run evfilter -- 18000000-18001000 --topic 0xdd --chunk 500
```

```json
{"fromBlock":"0x112a880","toBlock":"0x112aa73","topics":["0xdd"]}
{"fromBlock":"0x112aa74","toBlock":"0x112ac67","topics":["0xdd"]}
{"fromBlock":"0x112ac68","toBlock":"0x112ac68","topics":["0xdd"]}
```

Options: `--topic` repeatable, `--address`, `--chunk`, `--max-chunks`, `--format jsonl|csv`.

Tests: `npm test`
