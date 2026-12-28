import { expect, it, vi } from 'vitest'
import { harness, ids, listing } from './agent-model-catalog-account-list-test-support'
import { AgentModelCatalogStore } from './agent-model-catalog-store'
it('recovers a waiting DSH picker after launch scope retirement and ignores the late answer', async () => {
  const { read, store, runs, hold, byFolder } = harness('dsh')
  const release = hold('/project-a')
  const pending = read('a', { waitForListing: true, progress: false })
  await vi.waitFor(() => expect(runs).toHaveLength(1))
  expect(runs[0]).toBe('/project-a')
  byFolder[runs[0]] = listing(['fresh', 'second'], 'second')
  store.expireLaunchScopes()
  release()
  expect(ids(await pending)).toEqual(['fresh', 'second'])
  expect(runs).toHaveLength(2)
})
it('keeps singleton DSH answers partial and protects a fuller listing for identical inputs', () => {
  const store = new AgentModelCatalogStore({ now: () => 1000 })
  const write = (ids: string[]) =>
    store.recordSuccess('d', 'dsh', listing(ids, ids[0]), 'discovery')
  store.observeInputs('d', 'a')
  expect(write(['a'])?.discovered?.complete).toBe(false)
  expect(store.probeDue('d')).toBe(true)
  write(['a', 'b'])
  write(['a'])
  expect(store.get('d')?.models.map((row) => row.id)).toEqual(['a', 'b'])
  store.observeInputs('d', 'b')
  write(['a'])
  expect(store.get('d')?.models.map((row) => row.id)).toEqual(['a'])
})
