import type { PaginationInfo } from './types';

/** The rows of the current page. */
export function paginate<TRow>(rows: readonly TRow[], info: PaginationInfo): readonly TRow[] {
    const offset = (info.page - 1) * info.pageSize;
    if (offset === 0 && rows.length <= info.pageSize) return rows;
    return rows.slice(offset, offset + info.pageSize);
}
