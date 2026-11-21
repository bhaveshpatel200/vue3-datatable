import { describe, expect, it } from 'vitest';
import { escapeCsvValue, toCsv } from '.';
import type { CsvColumn } from '.';

describe('escapeCsvValue', () => {
    it('leaves plain values alone', () => {
        expect(escapeCsvValue('John')).toBe('John');
        expect(escapeCsvValue(42)).toBe('42');
        expect(escapeCsvValue(null)).toBe('');
    });

    it('quotes values with separators, quotes or line breaks', () => {
        expect(escapeCsvValue('Doe, John')).toBe('"Doe, John"');
        expect(escapeCsvValue('say "hi"')).toBe('"say ""hi"""');
        expect(escapeCsvValue('two\nlines')).toBe('"two\nlines"');
    });

    it.each(['=SUM(A1:A9)', '+1', '-1+1', '@cmd', '\tx', '\rx'])('neutralizes text that could run as a formula: %j', (value) => {
        expect(escapeCsvValue(value).replace(/^"/, '')).toMatch(/^'/);
    });

    it('keeps negative numbers as numbers', () => {
        expect(escapeCsvValue(-5)).toBe('-5');
    });
});

describe('toCsv', () => {
    interface Row {
        name: string;
        age: number;
        address: { city: string };
    }
    const rows: Row[] = [
        { name: 'John', age: 28, address: { city: 'New York' } },
        { name: '=HYPERLINK("x")', age: -1, address: { city: 'London' } },
    ];
    const columns: CsvColumn<Row>[] = [
        { field: 'name', title: 'Name', format: undefined },
        { field: 'age', title: '', format: undefined },
        { field: 'address.city', title: 'City', format: (value) => `City: ${String(value)}` },
    ];

    it('writes a header and one line per row', () => {
        expect(toCsv(rows, columns)).toBe(['Name,age,City', 'John,28,City: New York', `"'=HYPERLINK(""x"")",-1,City: London`].join('\r\n'));
    });

    it('supports another delimiter and no header', () => {
        expect(toCsv(rows.slice(0, 1), columns, { delimiter: ';', includeHeader: false })).toBe('John;28;City: New York');
    });

    it('falls back to a comma for unsafe delimiters', () => {
        expect(toCsv(rows.slice(0, 1), columns, { delimiter: '"', includeHeader: false })).toBe('John,28,City: New York');
    });
});
