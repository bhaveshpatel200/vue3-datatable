/**
 * Caches the last result of `compute`. The cached result is reused while every dependency in the
 * array is unchanged (`Object.is`).
 */
export function memo<D extends readonly unknown[], R>(compute: (deps: D) => R): (deps: D) => R {
    let cache: { readonly deps: D; readonly result: R } | undefined;
    return (deps: D): R => {
        const previous = cache;
        if (previous?.deps.length === deps.length && deps.every((dep, index) => Object.is(dep, previous.deps[index]))) {
            return previous.result;
        }
        const result = compute(deps);
        cache = { deps, result };
        return result;
    };
}
