import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { BUNDLED_SKILL_GUIDES } from '../../../../src/cli/skills/bundled-skill-guides.ts'
import { BUNDLED_SKILL_SOURCES } from '../../../../src/main/skills/bundled-skill-install/bundled-skill-sources.ts'

const descriptions = new Map([
  [
    'orca-cli',
    "Manage Orca workspaces, terminals, automations, authorized handoffs and embedded browser tabs. Prefer direct APIs, CLIs or MCP where available. Choose a browser for the task and honor the user's selection."
  ],
  [
    'orchestration',
    'Coordinate authorized Orca workers and handle dispatches, progress, questions and results. Keep ordinary searches, small changes and decisions in the main chat. Send each worker only its own brief.'
  ],
  [
    'orca-computer-use',
    'Use Orca desktop control on a supported host only for window actions that APIs, CLIs, MCP and browser tools cannot perform. Check capabilities first. Reuse an active control session instead of driving the same window twice.'
  ]
])
const optional = new Set([
  'orca-emulator',
  'orca-emulator-android',
  'orca-per-workspace-env',
  'orca-plugin-authoring'
])

// Fail the Slim build when upstream changes a section we adapt.
function replace(text, pattern, replacement) {
  if (!pattern.test(text)) {
    throw new Error(`Review upstream skill section: ${pattern}`)
  }
  return text.replace(pattern, () => replacement)
}

function describe(text, description) {
  return replace(
    text,
    /^description: >-\n[\s\S]*?(?=^---$)/m,
    `description: >-\n  ${description}\n`
  )
}

function adaptGuide(name, text) {
  if (name === 'orchestration') {
    text = replace(
      text,
      /^Write multiline text[^]*?(?=^\x60\x60\x60text)/m,
      [
        'Delegate only when requested or authorized. Keep chat available. Reuse a live dispatch for the same work and send only relevant changes.',
        'Give each independent worker its goal, allowed scope, essential references and acceptance checks. Omit full chat, unrelated tasks, personal notes and secrets. Link an existing deliverable with --item when applicable.',
        'Prefer --spec-file or --body-file for multiline input. Use quoted heredocs only in a compatible noninteractive shell with reliable stdin.',
        'On failure preserve the original payload and receipt. Check delivery and worker state first. Follow the receipt and references/recovery-and-cleanup.md. Retry a confirmed failed start on the same task only after the cause changes. Never replay uncertain deliveries or bypass a breaker.',
        '',
        ''
      ].join('\n')
    )
    text = replace(
      text,
      /^\x60<agent>\x60 is an Orca agent id[^]*?(?=^- If a receipt)/m,
      [
        'Use the agent the user named or the authorized configuration for the selected host. On the same host default to the current agent. Ask if the target or remote agent is ambiguous.',
        '',
        '- Choose concurrency from independent scope, write conflicts and available capacity. For parallel launches see references/parallel-start.md.',
        '- Verify each receipt. After confirmed dispatch acknowledge it and yield. Orca wakes you for results. Verify evidence before closing the item.',
        ''
      ].join('\n')
    )
  }
  if (name === 'orca-cli') {
    text = replace(
      text,
      /^The built-in browser is .*$/m,
      'Use the browser requested by the user or project. Prefer an existing suitable session. Use Orca tabs for workspace-scoped browsing, and direct tools for API calls. Use desktop control only when necessary and supported.'
    )
    text = replace(
      text,
      /^ORCA reference add [^]*?(?=^- Find returns)/m,
      [
        'ORCA reference add https://github.com/acme/api/pull/5123 --worktree name:api --json',
        'ORCA reference remove --key <key-from-list> --worktree name:api --json',
        'ORCA reference find https://github.com/acme/api/pull/5123 --json',
        '```',
        '',
        '- Use full GitHub or GitLab URLs. Specify the target workspace for writes. Remote selectors refer to the execution host.',
        ''
      ].join('\n')
    )
    text = text.replace('Slack, Linear or GitHub', 'Slack or GitHub')
  }
  if (name === 'orca-computer-use') {
    text = replace(
      text,
      /^Use this skill to drive .*$/m,
      'Prefer direct tools. Reuse existing desktop control where appropriate. Check capabilities before any window action. On method_not_found or unsupported hosts, stop using this provider and use an available authorized alternative. Respect permission denials.'
    )
  }
  return text
}

function adaptReference(ref) {
  if (ref.name === 'parallel-start') {
    return {
      ...ref,
      markdown: replace(
        ref.markdown,
        /^Each `worker-start`[^]*?(?=^Rules:)/m,
        'Group only authorized, independent starts that fit the host. Serialize conflicting writes.\n\n'
      )
    }
  }
  if (ref.name === 'automations') {
    return {
      ...ref,
      markdown: ref.markdown
        .replace(/`project="Web App"` keeps a Linear rule .*?(?=`on=mine`)/, '')
        .replace('GitHub and Linear actions', 'GitHub actions')
        .replace(' or `linear:` adds', ' adds')
        .replace('`linear:<issue>` on a Linear issue, ', '')
        .replace('Slack, GitHub or Linear events', 'Slack or GitHub events')
        .replace(/; for Linear a team key .*?and `linear:`/, '')
        .replace('Slack, Linear or GitHub', 'Slack or GitHub')
        .replace('slack|linear|github', 'slack|github')
        .replace(/^- Linear: quoted,.*\n/m, '')
        .replace("; a Linear run's final message becomes a comment on the issue", '')
    }
  }
  if (ref.name === 'bot-import' || ref.name === 'composio') {
    return {
      ...ref,
      markdown: ref.markdown
        .replace('slack|github|linear', 'slack|github')
        .replace('HubSpot, Jira and more', 'HubSpot and more')
    }
  }
  if (ref.name === 'bots') {
    return {
      ...ref,
      markdown: ref.markdown
        .replace(
          /^\| (?:Read or search Linear|Comment, move, assign, label or file in Linear).*\n|^In a Linear session,.*\n/gm,
          ''
        )
        .replaceAll(', `ORCA linear` for Linear', '')
        .replaceAll('`ORCA linear comment add`, ', '')
        .replaceAll(' like `orca linear`', '')
        .replaceAll('linear\\|', '')
        .replaceAll(' and Linear teams', '')
        .replaceAll(' or Linear workspace', ' workspace')
        .replaceAll('Slack, Linear or GitHub', 'Slack or GitHub')
    }
  }
  return ref
}

// Retain prior Slim stub digests here when a description changes.
const sources = []
const guides = []
for (const name of [...descriptions.keys(), ...optional]) {
  const guide = BUNDLED_SKILL_GUIDES.find((g) => g.name === name)
  const source = BUNDLED_SKILL_SOURCES.find((s) => s.name === name)
  if (!guide || !source) {
    throw new Error(`Missing Slim skill: ${name}`)
  }
  const description = descriptions.get(name)
  if (!description) {
    guides.push({ ...guide, optional: true, description: `[Optional] ${guide.description}` })
    sources.push(source)
    continue
  }
  const text = describe(source.text, description)
  const digest = createHash('sha256').update(text).digest('hex')
  sources.push({
    ...source,
    text,
    releasedDigests: [...new Set([...source.releasedDigests, digest])]
  })
  guides.push({
    ...guide,
    description,
    markdown: adaptGuide(name, describe(guide.markdown, description)),
    references: guide.references.map(adaptReference)
  })
}
await writeFile(
  'out/cli/skills/bundled-skill-guides.js',
  `exports.BUNDLED_SKILL_GUIDES = ${JSON.stringify(guides)}\n`
)
await writeFile(
  'out/slim-skill-sources.mjs',
  `export const BUNDLED_SKILL_SOURCES = ${JSON.stringify(sources)}\n`
)
