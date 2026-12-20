const STORAGE_KEY = 'dejosh_notes_v1';
const VALID_COLORS = new Set(['default', 'amber', 'sage', 'sky', 'rose', 'lavender']);

const state = {
  notes: [],
  storageMode: 'api', // 'api' (server.js) | 'local' (browser localStorage)
  activeCategory: 'Semua',
  searchQuery: '',
  editingId: null,
  readingId: null,
  deletingId: null,
  selectedColor: 'default',
  toastTimer: null,
};

const el = {
  searchInput: document.getElementById('searchInput'),
  newNoteBtn: document.getElementById('newNoteBtn'),
  categoryFilters: document.getElementById('categoryFilters'),
  notesSummary: document.getElementById('notesSummary'),
  notesContainer: document.getElementById('notesContainer'),

  readModal: document.getElementById('readModal'),
  readCategory: document.getElementById('readCategory'),
  readPinnedBadge: document.getElementById('readPinnedBadge'),
  readTitle: document.getElementById('readTitle'),
  readContent: document.getElementById('readContent'),
  readTimestamps: document.getElementById('readTimestamps'),
  readDeleteBtn: document.getElementById('readDeleteBtn'),
  readPinBtn: document.getElementById('readPinBtn'),
  readEditBtn: document.getElementById('readEditBtn'),

  editorModal: document.getElementById('editorModal'),
  noteForm: document.getElementById('noteForm'),
  editorHeading: document.getElementById('editorHeading'),
  formError: document.getElementById('formError'),
  noteTitleInput: document.getElementById('noteTitleInput'),
  noteCategoryInput: document.getElementById('noteCategoryInput'),
  noteContentInput: document.getElementById('noteContentInput'),
  notePinnedInput: document.getElementById('notePinnedInput'),
  contentStats: document.getElementById('contentStats'),
  colorPicker: document.getElementById('colorPicker'),
  saveNoteBtn: document.getElementById('saveNoteBtn'),

  deleteModal: document.getElementById('deleteModal'),
  deleteNoteTitle: document.getElementById('deleteNoteTitle'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),

  toast: document.getElementById('toast'),
};

const ICONS = {
  pin: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"></path><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path></svg>`,
  edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`,
  empty: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line></svg>`,
};

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `note-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sanitizeCategory(value) {
  const text = String(value || '').trim();
  return text ? text.slice(0, 32) : 'Umum';
}

function sanitizeColor(value) {
  const color = String(value || 'default').trim();
  return VALID_COLORS.has(color) ? color : 'default';
}

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function shouldForceLocalStorage() {
  const host = window.location.hostname || '';
  return window.location.protocol === 'file:' || host.endsWith('github.io');
}

function createSeedNotes() {
  const now = new Date().toISOString();
  return [
    {
      id: generateId(),
      title: 'Selamat Datang di Dejosh Notes',
      content:
        'Ini adalah aplikasi catatan berbasis CRUD yang bisa dijalankan di web maupun secara lokal.\n\nFitur yang tersedia:\n1. Buat catatan baru dengan tombol "+ Catatan Baru"\n2. Klik kartu catatan untuk membaca isi lengkapnya\n3. Ubah isi, kategori, warna, atau status sematan kapan saja\n4. Hapus catatan yang sudah tidak diperlukan\n\nDi versi web (GitHub Pages), catatan tersimpan otomatis di browser (localStorage). Saat dijalankan lewat node server.js di lokal, catatan tersimpan di data/notes.json.',
      category: 'Umum',
      color: 'amber',
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      title: 'Daftar Belanja Mingguan',
      content:
        '- Beras 5 kg\n- Telur 1 kg\n- Minyak goreng 2 liter\n- Sayur bayam dan wortel\n- Buah pisang dan apel\n- Kopi bubuk',
      category: 'Pribadi',
      color: 'sage',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: generateId(),
      title: 'Rencana Proyek Aplikasi',
      content:
        'Tahap 1: Jalankan versi CRUD lokal dan uji seluruh fitur.\nTahap 2: Deploy Dejosh Notes ke GitHub Pages.\nTahap 3: Pertimbangkan database cloud jika ingin sinkronisasi lintas perangkat.',
      category: 'Kerja',
      color: 'sky',
      pinned: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function readLocalNotes() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    const seed = createSeedNotes();
    writeLocalNotes(seed);
    return seed;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalNotes(notes) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

const localStore = {
  async listNotes() {
    return sortNotes(readLocalNotes());
  },
  async getNote(id) {
    const note = readLocalNotes().find((n) => n.id === id);
    if (!note) throw new Error('Catatan tidak ditemukan.');
    return note;
  },
  async createNote(payload) {
    const title = String(payload.title || '').trim();
    const content = String(payload.content || '').trim();
    if (!title && !content) {
      throw new Error('Judul atau isi catatan wajib diisi.');
    }
    const now = new Date().toISOString();
    const note = {
      id: generateId(),
      title: (title || 'Tanpa Judul').slice(0, 160),
      content,
      category: sanitizeCategory(payload.category),
      color: sanitizeColor(payload.color),
      pinned: Boolean(payload.pinned),
      createdAt: now,
      updatedAt: now,
    };
    const notes = readLocalNotes();
    notes.push(note);
    writeLocalNotes(notes);
    return note;
  },
  async updateNote(id, payload) {
    const notes = readLocalNotes();
    const index = notes.findIndex((n) => n.id === id);
    if (index === -1) throw new Error('Catatan tidak ditemukan.');
    const existing = notes[index];
    const nextTitle = payload.title !== undefined ? String(payload.title).trim() : existing.title;
    const nextContent = payload.content !== undefined ? String(payload.content).trim() : existing.content;
    if (!nextTitle && !nextContent) {
      throw new Error('Judul atau isi catatan wajib diisi.');
    }
    const updated = {
      ...existing,
      title: (nextTitle || 'Tanpa Judul').slice(0, 160),
      content: nextContent,
      category: payload.category !== undefined ? sanitizeCategory(payload.category) : existing.category,
      color: payload.color !== undefined ? sanitizeColor(payload.color) : existing.color,
      pinned: payload.pinned !== undefined ? Boolean(payload.pinned) : Boolean(existing.pinned),
      updatedAt: new Date().toISOString(),
    };
    notes[index] = updated;
    writeLocalNotes(notes);
    return updated;
  },
  async deleteNote(id) {
    const notes = readLocalNotes();
    const index = notes.findIndex((n) => n.id === id);
    if (index === -1) throw new Error('Catatan tidak ditemukan.');
    const [deleted] = notes.splice(index, 1);
    writeLocalNotes(notes);
    return deleted;
  },
};

function showToast(message, type = 'info') {
  el.toast.textContent = message;
  el.toast.className = `toast${type === 'error' ? ' error' : ''}`;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, 2600);
}

function formatDate(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function countStats(text) {
  const trimmed = (text || '').trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return { words, chars: (text || '').length };
}

function updateContentStats() {
  const { words, chars } = countStats(el.noteContentInput.value);
  el.contentStats.textContent = `${words} kata · ${chars} karakter`;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Terjadi kesalahan saat menghubungi server.');
    err.status = response.status;
    throw err;
  }
  return data;
}

const dataStore = {
  async listNotes() {
    if (state.storageMode === 'local') {
      return localStore.listNotes();
    }
    const data = await apiRequest('/api/notes');
    return Array.isArray(data.notes) ? data.notes : [];
  },
  async getNote(id) {
    if (state.storageMode === 'local') {
      return localStore.getNote(id);
    }
    const data = await apiRequest(`/api/notes/${encodeURIComponent(id)}`);
    return data.note;
  },
  async createNote(payload) {
    if (state.storageMode === 'local') {
      return localStore.createNote(payload);
    }
    const data = await apiRequest('/api/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.note;
  },
  async updateNote(id, payload) {
    if (state.storageMode === 'local') {
      return localStore.updateNote(id, payload);
    }
    const data = await apiRequest(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.note;
  },
  async deleteNote(id) {
    if (state.storageMode === 'local') {
      return localStore.deleteNote(id);
    }
    const data = await apiRequest(`/api/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return data.deleted;
  },
};

async function initNotes() {
  if (shouldForceLocalStorage()) {
    state.storageMode = 'local';
    await loadNotes();
    return;
  }

  try {
    state.storageMode = 'api';
    state.notes = await dataStore.listNotes();
    render();
  } catch (err) {
    // Fallback otomatis ke localStorage saat dijalankan di hosting statis
    if (!err.status || err.status === 404 || err.status === 405) {
      state.storageMode = 'local';
      await loadNotes();
      return;
    }
    showToast(err.message, 'error');
    el.notesSummary.textContent = 'Gagal memuat catatan';
  }
}

async function loadNotes() {
  try {
    state.notes = await dataStore.listNotes();
    render();
  } catch (err) {
    showToast(err.message, 'error');
    el.notesSummary.textContent = 'Gagal memuat catatan';
  }
}

function getFilteredNotes() {
  const q = state.searchQuery.trim().toLowerCase();
  const cat = state.activeCategory.toLowerCase();

  return state.notes.filter((note) => {
    const noteCat = (note.category || 'Umum').toLowerCase();
    if (cat !== 'semua' && noteCat !== cat) {
      return false;
    }
    if (!q) return true;
    return (
      (note.title || '').toLowerCase().includes(q) ||
      (note.content || '').toLowerCase().includes(q) ||
      noteCat.includes(q)
    );
  });
}

function renderFilters() {
  const categories = ['Semua'];
  const seen = new Set(['semua']);
  for (const note of state.notes) {
    const cat = (note.category || 'Umum').trim();
    const key = cat.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      categories.push(cat);
    }
  }

  if (!seen.has(state.activeCategory.toLowerCase())) {
    state.activeCategory = 'Semua';
  }

  el.categoryFilters.innerHTML = '';
  for (const cat of categories) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill${state.activeCategory.toLowerCase() === cat.toLowerCase() ? ' active' : ''}`;
    btn.textContent = cat;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.activeCategory.toLowerCase() === cat.toLowerCase()));
    btn.addEventListener('click', () => {
      state.activeCategory = cat;
      render();
    });
    el.categoryFilters.appendChild(btn);
  }
}

function createNoteCard(note) {
  const card = document.createElement('article');
  card.className = 'note-card';
  card.dataset.color = note.color || 'default';
  card.tabIndex = 0;

  const contentWrap = document.createElement('div');

  const top = document.createElement('div');
  top.className = 'card-top';

  const catBadge = document.createElement('span');
  catBadge.className = 'badge';
  catBadge.textContent = note.category || 'Umum';
  top.appendChild(catBadge);

  if (note.pinned) {
    const pinBadge = document.createElement('span');
    pinBadge.className = 'badge badge-pin';
    pinBadge.textContent = 'Disematkan';
    top.appendChild(pinBadge);
  }

  const title = document.createElement('h3');
  title.className = 'note-title';
  title.textContent = note.title || 'Tanpa Judul';

  const excerpt = document.createElement('p');
  excerpt.className = 'note-excerpt';
  excerpt.textContent = note.content || '(Tidak ada isi catatan)';

  contentWrap.append(top, title, excerpt);

  const footer = document.createElement('div');
  footer.className = 'card-footer';

  const date = document.createElement('span');
  date.className = 'card-date';
  date.textContent = formatDate(note.updatedAt);

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const pinBtn = document.createElement('button');
  pinBtn.type = 'button';
  pinBtn.className = `icon-btn${note.pinned ? ' active' : ''}`;
  pinBtn.title = note.pinned ? 'Lepas sematan' : 'Sematkan catatan';
  pinBtn.setAttribute('aria-label', pinBtn.title);
  pinBtn.innerHTML = ICONS.pin;
  pinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePin(note.id);
  });

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'icon-btn';
  editBtn.title = 'Edit catatan';
  editBtn.setAttribute('aria-label', 'Edit catatan');
  editBtn.innerHTML = ICONS.edit;
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openEditorModal(note);
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'icon-btn danger';
  deleteBtn.title = 'Hapus catatan';
  deleteBtn.setAttribute('aria-label', 'Hapus catatan');
  deleteBtn.innerHTML = ICONS.trash;
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openDeleteModal(note);
  });

  actions.append(pinBtn, editBtn, deleteBtn);
  footer.append(date, actions);
  card.append(contentWrap, footer);

  card.addEventListener('click', () => openReadModal(note.id));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openReadModal(note.id);
    }
  });

  return card;
}

function renderSection(label, notes) {
  const section = document.createElement('section');
  section.className = 'notes-section';

  const heading = document.createElement('h2');
  heading.className = 'section-label';
  heading.textContent = label;

  const grid = document.createElement('div');
  grid.className = 'notes-grid';
  for (const note of notes) {
    grid.appendChild(createNoteCard(note));
  }

  section.append(heading, grid);
  return section;
}

function render() {
  renderFilters();
  const filtered = getFilteredNotes();
  const total = state.notes.length;
  const modeLabel =
    state.storageMode === 'local' ? 'Tersimpan di browser' : 'Tersimpan di server lokal';

  el.notesSummary.textContent =
    filtered.length === total
      ? `${total} catatan · ${modeLabel}`
      : `Menampilkan ${filtered.length} dari ${total} catatan · ${modeLabel}`;

  el.notesContainer.innerHTML = '';

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    const icon = document.createElement('div');
    icon.className = 'empty-icon';
    icon.innerHTML = ICONS.empty;

    const heading = document.createElement('h3');
    heading.textContent = total === 0 ? 'Belum ada catatan' : 'Catatan tidak ditemukan';

    const desc = document.createElement('p');
    desc.textContent =
      total === 0
        ? 'Klik tombol di bawah untuk membuat catatan pertama Anda.'
        : 'Coba ubah kata kunci pencarian atau pilih kategori lain.';

    empty.append(icon, heading, desc);

    if (total === 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = '+ Buat Catatan Pertama';
      btn.addEventListener('click', () => openEditorModal(null));
      empty.appendChild(btn);
    }

    el.notesContainer.appendChild(empty);
    return;
  }

  const pinned = filtered.filter((n) => n.pinned);
  const others = filtered.filter((n) => !n.pinned);

  if (pinned.length > 0) {
    el.notesContainer.appendChild(renderSection(`Disematkan (${pinned.length})`, pinned));
  }
  if (others.length > 0) {
    const label = pinned.length > 0 ? `Catatan Lainnya (${others.length})` : `Semua Catatan (${others.length})`;
    el.notesContainer.appendChild(renderSection(label, others));
  }
}

function setColorSelection(color) {
  state.selectedColor = color || 'default';
  const dots = el.colorPicker.querySelectorAll('.color-dot');
  dots.forEach((dot) => {
    dot.classList.toggle('selected', dot.dataset.color === state.selectedColor);
  });
}

function openModal(modalEl) {
  modalEl.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(modalEl) {
  modalEl.classList.add('hidden');
  const anyOpen = [el.readModal, el.editorModal, el.deleteModal].some(
    (m) => !m.classList.contains('hidden')
  );
  if (!anyOpen) {
    document.body.style.overflow = '';
  }
}

async function openReadModal(id) {
  try {
    const note = await dataStore.getNote(id);
    state.readingId = note.id;
    el.readCategory.textContent = note.category || 'Umum';
    el.readPinnedBadge.classList.toggle('hidden', !note.pinned);
    el.readTitle.textContent = note.title || 'Tanpa Judul';
    el.readContent.textContent = note.content || '(Tidak ada isi catatan)';
    const stats = countStats(note.content || '');
    el.readTimestamps.innerHTML = '';
    const items = [
      `Dibuat: ${formatDate(note.createdAt)}`,
      `Diperbarui: ${formatDate(note.updatedAt)}`,
      `${stats.words} kata`,
    ];
    for (const text of items) {
      const span = document.createElement('span');
      span.textContent = text;
      el.readTimestamps.appendChild(span);
    }
    el.readPinBtn.textContent = note.pinned ? 'Lepas Sematan' : 'Sematkan';
    openModal(el.readModal);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEditorModal(note) {
  closeModal(el.readModal);
  el.formError.classList.add('hidden');
  el.formError.textContent = '';

  if (note) {
    state.editingId = note.id;
    el.editorHeading.textContent = 'Edit Catatan';
    el.saveNoteBtn.textContent = 'Simpan Perubahan';
    el.noteTitleInput.value = note.title || '';
    el.noteCategoryInput.value = note.category || 'Umum';
    el.noteContentInput.value = note.content || '';
    el.notePinnedInput.checked = Boolean(note.pinned);
    setColorSelection(note.color || 'default');
  } else {
    state.editingId = null;
    el.editorHeading.textContent = 'Catatan Baru';
    el.saveNoteBtn.textContent = 'Simpan Catatan';
    el.noteTitleInput.value = '';
    el.noteCategoryInput.value =
      state.activeCategory !== 'Semua' ? state.activeCategory : 'Umum';
    el.noteContentInput.value = '';
    el.notePinnedInput.checked = false;
    setColorSelection('default');
  }

  updateContentStats();
  openModal(el.editorModal);
  setTimeout(() => el.noteTitleInput.focus(), 40);
}

function openDeleteModal(note) {
  state.deletingId = note.id;
  el.deleteNoteTitle.textContent = `"${note.title || 'Tanpa Judul'}"`;
  openModal(el.deleteModal);
}

async function handleSaveNote(event) {
  event.preventDefault();
  const title = el.noteTitleInput.value.trim();
  const content = el.noteContentInput.value.trim();
  const category = el.noteCategoryInput.value.trim() || 'Umum';
  const pinned = el.notePinnedInput.checked;
  const color = state.selectedColor;

  if (!title && !content) {
    el.formError.textContent = 'Mohon isi judul atau isi catatan terlebih dahulu.';
    el.formError.classList.remove('hidden');
    return;
  }

  el.formError.classList.add('hidden');
  el.saveNoteBtn.disabled = true;

  try {
    if (state.editingId) {
      await dataStore.updateNote(state.editingId, { title, content, category, color, pinned });
      showToast('Catatan berhasil diperbarui.');
    } else {
      await dataStore.createNote({ title, content, category, color, pinned });
      showToast('Catatan baru berhasil dibuat.');
    }
    closeModal(el.editorModal);
    await loadNotes();
  } catch (err) {
    el.formError.textContent = err.message;
    el.formError.classList.remove('hidden');
  } finally {
    el.saveNoteBtn.disabled = false;
  }
}

async function togglePin(id) {
  const note = state.notes.find((n) => n.id === id);
  if (!note) return;

  try {
    const updated = await dataStore.updateNote(id, { pinned: !note.pinned });
    showToast(updated.pinned ? 'Catatan disematkan.' : 'Sematan dilepas.');
    await loadNotes();
    if (!el.readModal.classList.contains('hidden') && state.readingId === id) {
      el.readPinnedBadge.classList.toggle('hidden', !updated.pinned);
      el.readPinBtn.textContent = updated.pinned ? 'Lepas Sematan' : 'Sematkan';
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function confirmDelete() {
  if (!state.deletingId) return;
  el.confirmDeleteBtn.disabled = true;

  try {
    await dataStore.deleteNote(state.deletingId);
    closeModal(el.deleteModal);
    if (state.readingId === state.deletingId) {
      closeModal(el.readModal);
      state.readingId = null;
    }
    state.deletingId = null;
    showToast('Catatan berhasil dihapus.');
    await loadNotes();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    el.confirmDeleteBtn.disabled = false;
  }
}

// Event Listeners
el.newNoteBtn.addEventListener('click', () => openEditorModal(null));

el.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  render();
});

el.noteForm.addEventListener('submit', handleSaveNote);
el.noteContentInput.addEventListener('input', updateContentStats);

el.colorPicker.addEventListener('click', (e) => {
  const dot = e.target.closest('.color-dot');
  if (!dot) return;
  setColorSelection(dot.dataset.color);
});

el.readEditBtn.addEventListener('click', () => {
  const note = state.notes.find((n) => n.id === state.readingId);
  if (note) openEditorModal(note);
});

el.readPinBtn.addEventListener('click', () => {
  if (state.readingId) togglePin(state.readingId);
});

el.readDeleteBtn.addEventListener('click', () => {
  const note = state.notes.find((n) => n.id === state.readingId);
  if (note) openDeleteModal(note);
});

el.confirmDeleteBtn.addEventListener('click', confirmDelete);

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.close);
    if (target) closeModal(target);
  });
});

[el.readModal, el.editorModal, el.deleteModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!el.deleteModal.classList.contains('hidden')) {
      closeModal(el.deleteModal);
    } else if (!el.editorModal.classList.contains('hidden')) {
      closeModal(el.editorModal);
    } else if (!el.readModal.classList.contains('hidden')) {
      closeModal(el.readModal);
    }
    return;
  }

  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !el.editorModal.classList.contains('hidden')) {
    e.preventDefault();
    el.noteForm.requestSubmit();
    return;
  }

  const isTyping = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (e.key === '/' && !isTyping) {
    e.preventDefault();
    el.searchInput.focus();
  }
});

initNotes();
