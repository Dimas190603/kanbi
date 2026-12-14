import { describe, it, expect, assert } from 'vitest';
import {
  isColumnFull,
  isColumnOverLimit,
  assertCanAcceptCard,
  WipLimitError,
} from '../../src/core/wipLimit';

const col = (cardCount, wipLimit) => ({
  id: 'col-1',
  name: 'Doing',
  cardIds: Array.from({ length: cardCount }, (_, i) => `card-${i}`),
  wipLimit,
});

describe('isColumnFull', () => {
  it.each([null, undefined])('Tanpa batas (%s) tidak pernah penuh', (limit) => {
    expect(isColumnFull(col(50, limit))).toBe(false);
  });

  it('Belum penuh kalau jumlah dibawah batas', () => {
    expect(isColumnFull(col(2, 3))).toBe(false);
  });

  it('Penuh kalau jumlah sama dengan batas', () => {
    expect(isColumnFull(col(3, 3))).toBe(true);
  });

  it('Juga dianggap penuh kalau melebihi batas', () => {
    expect(isColumnFull(col(4, 3))).toBe(true);
  });
});

describe('isColumnOverLimit', () => {
  it('Tidak melebihi kalau jumlah sama dengan batas', () => {
    expect(isColumnOverLimit(col(3, 3))).toBe(false);
  });

  it('Melebihi kalau jumlah lebih besar dari batas', () => {
    expect(isColumnOverLimit(col(4, 3))).toBe(true);
  });

  it('Tanpa batas tidak pernah melebihi', () => {
    expect(isColumnOverLimit(col(40, null))).toBe(false);
  });
});

describe('assertCanAcceptCard', () => {
  it('Melempar WipLimitError yang menyebut nama kolom dan batas', () => {
    expect(() => assertCanAcceptCard(col(3, 3))).toThrow(WipLimitError);
    expect(() => assertCanAcceptCard(col(3, 3))).toThrow('Doing');
    expect(() => assertCanAcceptCard(col(3, 3))).toThrow('3');
  });

  it('error membawa columnId dan merupakan turunan Error', () => {
    try {
      assertCanAcceptCard(col(3, 3));
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('WipLimitError');
      expect(error.columnId).toBe('col-1');
    }
  });

  it('Tidak melempar error kalau masih ada ruang atau tidak terbatas', () => {
    expect(() => assertCanAcceptCard(col(2, 3))).not.toThrow();
    expect(() => assertCanAcceptCard(col(30, null))).not.toThrow();
  });
});
