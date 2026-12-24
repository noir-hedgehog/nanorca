import { useState } from 'react'
import { FileText, Link2, MessageSquare, PinOff, Plus, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import { openSystemHttpLink } from '@/lib/browser/navigation/http-link-routing'
import { targetBotLinkItem } from '@/lib/agent-session/open/bot-link-item-target'
import { useAppStore } from '@/store'
import { botTarget } from '@/lib/bot-hosts'
import { selectFolderWorkspaces } from '@/store/workspaces/catalog/workspace-record-fields'
import { selectFocusedTab } from '@/lib/focused-chat-workers'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { nativeChatFileOpenDeps } from '../../native-chat/links/actions/native-chat-link-target-actions'
import { openDetectedFilePath } from '../../terminal-pane/links/files/terminal-file-open-routing'
import { isBotHome } from '../../../../../shared/bots/bot-homes'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import type { Bot } from '../../../../../shared/bot-types'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { getRuntimePathBasename } from '../../../../../shared/file-access/cross-platform-path'
import { BotPanelSection } from '../BotPanelSection'
import { useBotPanelFold } from '../use-bot-panel-fold'
import { openBotChatTab } from '../bot-session-open'
import { pinId, pinLink, savePin, useHomePins, useHomePinsKey, type HomePin } from './home-pins'

function AddPin({ onAdd }: { onAdd: (pin: HomePin) => boolean }) {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const label = t('bots.pins.add', 'Add a pin')
  async function chooseFile(): Promise<void> {
    setOpen(false)
    try {
      const path = await window.api.shell.pickAttachment()
      if (path) {
        onAdd({ kind: 'file', path })
      }
    } catch {
      toast.error(t('bots.pins.pickError', 'Could not select a file.'))
    }
  }
  return (
    <Popover
      open={open}
      onOpenChange={(shown) => {
        setOpen(shown)
        setError(false)
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost-inset" size="icon-xs" aria-label={label} title={label}>
          <Plus />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const pin = pinLink(String(data.get('url') ?? ''), String(data.get('title') ?? ''))
            if (!pin) {
              setError(true)
              return
            }
            if (onAdd(pin)) {
              setOpen(false)
            }
          }}
        >
          <label className="flex flex-col gap-1 text-xs">
            {t('bots.pins.url', 'Link address')}
            <Input
              name="url"
              required
              placeholder={t('bots.pins.example', 'https://example.org')}
              autoComplete="off"
              aria-invalid={error}
              onChange={() => setError(false)}
            />
          </label>
          {error && (
            <span role="alert" className="text-xs text-destructive">
              {t('bots.pins.invalid', 'Enter an HTTP or HTTPS link without login details.')}
            </span>
          )}
          <Input
            name="title"
            maxLength={100}
            aria-label={t('bots.pins.name', 'Name (optional)')}
            placeholder={t('bots.pins.name', 'Name (optional)')}
          />
          <Button type="submit" size="sm">
            <Link2 />
            {t('bots.pins.link', 'Pin link')}
          </Button>
        </form>
        <Button
          className="mt-2 w-full"
          size="sm"
          variant="outline"
          onClick={() => void chooseFile()}
        >
          <FileText />
          {t('bots.pins.file', 'Choose a file on this computer')}
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">
          {t('bots.pins.hint', 'To pin a message, use the pin next to Reply in the chat.')}
        </p>
      </PopoverContent>
    </Popover>
  )
}

function pinTitle(pin: HomePin): string {
  if (pin.kind === 'chatFile') {
    return [getRuntimePathBasename(pin.path), pin.line, pin.column].filter(Boolean).join(':')
  }
  return pin.kind === 'file' ? getRuntimePathBasename(pin.path) : pin.title
}

function PinList({ bot, storageKey, offline }: { bot: Bot; storageKey: string; offline: boolean }) {
  const t = useTranslate()
  const pins = useHomePins(storageKey)
  const fold = useBotPanelFold(storageKey, 'pins')
  const [search, setSearch] = useState<string | null>(null)
  const needle = search?.trim().toLowerCase()
  const matches = pins?.filter(
    (pin) =>
      !needle ||
      pinTitle(pin).toLowerCase().includes(needle) ||
      ('path' in pin && pin.path.toLowerCase().includes(needle)) ||
      (pin.kind === 'link' && pin.url.toLowerCase().includes(needle))
  )
  const searchLabel = t('bots.pins.search', 'Search pins')
  function add(pin: HomePin): boolean {
    if (!savePin(storageKey, pin)) {
      return false
    }
    setSearch(null)
    fold.onOpenChange(true)
    toast.success(t('bots.pins.added', 'Pinned to Home'))
    return true
  }
  async function open(pin: HomePin): Promise<void> {
    try {
      if (pin.kind === 'link') {
        return await openSystemHttpLink(pin.url)
      }
      if (pin.kind === 'chatFile') {
        const state = useAppStore.getState()
        const home = selectFolderWorkspaces(state).find(
          (folder) => !folder.connectionId && isBotHome(folder, bot)
        )
        if (home) {
          const worktreeId = folderWorkspaceKey(home.id)
          const target = {
            absolutePath: pin.path,
            line: pin.line ?? null,
            column: pin.column ?? null
          }
          openDetectedFilePath(
            pin.path,
            target.line,
            target.column,
            nativeChatFileOpenDeps(target, {
              worktreeId,
              worktreePath: home.folderPath,
              runtimeEnvironmentId: runtimeTargetEnvironmentId(botTarget(bot)),
              sourceTabId: selectFocusedTab(state, worktreeId)?.id
            })
          )
          return
        }
      } else if (pin.kind === 'file') {
        if (await window.api.shell.openFilePath(pin.path, LOCAL_EXECUTION_HOST_ID)) {
          return
        }
      } else if (await openBotChatTab(bot, pin.sessionId)) {
        targetBotLinkItem(pin.sessionId, pin.messageId)
        return
      }
    } catch {
      // The pin stays available for retry after reconnecting.
    }
    toast.error(
      t('bots.pins.unavailable', 'Could not open this pin. Check the source and your access.')
    )
  }
  return (
    <BotPanelSection
      title={t('bots.pins.heading', 'Pinned')}
      fold={fold}
      summary={!fold.open && pins?.length ? pins.length : undefined}
      live={
        <>
          {pins?.length || search !== null ? (
            <Button
              variant="ghost-inset"
              size="icon-xs"
              aria-label={searchLabel}
              title={searchLabel}
              aria-expanded={search !== null && fold.open}
              onClick={() => {
                setSearch(search === null || !fold.open ? '' : null)
                fold.onOpenChange(true)
              }}
            >
              {search !== null && fold.open ? <X /> : <Search />}
            </Button>
          ) : null}
          <AddPin onAdd={add} />
        </>
      }
    >
      {search !== null && (
        <Input
          density="compact"
          className="mb-1"
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setSearch(null)
            }
          }}
        />
      )}
      {matches?.length ? (
        matches.map((pin) => {
          const name = pinTitle(pin)
          const Icon = pin.kind === 'link' ? Link2 : 'path' in pin ? FileText : MessageSquare
          const title = pin.kind === 'link' ? pin.url : 'path' in pin ? pin.path : name
          return (
            <div
              key={pinId(pin)}
              className="group/pin flex min-w-0 items-center rounded-md pr-1 hover:bg-accent"
            >
              <Button
                variant="ghost-inset"
                size="sm"
                title={title}
                disabled={offline && (pin.kind === 'chatFile' || pin.kind === 'message')}
                className="h-7 min-w-0 flex-1 justify-start"
                onClick={() => void open(pin)}
              >
                <Icon className="size-3.5 text-muted-foreground" />
                <span className="truncate font-normal">{name}</span>
                {pin.kind === 'link' && name !== new URL(pin.url).host && (
                  <span className="ml-auto max-w-[45%] truncate text-xs text-muted-foreground">
                    {new URL(pin.url).host}
                  </span>
                )}
              </Button>
              <span className="flex can-hover:opacity-0 group-hover/pin:opacity-100 group-focus-within/pin:opacity-100">
                <Button
                  variant="ghost-muted-inset"
                  size="icon-xs"
                  title={t('bots.pins.unpin', 'Unpin')}
                  aria-label={t('bots.pins.removeName', 'Unpin {{name}}', { name })}
                  onClick={() => {
                    if (savePin(storageKey, pin, true)) {
                      toast.success(t('bots.pins.removed', 'Unpinned'))
                    }
                  }}
                >
                  <PinOff />
                </Button>
              </span>
            </div>
          )
        })
      ) : (
        <p className="px-2 py-1 text-xs text-muted-foreground">
          {!pins
            ? t('bots.pins.readError', 'Could not read pinned items.')
            : needle
              ? t('bots.pins.noMatch', 'No matching pins')
              : t('bots.pins.empty', 'Pin a message, link or file here.')}
        </p>
      )}
    </BotPanelSection>
  )
}

export function BotHomePins({ bot, offline }: { bot: Bot; offline: boolean }) {
  const key = useHomePinsKey(bot)
  return key ? <PinList key={key} bot={bot} offline={offline} storageKey={key} /> : null
}
