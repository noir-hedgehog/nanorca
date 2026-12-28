import { parseDshModelTuple } from './dsh-model-id'
import { structuredAgentSessionModelId } from '../reconciliation/structured-agent-session-option-state'
import type { StructuredAgentSessionOptionState } from '../structured-agent-session-options'
import type { AgentSessionOptionCatalog } from '../catalog-providers/agent-session-option-catalog-types'
import type { AgentSessionModelCatalogResult } from '../../agent-session-wire'
import type { AgentSessionOptionsResult } from '../protocol/agent-session-options-result'

export function fullerDshCatalog(
  state: StructuredAgentSessionOptionState,
  catalog: AgentSessionModelCatalogResult
) {
  return (
    state.record.agent === 'dsh' &&
    catalog.origin !== 'unknown' &&
    catalog.models.length > 1 &&
    (state.catalog?.models.length ?? 0) <= 1
  )
}

export function dshPickerSelection(
  state: StructuredAgentSessionOptionState,
  displayCatalog: AgentSessionOptionCatalog
) {
  let { record } = state
  let catalog = state.catalogSource === 'seed' ? { ...displayCatalog, models: [] } : displayCatalog
  if (record.agent === 'dsh') {
    const id = structuredAgentSessionModelId(record, 'any')
    const listed = catalog.models.filter(
      (row) => !state.verifiedModelIds || state.verifiedModelIds.includes(row.id)
    )
    if (id && parseDshModelTuple(id) && listed.length && !listed.some((row) => row.id === id)) {
      const { model: _model, effort: _effort, ...values } = record.values
      record = { ...record, values }
      catalog = { ...catalog, models: listed, defaultModelIsCliDefault: true }
    } else if (
      record.values.effort &&
      !listed.find((row) => row.id === id)?.options.some((option) => option.id === 'effort')
    ) {
      const { effort: _effort, ...values } = record.values
      record = { ...record, values }
    }
  }

  return { record, catalog }
}

/** A singleton live answer may describe a listed model but cannot erase its siblings. */
export function degradedDshAnswer(
  state: StructuredAgentSessionOptionState,
  result: AgentSessionOptionsResult
): boolean {
  const models = state.catalog?.models
  return (
    state.record.agent === 'dsh' &&
    result.models.length === 1 &&
    !!models &&
    models.length > 1 &&
    models.some((row) => row.id === result.models[0].id)
  )
}
