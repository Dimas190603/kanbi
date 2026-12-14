const hasLimit = (column) => column.wipLimit != null;

export function isColumnFull(column) {
  return hasLimit(column) && column.cardIds.length >= column.wipLimit;
}

export function isColumnOverLimit(column) {
  return hasLimit(column) && column.cardIds.length > column.wipLimit;
}

export class WipLimitError extends Error {
  constructor(column) {
    super(
      `Column ${column.name} has reached its WIP limit (${column.wipLimit})`
    );

    this.name = 'WipLimitError';
    this.columnId = column.id;
    this.limit = column.wipLimit;
  }
}

export function assertCanAcceptCard(column) {
  if (isColumnFull(column)) throw new WipLimitError(column);
}
