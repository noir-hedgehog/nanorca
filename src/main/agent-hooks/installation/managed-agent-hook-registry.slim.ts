import { codexHookService } from '../../codex/hooks/installation/hook-service'
import { cursorHookService } from '../../cursor/hook-service'
import { dshHookService } from '../../dsh/hook-service'
import type {
  ManagedAgentHookInstaller,
  ManagedAgentHookScriptRefresher,
  ManagedAgentHookRemover,
  ManagedAgentHookAsyncRemover,
  ManagedAgentHookStatusReader
} from './managed-agent-hook-registry'
export const MANAGED_AGENT_HOOK_INSTALLERS: readonly ManagedAgentHookInstaller[] = [
  ['codex', () => codexHookService.reconcileHooks()],
  ['cursor', () => cursorHookService.install()],
  ['dsh', () => dshHookService.install()]
]
export const MANAGED_AGENT_HOOK_SCRIPT_REFRESHERS: readonly ManagedAgentHookScriptRefresher[] = [
  ['codex', () => codexHookService.refreshManagedScripts()],
  ['cursor', () => cursorHookService.refreshManagedScripts()],
  ['dsh', () => dshHookService.refreshManagedScripts()]
]
export const MANAGED_AGENT_HOOK_REMOVERS: readonly ManagedAgentHookRemover[] = [
  ['codex', () => codexHookService.remove()],
  ['cursor', () => cursorHookService.remove()],
  ['dsh', () => dshHookService.remove()]
]
export const MANAGED_AGENT_HOOK_ASYNC_REMOVERS: readonly ManagedAgentHookAsyncRemover[] = []
export const MANAGED_AGENT_HOOK_STATUS_READERS: readonly ManagedAgentHookStatusReader[] = [
  ['codex', () => codexHookService.getStatus()],
  ['cursor', () => cursorHookService.getStatus()],
  ['dsh', () => dshHookService.getStatus()]
]
