import { describe, it, expect, beforeEach } from 'vitest';
import Store from '../../src/core/Store';
import { createInitialState } from '../../src/core/initialState';
import { LastColumnError } from '../../src/core/columnRules';
import DeleteColumnCommand from '../../src/commands/DeleteColumnCommand';

const makeCard = (id, columnId) => ({
  id,
  title: id,
  description: '',
  columnId,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: null,
});

function makeStore() {
  const base = createInitialState();
  return new Store({
    ...base,
    cards: {
      a: makeCard('a', 'col-progress'),
      b: makeCard('b', 'col-progress'),
      c: makeCard('c', 'col-done'),
    },
    columns: {
      ...base.columns,
      'col-progress': { ...base.columns['col-progress'], cardIds: ['a', 'b'] },
      'col-done': { ...base.columns['col-done'], cardIds: ['c'] },
    },
  });
}

describe('DeleteColumnCommand', () => {
  let store;
  beforeEach(() => {
    store = makeStore();
  });

  it('Removes the column, its cards, and its order entry', () => {
    new DeleteColumnCommand(store, 'col-progress').execute();
    const state = store.getState();

    expect(state.columns['col-progress']).toBeUndefined();
    expect(state.cards.a).toBeUndefined();
    expect(state.cards.b).toBeUndefined();
    expect(state.cards.c).toBeDefined();
    expect(state.columnOrder).toEqual(['col-todo', 'col-done']);
  });

  it('Undo restores the exact previous state(index, cards, card order)', () => {
    const before = store.getState();
    const command = new DeleteColumnCommand(store, 'col-progress');
    command.execute();
    command.undo();

    expect(store.getState()).toEqual(before);
    expect(store.getState().columnOrder).toEqual([
      'col-todo',
      'col-progress',
      'col-done',
    ]);
  });

  it('Redo after undo gives the same result as the first execute', () => {
    const command = new DeleteColumnCommand(store, 'col-progress');
    command.execute();
    const afterFirst = store.getState();
    command.undo();
    command.execute();

    expect(store.getState()).toEqual(afterFirst);
  });

  it('Refuses to delete the last remaining column and leaves state untouched', () => {
    new DeleteColumnCommand(store, 'col-todo').execute();
    new DeleteColumnCommand(store, 'col-progress').execute();
    const before = store.getState();

    expect(() => new DeleteColumnCommand(store, 'col-done').execute()).toThrow(
      LastColumnError
    );
    expect(store.getState()).toBe(before);
  });

  it('Throws when the column does not exist', () => {
    expect(() => new DeleteColumnCommand(store, 'nope').execute()).toThrow();
  });
});
