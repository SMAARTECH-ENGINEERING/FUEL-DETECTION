const { toCsv } = require('../src/utils/csv');

describe('utils/csv (unit)', () => {
  it('returns an empty string for no rows', () => {
    expect(toCsv([])).toBe('');
    expect(toCsv(null)).toBe('');
    expect(toCsv(undefined)).toBe('');
  });

  it('builds a header row from the first row\'s keys, then one line per row', () => {
    const csv = toCsv([
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ]);
    expect(csv).toBe('name,age\nAlice,30\nBob,25');
  });

  it('renders null/undefined values as empty fields, not the string "null"', () => {
    const csv = toCsv([{ a: 1, b: null, c: undefined }]);
    expect(csv).toBe('a,b,c\n1,,');
  });

  it('quotes and escapes a value containing a comma', () => {
    const csv = toCsv([{ note: 'Oil change, tire rotation' }]);
    expect(csv).toBe('note\n"Oil change, tire rotation"');
  });

  it('quotes and doubles internal quotes for a value containing a double quote', () => {
    const csv = toCsv([{ note: 'He said "stop"' }]);
    expect(csv).toBe('note\n"He said ""stop"""');
  });

  it('quotes a value containing a newline', () => {
    const csv = toCsv([{ note: 'line one\nline two' }]);
    expect(csv).toBe('note\n"line one\nline two"');
  });

  it('leaves plain numeric and simple string values unquoted', () => {
    const csv = toCsv([{ count: 5, label: 'ok' }]);
    expect(csv).toBe('count,label\n5,ok');
  });
});
