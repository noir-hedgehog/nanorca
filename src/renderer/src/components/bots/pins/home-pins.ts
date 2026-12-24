import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import type { Bot } from '../../../../../shared/bot-types'
import { isRuntimePathAbsolute } from '../../../../../shared/file-access/cross-platform-path'

export type HomePin =
  | { kind: 'message'; sessionId: string; messageId: string; title: string }
  | { kind: 'link'; url: string; title: string }
  | { kind: 'file'; path: string }
  | { kind: 'chatFile'; path: string; line?: number; column?: number }

function validPosition(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0
}

export function filePin(path: unknown, line?: unknown, column?: unknown): HomePin | null {
  if (
    typeof path !== 'string' ||
    path.length > 4096 ||
    /\p{Cc}/u.test(path) ||
    !isRuntimePathAbsolute(path) ||
    /[\\/]$/.test(path)
  ) {
    return null
  }
  if (line === undefined && column === undefined) {
    return { kind: 'chatFile', path }
  }
  if (!validPosition(line)) {
    return null
  }
  if (column === undefined) {
    return { kind: 'chatFile', path, line }
  }
  return validPosition(column) ? { kind: 'chatFile', path, line, column } : null
}

export function homePinsKey(
  profile: string,
  bot: Pick<Bot, 'hostId' | 'id' | 'folderWorkspaceId'>
): string {
  return `nanorca.home-pins.v1.${JSON.stringify([profile, bot.hostId, bot.id, bot.folderWorkspaceId])}`
}

export function useHomePinsKey(bot: Bot | null): string | null {
  const profile = useAppStore((state) => state.activeOrcaProfileId)
  return profile && bot ? homePinsKey(profile, bot) : null
}

export function pinId(pin: HomePin): string {
  switch (pin.kind) {
    case 'message':
      return JSON.stringify([pin.kind, pin.sessionId, pin.messageId])
    case 'chatFile':
      return JSON.stringify([pin.kind, pin.path, pin.line, pin.column])
    case 'file':
      return JSON.stringify([pin.kind, pin.path])
    case 'link':
      return JSON.stringify([pin.kind, pin.url])
  }
}

export function pinLink(raw: string, title: string): HomePin | null {
  try {
    const address = raw.trim()
    if (!/^https?:\/\/[^/\s]/i.test(address)) {
      return null
    }
    const url = new URL(address)
    if (url.username || url.password) {
      return null
    }
    return { kind: 'link', url: url.href, title: title.trim().slice(0, 100) || url.host }
  } catch {
    return null
  }
}

function parsePin(value: unknown): HomePin | null {
  if (!value || typeof value !== 'object' || !('kind' in value)) {
    return null
  }
  if (value.kind === 'chatFile' && 'path' in value) {
    return filePin(
      value.path,
      'line' in value ? value.line : undefined,
      'column' in value ? value.column : undefined
    )
  }
  if (
    value.kind === 'file' &&
    'path' in value &&
    typeof value.path === 'string' &&
    isRuntimePathAbsolute(value.path)
  ) {
    return { kind: 'file', path: value.path }
  }
  if (!('title' in value) || typeof value.title !== 'string') {
    return null
  }
  if (value.kind === 'link' && 'url' in value && typeof value.url === 'string') {
    return pinLink(value.url, value.title)
  }
  if (
    value.kind === 'message' &&
    'sessionId' in value &&
    typeof value.sessionId === 'string' &&
    value.sessionId &&
    'messageId' in value &&
    typeof value.messageId === 'string' &&
    value.messageId
  ) {
    return {
      kind: 'message',
      sessionId: value.sessionId,
      messageId: value.messageId,
      title: value.title.slice(0, 100)
    }
  }
  return null
}

export function decodePins(raw: string): HomePin[] {
  const entries: unknown = JSON.parse(raw)
  if (!Array.isArray(entries)) {
    throw new Error(translate('bots.pins.readError', 'Could not read pinned items.'))
  }
  const pins = new Map<string, HomePin>()
  for (const value of entries) {
    const pin = parsePin(value)
    if (pin) {
      pins.set(pinId(pin), pin)
    }
  }
  return [...pins.values()]
}

const changed = new EventTarget()
function snapshot(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? '[]'
  } catch {
    return null
  }
}

export function useHomePins(key: string | null): HomePin[] | null {
  const subscribe = useCallback(
    (refresh: () => void) => {
      if (!key) {
        return () => {}
      }
      function storage(event: StorageEvent): void {
        if (event.key === key || event.key === null) {
          refresh()
        }
      }
      changed.addEventListener(key, refresh)
      window.addEventListener('storage', storage)
      return () => {
        changed.removeEventListener(key, refresh)
        window.removeEventListener('storage', storage)
      }
    },
    [key]
  )
  const raw = useSyncExternalStore(subscribe, () => (key ? snapshot(key) : null))
  return useMemo(() => {
    try {
      return raw === null ? null : decodePins(raw)
    } catch {
      return null
    }
  }, [raw])
}

export function savePin(key: string, pin: HomePin, remove = false): boolean {
  try {
    const raw = snapshot(key)
    if (raw === null) {
      throw new Error(translate('bots.pins.readError', 'Could not read pinned items.'))
    }
    const next = decodePins(raw).filter((row) => pinId(row) !== pinId(pin))
    if (!remove) {
      next.unshift(pin)
    }
    window.localStorage.setItem(key, JSON.stringify(next))
    changed.dispatchEvent(new Event(key))
    return true
  } catch {
    toast.error(translate('bots.pins.storageError', 'Couldn’t save pinned items on this computer.'))
    return false
  }
}
