export type Updater<S> = Partial<S> | ((state: S) => Partial<S>);

/** Holds one immutable state object and tells listeners when it changes. */
export interface Store<S> {
    getState(): S;
    /** Applies a partial update. Returns `false` (and notifies nobody) when nothing changed. */
    setState(updater: Updater<S>): boolean;
    subscribe(listener: () => void): () => void;
    /** Runs `run` and notifies listeners once at the end, however many updates it made. */
    batch(run: () => void): void;
}

export function createStore<S extends object>(initial: S): Store<S> {
    let state = initial;
    let depth = 0;
    let pending = false;
    const listeners = new Set<() => void>();

    const notify = (): void => {
        if (depth > 0) {
            pending = true;
            return;
        }
        for (const listener of [...listeners]) listener();
    };

    return {
        getState: () => state,
        setState(updater) {
            const patch = typeof updater === 'function' ? updater(state) : updater;
            const keys = Object.keys(patch) as (keyof S)[];
            if (keys.every((key) => Object.is(patch[key], state[key]))) return false;
            state = { ...state, ...patch };
            notify();
            return true;
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        batch(run) {
            depth += 1;
            try {
                run();
            } finally {
                depth -= 1;
                if (depth === 0 && pending) {
                    pending = false;
                    notify();
                }
            }
        },
    };
}
