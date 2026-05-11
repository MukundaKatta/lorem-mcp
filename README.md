# lorem-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/lorem-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/lorem-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

MCP server: generate lorem ipsum filler text. No dependencies. Deterministic
output when given a `seed`.

## Tool

### `generate`

```json
{ "unit": "paragraphs", "count": 3, "seed": 42 }
```

→ three paragraphs of classic Lorem ipsum.

| Field              | Notes                                                             |
|--------------------|-------------------------------------------------------------------|
| `unit`             | `paragraphs`, `sentences`, or `words`                             |
| `count`            | 1-500                                                             |
| `seed`             | Integer. Same seed → same output                                  |
| `start_with_lorem` | Default true. First few words are "Lorem ipsum dolor"             |

## Configure

```json
{ "mcpServers": { "lorem": { "command": "npx", "args": ["-y", "@mukundakatta/lorem-mcp"] } } }
```

## License

MIT.
