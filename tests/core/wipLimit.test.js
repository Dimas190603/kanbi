import { describe, it, expect, assert } from 'vitest';
import {
  isColumnFull,
  isColumnOverLimit,
  assertCanAcceptCard,
  WipLimitError,
  getWipStatus,
  canMoveCardToColumn,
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

describe('getWipStatus', () => {
  it.each([null, undefined])('Tanpa batas (%s) -> none', (limit) => {
    expect(getWipStatus(col(50, limit))).toBe('none');
  });

  it('Jika jumlah card dibawah batas -> ok', () => {
    expect(getWipStatus(col(2, 3))).toBe('ok');
  });

  it('Jika jumlah card sama dengan batas -> full', () => {
    expect(getWipStatus(col(3, 3))).toBe('full');
  });

  it('Jika jumlah card melebihi batas -> over', () => {
    expect(getWipStatus(col(6, 5))).toBe('over');
  });
});

describe('canMoveCardToColumn', () => {
  const state = {
    columns: {
      a: { id: 'a', name: 'A', cardIds: ['c1', 'c2'], wipLimit: 2 },
      b: { id: 'b', name: 'B', cardIds: ['c3'], wipLimit: 2 },
      c: { id: 'c', name: 'C', cardIds: ['c4', 'c5', 'c6'], wipLimit: 2 },
      d: { id: 'd', name: 'D', cardIds: [], wipLimit: null },
    },
  };

  it('Mengurutkan ulang card didalam kolom yang sama selalu boleh, termasuk kolom yang sudah penuh dan melebihi batas', () => {
    expect(canMoveCardToColumn(state, 'c1', 'a')).toBe(true);
    expect(canMoveCardToColumn(state, 'c5', 'c')).toBe(true);
  });

  it('Boleh memindahkan card ke kolom yang masih ada ruang', () => {
    expect(canMoveCardToColumn(state, 'c4', 'b')).toBe(true);
  });

  it('Ditolak memindahkan card ke kolom yang sudah penuh', () => {
    expect(canMoveCardToColumn(state, 'c4', 'a')).toBe(false);
  });

  it('Ditolak memindahkan card ke kolom yang sudah melebihi batas', () => {
    expect(canMoveCardToColumn(state, 'c2', 'c')).toBe(false);
  });

  it('Boleh memindahkan card ke kolom yang tidak memiliki batas', () => {
    expect(canMoveCardToColumn(state, 'c6', 'd')).toBe(true);
  });

  it('Ditolak memindahkan card ke kolom yang tidak ada', () => {
    expect(canMoveCardToColumn(state, 'c5', '404')).toBe(false);
  });
});
