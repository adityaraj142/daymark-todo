'use strict';

const $ = id => document.getElementById(id);
const STORE = 'daymark.tasks.v1';
const THEME = 'daymark.theme.v1';
const icons = {
  moon: '<path d="M20.8 14.2A9.2 9.2 0 0 1 9.8 3a9.2 9.2 0 1 0 11 11.2Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.75 2.75 0 1 1 4.3 2.25C12.5 12 12 12.35 12 14m0 3h.01"/>',
  circle: '<circle cx="12" cy="12" r="10"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  tag: '<path d="M4 3h8l9 9-9 9-9-9V4Z"/><circle cx="8" cy="8" r="1"/>',
  sort: '<path d="M8 4v16M4 8l4-4 4 4m4 12V4m-4 12 4 4 4-4"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  edit: '<path d="m4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Z M14 5l5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6m5 4v7m4-7v7"/>',
  x: '<path d="M5 5l14 14M5 19 19 5"/>',
  checklist: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3.5 3.5L17 9"/>'
};

// Only icon paths defined above are inserted as markup. Task text always uses textContent.
function icon(node, key) {
  node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[key] + '</svg>';
}
for (const root of [document, $('item').content]) {
  root.querySelectorAll('[data-icon]').forEach(node => icon(node, node.dataset.icon));
}
for (const id of ['category', 'edit-category']) {
  Daymark.categories.forEach(c => $(id).add(new Option(c || 'No category', c)));
}

let tasks = [];
let filter = 'all';
let editingId = null;
let undoAction = null;
let timer;
let savedDay;
let canSave = true;
const filters = [...document.querySelectorAll('[data-filter]')];

function warn(message) {
  $('storage-warning').textContent = message;
  $('storage-warning').hidden = false;
}

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const label = dark ? 'Use light mode' : 'Use dark mode';
  $('theme').title = label;
  $('theme').setAttribute('aria-label', label);
  icon($('theme'), dark ? 'sun' : 'moon');
}

try {
  applyTheme(localStorage.getItem(THEME) === 'dark');
  tasks = Daymark.read(localStorage.getItem(STORE));
} catch {
  canSave = false;
  warn('Saved tasks could not be read. Changes will only last until this tab closes or reloads.');
}

function commit(next) {
  tasks = next;
  if (canSave) {
    try {
      localStorage.setItem(STORE, JSON.stringify(tasks));
      $('storage-warning').hidden = true;
    } catch {
      warn('Storage is unavailable. Your last changes are in memory only. Keep this tab open.');
    }
  }
  render();
}

function notify(message, action = null) {
  clearTimeout(timer);
  undoAction = action;
  $('notice').textContent = message;
  $('undo').hidden = !action;
  $('toast').hidden = false;
  timer = setTimeout(dismissToast, action ? 10000 : 2400);
}

function dismissToast() {
  clearTimeout(timer);
  undoAction = null;
  $('toast').hidden = true;
}

function showAll() {
  filter = 'all';
  $('search').value = '';
  $('search-row').hidden = true;
  $('search-toggle').setAttribute('aria-expanded', 'false');
}

function removeTasks(match, message) {
  const removed = tasks.map((task, index) => ({task, index})).filter(entry => match(entry.task));
  if (!removed.length) return;
  commit(tasks.filter(task => !match(task)));
  notify(message, () => {
    const restored = [...tasks];
    removed.forEach(({task, index}) => restored.splice(index, 0, task));
    commit(restored);
  });
}

function renderTask(task) {
  const row = $('item').content.firstElementChild.cloneNode(true);
  row.dataset.id = task.id;
  row.classList.toggle('done', task.done);
  row.classList.toggle('no-details', !task.category && !task.due);
  row.querySelector('.task-name').textContent = task.title;
  const check = row.querySelector('input');
  check.checked = task.done;
  check.setAttribute('aria-label', (task.done ? 'Reopen ' : 'Complete ') + task.title);
  const badge = row.querySelector('.badge');
  badge.textContent = task.category;
  badge.dataset.tag = task.category;
  const deadline = row.querySelector('.deadline');
  deadline.hidden = !task.due;
  if (task.due) {
    const time = deadline.querySelector('time');
    time.dateTime = task.due;
    time.textContent = Daymark.dueLabel(task.due);
    const overdue = !task.done && task.due < Daymark.dateKey();
    deadline.classList.toggle('late', overdue);
    deadline.title = (overdue ? 'Overdue since ' : 'Due ') + task.due;
    time.setAttribute('aria-label', deadline.title);
  }
  row.querySelector('.edit').setAttribute('aria-label', 'Edit ' + task.title);
  row.querySelector('.delete').setAttribute('aria-label', 'Delete ' + task.title);
  return row;
}

function render() {
  savedDay = Daymark.dateKey();
  $('today').dateTime = savedDay;
  $('today').textContent = new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
  const counts = Daymark.counts(tasks);
  $('summary').textContent = counts.completed + ' of ' + counts.all + (counts.all === 1 ? ' task' : ' tasks') + ' complete';
  $('meter').value = counts.percent;
  $('percent').textContent = counts.percent + '%';
  $('remaining').textContent = counts.active + (counts.active === 1 ? ' task left' : ' tasks left');
  $('clear').disabled = !counts.completed;
  $('samples').hidden = !tasks.some(t => t.example);
  filters.forEach(button => {
    button.setAttribute('aria-pressed', String(filter === button.dataset.filter));
    button.querySelector('span').textContent = counts[button.dataset.filter];
  });
  $('sort-text').textContent = $('sort').value === 'default' ? 'Sort' : $('sort').selectedOptions[0].textContent;
  $('sort').parentElement.classList.toggle('chosen', $('sort').value !== 'default');
  const term = $('search').value.trim();
  const visible = Daymark.select(tasks, filter, term, $('sort').value);
  $('items').replaceChildren(...visible.map(renderTask));
  $('empty').hidden = visible.length > 0;
  if (!visible.length) {
    const empty = !tasks.length;
    const heading = empty ? 'A fresh start' : term ? 'No matching tasks' :
      filter === 'active' ? 'All caught up' : 'No completed tasks yet';
    $('empty').querySelector('h2').textContent = heading;
    $('empty').querySelector('p').textContent = empty ? 'Add your first task above.' :
      term ? 'Try another title or category.' : filter === 'active' ? 'Every task is complete.' : 'Check off a task to see it here.';
    $('empty-action').textContent = empty ? 'Create a task' : 'Show all tasks';
  }
}

function updateComposer() {
  for (const [id, label, value] of [
    ['tag-text', 'Category', $('category').value],
    ['date-text', 'Due date', Daymark.dueLabel($('due').value)]
  ]) {
    $(id).textContent = value || label;
    $(id).parentElement.classList.toggle('chosen', Boolean(value));
  }
}

function fields(edit) {
  const name = $(edit ? 'edit-name' : 'task');
  const prefix = edit ? 'edit-' : '';
  try {
    return Daymark.normalize(name.value, $(prefix+'category').value, $(prefix+'due').value);
  } catch (error) {
    name.setCustomValidity(error.message);
    name.reportValidity();
    return null;
  }
}

for (const id of ['task', 'edit-name']) $(id).oninput = e => e.target.setCustomValidity('');
$('category').onchange = $('due').onchange = updateComposer;
$('add').onsubmit = event => {
  event.preventDefault();
  const data = fields(false);
  if (!data) return;
  const task = { ...data, id: crypto.randomUUID(), done: false, example: false };
  showAll();
  commit([task, ...tasks]);
  $('add').reset();
  updateComposer();
  $('task').focus();
};

$('items').onchange = event => {
  const id = event.target.closest('li').dataset.id;
  commit(tasks.map(t => t.id === id ? {...t, done:event.target.checked, example:false} : t));
  const row = [...$('items').children].find(r => r.dataset.id === id);
  if (row) row.querySelector('input').focus({preventScroll:true});
};

$('items').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const id = button.closest('li').dataset.id;
  if (button.classList.contains('delete')) {
    removeTasks(t => t.id === id, 'Task deleted');
    return;
  }
  const task = tasks.find(t => t.id === id);
  editingId = id;
  $('edit-name').setCustomValidity('');
  $('edit-name').value = task.title;
  $('edit-category').value = task.category;
  $('edit-due').value = task.due;
  $('editor').showModal();
  $('edit-name').focus();
};

$('edit-form').onsubmit = event => {
  event.preventDefault();
  const updated = fields(true);
  if (!updated) return;
  $('editor').close();
  commit(tasks.map(t => t.id === editingId ? {...t,...updated,example:false} : t));
  const row = [...$('items').children].find(r => r.dataset.id === editingId);
  if (row) row.querySelector('.edit').focus({preventScroll:true});
  else $('search').focus();
};
filters.forEach(button => button.onclick = () => {
  filter = button.dataset.filter;
  render();
});
$('clear').onclick = () => removeTasks(t => t.done, 'Completed tasks cleared');
$('undo').onclick = () => { if (undoAction) undoAction(); dismissToast(); };
$('empty-action').onclick = () => { showAll(); render(); $('task').focus(); };
$('sort').onchange = render;
$('search').oninput = render;
function toggleSearch() {
  const opening = $('search-row').hidden;
  $('search-row').hidden = !opening;
  $('search-toggle').setAttribute('aria-expanded', String(opening));
  if (!opening) {
    $('search').value = '';
    render();
  }
  $(opening ? 'search' : 'search-toggle').focus();
}
$('search-toggle').onclick = $('close-search').onclick = toggleSearch;
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape' && !$('search-row').hidden) toggleSearch();
  if (event.key === '/' && !event.target.matches('input, select, textarea')) {
    event.preventDefault();
    if ($('search-row').hidden) toggleSearch();
    else $('search').focus();
  }
});
$('theme').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark);
  try { localStorage.setItem(THEME, dark ? 'dark' : 'light'); }
  catch { notify('Theme changed for this session only.'); }
};
$('help').onclick = () => $('about').showModal();
$('samples').onclick = () => {
  $('about').close();
  removeTasks(t => t.example, 'Example tasks removed');
};
document.querySelectorAll('[data-close]').forEach(button => {
  button.onclick = () => button.closest('dialog').close();
});
window.addEventListener('storage', e => {
  if (e.key === THEME || e.key === null) applyTheme(e.newValue === 'dark');
  if (e.key !== STORE && e.key !== null) return;
  try {
    tasks = Daymark.read(e.newValue ?? '[]');
    if ($('editor').open) $('editor').close();
    dismissToast();
    render();
    notify('Tasks updated in another tab.');
  } catch {
    canSave = false;
    warn('Another tab changed your saved list. Reload to check it before editing.');
  }
});
setInterval(() => { if (savedDay !== Daymark.dateKey()) { render(); updateComposer(); } }, 60000);
updateComposer();
render();
