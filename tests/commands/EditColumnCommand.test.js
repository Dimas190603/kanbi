import { describe, it, expect, vi } from 'vitest';
import Store from '../../src/core/Store.js';
import Column from '../../src/models/Column.js';
import EditColumnCommand from '../../src/commands/EditColumnCommand';

function setup() {
  const column = new Column({
    id: 'col-1',
    name: 'To Do',
    cardIds: ['a', 'b'],
    wipLimit: null,
  });

  const otherColumn = new Column({
    id: 'col-2',
    name: 'Done',
    cardIds: [],
    wipLimit: 5,
  });

  const store = new Store({
    board: { id: 'board-1', name: 'Task Board' },
    cards: { a: { id: 'a' }, b: { id: 'b' } },
    columns: { 'col-1': column, 'col-2': otherColumn },
    columnOrder: ['col-1', 'col-2'],
  });

  return { store, column };
}

const columnOf = (store, id = 'col-1') => store.getState().columns[id];

describe('EditColumnCommand', () => {
  it('Mengubah name tanpa mengubah cardIds, wipLimit dan kolom lain', () => {
    const { store } = setup();
    new EditColumnCommand(store, 'col-1', { name: 'Backlog' }).execute();

    expect(columnOf(store).name).toBe('Backlog');
    expect(columnOf(store).cardIds).toEqual(['a', 'b']);
    expect(columnOf(store).wipLimit).toBeNull();
    expect(columnOf(store, 'col-2').name).toBe('Done');
    expect(columnOf(store, 'col-2').wipLimit).toBe(5);
  });

  it('Mengubah wipLimit ke angka lalu kembali ke null', () => {
    const { store } = setup();
    new EditColumnCommand(store, 'col-1', { wipLimit: 3 }).execute();
    expect(columnOf(store).wipLimit).toBe(3);

    new EditColumnCommand(store, 'col-1', { wipLimit: null }).execute();
    expect(columnOf(store).wipLimit).toBeNull();
  });

  it('Mengubah name dan wipLimit sekaligus', () => {
    const { store } = setup();
    new EditColumnCommand(store, 'col-1', {
      name: 'In Progress',
      wipLimit: 5,
    }).execute();

    expect(columnOf(store).name).toBe('In Progress');
    expect(columnOf(store).wipLimit).toBe(5);
  });

  it('Menerima wipLimit dibawah jumlah card (kolom hanya melebihi batas)', () => {
    const { store } = setup();
    new EditColumnCommand(store, 'col-1', { wipLimit: 1 }).execute();

    expect(columnOf(store).wipLimit).toBe(1);
    expect(columnOf(store).cardIds).toEqual(['a', 'b']);
  });

  it('undo mengembalikan nilai awal', () => {
    const { store } = setup();
    const command = new EditColumnCommand(store, 'col-1', {
      name: 'New',
      wipLimit: 5,
    });

    command.execute();
    command.undo();

    expect(columnOf(store).name).toBe('To Do');
    expect(columnOf(store).wipLimit).toBeNull();
  });

  it('Dua edit berturut-turut: undo satu per satu kembali ke B lalu ke A', () => {
    const { store } = setup();
    const first = new EditColumnCommand(store, 'col-1', { name: 'B' });
    const second = new EditColumnCommand(store, 'col-1', { name: 'C' });

    first.execute();
    second.execute();

    second.undo();
    expect(columnOf(store).name).toBe('B');

    first.undo();
    expect(columnOf(store).name).toBe('To Do');
  });

  it('Mengabaikan field diluar whitelist (id, cardIds)', () => {
    const { store } = setup();
    new EditColumnCommand(store, 'col-1', {
      id: 'Hack',
      name: 'X',
      cardIds: ['z'],
    }).execute();

    expect(columnOf(store).name).toBe('X');
    expect(columnOf(store).id).toBe('col-1');
    expect(columnOf(store).cardIds).toEqual(['a', 'b']);
  });

  it('Tidak memutasi object kolom yang lama', () => {
    const { store, column } = setup();
    new EditColumnCommand(store, 'col-1', {
      name: 'New',
      wipLimit: 5,
    }).execute();

    expect(column.name).toBe('To Do');
    expect(column.wipLimit).toBeNull();
  });

  it('Memanggil listener Store tepat sekali per execute dan per undo', () => {
    const { store } = setup();
    const listener = vi.fn();
    store.subscribe(listener);

    const command = new EditColumnCommand(store, 'col-1', {
      name: 'New',
      wipLimit: 5,
    });
    command.execute();
    expect(listener).toHaveBeenCalledTimes(1);

    command.undo();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('Melempar error yang jelas kalau kolom tidak ada', () => {
    const { store } = setup();
    expect(() =>
      new EditColumnCommand(store, 'col-404', { name: 'X' }).execute()
    ).toThrow('col-404');
  });

  it.each([0, -3, 2.5, '5', NaN, Infinity, undefined])(
    'Menolak nilai wipLimit tidak valid: %s',
    (value) => {
      const { store } = setup();
      expect(
        () => new EditColumnCommand(store, 'col-1', { wipLimit: value })
      ).toThrow('wipLimit');
    }
  );

  it.each(['', ' ', 42, null])('Menolak name yang tidak valid: %j', (value) => {
    const { store } = setup();
    expect(
      () => new EditColumnCommand(store, 'col-1', { name: value })
    ).toThrow('name');
  });
});
