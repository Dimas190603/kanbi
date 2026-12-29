import Command from '../core/Command.js';

export default class CreateColumnCommand extends Command {
  constructor(store, column, index = null) {
    super();
    if (typeof column?.name !== 'string' || column.name.trim() === '') {
      throw new Error('Column name must be a non-empty string');
    }
    this.store = store;
    this.column = column;
    this.index = index;
  }

  execute() {
    const state = this.store.getState();
    const position = this.index ?? state.columnOrder.length;

    const columnOrder = [
      ...state.columnOrder.slice(0, position),
      this.column.id,
      ...state.columnOrder.slice(position),
    ];

    this.store.setState({
      ...state,
      columns: { ...state.columns, [this.column.id]: this.column },
      columnOrder,
    });
  }

  undo() {
    const state = this.store.getState();
    const { [this.column.id]: removed, ...columns } = state.columns;

    this.store.setState({
      ...state,
      columns,
      columnOrder: state.columnOrder.filter((id) => id !== this.column.id),
    });
  }
}
