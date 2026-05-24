// ========================================
// QuickCopy Notes — Side Panel Logic
// ========================================

const STORAGE_KEY = 'quickcopy_notes';

// --- DOM Elements ---
const notesList = document.getElementById('notesList');
const emptyState = document.getElementById('emptyState');
const addBtn = document.getElementById('addBtn');
const searchInput = document.getElementById('searchInput');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');

// Modal elements
const modalOverlay = document.getElementById('modalOverlay');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const noteForm = document.getElementById('noteForm');
const noteLabel = document.getElementById('noteLabel');
const noteValue = document.getElementById('noteValue');
const cancelBtn = document.getElementById('cancelBtn');
const modalClose = document.getElementById('modalClose');
const saveBtn = document.getElementById('saveBtn');

// Delete modal elements
const deleteOverlay = document.getElementById('deleteOverlay');
const deleteItemName = document.getElementById('deleteItemName');
const deleteCancelBtn = document.getElementById('deleteCancelBtn');
const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');

// --- State ---
let notes = [];
let editingId = null;
let deletingId = null;
let toastTimeout = null;
let dragSrcId = null;

// --- Initialize ---
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadNotes();
  render();
  bindEvents();
}

// --- Storage ---
async function loadNotes() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      notes = result[STORAGE_KEY] || getDefaultNotes();
      resolve();
    });
  });
}

async function saveNotes() {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: notes }, resolve);
  });
}

function getDefaultNotes() {
  return [
    { id: generateId(), label: 'Email', value: 'your-email@example.com', createdAt: Date.now() },
    { id: generateId(), label: 'Phone Number', value: '(234) 567-5433', createdAt: Date.now() },
  ];
}

// --- Helpers ---
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// --- Events ---
function bindEvents() {
  addBtn.addEventListener('click', openAddModal);
  cancelBtn.addEventListener('click', closeModal);
  modalClose.addEventListener('click', closeModal);
  noteForm.addEventListener('submit', handleSave);
  searchInput.addEventListener('input', render);

  // Close modals on overlay click
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  deleteOverlay.addEventListener('click', (e) => {
    if (e.target === deleteOverlay) closeDeleteModal();
  });

  deleteCancelBtn.addEventListener('click', closeDeleteModal);
  deleteConfirmBtn.addEventListener('click', confirmDelete);

  // Keyboard shortcut: Escape to close modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modalOverlay.classList.contains('show')) closeModal();
      if (deleteOverlay.classList.contains('show')) closeDeleteModal();
    }
  });
}

// --- Modal ---
function openAddModal() {
  editingId = null;
  modalTitle.textContent = 'Add Note';
  saveBtn.textContent = 'Save';
  noteLabel.value = '';
  noteValue.value = '';
  modalOverlay.classList.add('show');
  setTimeout(() => noteLabel.focus(), 300);
}

function openEditModal(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  editingId = id;
  modalTitle.textContent = 'Edit Note';
  saveBtn.textContent = 'Update';
  noteLabel.value = note.label;
  noteValue.value = note.value;
  modalOverlay.classList.add('show');
  setTimeout(() => noteLabel.focus(), 300);
}

function closeModal() {
  modalOverlay.classList.remove('show');
  editingId = null;
  noteForm.reset();
}

// --- Delete Modal ---
function openDeleteModal(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  deletingId = id;
  deleteItemName.textContent = note.label;
  deleteOverlay.classList.add('show');
}

function closeDeleteModal() {
  deleteOverlay.classList.remove('show');
  deletingId = null;
}

async function confirmDelete() {
  if (!deletingId) return;
  notes = notes.filter((n) => n.id !== deletingId);
  await saveNotes();
  closeDeleteModal();
  render();
  showToast('Note deleted');
}

// --- Save ---
async function handleSave(e) {
  e.preventDefault();

  const label = noteLabel.value.trim();
  const value = noteValue.value.trim();

  if (!label || !value) return;

  if (editingId) {
    // Update existing
    const note = notes.find((n) => n.id === editingId);
    if (note) {
      note.label = label;
      note.value = value;
    }
  } else {
    // Add new
    notes.unshift({
      id: generateId(),
      label,
      value,
      createdAt: Date.now(),
    });
  }

  await saveNotes();
  closeModal();
  render();
  showToast(editingId ? 'Note updated' : 'Note added');
}

// --- Copy ---
async function copyToClipboard(id) {
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  try {
    await navigator.clipboard.writeText(note.value);
    showToast(`Copied "${note.label}"`);

    // Visual feedback on the card
    const card = document.querySelector(`[data-id="${id}"]`);
    if (card) {
      card.classList.add('copied');
      setTimeout(() => card.classList.remove('copied'), 1200);
    }
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = note.value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast(`Copied "${note.label}"`);
  }
}

// --- Toast ---
function showToast(message) {
  if (toastTimeout) clearTimeout(toastTimeout);

  toastMessage.textContent = message;
  toast.classList.add('show');

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2000);
}

// --- Render ---
function render() {
  const query = searchInput.value.toLowerCase().trim();

  const filtered = notes.filter((note) => {
    if (!query) return true;
    return (
      note.label.toLowerCase().includes(query) ||
      note.value.toLowerCase().includes(query)
    );
  });

  if (filtered.length === 0) {
    notesList.innerHTML = '';
    notesList.style.display = 'none';
    emptyState.style.display = 'flex';
    return;
  }

  notesList.style.display = 'block';
  emptyState.style.display = 'none';

  const isDraggable = !query;

  notesList.innerHTML = filtered
    .map(
      (note, index) => `
    <div class="note-card" data-id="${note.id}" style="animation-delay: ${index * 40}ms" title="Click to copy" draggable="${isDraggable}">
      ${isDraggable ? `<div class="drag-handle" title="Drag to reorder">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="9" cy="6" r="1"></circle><circle cx="15" cy="6" r="1"></circle>
          <circle cx="9" cy="12" r="1"></circle><circle cx="15" cy="12" r="1"></circle>
          <circle cx="9" cy="18" r="1"></circle><circle cx="15" cy="18" r="1"></circle>
        </svg>
      </div>` : ''}
      <div class="note-content">
        <div class="note-label">${escapeHtml(note.label)}</div>
        <div class="note-value">${escapeHtml(note.value)}</div>
      </div>
      <div class="copy-indicator">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="note-actions">
        <button class="note-action-btn edit" data-action="edit" data-id="${note.id}" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="note-action-btn delete" data-action="delete" data-id="${note.id}" title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </div>
  `
    )
    .join('');

  // Bind click and drag events
  notesList.querySelectorAll('.note-card').forEach((card) => {
    // Click to copy / action buttons
    card.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const action = actionBtn.dataset.action;
        const id = actionBtn.dataset.id;
        if (action === 'edit') openEditModal(id);
        if (action === 'delete') openDeleteModal(id);
        return;
      }
      // Don't copy if we just finished dragging
      if (e.target.closest('.drag-handle')) return;
      const id = card.dataset.id;
      copyToClipboard(id);
    });

    // Drag and drop
    if (isDraggable) {
      card.addEventListener('dragstart', handleDragStart);
      card.addEventListener('dragover', handleDragOver);
      card.addEventListener('dragenter', handleDragEnter);
      card.addEventListener('dragleave', handleDragLeave);
      card.addEventListener('drop', handleDrop);
      card.addEventListener('dragend', handleDragEnd);
    }
  });
}

// --- Drag & Drop ---
function handleDragStart(e) {
  const card = e.target.closest('.note-card');
  if (!card) return;
  dragSrcId = card.dataset.id;
  card.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', card.dataset.id);
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
  e.preventDefault();
  const card = e.target.closest('.note-card');
  if (card && card.dataset.id !== dragSrcId) {
    card.classList.add('drag-over');
  }
}

function handleDragLeave(e) {
  const card = e.target.closest('.note-card');
  if (card) {
    card.classList.remove('drag-over');
  }
}

async function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  const targetCard = e.target.closest('.note-card');
  if (!targetCard || !dragSrcId) return;

  const targetId = targetCard.dataset.id;
  if (dragSrcId === targetId) return;

  // Reorder the notes array
  const srcIndex = notes.findIndex((n) => n.id === dragSrcId);
  const targetIndex = notes.findIndex((n) => n.id === targetId);
  if (srcIndex === -1 || targetIndex === -1) return;

  const [moved] = notes.splice(srcIndex, 1);
  notes.splice(targetIndex, 0, moved);

  await saveNotes();
  render();
}

function handleDragEnd() {
  dragSrcId = null;
  document.querySelectorAll('.note-card').forEach((card) => {
    card.classList.remove('dragging', 'drag-over');
  });
}

// --- Utilities ---
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
