import Command from '../core/Command.js';

const EDITABLES_FIELD = ['name', 'wipLimit'];

function validateChanges(changes) {
  if ('name' in changes) {
    if (typeof changes.name !== 'string' || changes.name.trim() === '') {
      throw new Error('EditColumnCommand: name must be a non-empty string.');
    }
  }

  if ('wipLimit' in changes) {
    const { wipLimit } = changes;
    const isValid =
      wipLimit === null || (Number.isInteger(wipLimit) && wipLimit >= 1);

    if (!isValid) {
      throw new Error(
        `EditColumnCommand: wipLimit must be null or an integer >= 1, diterima: ${String(wipLimit)}`
      );
    }
  }
}

export default class EditColumnCommand extends Command {
  constructor(store, columnId, changes) {
    super();
    this.store = store;
    this.columnId = columnId;
    this.changes = Object.fromEntries(
      Object.entries(changes).filter(([key]) => EDITABLES_FIELD.includes(key))
    );

    validateChanges(this.changes);
    this.oldValues = {};
  }

  execute() {
    const state = this.store.getState();
    const column = this.#getColumn(state);

    this.oldValues = {};
    Object.keys(this.changes).forEach((key) => {
      this.oldValues[key] = column[key];
    });

    this.#save(state, { ...column, ...this.changes });
  }

  undo() {
    const state = this.store.getState();
    const column = this.#getColumn(state);

    this.#save(state, { ...column, ...this.oldValues });
  }

  #getColumn(state) {
    const column = state.columns[this.columnId];
    if (!column) {
      throw new Error(
        `EditColumnCommand: Column "${this.columnId}" not found!`
      );
    }
    return column;
  }

  #save(state, column) {
    this.store.setState({
      ...state,
      columns: { ...state.columns, [this.columnId]: column },
    });
  }
}
