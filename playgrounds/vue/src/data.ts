/** Sample rows, the same on every load, so screenshots are stable. */
export interface User {
    id: number;
    name: string;
    email: string;
    age: number;
    dob: string;
    isActive: boolean;
    address: { city: string };
}

const FIRST = ['Caroline', 'Celeste', 'Tillman', 'Daisy', 'Weber', 'Buckley', 'Latoya', 'Kate', 'Marva', 'Peck', 'Haley', 'Odessa'];
const LAST = ['Jensen', 'Cummings', 'Forbes', 'Whitley', 'Bishop', 'Townsend', 'Bradshaw', 'Lindsay', 'Sandoval', 'Mueller'];
const CITIES = ['Paris', 'London', 'Berlin', 'Madrid', 'Rome', 'Lisbon', 'Vienna'];

export const users: User[] = Array.from({ length: 57 }, (_, index) => {
    const first = FIRST[index % FIRST.length] ?? 'Ann';
    const last = LAST[(index * 7) % LAST.length] ?? 'Lee';
    const month = String((index % 12) + 1).padStart(2, '0');
    const day = String((index % 28) + 1).padStart(2, '0');
    return {
        id: index + 1,
        name: `${first} ${last}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
        age: 18 + ((index * 13) % 50),
        dob: `${String(1960 + ((index * 3) % 40))}-${month}-${day}`,
        isActive: index % 3 !== 0,
        address: { city: CITIES[index % CITIES.length] ?? 'Paris' },
    };
});

function sortText(user: User, field: string): string {
    if (field === 'address.city') return user.address.city;
    const value = user[field as Exclude<keyof User, 'address'>];
    return String(value);
}

/** A pretend API: filters, sorts and pages on the "server" after a short delay. */
export function fakeApi(
    query: { offset: number; pageSize: number; search: string; sorting: readonly { field: string; direction: 'asc' | 'desc' }[] },
    signal: AbortSignal,
): Promise<{ rows: User[]; total: number }> {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            const term = query.search.toLowerCase();
            let rows = users.filter((user) => !term || user.name.toLowerCase().includes(term) || user.email.includes(term));
            const sort = query.sorting[0];
            if (sort) {
                const direction = sort.direction === 'asc' ? 1 : -1;
                rows = [...rows].sort((a, b) => sortText(a, sort.field).localeCompare(sortText(b, sort.field), undefined, { numeric: true }) * direction);
            }
            resolve({ rows: rows.slice(query.offset, query.offset + query.pageSize), total: rows.length });
        }, 400);
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
        });
    });
}
