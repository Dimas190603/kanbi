import { describe, it, expect } from 'vitest';
import Store from '../../src/core/Store.js';
import { createInitialState } from '../../src/core/initialState.js';
import CreateColumnCommand from '../../src/commands/CreateColumnCommand.js';

const newColumn = () => ({
  id: 'col-new',
  name: 'Review',
  cardIds: [],
  wipLimit: null,
});

describe('CreateColumnCommand', () => {
  it('Adds the column at the end by default', () => {
    const store = new Store(createInitialState());
    new CreateColumnCommand(store, newColumn()).execute();
    const state = store.getState();

    expect(state.columns['col-new'].name).toBe('Review');
    expect(state.columnOrder.at(-1)).toBe('col-new');
  });

  it('Insert at the given index', () => {
    const store = new Store(createInitialState());
    new CreateColumnCommand(store, newColumn(), 1).execute();
    const state = store.getState();

    expect(state.columnOrder[1]).toBe('col-new');
  });

  it('Undo restores the exact previous state', () => {
    const store = new Store(createInitialState());
    const before = store.getState();
    const command = new CreateColumnCommand(store, newColumn(), 1);
    command.execute();
    command.undo();

    expect(store.getState()).toEqual(before);
  });

  it('Rejects an empty name', () => {
    const store = new Store(createInitialState());
    expect(
      () => new CreateColumnCommand(store, { ...newColumn(), name: ' ' })
    ).toThrow();
  });
});
