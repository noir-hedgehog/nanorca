import { memoizeSuccessfulLoad } from '../../shared/concurrency/memoize-successful-load'

// Lazy import confines SDK env mutation to structured Claude.
export const loadClaudeAgentSdk = memoizeSuccessfulLoad(() =>
  process.env.ORCA_SLIM_SERVER === '1'
    ? Promise.reject(new Error('Claude is unavailable in this build'))
    : import('@anthropic-ai/claude-agent-sdk')
)
