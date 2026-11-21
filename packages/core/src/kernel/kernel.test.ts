import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearRegisteredPlugins, createEmitter, createStore, getRegisteredPlugins, getValue, memo, PLUGIN_API_VERSION, registerPlugins, resetWarnings, toDateKey, toNumber, toText, warnOnce } from '.';

describe('createStore', () => {
    it('notifies only on real changes', () => {
        const store = createStore({ a: 1, b: 'x' });
        const listener = vi.fn();
        store.subscribe(listener);
        expect(store.setState({ a: 1 })).toBe(false);
        expect(store.setState((state) => ({ a: state.a + 1 }))).toBe(true);
        expect(store.getState()).toEqual({ a: 2, b: 'x' });
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('notifies once per batch', () => {
        const store = createStore({ a: 1 });
        const listener = vi.fn();
        const unsubscribe = store.subscribe(listener);
        store.batch(() => {
            store.setState({ a: 2 });
            store.setState({ a: 3 });
        });
        expect(listener).toHaveBeenCalledTimes(1);
        unsubscribe();
        store.setState({ a: 4 });
        expect(listener).toHaveBeenCalledTimes(1);
    });
});

describe('createEmitter', () => {
    it('delivers events and stops after unsubscribing', () => {
        const emitter = createEmitter<{ ping: number }>();
        const handler = vi.fn();
        const off = emitter.on('ping', handler);
        emitter.emit('ping', 1);
        off();
        emitter.emit('ping', 2);
        expect(handler.mock.calls).toEqual([[1]]);
    });

    it('drops events outside the allowed list while `only` runs', () => {
        const emitter = createEmitter<{ a: number; b: number }>();
        const seen: string[] = [];
        emitter.on('a', () => seen.push('a'));
        emitter.on('b', () => seen.push('b'));
        emitter.only(['a'], () => {
            emitter.emit('a', 1);
            emitter.emit('b', 1);
        });
        emitter.emit('b', 2);
        expect(seen).toEqual(['a', 'b']);
    });
});

describe('memo', () => {
    it('reuses the result while the dependencies are the same', () => {
        const compute = vi.fn(([a, b]: readonly [number, number]) => a + b);
        const cached = memo(compute);
        expect(cached([1, 2])).toBe(3);
        expect(cached([1, 2])).toBe(3);
        expect(cached([2, 2])).toBe(4);
        expect(compute).toHaveBeenCalledTimes(2);
    });
});

describe('getValue', () => {
    it('reads nested paths and refuses prototype paths', () => {
        const row = { address: { city: 'London' } };
        expect(getValue(row, 'address.city')).toBe('London');
        expect(getValue(row, 'address.zip')).toBeUndefined();
        expect(getValue(row, 'missing.deep')).toBeUndefined();
        expect(getValue(row, '__proto__.polluted')).toBeUndefined();
        expect(getValue(row, 'constructor')).toBeUndefined();
        expect(getValue(row, '')).toBeUndefined();
    });
});

describe('value helpers', () => {
    it('reads ISO dates without shifting them', () => {
        expect(toDateKey('2024-03-01')).toBe('2024-03-01');
        expect(toDateKey('2024-03-01T23:59:59-08:00')).toBe('2024-03-01');
        expect(toDateKey(new Date(2024, 2, 1, 23, 0))).toBe('2024-03-01');
        expect(toDateKey('not a date')).toBe('');
        expect(toDateKey({})).toBe('');
    });

    it('reads numbers like parseFloat', () => {
        expect(toNumber('12.5 kg')).toBe(12.5);
        expect(toNumber('abc')).toBeUndefined();
        expect(toNumber(Number.POSITIVE_INFINITY)).toBeUndefined();
        expect(toNumber(true)).toBeUndefined();
    });

    it('turns values into comparison text', () => {
        expect(toText(null)).toBe('');
        expect(toText(42)).toBe('42');
        expect(toText(false)).toBe('false');
        expect(toText({ a: 1 })).toBe('');
    });
});

describe('plugin registry', () => {
    afterEach(() => {
        clearRegisteredPlugins();
        resetWarnings();
        vi.restoreAllMocks();
    });

    it('returns plugins registered for this API version', () => {
        registerPlugins([{ name: 'a' }]);
        expect(getRegisteredPlugins()).toEqual([{ name: 'a' }]);
    });

    it('ignores plugins built for another API version, with one warning', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        registerPlugins([{ name: 'future' }], PLUGIN_API_VERSION + 1);
        expect(getRegisteredPlugins()).toEqual([]);
        expect(getRegisteredPlugins()).toEqual([]);
        expect(warn).toHaveBeenCalledTimes(1);
    });

    it('logs each warning only once', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        warnOnce('same');
        warnOnce('same');
        expect(warn).toHaveBeenCalledTimes(1);
    });
});
