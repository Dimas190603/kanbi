import { describe, it, expect } from 'vitest';
import { parseWipLimit, getColumnChanges } from '../../src/core/columnChanges';

describe('parseWipLimit', () => {
  it.each(['', ' ', null, undefined])(
    'Kosng (%j) berarti tanpa batas',
    (raw) => {
      expect(parseWipLimit(raw)).toEqual({ ok: true, value: null });
    }
  );

  it('Membaca bilangan bulat, termasuk dengan spasi di tepi', () => {
    expect(parseWipLimit('3')).toEqual({ ok: true, value: 3 });
    expect(parseWipLimit(' 7 ')).toEqual({ ok: true, value: 7 });
  });

  it.each(['0', '-2', '2.5', '1e3', '0x10', 'abc', '99999999999999999999'])(
    'menolak %s',
    (raw) => {
      const result = parseWipLimit(raw);
      expect(result.ok).toBe(false);
      expect(result.error).toContain('The WIP limit');
    }
  );
});

describe('getColumnChanges', () => {
  const column = { id: 'col-1', name: 'To Do', wipLimit: null };

  it('Mengembalikan object kosong kalau tidak ada yang berubah', () => {
    expect(getColumnChanges(column, { name: 'To Do', wipLimit: null })).toEqual(
      {}
    );
  });

  it('Hanya memuat name kalau hanya name yang berubah', () => {
    expect(getColumnChanges(column, { name: 'Done', wipLimit: null })).toEqual({
      name: 'Done',
    });
  });

  it('Hanya memuat wipLimit kalau hanya wipLimit yang berubah', () => {
    expect(getColumnChanges(column, { name: 'To Do', wipLimit: 3 })).toEqual({
      wipLimit: 3,
    });
  });

  it('Memuat keduanya kalau keduanya berubah', () => {
    expect(getColumnChanges(column, { name: 'Done', wipLimit: 5 })).toEqual({
      name: 'Done',
      wipLimit: 5,
    });
  });

  it('wipLimit undefined pada data lama dianggap sama dengan null', () => {
    const legacy = { id: 'col-1', name: 'Done' };
    expect(getColumnChanges(legacy, { name: 'Done', wipLimit: null })).toEqual(
      {}
    );
  });
});
