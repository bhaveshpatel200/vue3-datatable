const MAX_SEARCH_LENGTH = 1000;

/** Validates a search text from outside. Anything that isn't a string becomes `''`; long text is cut. */
export function sanitizeSearch(input: unknown): string {
    return typeof input === 'string' ? input.slice(0, MAX_SEARCH_LENGTH) : '';
}
