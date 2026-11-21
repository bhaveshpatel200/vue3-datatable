import { onBeforeUnmount } from 'vue';

export interface Debounced<TArgs extends readonly unknown[]> {
    run: (...args: TArgs) => void;
    cancel: () => void;
}

/** Runs `fn` once calls have stopped for `wait` milliseconds. Cancelled when the component unmounts. */
export function useDebounce<TArgs extends readonly unknown[]>(fn: (...args: TArgs) => void, wait: number): Debounced<TArgs> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = (): void => {
        if (timer !== undefined) clearTimeout(timer);
        timer = undefined;
    };
    onBeforeUnmount(cancel);
    return {
        run(...args) {
            cancel();
            timer = setTimeout(() => {
                timer = undefined;
                fn(...args);
            }, wait);
        },
        cancel,
    };
}
