import { deepStrictEqual, strictEqual } from 'node:assert'
import { STRUCTURED_AGENT_RUNTIME_REGISTRATIONS } from '../../runtime/agent-session/installation/structured-agent-runtime-registrations'
import { ACP_LAUNCH_SPECS } from '../../acp/launch/acp-launch-registry'
import { MANAGED_AGENT_HOOK_TARGETS } from '../../../shared/agent-hook-listener/configuration/managed-agent-hook-targets'
import { MANAGED_AGENT_HOOK_INSTALLERS } from '../../agent-hooks/installation/managed-agent-hook-registry'
import { REMOTE_MANAGED_HOOK_INSTALLER_AGENTS } from '../../agent-hooks/installation/remote-managed-hook-installers'
import { FORGE_PROVIDERS } from '../../source-control/forge-provider'
import { BOT_AGENTS } from '../../../shared/bots/bot-agents'
import { TUI_AGENT_CONFIG } from '../../../shared/agent-launch/catalog/tui-agent-config'
import { NATIVE_CHAT_AGENTS } from '../../../shared/agent-launch/permissions/agent-chat-permission-support'

export async function smokeLoadOrcadStructuredProviders(): Promise<void> {
  const expected = ['codex', 'cursor', 'dsh', 'antigravity']
  deepStrictEqual(
    STRUCTURED_AGENT_RUNTIME_REGISTRATIONS.map((r) => r.definition.agent),
    expected
  )
  deepStrictEqual(
    ACP_LAUNCH_SPECS.map((s) => s.agent),
    ['cursor', 'dsh', 'antigravity']
  )
  strictEqual(ACP_LAUNCH_SPECS[1].command, 'dsh')
  strictEqual(ACP_LAUNCH_SPECS[2].command, 'agy')
  deepStrictEqual(
    MANAGED_AGENT_HOOK_TARGETS.map((t) => t.agent),
    expected
  )
  deepStrictEqual(
    MANAGED_AGENT_HOOK_INSTALLERS.map(([agent]) => agent),
    expected
  )
  deepStrictEqual(REMOTE_MANAGED_HOOK_INSTALLER_AGENTS, expected)
  deepStrictEqual(
    FORGE_PROVIDERS.map((provider) => provider.id),
    ['github']
  )
  deepStrictEqual(BOT_AGENTS, expected)
  deepStrictEqual(NATIVE_CHAT_AGENTS, expected)
  deepStrictEqual(Object.keys(TUI_AGENT_CONFIG).sort(), [...expected].sort())
}
