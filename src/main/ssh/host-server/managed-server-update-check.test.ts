import { afterEach, expect, it, vi } from 'vitest'
import { checkManagedServerUpdate } from './managed-server-update-check'
import {
  redeployStoppedManagedOrcad,
  updateManagedOrcadOnRestore
} from '../../managed-server/lifecycle/orcad-managed-update-on-restore'

afterEach(() => vi.unstubAllEnvs())

it('preserves the independently installed server through reconnect, restore and peer stop', async () => {
  vi.stubEnv('ORCA_SLIM_DESKTOP', '1')
  const target = { id: 'test', label: 'test', host: 'localhost', port: 22, username: 'test' }
  let activeVersion = '0.1.0+custom'
  const deps = {
    target: () => target,
    publish: () => {},
    autoUpdate: async () => {
      activeVersion = '1.0.0'
      return { outcome: 'updated' as const, activeVersion }
    },
    recordedUpdateFailure: () => null,
    failedThisLaunch: () => false,
    recordUpdateFailure: () => {},
    clearUpdateFailure: () => {}
  }

  await checkManagedServerUpdate(target, 'fixture', deps, () => {})
  await updateManagedOrcadOnRestore('fixture', () => deps)
  expect(await redeployStoppedManagedOrcad('fixture', () => deps)).toBe(false)
  expect(activeVersion).toBe('0.1.0+custom')
})
