#!/usr/bin/env node
/**
 * lorem MCP server. One tool: `generate`.
 *
 * Generate lorem ipsum filler text by `paragraphs`, `sentences`, or `words`.
 * Deterministic when a `seed` is provided. No deps.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.0';

// Classic lorem ipsum vocabulary.
const WORDS = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod ' +
  'tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam ' +
  'quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
  'consequat duis aute irure in reprehenderit voluptate velit esse cillum ' +
  'fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt ' +
  'culpa qui officia deserunt mollit anim id est laborum'
).split(/\s+/);

/** xorshift32 PRNG for deterministic output. */
function makeRng(seed: number) {
  let s = (seed | 0) || 0xdeadbeef;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

export type Unit = 'paragraphs' | 'sentences' | 'words';

export interface GenerateOpts {
  unit: Unit;
  count: number;
  seed?: number;
  /** Start with the canonical "Lorem ipsum dolor sit amet..." (default true). */
  start_with_lorem?: boolean;
}

const SEED_DEFAULT = 0xc0ffee;

function pickWord(rng: () => number): string {
  return WORDS[Math.floor(rng() * WORDS.length)];
}

function genSentence(rng: () => number, startWithLorem: boolean): string {
  const len = 6 + Math.floor(rng() * 10); // 6-15 words
  const words: string[] = [];
  for (let i = 0; i < len; i++) words.push(pickWord(rng));
  if (startWithLorem) {
    words[0] = 'Lorem';
    if (words.length > 1) words[1] = 'ipsum';
    if (words.length > 2) words[2] = 'dolor';
  } else {
    words[0] = words[0][0].toUpperCase() + words[0].slice(1);
  }
  return words.join(' ') + '.';
}

function genParagraph(rng: () => number, startWithLorem: boolean): string {
  const n = 3 + Math.floor(rng() * 5); // 3-7 sentences
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(genSentence(rng, i === 0 && startWithLorem));
  }
  return out.join(' ');
}

export function generate(opts: GenerateOpts): string {
  if (!Number.isInteger(opts.count) || opts.count < 1 || opts.count > 500) {
    throw new Error('count must be an integer in [1, 500]');
  }
  const rng = makeRng(opts.seed ?? SEED_DEFAULT);
  const startWithLorem = opts.start_with_lorem ?? true;
  switch (opts.unit) {
    case 'words': {
      const out: string[] = [];
      for (let i = 0; i < opts.count; i++) out.push(pickWord(rng));
      if (startWithLorem) {
        out[0] = 'Lorem';
        if (out.length > 1) out[1] = 'ipsum';
        if (out.length > 2) out[2] = 'dolor';
      }
      out[0] = out[0][0].toUpperCase() + out[0].slice(1);
      return out.join(' ');
    }
    case 'sentences': {
      const out: string[] = [];
      for (let i = 0; i < opts.count; i++) {
        out.push(genSentence(rng, i === 0 && startWithLorem));
      }
      return out.join(' ');
    }
    case 'paragraphs': {
      const out: string[] = [];
      for (let i = 0; i < opts.count; i++) {
        out.push(genParagraph(rng, i === 0 && startWithLorem));
      }
      return out.join('\n\n');
    }
  }
  throw new Error('unknown unit: ' + opts.unit);
}

const server = new Server({ name: 'lorem', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'generate',
    description:
      'Generate lorem ipsum filler text. Unit: paragraphs | sentences | words. Optional seed for deterministic output.',
    inputSchema: {
      type: 'object',
      properties: {
        unit: { type: 'string', enum: ['paragraphs', 'sentences', 'words'] },
        count: { type: 'integer', minimum: 1, maximum: 500 },
        seed: { type: 'integer', description: 'Optional seed for deterministic output.' },
        start_with_lorem: { type: 'boolean', default: true, description: 'Start with "Lorem ipsum dolor..."' },
      },
      required: ['unit', 'count'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name !== 'generate') return errorResult('unknown tool: ' + name);
    const a = args as unknown as GenerateOpts;
    return textResult(generate(a));
  } catch (err) {
    return errorResult('lorem failed: ' + (err as Error).message);
  }
});

function textResult(text: string) {
  return { content: [{ type: 'text', text }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`lorem MCP server v${VERSION} ready on stdio\n`);
}
