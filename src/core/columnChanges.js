const LIMIT_ERROR =
  'The WIP limit must be an integer of 1 or greater, or left blank';

export function parseWipLimit(raw) {
  const text = String(raw ?? '').trim();
  if (text === '') return { ok: true, value: null };

  if (!/^\d+$/.test(text)) return { ok: false, error: LIMIT_ERROR };

  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 1) {
    return { ok: false, error: LIMIT_ERROR };
  }
  return { ok: true, value };
}

export function getColumnChanges(column, { name, wipLimit }) {
  const changes = {};
  if (name !== column.name) changes.name = name;

  if ((column.wipLimit ?? null) !== wipLimit) changes.wipLimit = wipLimit;

  return changes;
}
