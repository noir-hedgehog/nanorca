import { translate } from '@/i18n/i18n'
import { TUI_AGENT_FAVICON_DOMAINS } from '../../../../shared/agent-launch/catalog/tui-agent-favicon-domains'
import { TUI_AGENT_AUTO_PICK_ORDER } from '../../../../shared/agent-launch/catalog/tui-agent-selection'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { primaryAgentCatalogEntries } from './agent-catalog-entries-primary'
import { secondaryAgentCatalogEntries } from './agent-catalog-entries-secondary'
import type { AgentCatalogEntry } from './agent-catalog'

const AGENT_ORDER_RANK = new Map<TuiAgent, number>(
  TUI_AGENT_AUTO_PICK_ORDER.map((agent, index) => [agent, index])
)

function agentOrderRank(agent: TuiAgent): number {
  return AGENT_ORDER_RANK.get(agent) ?? AGENT_ORDER_RANK.size
}

export function buildAgentCatalogEntries(): AgentCatalogEntry[] {
  const entries: AgentCatalogEntry[] =
    process.env.ORCA_SLIM_DESKTOP === '1'
      ? [
          {
            id: 'codex',
            label: translate('auto.lib.agent.catalog.760bc6883d', 'Codex'),
            cmd: 'codex',
            homepageUrl: 'https://github.com/openai/codex'
          },
          {
            id: 'cursor',
            label: translate('auto.lib.agent.catalog.667c104cff', 'Cursor'),
            cmd: 'cursor-agent',
            homepageUrl: 'https://cursor.com/cli'
          },
          {
            id: 'dsh',
            label: translate('auto.lib.agent.catalog.dsh_label', 'DeepSeek Harness'),
            cmd: 'dsh-tui',
            searchAliases: ['deepseek', 'dsh', 'dst', 'deepseek harness'],
            homepageUrl: 'https://deepseek-harness.github.io/deepseek-harness/'
          },
          {
            id: 'antigravity',
            label: translate('auto.lib.agent.catalog.691dd11789', 'Antigravity'),
            cmd: 'agy',
            searchAliases: ['agy'],
            homepageUrl: 'https://antigravity.google/docs/getting-started?tab=cli'
          }
        ]
      : [...primaryAgentCatalogEntries(), ...secondaryAgentCatalogEntries()]
  return entries
    .sort((a, b) => agentOrderRank(a.id) - agentOrderRank(b.id))
    .map((entry) => {
      const faviconDomain = TUI_AGENT_FAVICON_DOMAINS[entry.id]
      return faviconDomain ? { ...entry, faviconDomain } : entry
    })
}
