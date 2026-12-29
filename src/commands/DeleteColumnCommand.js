import Command from '../core/Command.js';
import { assertCanDeleteColumn } from '../core/columnRules.js';

export default class DeleteColumnCommand extends Command {
  constructor(store, columnId) {
    super();
    this.store = store;
    this.columnId = columnId;
    this.deletedColumn = null;
    this.deletedIndex = null;
    this.deletedCards = [];
  }

  execute() {
    const state = this.store.getState();
    const column = state.columns[this.columnId];

    if (!column) {
      throw new Error(`Column ${column.name} not found!`);
    }

    assertCanDeleteColumn(state);

    this.deletedColumn = column;
    this.deletedIndex = state.columnOrder.indexOf(this.columnId);
    this.deletedCards = column.cardIds.map((id) => state.cards[id]);

    const { [this.columnId]: removed, ...columns } = state.columns;
    const cards = { ...state.cards };
    for (const id of column.cardIds) {
      delete cards[id];
    }

    this.store.setState({
      ...state,
      cards,
      columns,
      columnOrder: state.columnOrder.filter((id) => id !== this.columnId),
    });
  }

  undo() {
    const state = this.store.getState();
    const cards = { ...state.cards };
    for (const card of this.deletedCards) {
      cards[card.id] = card;
    }

    this.store.setState({
      ...state,
      cards,
      columns: { ...state.columns, [this.columnId]: this.deletedColumn },
      columnOrder: [
        ...state.columnOrder.slice(0, this.deletedIndex),
        this.columnId,
        ...state.columnOrder.slice(this.deletedIndex),
      ],
    });
  }
}
