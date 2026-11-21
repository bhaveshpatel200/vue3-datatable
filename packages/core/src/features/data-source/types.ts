export type Fetcher<Q, R> = (query: Q, context: { readonly signal: AbortSignal }) => Promise<R>;

export type RunOutcome<R> = { readonly status: 'done'; readonly result: R } | { readonly status: 'aborted' } | { readonly status: 'error'; readonly error: unknown };

export interface RequestRunner<Q, R> {
    /** Starts a request and cancels the previous one. A cancelled request resolves to `aborted`. */
    run(query: Q): Promise<RunOutcome<R>>;
    /** Cancels the request in progress, if any. */
    abort(): void;
}
