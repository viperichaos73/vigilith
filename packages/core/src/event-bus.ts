import type { Disposable } from "./primitives.js";

export type EventHandler<TEvent> = (
  event: TEvent,
) => void | Promise<void>;

export interface EventBus<TEvent = unknown> {
  publish(event: TEvent): Promise<void>;
  subscribe(handler: EventHandler<TEvent>): Disposable;
}
