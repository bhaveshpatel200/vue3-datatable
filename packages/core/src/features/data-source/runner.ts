import type { Fetcher, RequestRunner, RunOutcome } from './types';

/**
 * Runs one request at a time. Starting a new request aborts the previous one, so an old, slow
 * response can never overwrite a newer one.
 */
export function createRequestRunner<Q, R>(fetcher: Fetcher<Q, R>): RequestRunner<Q, R> {
    let controller: AbortController | undefined;

    return {
        async run(query: Q): Promise<RunOutcome<R>> {
            controller?.abort();
            const current = new AbortController();
            controller = current;
            try {
                const result = await fetcher(query, { signal: current.signal });
                return current.signal.aborted ? { status: 'aborted' } : { status: 'done', result };
            } catch (error) {
                return current.signal.aborted ? { status: 'aborted' } : { status: 'error', error };
            } finally {
                if (controller === current) controller = undefined;
            }
        },
        abort() {
            controller?.abort();
            controller = undefined;
        },
    };
}
