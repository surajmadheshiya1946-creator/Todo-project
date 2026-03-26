// ─── STATE ───────────────────────────────────────────────────────────────────
let tasks = [];
let filter = 'all';
let dragSrc = null;
let editingId = null;

const STORAGE_KEY = 'advanced-todo-tasks';
const THEME_KEY   = 'advanced-todo-theme';

// ─── INIT ─────────────────────────────────────────────────────────────────────
function init() {
  tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  setTheme(savedTheme);
  render();
  setupEventListeners();
}

// ─── STORAGE ──────────────────────────────────────────────────────────────────
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ─── THEME ────────────────────────────────────────────────────────────────────
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem(THEME_KEY, theme);
}

// ─── ADD TASK ─────────────────────────────────────────────────────────────────
function addTask(text) {
  text = text.trim();
  if (!text) return;
  const task = {
    id: Date.now() + Math.random(),
    text,
    done: false,
    createdAt: new Date().toLocaleString('en-IN', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  };
  tasks.unshift(task);
  save();
  render();
  document.getElementById('taskInput').value = '';
}

// ─── TOGGLE ───────────────────────────────────────────────────────────────────
function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; save(); render(); }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
function deleteTask(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.style.transition = 'opacity 0.2s, transform 0.2s';
    el.style.opacity = '0';
    el.style.transform = 'scale(0.95) translateX(20px)';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      save(); render();
    }, 200);
  }
}

// ─── EDIT ─────────────────────────────────────────────────────────────────────
function startEdit(id) {
  editingId = id;
  render();
  const input = document.querySelector('.task-edit-input');
  if (input) { input.focus(); input.select(); }
}

function commitEdit(id, newText) {
  newText = newText.trim();
  if (newText) {
    const t = tasks.find(t => t.id === id);
    if (t) t.text = newText;
  }
  editingId = null;
  save(); render();
}

// ─── CLEAR DONE ───────────────────────────────────────────────────────────────
function clearCompleted() {
  tasks = tasks.filter(t => !t.done);
  save(); render();
}

// ─── FILTER ───────────────────────────────────────────────────────────────────
function getFiltered() {
  if (filter === 'pending')   return tasks.filter(t => !t.done);
  if (filter === 'completed') return tasks.filter(t => t.done);
  return tasks;
}

// ─── RENDER ───────────────────────────────────────────────────────────────────
function render() {
  const list     = document.getElementById('taskList');
  const filtered = getFiltered();
  const total    = tasks.length;
  const done     = tasks.filter(t => t.done).length;
  const pending  = total - done;

  // Counts
  document.getElementById('countAll').textContent       = total;
  document.getElementById('countPending').textContent   = pending;
  document.getElementById('countCompleted').textContent = done;

  // Task count label
  document.getElementById('taskCount').innerHTML =
    total === 0
      ? '— no tasks yet'
      : `<span>${pending}</span> pending · ${done} done`;

  // Progress
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressLabel').innerHTML   = `<span>${done}</span> / ${total} done`;

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });

  // Empty state
  const emptyState = document.getElementById('emptyState');
  if (filtered.length === 0) {
    emptyState.classList.add('show');
    emptyState.querySelector('.empty-icon').textContent =
      filter === 'completed' ? '✅' : filter === 'pending' ? '🎉' : '📋';
    emptyState.querySelector('.empty-title').textContent =
      filter === 'completed' ? 'None done yet' : filter === 'pending' ? 'All done!' : 'Nothing here';
    emptyState.querySelector('.empty-sub').textContent =
      filter === 'pending' ? "// You're all caught up" : '// Add a task above to get started';
  } else {
    emptyState.classList.remove('show');
  }

  // Task cards
  list.innerHTML = '';
  filtered.forEach(task => {
    const card      = document.createElement('div');
    const isEditing = editingId === task.id;

    card.className = 'task-card' + (task.done ? ' done' : '');
    card.setAttribute('data-id', task.id);
    card.setAttribute('draggable', 'true');

    card.innerHTML = `
      <div class="drag-handle" title="Drag to reorder">⠿</div>
      <div class="task-check-wrap">
        <div class="task-check ${task.done ? 'checked' : ''}" data-action="toggle">
          ${task.done ? '✓' : ''}
        </div>
      </div>
      <div class="task-body">
        ${isEditing
          ? `<input class="task-edit-input" value="${escHtml(task.text)}" maxlength="200" />`
          : `<div class="task-text">${escHtml(task.text)}</div>
             <div class="task-meta">${task.createdAt}</div>`
        }
      </div>
      <div class="task-actions">
        ${isEditing
          ? `<button class="action-btn edit-btn" data-action="save" title="Save">✓</button>`
          : `<button class="action-btn edit-btn" data-action="edit" title="Edit">✎</button>`
        }
        <button class="action-btn delete-btn" data-action="delete" title="Delete">✕</button>
      </div>
    `;

    // Action bindings
    card.querySelector('[data-action="toggle"]')
      .addEventListener('click', () => toggleTask(task.id));

    card.querySelector('[data-action="delete"]')
      .addEventListener('click', () => deleteTask(task.id));

    if (isEditing) {
      const inp = card.querySelector('.task-edit-input');
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter')  commitEdit(task.id, inp.value);
        if (e.key === 'Escape') { editingId = null; render(); }
      });
      inp.addEventListener('blur', () => {
        if (editingId === task.id) commitEdit(task.id, inp.value);
      });
      card.querySelector('[data-action="save"]')
        .addEventListener('click', () => commitEdit(task.id, inp.value));
    } else {
      card.querySelector('[data-action="edit"]')
        .addEventListener('click', () => startEdit(task.id));
      card.querySelector('.task-text')
        .addEventListener('dblclick', () => startEdit(task.id));
    }

    // Drag & drop
    card.addEventListener('dragstart', onDragStart);
    card.addEventListener('dragend',   onDragEnd);
    card.addEventListener('dragover',  onDragOver);
    card.addEventListener('dragleave', onDragLeave);
    card.addEventListener('drop',      onDrop);

    list.appendChild(card);
  });
}

// ─── DRAG & DROP ──────────────────────────────────────────────────────────────
function onDragStart(e) {
  dragSrc = this;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', this.getAttribute('data-id'));
  setTimeout(() => this.classList.add('dragging'), 0);
}

function onDragEnd() {
  this.classList.remove('dragging');
  document.querySelectorAll('.task-card').forEach(c => c.classList.remove('drag-over'));
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  if (this === dragSrc) return;
  document.querySelectorAll('.task-card').forEach(c => {
    if (c !== this) c.classList.remove('drag-over');
  });
  this.classList.add('drag-over');
}

function onDragLeave() {
  this.classList.remove('drag-over');
}

function onDrop(e) {
  e.preventDefault();
  if (this === dragSrc) return;
  this.classList.remove('drag-over');

  const srcId = parseFloat(dragSrc.getAttribute('data-id'));
  const dstId = parseFloat(this.getAttribute('data-id'));
  const srcIdx = tasks.findIndex(t => t.id === srcId);
  const dstIdx = tasks.findIndex(t => t.id === dstId);

  if (srcIdx < 0 || dstIdx < 0) return;

  const [moved] = tasks.splice(srcIdx, 1);
  tasks.splice(dstIdx, 0, moved);
  save(); render();
}

// ─── UTILS ────────────────────────────────────────────────────────────────────
function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── EVENT LISTENERS ──────────────────────────────────────────────────────────
function setupEventListeners() {
  document.getElementById('addBtn').addEventListener('click', () => {
    addTask(document.getElementById('taskInput').value);
  });

  document.getElementById('taskInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask(document.getElementById('taskInput').value);
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => { filter = btn.dataset.filter; render(); });
  });

  document.getElementById('themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    setTheme(cur === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('clearDoneBtn').addEventListener('click', clearCompleted);
}

// ─── BOOT ─────────────────────────────────────────────────────────────────────
init();
