const { execFileSync } = require('node:child_process')
const { chmodSync, existsSync, readFileSync, readdirSync } = require('node:fs')
const { join } = require('node:path')
const base = require('./electron-builder.config.cjs')
const {
  prunePackagedRuntimeNodeModules,
  prunePackagedUnusedSharedFiles,
  verifyPackagedMainRuntimeDeps
} = require('./packaged-runtime-node-modules.cjs')
const { minifyPackagedRuntimeNodeModules } = require('./minify-packaged-runtime-node-modules.cjs')
const {
  finalizePackagedProviderExec,
  ensureBundledProviderExec
} = require('./provider-exec-resources.cjs')
const {
  verifyPackagedDaemonEntryBoots
} = require('./scripts/desktop-distribution/runtime-verification/verify-packaged-daemon-entry.cjs')
const {
  verifyPackagedMainChunks
} = require('./scripts/desktop-distribution/runtime-verification/verify-packaged-main-chunks.cjs')
const {
  verifyPackagedRustTerminalHostBoots
} = require('./scripts/desktop-distribution/runtime-verification/verify-packaged-rust-terminal-host.cjs')
const {
  giveMacExecutableUniqueUuid
} = require('./scripts/desktop-distribution/macos/macos-executable-uuid.cjs')
const {
  writeMacBuildCompatibility
} = require('./scripts/desktop-distribution/macos/mac-build-compatibility.cjs')
const { assertNotDarkBuild } = require('./dark-build-switches.cjs')

const appId = 'app.orca-fork.slim'
const productName = 'Orca Slim'
const omittedPackages = new Set([
  'node_modules/@anthropic-ai/claude-agent-sdk',
  'node_modules/serve-sim',
  'node_modules/inspect-webkit'
])
const extraResources = base.mac.extraResources.filter(
  ({ to }) =>
    to === 'bin' ||
    to === 'ripgrep/licenses' ||
    (to.startsWith('node_modules/') && !omittedPackages.has(to))
)

module.exports = {
  appId,
  productName,
  extraMetadata: { name: 'orca-slim', productName },
  directories: { ...base.directories, output: 'dist/slim' },
  electronDist: 'node_modules/electron/dist',
  files: [
    ...base.files,
    '!.coderabbit.yaml',
    '!out/slim-*',
    '!out/main/slim-desktop.json',
    '!resources/plugins/**',
    '!resources/minimax-icon.svg'
  ],
  asarUnpack: base.asarUnpack,
  npmRebuild: false,
  publish: null,
  mac: {
    target: 'dir',
    identity: null,
    hardenedRuntime: false,
    notarize: false,
    minimumSystemVersion: base.mac.minimumSystemVersion,
    icon: base.mac.icon,
    // Keep CFBundleName and the executable stable for Keychain and the browser bridge.
    extendInfo: { ...base.mac.extendInfo, CFBundleDisplayName: 'nanorca' },
    extraFiles: base.mac.extraFiles,
    extraResources: [
      ...extraResources,
      {
        from: 'node_modules/@vscode/ripgrep-universal/bin/darwin-arm64',
        to: 'ripgrep/darwin-arm64'
      },
      { from: 'resources/darwin/bin/orca-slim', to: 'bin/orca' },
      {
        from: 'out/native',
        to: '.',
        filter: ['orca_history_swipe.node', 'orca_menu_dead_key.node']
      }
    ]
  },
  beforePack(context) {
    if (
      context.electronPlatformName !== 'darwin' ||
      context.arch !== 3 ||
      !existsSync('out/main/slim-desktop.json') ||
      existsSync('out/main/computer-sidecar.js')
    ) {
      throw new Error('Expected a fresh arm64 macOS slim build')
    }
    assertNotDarkBuild(['out/main'])
    ensureBundledProviderExec('darwin', context.arch)
  },
  afterPack(context) {
    const contents = join(context.appOutDir, `${productName}.app`, 'Contents')
    const resources = join(contents, 'Resources')
    giveMacExecutableUniqueUuid(join(contents, 'MacOS', productName), appId)
    const { version, commit } = JSON.parse(readFileSync('out/package.json', 'utf8'))
    writeMacBuildCompatibility(resources, { version, commit, architecture: 'arm64', appId })
    prunePackagedRuntimeNodeModules(resources, 'darwin', context.arch)
    minifyPackagedRuntimeNodeModules(resources)
    prunePackagedUnusedSharedFiles(resources)
    finalizePackagedProviderExec(resources, 'darwin')
    for (const file of [
      'bin/orca',
      'bin/journal-file-lock',
      'bin/orca-terminal-host',
      'ripgrep/darwin-arm64/rg'
    ]) {
      chmodSync(join(resources, file), 0o755)
    }
    verifyPackagedMainRuntimeDeps(resources)
    verifyPackagedMainChunks(resources)
    verifyPackagedDaemonEntryBoots(resources)
    verifyPackagedRustTerminalHostBoots(resources, {
      platform: 'darwin',
      arch: 'arm64',
      required: true
    })
    const sign = (path) =>
      execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', path])
    const frameworks = join(contents, 'Frameworks')
    for (const file of readdirSync(join(contents, 'MacOS'))) {
      if (file !== productName) {
        sign(join(contents, 'MacOS', file))
      }
    }
    for (const file of readdirSync(resources, { recursive: true })) {
      if (
        /\.node$|\/spawn-helper$|\/rg$|^bin\/(?:journal-file-lock|orca-sidecar|orca-terminal-host)$/.test(
          file
        )
      ) {
        sign(join(resources, file))
      }
    }
    for (const name of readdirSync(frameworks)) {
      if (name.endsWith('.app') || name.endsWith('.framework')) {
        sign(join(frameworks, name))
      }
    }
    const bundle = join(context.appOutDir, `${productName}.app`)
    sign(bundle)
    execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle])
  }
}
