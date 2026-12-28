import type { ProviderRelayDetachPolicy } from '../daemon/protocol/daemon-provider-relay-protocol'
import type { ProviderRelayChannel } from './provider-relay-channel'
import type { ProviderRelayAckFloor } from './relayed-provider-output'
import type { ProviderRelayItemContinuation } from './relayed-provider-continuation'

export type RelayedProviderChildOptions = {
  channel: ProviderRelayChannel
  relayId: string
  pid: number
  /** Read at each attach and detach, so a settings change applies to the next one. */
  policy: () => ProviderRelayDetachPolicy
  /** During quit a dropped stream is the hand-off itself, not a fault to recover from. */
  quitting?: () => boolean
  /** Acks wait for it; false (streamed text not saved yet) skips the ack unless `force` saved it. */
  durable?: (force: boolean) => Promise<boolean>
  /** Holds output until `releaseOutput()`, except the lines this lets through (answers to new requests). */
  passWhileHeld?: (line: string) => boolean
  ackFloor?: ProviderRelayAckFloor
  /** Re-keys items a cap-cut replay starts inside, so they never overwrite their saved rows. */
  continuation?: ProviderRelayItemContinuation
}
