import { getWipStatus } from '../core/wipLimit';

export function createCardElement(card) {
  const item = document.createElement('li');
  item.className = 'card';
  item.draggable = true;
  item.dataset.cardId = card.id;

  const title = document.createElement('h3');
  title.textContent = card.title;

  const description = document.createElement('p');
  description.textContent = card.description;

  // ----- Delete Button -----
  const deletedButton = document.createElement('button');
  deletedButton.textContent = 'Hapus';
  deletedButton.type = 'button';
  deletedButton.className = 'delete-card-btn';
  deletedButton.setAttribute('aria-label', `Hapus card ${card.title}`);
  deletedButton.dataset.cardId = card.id;

  // ----- Edit Button -----
  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'edit-card-btn';
  editButton.textContent = 'Edit';
  editButton.setAttribute('aria-label', `Edit card ${card.title}`);
  editButton.dataset.cardId = card.id;

  item.append(title, description, deletedButton, editButton);
  return item;
}

export function createColumnElement(column, cards) {
  const container = document.createElement('div');
  container.className = 'column';
  container.dataset.columnId = column.id;

  const header = document.createElement('div');
  header.className = 'column-header';

  const title = document.createElement('h2');
  title.textContent = column.name;

  const meta = document.createElement('span');
  meta.className = 'column-meta';
  meta.textContent =
    column.wipLimit == null
      ? `${cards.length}`
      : `${cards.length}/${column.wipLimit}`;

  const settingsBtn = document.createElement('button');
  settingsBtn.type = 'button';
  settingsBtn.className = 'edit-column-btn';
  settingsBtn.textContent = 'Edit';
  settingsBtn.setAttribute('aria-label', `Adjust columns ${column.name}`);
  settingsBtn.dataset.columnId = column.id;

  const status = getWipStatus(column);
  const headerParts = [title, meta];

  if (status === 'full' || status === 'over') {
    container.classList.add(`column--${status}`);

    const statusEl = document.createElement('span');
    statusEl.className = 'column-status';
    statusEl.textContent = status === 'over' ? 'Over Limit' : 'Full';
    headerParts.push(statusEl);
  }

  headerParts.push(settingsBtn);
  header.append(...headerParts);

  const list = document.createElement('ul');
  list.className = 'card-list';
  cards.forEach((card) => {
    const cardElement = createCardElement(card);
    list.appendChild(cardElement);
  });

  /**
   * Membuat form kecil di setiap kolom untuk menambahkan card baru
   */
  // Form
  const form = document.createElement('form');
  form.className = 'add-card-form';
  form.dataset.columnId = column.id;

  // Input Title
  const input = document.createElement('input');
  input.type = 'text';
  input.name = 'title';
  input.placeholder = 'Title a new card...';
  input.setAttribute('aria-label', `Title a new card for ${column.name}`);

  // Button
  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Add';

  form.append(input, button);
  container.append(header, list, form);
  return container;
}

export default function renderBoard(store, rootElement) {
  const state = store.getState();

  rootElement.innerHTML = ' ';

  state.columnOrder.forEach((columnId) => {
    const column = state.columns[columnId];
    const cardInColumn = column.cardIds.map((cardId) => state.cards[cardId]);

    const columnEl = createColumnElement(column, cardInColumn);
    rootElement.appendChild(columnEl);
  });
}
