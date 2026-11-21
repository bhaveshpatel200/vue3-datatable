export type Handler<P> = (payload: P) => void;

/** A typed event emitter. */
export interface Emitter<E extends object> {
    on<K extends keyof E>(event: K, handler: Handler<E[K]>): () => void;
    emit<K extends keyof E>(event: K, payload: E[K]): void;
    /** Runs `run` while only the listed events are delivered. Other events are dropped. */
    only(events: readonly (keyof E)[], run: () => void): void;
}

export function createEmitter<E extends object>(): Emitter<E> {
    const handlers = new Map<keyof E, Set<Handler<never>>>();
    let allowed: ReadonlySet<keyof E> | undefined;

    return {
        on(event, handler) {
            const set = handlers.get(event) ?? new Set<Handler<never>>();
            handlers.set(event, set);
            set.add(handler);
            return () => {
                set.delete(handler);
            };
        },
        emit(event, payload) {
            if (allowed && !allowed.has(event)) return;
            for (const handler of [...(handlers.get(event) ?? [])]) {
                (handler as Handler<typeof payload>)(payload);
            }
        },
        only(events, run) {
            const previous = allowed;
            allowed = new Set(events);
            try {
                run();
            } finally {
                allowed = previous;
            }
        },
    };
}
