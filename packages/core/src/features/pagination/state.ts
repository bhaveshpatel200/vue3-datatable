import { clamp, isRecord } from '../../kernel';
import type { PaginationInfo, PaginationInput } from './types';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 10_000;

/** The page-number buttons to show: a window of `count` pages around the current one (the v3 algorithm). */
export function pageWindow(page: number, maxPage: number, count: number): number[] {
    const size = Math.max(1, Math.floor(count));
    let start = 1;
    let end = maxPage;
    if (size < maxPage) {
        start = Math.max(page - Math.floor(size / 2), 1);
        end = start + size - 1;
        if (end > maxPage) {
            end = maxPage;
            start = end - size + 1;
        }
    }
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export function getPagination(input: PaginationInput): PaginationInfo {
    const total = Math.max(0, Math.floor(input.total));
    const pageSize = input.enabled ? Math.max(1, Math.floor(input.pageSize)) : Math.max(total, 1);
    const maxPage = Math.max(Math.ceil(total / pageSize), 1);
    const page = clamp(Math.floor(input.page) || 1, 1, maxPage);
    return {
        page,
        pageSize,
        maxPage,
        start: total === 0 ? 0 : (page - 1) * pageSize + 1,
        end: Math.min(page * pageSize, total),
        pages: pageWindow(page, maxPage, input.windowSize),
    };
}

const isWholeNumber = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

/** Validates pagination from outside. Invalid values fall back to page 1 and the default page size. */
export function sanitizePagination(input: unknown): { readonly page: number; readonly pageSize: number } {
    const source = isRecord(input) ? input : {};
    return {
        page: isWholeNumber(source.page, 1, Number.MAX_SAFE_INTEGER) ? source.page : 1,
        pageSize: isWholeNumber(source.pageSize, 1, MAX_PAGE_SIZE) ? source.pageSize : DEFAULT_PAGE_SIZE,
    };
}
