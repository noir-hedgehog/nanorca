import type * as Service from './agent-cli-update-service'
export {
  announceAgentCliUpdatesFinished,
  onAgentCliUpdateFinished
} from './agent-cli-update-events'

export const checkAgentCliUpdates: typeof Service.checkAgentCliUpdates = async () => ({
  updates: [],
  current: []
})

export const runAgentCliUpdate: typeof Service.runAgentCliUpdate = async () => ({
  ok: false,
  output: 'CLI updates are managed outside Orca Slim.'
})
