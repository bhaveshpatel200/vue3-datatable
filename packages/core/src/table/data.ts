import { createRequestRunner } from '../features/data-source';
import type { RequestRunner } from '../features/data-source';
import { isRecord } from '../kernel';
import type { Emitter } from '../kernel';
import type { DataSource, DataSourceResult, DataTableEvents, DataTableQuery } from './types';

/** Loads pages from `dataSource` and tracks the loading state. */
export interface DataController<TRow extends object> {
    result(): DataSourceResult<TRow> | undefined;
    loading(): boolean;
    load(): void;
    abort(): void;
}

export interface DataControllerContext<TRow extends object> {
    readonly source: () => DataSource<TRow> | undefined;
    readonly query: () => DataTableQuery;
    readonly emitter: Emitter<DataTableEvents<TRow>>;
    readonly notify: () => void;
}

/** Server responses are untrusted too: `rows` must be an array and `total` a non-negative number. */
function isValidResult<TRow>(value: unknown): value is DataSourceResult<TRow> {
    return isRecord(value) && Array.isArray(value.rows) && typeof value.total === 'number' && Number.isFinite(value.total) && value.total >= 0;
}

export function createDataController<TRow extends object>(ctx: DataControllerContext<TRow>): DataController<TRow> {
    let runner: RequestRunner<DataTableQuery, DataSourceResult<TRow>> | undefined;
    let runnerSource: DataSource<TRow> | undefined;
    let result: DataSourceResult<TRow> | undefined;
    let loading = false;

    const setLoading = (value: boolean): void => {
        if (loading === value) return;
        loading = value;
        ctx.emitter.emit('loadingChange', { loading: value });
        ctx.notify();
    };

    const getRunner = (source: DataSource<TRow>): RequestRunner<DataTableQuery, DataSourceResult<TRow>> => {
        if (!runner || runnerSource !== source) {
            runner?.abort();
            runner = createRequestRunner(source);
            runnerSource = source;
        }
        return runner;
    };

    return {
        result: () => result,
        loading: () => loading,
        load() {
            const source = ctx.source();
            if (!source) return;
            setLoading(true);
            void getRunner(source)
                .run(ctx.query())
                .then((outcome) => {
                    if (outcome.status === 'aborted') return;
                    if (outcome.status === 'done' && isValidResult<TRow>(outcome.result)) {
                        result = outcome.result;
                    } else {
                        ctx.emitter.emit('dataError', { error: outcome.status === 'error' ? outcome.error : new TypeError('dataSource must resolve to { rows: [], total: number }.') });
                    }
                    setLoading(false);
                    ctx.notify();
                });
        },
        abort() {
            runner?.abort();
            setLoading(false);
        },
    };
}
