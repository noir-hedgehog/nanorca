import { SERVER_AGENTS } from '../agent-launch/catalog/server-agents'
// The agents a bot can run on; its own module so the record and share schemas both read it.
import type { NativeChatAgent } from '../agent-launch/permissions/agent-chat-permission-support'

/** Native-chat agents a bot cannot run on yet; each waits on a live check of its preamble delivery. */
export const BOT_HELD_BACK_AGENTS = [] as const

/** Bots run in a native chat; every native-chat agent but the held-back ones. */
export const BOT_AGENTS =
  process.env.ORCA_SLIM_SERVER === '1'
    ? SERVER_AGENTS
    : ([
        'claude',
        'codex',
        'antigravity',
        'grok',
        'opencode',
        'omp',
        'pi',
        'cursor',
        'hermes',
        'copilot',
        'opencode2',
        'kimi',
        'kiro',
        'aug',
        'goose',
        'kilo',
        'mimo-code',
        'gemini',
        'droid',
        'qwen-code',
        'cline',
        'devin',
        'codebuddy',
        'dsh',
        'qoder-cn'
      ] as const satisfies readonly Exclude<
        NativeChatAgent,
        (typeof BOT_HELD_BACK_AGENTS)[number]
      >[])
