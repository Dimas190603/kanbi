import { describe, it, expect, beforeEach, vi } from 'vitest';
import Store from '../../src/core/Store.js';
import Card from '../../src/models/Card.js';
import Column from '../../src/models/Column.js';
import CreateCardCommand from '../../src/commands/CreateCardCommand.js';
import { WipLimitError } from '../../src/core/wipLimit.js';

describe('CreateCardCommand', () => {
  let initialColumn;
  let store;
  let newCard;

  beforeEach(() => {
    initialColumn = new Column({ id: 'col-1', name: 'To Do', cardIds: [] });
    store = new Store({
      board: { id: 'board-1', name: 'Test Board' },
      cards: {},
      columns: { [initialColumn.id]: initialColumn },
      columnOrder: ['col-1'],
    });
    newCard = new Card({
      id: 'card-1',
      title: 'Card Pertama',
      description: 'Deskripsi test',
      columnId: 'col-1',
    });
  });

  it('menambahkan card baru ke dalam cards tanpa mutasi data lama', () => {
    new CreateCardCommand(store, newCard).execute();

    const state = store.getState();
    expect(state.cards['card-1']).toEqual(newCard);
    expect(state.columns['col-1'].cardIds).toEqual(['card-1']);
    expect(initialColumn.cardIds).toEqual([]);
  });

  it('mengembalikan state seperti semula setelah di-undo', () => {
    const command = new CreateCardCommand(store, newCard);
    command.execute();
    command.undo();

    const state = store.getState();
    expect(state.cards['card-1']).toBeUndefined();
    expect(state.cards).toEqual({});
    expect(state.columns['col-1'].cardIds).toEqual([]);
  });
});

describe('CreateCardCommand dan WIP limit', () => {
  const makeStore = (wipLimit, cardIds) => {
    const cards = Object.fromEntries(
      cardIds.map((id) => [
        id,
        new Card({ id, title: id, description: '', columnId: 'col-1' }),
      ])
    );

    return new Store({
      board: { id: 'board-1', name: 'Test' },
      cards,
      columns: {
        'col-1': new Column({ id: 'col-1', name: 'Doing', cardIds, wipLimit }),
      },
      columnOrder: ['col-1'],
    });
  };

  const newCard = () =>
    new Card({ id: 'New', title: 'New', description: '', columnId: 'col-1' });

  it('Menolak card baru kalau kolom sudah penuh', () => {
    const store = makeStore(2, ['a', 'b']);
    expect(() => new CreateCardCommand(store, newCard()).execute()).toThrow(
      WipLimitError
    );
  });

  it('Menolak card baru kalau kolom melebihi batas', () => {
    const store = makeStore(1, ['a', 'b']);
    expect(() => new CreateCardCommand(store, newCard()).execute()).toThrow(
      WipLimitError
    );
  });

  it('Penolakan tidak mengubah state dan tidak memanggil listener', () => {
    const store = makeStore(2, ['a', 'b']);
    const listener = vi.fn();
    store.subscribe(listener);

    expect(() => new CreateCardCommand(store, neCard()).execute()).toThrow();

    expect(store.getState().columns['col-1'].cardIds).toEqual(['a', 'b']);
    expect(store.getState().cards.new).toBeUndefined();
    expect(listener).not.toHaveBeenCalled();
  });

  it('Menerima card baru kalau masih ada ruang', () => {
    const store = makeStore(3, ['a', 'b']);
    new CreateCardCommand(store, newCard()).execute();

    expect(store.getState().columns['col-1'].cardIds).toEqual([
      'a',
      'b',
      'New',
    ]);
  });
});
