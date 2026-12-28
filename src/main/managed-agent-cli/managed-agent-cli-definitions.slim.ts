import type { ManagedAgentCli } from '../node-runtime/managed-runtime-release'
import {
  CODEX_MANAGED_RUNTIME,
  codexManagedExecutable,
  codexManagedTarget
} from '../codex/managed-runtime/codex-managed-runtime'
import { acpRegistryManagedRuntime } from '../acp/registry/acp-registry-managed-runtime'
import { cursorMinimumVersion } from '../acp/launch/acp-minimum-versions'

export const MANAGED_AGENT_CLI_IDS = ['codex', 'cursor'] as const
export type ManagedAgentCliId = (typeof MANAGED_AGENT_CLI_IDS)[number]
export const MANAGED_AGENT_CLIS: Record<ManagedAgentCliId, ManagedAgentCli> = {
  codex: {
    runtime: CODEX_MANAGED_RUNTIME,
    available: () => codexManagedTarget() !== null,
    executable: codexManagedExecutable
  },
  cursor: acpRegistryManagedRuntime({
    label: 'Cursor',
    agent: 'cursor',
    registryId: 'cursor',
    command: (platform) =>
      platform === 'win32' ? 'dist-package/cursor-agent.cmd' : 'dist-package/cursor-agent',
    minimumVersions: cursorMinimumVersion
  })
}
