// Display copy only. Bundle name, Keychain service, CLI and profile paths stay stable.
export const DESKTOP_DISPLAY_NAME = process.env.ORCA_SLIM_DESKTOP === '1' ? 'nanorca' : 'Orca'

// Scope translations to desktop chrome. Account, CLI, remote server and upstream product
// names are separate identities. Never run replacements over interpolated user content.
const desktopLabels = new Set([
  'menu.about',
  'menu.hide',
  'menu.exploreOrca',
  'menu.gettingStarted',
  'menu.quitAndStopAllSessionsTooltip',
  'auto.App.5096cbbc86',
  'auto.App.03a14f6b5b',
  'auto.components.crash.report.CrashReportDialog.835037edc9',
  'auto.components.status.bar.ResourceUsageStatusSegment.288a4dd177',
  'auto.components.settings.appearance.search.18b4c4c30b',
  'auto.lib.blocked.notification.fallback.de50bef680',
  'resourceManager.owner.orca',
  'statusBar.attention.orca',
  'settings.appearance.language.description',
  'settings.appearance.menuBarIcon.description',
  'auto.components.settings.AppearancePane.b707773a0d',
  'auto.components.settings.appearance.search.07c7c38fac',
  'auto.components.settings.appearance.search.0709c794f7',
  'auto.components.settings.appearance.search.4d5b9427b5',
  'settings.appearance.tilingWindowMode.restartDescription',
  'settings.windowMaterial.restartDescription',
  'settings.experimental.bunAotRuntime.restartBanner',
  'settings.general.about.title',
  'native.dialog.dashboardTitle',
  'native.dialog.spaceTitle',
  'auto.main.window.dashboard.popout.window.title',
  'auto.components.sidebar.WorktreeCardMeta.2c67730e07',
  'auto.components.sidebar.WorktreeCardMeta.openInOrcaBrowser',
  'auto.components.right.sidebar.FileExplorerRow.dd112c81d2',
  'auto.components.settings.BrowserLinkRoutingModifierSetting.titleOrca',
  'auto.components.terminal.pane.TerminalLinkActionPopover.orcaBrowser',
  'files.changedFile.openInOrcaBrowserToSide'
])

export function desktopLabel(key: string, label: string): string {
  if (process.env.ORCA_SLIM_DESKTOP !== '1' || !label.includes('Orca')) {
    return label
  }
  if (
    desktopLabels.has(key) ||
    key.startsWith('tray.') ||
    key.startsWith('notifications.') ||
    key.startsWith('auto.components.settings.NotificationsPane.') ||
    key.startsWith('auto.components.settings.notifications.search.') ||
    key.startsWith('auto.components.settings.notification.settings.copy.') ||
    key.startsWith('auto.components.settings.StatusBarUsageFormatSetting.') ||
    key.startsWith('auto.components.sidebar.SidebarSettingsHelpMenu.') ||
    key.startsWith('auto.components.onboarding.OnboardingFlow.') ||
    key.startsWith('auto.components.onboarding.NotificationStep.') ||
    key.startsWith('auto.components.terminal.pane.linkOpenHints.') ||
    key.startsWith('installedBundleReplaced.') ||
    key.startsWith('rendererRecovery.') ||
    key.startsWith('startupFailure.')
  ) {
    return label
      .replaceAll('an Orca shortcut', 'a nanorca shortcut')
      .replaceAll('Orca', DESKTOP_DISPLAY_NAME)
  }
  return label
}
