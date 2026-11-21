const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** False for keys that could reach `Object.prototype` when used on a plain object. */
export function isSafeKey(key: string): boolean {
    return !UNSAFE_KEYS.has(key);
}

/** True for objects that aren't arrays or `null`. */
export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The value as an array, or an empty array when it isn't one. */
export function toArray(value: unknown): readonly unknown[] {
    return Array.isArray(value) ? (value as unknown[]) : [];
}

/** Reads `record[key]` only when it's the record's own property. */
export function own<V>(record: Readonly<Record<string, V>>, key: string): V | undefined {
    return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** An empty lookup object with no prototype, safe to fill with keys from outside. */
export function createLookup<V>(): Record<string, V> {
    return Object.create(null) as Record<string, V>;
}

/** Reads a dot path (`'address.city'`) from a value. Missing or unsafe segments give `undefined`. */
export function getValue(source: unknown, path: string): unknown {
    if (path === '') return undefined;
    let current: unknown = source;
    for (const key of path.split('.')) {
        if (!isSafeKey(key) || typeof current !== 'object' || current === null) return undefined;
        current = (current as Record<string, unknown>)[key];
    }
    return current;
}

/** The object's properties, all optional and none of them `undefined`. */
export type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

/** A copy of the object without the properties whose value is `undefined`. */
export function withoutUndefined<T extends object>(value: T): Defined<T> {
    return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Defined<T>;
}

export function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}
