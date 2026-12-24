import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { MAIN_BUILD_ENTRY_POINTS } from './main-build-entry-points'
import { darkBuildDefinesWithFold, layoutOwnerSwitchFoldPlugins } from './layout-owner-switch-fold'
import { createSucraseUnusedTransformersPlugin } from './sucrase-unused-transformers'

export const slimDesktop = process.env.ORCA_SLIM_DESKTOP === '1'

const optionalEntries = new Set([
  'browser-extension-native-host-supervisor-entry',
  'browser-cookie-source-sites-worker-entry',
  'cdp-screenshot-stitch-worker-entry',
  'computer-sidecar',
  'plugin-host-entry',
  'plugin-source-transpile-worker-entry',
  'stt-worker',
  'claude-conversation-fork-worker-entry',
  'claude-profile-setup-worker-entry',
  'google-pdf-text-worker-entry',
  'imessage-worker-entry',
  'wsl-transcript-fs-process-entry'
])

export function includeDesktopEntry(name: string): boolean {
  return !slimDesktop || !optionalEntries.has(name)
}

export const desktopEntries = Object.fromEntries(
  Object.entries(MAIN_BUILD_ENTRY_POINTS).filter(([name]) => includeDesktopEntry(name))
)

export function desktopDefines() {
  return {
    ...darkBuildDefinesWithFold(),
    'process.env.ORCA_SLIM_SERVER': JSON.stringify(slimDesktop ? '1' : '0'),
    'process.env.ORCA_SLIM_DESKTOP': JSON.stringify(slimDesktop ? '1' : '0')
  }
}

export function desktopPlugins() {
  return [
    ...slimDesktopPlugins(),
    ...layoutOwnerSwitchFoldPlugins(),
    createSucraseUnusedTransformersPlugin()
  ]
}

function slimDesktopPlugins(): Plugin[] {
  if (!slimDesktop) {
    return []
  }
  return [
    {
      name: 'slim-desktop',
      enforce: 'pre',
      async resolveId(source, importer) {
        if (/(?:^|\/)bundled-skill-sources(?:\.ts)?$/.test(source)) {
          return resolve('out/slim-skill-sources.mjs')
        }
        if (
          !/\/(?:acp-launch-registry|managed-agent-hook-registry|managed-agent-cli-definitions|agent-cli-update-service)(?:\.ts)?$/.test(
            source
          )
        ) {
          return
        }
        return this.resolve(source.replace(/(?:\.ts)?$/, '.slim.ts'), importer, { skipSelf: true })
      },
      generateBundle(_, bundle) {
        const registries = new Set<string>()
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') {
            continue
          }
          for (const id of Object.keys(output.modules)) {
            const slim =
              /\/(acp-launch-registry|managed-agent-hook-registry|managed-agent-cli-definitions|agent-cli-update-service)\.slim\.ts$/.exec(
                id
              )
            if (slim) {
              registries.add(slim[1])
            }
            if (
              /\/(?:acp-launch-registry|managed-agent-hook-registry|managed-agent-cli-definitions|agent-cli-update-service)\.ts$/.test(
                id
              )
            ) {
              this.error(`Unexpected full agent registry: ${id}`)
            }
          }
        }
        if (registries.size !== 4) {
          this.error('Incomplete slim agent registries')
        }
        this.emitFile({
          type: 'asset',
          fileName: 'slim-desktop.json',
          source: JSON.stringify([...registries].sort())
        })
      }
    }
  ]
}
