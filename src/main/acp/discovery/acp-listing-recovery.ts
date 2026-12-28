import { AcpAgentExitedError } from '../transport/acp-errors'
import type { AcpReadSessionModelsResult } from './acp-listing-session-models'

export async function listWithRecovery(
  agent: string,
  launchedModel: string | undefined,
  listInSession: (model: string | undefined) => Promise<AcpReadSessionModelsResult>,
  assertCurrent: () => void
): Promise<AcpReadSessionModelsResult> {
  let result: AcpReadSessionModelsResult
  try {
    result = await listInSession(launchedModel)
  } catch (error) {
    // OMP exits before ACP on a model it cannot start (a stale `:level` id); list without it.
    if (launchedModel === undefined || !(error instanceof AcpAgentExitedError)) {
      throw error
    }
    assertCurrent()
    result = { ...(await listInSession(undefined)), attemptedModels: [launchedModel] }
  }
  // DSH keeps the current model as a singleton when provider
  // discovery fails. Reopen privately within the original budget.
  for (let retry = 0; agent === 'dsh' && result.models.length <= 1 && retry < 2; retry++) {
    assertCurrent()
    result = await listInSession(undefined)
  }

  return result
}
