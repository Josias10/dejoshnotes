const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'notes.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const VALID_COLORS = new Set(['default', 'amber', 'sage', 'sky', 'rose', 'lavender']);

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const now = new Date().toISOString();
    const seedNotes = [
      {
        id: crypto.randomUUID(),
        title: 'Selamat Datang di Dejosh Notes',
        content:
          'Ini adalah aplikasi catatan lokal berbasis CRUD.\n\nFitur yang tersedia:\n1. Buat catatan baru dengan tombol "+ Catatan Baru"\n2. Klik kartu catatan untuk membaca isi lengkapnya\n3. Ubah isi, kategori, warna, atau status sematan kapan saja\n4. Hapus catatan yang sudah tidak diperlukan\n\nSemua data disimpan otomatis di file data/notes.json.',
        category: 'Umum',
        color: 'amber',
        pinned: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
        title: 'Rencana Proyek Aplikasi',
        content:
          'Tahap 1: Jalankan versi CRUD lokal dan uji seluruh fitur.\nTahap 2: Tambahkan ekspor/impor catatan jika dibutuhkan.\nTahap 3: Pertimbangkan migrasi ke database SQLite atau cloud.',
        category: 'Kerja',
        color: 'sky',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      },
    ];
    fs.writeFileSync(DATA_FILE, JSON.stringify(seedNotes, null, 2), 'utf-8');
  }
}

function readNotes() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Gagal membaca data notes:', err);
    return [];
  }
}

function writeNotes(notes) {
  ensureDataFile();
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(notes, null, 2), 'utf-8');
  fs.renameSync(tempFile, DATA_FILE);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf-8');
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Ukuran permintaan terlalu besar'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function serveStaticFile(reqPath, res) {
  const safePath = path.normalize(reqPath === '/' ? '/index.html' : reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Akses ditolak' });
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      sendJson(res, 404, { error: 'Halaman atau file tidak ditemukan' });
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(fullPath).pipe(res);
  });
}

function sanitizeCategory(value) {
  const text = String(value || '').trim();
  return text ? text.slice(0, 32) : 'Umum';
}

function sanitizeColor(value) {
  const color = String(value || 'default').trim();
  return VALID_COLORS.has(color) ? color : 'default';
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';

  // GET /api/notes
  if (pathname === '/api/notes' && method === 'GET') {
    let notes = readNotes();
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const category = (searchParams.get('category') || '').trim().toLowerCase();

    if (category && category !== 'semua') {
      notes = notes.filter((n) => (n.category || 'Umum').toLowerCase() === category);
    }
    if (q) {
      notes = notes.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(q) ||
          (n.content || '').toLowerCase().includes(q) ||
          (n.category || '').toLowerCase().includes(q)
      );
    }

    sendJson(res, 200, { notes: sortNotes(notes) });
    return;
  }

  // POST /api/notes
  if (pathname === '/api/notes' && method === 'POST') {
    let body;
    try {
      body = await parseBody(req);
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return;
    }

    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();

    if (!title && !content) {
      sendJson(res, 400, { error: 'Judul atau isi catatan wajib diisi.' });
      return;
    }

    const now = new Date().toISOString();
    const newNote = {
      id: crypto.randomUUID(),
      title: (title || 'Tanpa Judul').slice(0, 160),
      content,
      category: sanitizeCategory(body.category),
      color: sanitizeColor(body.color),
      pinned: Boolean(body.pinned),
      createdAt: now,
      updatedAt: now,
    };

    const notes = readNotes();
    notes.push(newNote);
    writeNotes(notes);
    sendJson(res, 201, { note: newNote });
    return;
  }

  // Single note routes: /api/notes/:id
  const match = pathname.match(/^\/api\/notes\/([^/]+)$/);
  if (match) {
    const id = decodeURIComponent(match[1]);
    const notes = readNotes();
    const index = notes.findIndex((n) => n.id === id);

    // GET /api/notes/:id
    if (method === 'GET') {
      if (index === -1) {
        sendJson(res, 404, { error: 'Catatan tidak ditemukan.' });
        return;
      }
      sendJson(res, 200, { note: notes[index] });
      return;
    }

    // PUT /api/notes/:id
    if (method === 'PUT') {
      if (index === -1) {
        sendJson(res, 404, { error: 'Catatan tidak ditemukan.' });
        return;
      }

      let body;
      try {
        body = await parseBody(req);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
        return;
      }

      const existing = notes[index];
      const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
      const nextContent = body.content !== undefined ? String(body.content).trim() : existing.content;

      if (!nextTitle && !nextContent) {
        sendJson(res, 400, { error: 'Judul atau isi catatan wajib diisi.' });
        return;
      }

      const updatedNote = {
        ...existing,
        title: (nextTitle || 'Tanpa Judul').slice(0, 160),
        content: nextContent,
        category: body.category !== undefined ? sanitizeCategory(body.category) : existing.category,
        color: body.color !== undefined ? sanitizeColor(body.color) : existing.color,
        pinned: body.pinned !== undefined ? Boolean(body.pinned) : Boolean(existing.pinned),
        updatedAt: new Date().toISOString(),
      };

      notes[index] = updatedNote;
      writeNotes(notes);
      sendJson(res, 200, { note: updatedNote });
      return;
    }

    // DELETE /api/notes/:id
    if (method === 'DELETE') {
      if (index === -1) {
        sendJson(res, 404, { error: 'Catatan tidak ditemukan.' });
        return;
      }
      const [deleted] = notes.splice(index, 1);
      writeNotes(notes);
      sendJson(res, 200, { deleted });
      return;
    }
  }

  sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
}

ensureDataFile();

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `localhost:${PORT}`}`);
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((err) => {
      console.error('Kesalahan server:', err);
      sendJson(res, 500, { error: 'Terjadi kesalahan internal pada server.' });
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Metode tidak diizinkan.' });
    return;
  }

  serveStaticFile(url.pathname, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Dejosh Notes berjalan di http://localhost:${PORT}`);
});
