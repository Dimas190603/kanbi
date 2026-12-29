export class LastColumnError extends Error {
  constructor() {
    super('The board needs at least one column!');
    this.name = 'LastColumnError';
  }
}

export function assertCanDeleteColumn(state) {
  if (state.columnOrder.length <= 1) throw new LastColumnError();
}
