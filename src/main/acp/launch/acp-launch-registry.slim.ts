import { compareAppVersions } from '../../../shared/app-lifecycle/identity/app-version'
import { agentCliMinimumVersion } from '../../agent-launch/preflight/agent-cli-minimum-version'
import { CURSOR_LAUNCH_SPEC } from '../../cursor/cursor-acp-launch-spec'
import { DSH_LAUNCH_SPEC } from '../../dsh/dsh-acp-launch-spec'
import { ANTIGRAVITY_LAUNCH_SPEC } from '../../antigravity/antigravity-acp-launch-spec'
import type { AcpLaunchSpec } from './acp-launch-contract'
export const ACP_LAUNCH_SPECS: readonly AcpLaunchSpec[] = [
  CURSOR_LAUNCH_SPEC,
  DSH_LAUNCH_SPEC,
  ANTIGRAVITY_LAUNCH_SPEC
]

export function acpLaunchSpecFor(agent: string): AcpLaunchSpec | null {
  return ACP_LAUNCH_SPECS.find((spec) => spec.agent === agent) ?? null
}

/** True when the CLI meets the agent's launch floor and failed only Auto's higher version gate. */
export function acpAutoVersionFallbackAllowed(
  agent: string,
  installed: string,
  minimum: string
): boolean {
  const spec = acpLaunchSpecFor(agent)
  const autoMinimum = spec?.permissionModeConfig?.minimumVersion
  if (!autoMinimum || minimum !== autoMinimum) {
    return false
  }
  const launchMinimum = agentCliMinimumVersion(installed, spec.minimumVersions ?? [])
  return launchMinimum === null || compareAppVersions(installed, launchMinimum) >= 0
}
