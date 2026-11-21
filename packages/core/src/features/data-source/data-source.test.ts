import { describe, expect, it } from 'vitest';
import { createRequestRunner } from '.';

const deferred = <T>(): { promise: Promise<T>; resolve: (value: T) => void } => {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
        resolve = done;
    });
    return { promise, resolve };
};

describe('createRequestRunner', () => {
    it('returns the result of a request', async () => {
        const runner = createRequestRunner((query: number) => Promise.resolve(query * 2));
        await expect(runner.run(21)).resolves.toEqual({ status: 'done', result: 42 });
    });

    it('aborts the previous request when a new one starts', async () => {
        const slow = deferred<string>();
        const signals: AbortSignal[] = [];
        const runner = createRequestRunner((query: string, { signal }) => {
            signals.push(signal);
            return query === 'old' ? slow.promise : Promise.resolve(query);
        });

        const first = runner.run('old');
        const second = runner.run('new');
        slow.resolve('old');

        await expect(second).resolves.toEqual({ status: 'done', result: 'new' });
        await expect(first).resolves.toEqual({ status: 'aborted' });
        expect(signals[0]?.aborted).toBe(true);
    });

    it('reports errors, but not errors caused by aborting', async () => {
        const runner = createRequestRunner((_query: undefined, { signal }) => {
            if (signal.aborted) throw new Error('aborted');
            return Promise.reject(new Error('server down'));
        });
        const outcome = await runner.run(undefined);
        expect(outcome).toMatchObject({ status: 'error' });
    });

    it('can abort the request in progress', async () => {
        const slow = deferred<string>();
        const runner = createRequestRunner(() => slow.promise);
        const pending = runner.run(undefined);
        runner.abort();
        slow.resolve('late');
        await expect(pending).resolves.toEqual({ status: 'aborted' });
    });
});
