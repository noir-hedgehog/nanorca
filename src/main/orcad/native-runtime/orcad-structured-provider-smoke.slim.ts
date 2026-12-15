import { deepStrictEqual, strictEqual } from 'node:assert'
import { STRUCTURED_AGENT_RUNTIME_REGISTRATIONS } from '../../runtime/agent-session/installation/structured-agent-runtime-registrations'
import { ACP_LAUNCH_SPECS } from '../../acp/launch/acp-launch-registry'
import { MANAGED_AGENT_HOOK_TARGETS } from '../../../shared/agent-hook-listener/configuration/managed-agent-hook-targets'
import { BOT_AGENTS } from '../../../shared/bots/bot-agents'
import { TUI_AGENT_CONFIG } from '../../../shared/agent-launch/catalog/tui-agent-config'
import { NATIVE_CHAT_AGENTS } from '../../../shared/agent-launch/permissions/agent-chat-permission-support'

export async function smokeLoadOrcadStructuredProviders(): Promise<void> {
  const expected = ['codex', 'cursor', 'dsh']
  deepStrictEqual(
    STRUCTURED_AGENT_RUNTIME_REGISTRATIONS.map((r) => r.definition.agent),
    expected
  )
  deepStrictEqual(
    ACP_LAUNCH_SPECS.map((s) => s.agent),
    ['cursor', 'dsh']
  )
  strictEqual(ACP_LAUNCH_SPECS[1].command, 'dsh')
  deepStrictEqual(
    MANAGED_AGENT_HOOK_TARGETS.map((t) => t.agent),
    expected
  )
  deepStrictEqual(BOT_AGENTS, expected)
  deepStrictEqual(NATIVE_CHAT_AGENTS, expected)
  deepStrictEqual(Object.keys(TUI_AGENT_CONFIG).sort(), expected)
}
