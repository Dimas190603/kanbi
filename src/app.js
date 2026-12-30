import renderBoard from './views/BoardView.js';
import Card from './models/Card.js';
import Column from './models/Column.js';

// -----> Commands <-----
import CreateCardCommand from './commands/CreateCardCommand.js';
import DeleteCardCommand from './commands/DeleteCardCommand.js';
import MoveCardCommand from './commands/MoveCardCommand.js';
import EditCardCommand from './commands/EditCardCommand.js';
import EditColumnCommand from './commands/EditColumnCommand.js';
import CreateColumnCommand from './commands/CreateColumnCommand.js';
import DeleteColumnCommand from './commands/DeleteColumnCommand.js';

// -----> Core <-----
import { findColumnIdByCardId } from './core/selectors.js';
import { getDropIndex } from './core/dropIndex.js';
import { getCardChanges } from './core/cardChanges.js';
import { parseWipLimit, getColumnChanges } from './core/columnChanges.js';
import { WipLimitError, canMoveCardToColumn } from './core/wipLimit.js';
import { LastColumnError } from './core/columnRules.js';

export default function initApp({
  store,
  manager,
  boardEl,
  undoBtn,
  redoBtn,
  editCardDialog,
  editColumnDialog,
  noticeEl,
}) {
  if (
    !store ||
    !manager ||
    !boardEl ||
    !undoBtn ||
    !redoBtn ||
    !editCardDialog ||
    !editColumnDialog ||
    !noticeEl
  ) {
    throw new Error(
      'initApp: butuh { store, manager, boardEl, undoBtn, redoBtn, editCardDialog, editColumnDialog}. Periksa pemanggilan di main.js'
    );
  }

  const updateButtons = () => {
    undoBtn.disabled = !manager.canUndo();
    redoBtn.disabled = !manager.canRedo();
  };

  const showNotice = (message) => {
    noticeEl.textContent = message;
  };

  const clearNotice = () => {
    noticeEl.textContent = '';
  };

  const run = (command) => {
    try {
      manager.execute(command);
      clearNotice();
    } catch (error) {
      if (error instanceof WipLimitError || error instanceof LastColumnError) {
        showNotice(error.message);
        return;
      }
      throw error;
    }
  };

  // Render awal + subscribe (dipasang sekali, di elemen yang tidak pernah dibuat ulang)
  renderBoard(store, boardEl);
  updateButtons();
  store.subscribe(() => renderBoard(store, boardEl));
  manager.subscribe(updateButtons);

  // Undo / Redo lewat tombol
  undoBtn.addEventListener('click', () => manager.undo());
  redoBtn.addEventListener('click', () => manager.redo());

  // Undo / Redo lewat keyboard
  document.addEventListener('keydown', (event) => {
    // Jangan membajak undo bawaan browser saat user sedang mengetik
    if (editCardDialog.open || editColumnDialog.open) return;
    if (event.target.matches('input, textarea, [contenteditable="true"]'))
      return;
    if (!(event.ctrlKey || event.metaKey)) return;

    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      manager.undo();
    } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      manager.redo();
    }
  });

  // =====> Command Add Card <=====
  boardEl.addEventListener('submit', (event) => {
    const form = event.target.closest('.add-card-form');
    if (!form) return;
    event.preventDefault();

    const title = form.elements.title.value.trim();
    if (!title) return;

    const card = new Card({
      id: crypto.randomUUID(),
      title,
      description: '',
      columnId: form.dataset.columnId,
    });
    run(new CreateCardCommand(store, card));
  });

  // =====> Command Delete Card <=====
  boardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.delete-card-btn');
    if (!btn) return;

    const cardId = btn.dataset.cardId;
    const state = store.getState();
    const columnId = findColumnIdByCardId(state, cardId);
    if (!columnId) return;

    run(new DeleteCardCommand(store, columnId, cardId));
  });

  // =====> Command Edit Card <=====
  const editForm = editCardDialog.querySelector('form');
  const titleInput = editForm.elements.title;
  const descriptionInput = editForm.elements.description;
  const cancelBtn = editCardDialog.querySelector('#edit-card-cancel');
  let editingCardId = null;

  // =====> Open Dialog Card <=====
  boardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-card-btn');
    if (!btn) return;

    const card = store.getState().cards[btn.dataset.cardId];
    if (!card) return;

    editingCardId = card.id;
    titleInput.value = card.title;
    descriptionInput.value = card.description ?? '';
    editCardDialog.showModal();
  });
  // --- Edit Save Button ---
  editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const card = store.getState().cards[editingCardId];
    if (!card) {
      editCardDialog.close();
      return;
    }

    const title = titleInput.value.trim();
    if (!title) {
      titleInput.focus();
      return;
    }

    const changes = getCardChanges(card, {
      title,
      description: descriptionInput.value.trim(),
    });

    editCardDialog.close();
    if (Object.keys(changes).length === 0) return;

    run(new EditCardCommand(store, card.id, changes));
  });
  // --- Edit Cancelled Button ---
  cancelBtn.addEventListener('click', () => editCardDialog.close());

  editCardDialog.addEventListener('close', () => {
    editingCardId = null;
  });

  // =====> Edit Column <=====
  const columnEditDialog = document.querySelector('#edit-column-dialog');
  const columnForm = editColumnDialog.querySelector('form');
  const columnNameInput = editColumnDialog.querySelector('[name="name"]');
  const columnLimitInput = editColumnDialog.querySelector('[name="wipLimit"]');
  const columnErrorEl = editColumnDialog.querySelector('#edit-column-error');
  const columnCancelBtn = editColumnDialog.querySelector('#edit-column-cancel');
  const addColumnForm = document.querySelector('#add-column-form');
  const deleteColumnBtn = document.querySelector('#delete-column-btn');

  if (
    !columnEditDialog ||
    !columnForm ||
    !columnNameInput ||
    !columnLimitInput ||
    !columnErrorEl ||
    !columnCancelBtn
  ) {
    throw new Error(
      'initApp: dialog column harus punya <form>, [name: "name"], [name: "wipLimit"], #edit-column-error, #edit-column-cancel'
    );
  }

  let editingColumnId = null;

  const showColumnError = (message) => {
    columnErrorEl.textContent = message;
    columnErrorEl.hidden = false;
  };

  const clearColumnError = () => {
    columnErrorEl.textContent = '';
    columnErrorEl.hidden = true;
  };

  // --- Open the Dialog ---
  boardEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-column-btn');
    if (!btn) return;

    const column = store.getState().columns[btn.dataset.columnId];
    if (!column) return;

    editingColumnId = column.id;
    columnNameInput.value = column.name;
    columnLimitInput.value = column.wipLimit ?? '';
    deleteColumnBtn.disabled = store.getState().columnOrder.length <= 1;
    clearColumnError();
    editColumnDialog.showModal();
  });

  // --- Save Edit Column ---
  columnForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const column = store.getState().columns[editingColumnId];
    if (!column) {
      editColumnDialog.close();
      return;
    }

    const name = columnNameInput.value.trim();
    if (!name) {
      showColumnError('Nama column harus diisi!');
      columnNameInput.focus();
      return;
    }

    if (columnLimitInput.validity.badInput) {
      showColumnError(
        'The WIP limit must be an integer 1 or greater, or left blank!'
      );
      columnLimitInput.focus();
      return;
    }

    const limit = parseWipLimit(columnLimitInput.value);
    if (!limit.ok) {
      showColumnError(limit.error);
      columnLimitInput.focus();
      return;
    }

    const changes = getColumnChanges(column, { name, wipLimit: limit.value });

    editColumnDialog.close();
    if (Object.keys(changes).length === 0) return;

    run(new EditColumnCommand(store, column.id, changes));
  });

  columnCancelBtn.addEventListener('click', () => editColumnDialog.close());
  editColumnDialog.addEventListener('close', () => {
    editingColumnId = null;
  });

  // =====> Add new Column <=====
  addColumnForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = addColumnForm.querySelector('[name="name"]');
    const name = input.value.trim();

    if (name === '') {
      showNotice('Column name cannot be empty');
      return;
    }
    run(
      new CreateColumnCommand(
        store,
        new Column({ id: crypto.randomUUID(), name })
      )
    );
    input.value = '';
  });

  // =====> Delete Column <=====
  deleteColumnBtn.addEventListener('click', () => {
    const columnId = editingColumnId;
    const column = store.getState().columns[columnId];
    if (!column) return;

    const count = column.cardIds.length;
    const message =
      count > 0
        ? `Delete "${column.name}" and its ${count} card(s)? You can undo this.`
        : `Delete "${column.name}"? You can undo this.`;

    if (!window.confirm(message)) return;

    editColumnDialog.close();
    run(new DeleteColumnCommand(store, columnId));
  });

  // =====> Drag & Drop (native HTML) <=====
  let draggedCardId = null;

  const clearDropMarks = () =>
    boardEl
      .querySelectorAll('.drop-target, .drop-blocked')
      .forEach((el) => el.classList.remove('drop-target', 'drop-blocked'));

  const resetDragState = () => {
    draggedCardId = null;
    clearDropMarks();
    boardEl
      .querySelectorAll('.dragging')
      .forEach((el) => el.classList.remove('dragging'));
  };

  boardEl.addEventListener('dragover', (e) => {
    if (!draggedCardId) return;

    const columnEl = e.target.closest('.column');
    if (!columnEl) return;

    const allowed = canMoveCardToColumn(
      store.getState(),
      draggedCardId,
      columnEl.dataset.columnId
    );
    const mark = allowed ? 'drop-target' : 'drop-blocked';

    if (!columnEl.classList.contains(mark)) {
      clearDropMarks();
      columnEl.classList.add(mark);
    }

    if (!allowed) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  });

  boardEl.addEventListener('dragstart', (e) => {
    const cardEl = e.target.closest?.('.card');
    if (!cardEl) return;

    draggedCardId = cardEl.dataset.cardId;
    e.dataTransfer.setData('text/plain', draggedCardId);
    e.dataTransfer.effectAllowed = 'move';
    cardEl.classList.add('dragging');
  });

  boardEl.addEventListener('drop', (e) => {
    if (!draggedCardId) return;

    const columnEl = e.target.closest('.column');
    if (!columnEl) return;

    e.preventDefault();

    const cardId = draggedCardId;
    const toColumnId = columnEl.dataset.columnId;
    const toIndex = getDropIndex(columnEl, cardId, e.clientY);

    const state = store.getState();
    const fromColumnId = findColumnIdByCardId(state, cardId);

    resetDragState();

    if (!fromColumnId) return;

    const fromIndex = state.columns[fromColumnId].cardIds.indexOf(cardId);
    const isNoOp = fromColumnId === toColumnId && fromIndex === toIndex;
    if (isNoOp) return;

    run(new MoveCardCommand(store, cardId, fromColumnId, toColumnId, toIndex));
  });

  boardEl.addEventListener('dragend', resetDragState);
}
