/* ─── BOOKS MODULE ──────────────────────────────── */

let bookSearchQuery = '';

// ── Render books table ───────────────────────────
function renderBooks(q = bookSearchQuery) {
  bookSearchQuery = q;
  let books = DB.books.all();
  if (q) {
    const lq = q.toLowerCase();
    books = books.filter(b =>
      b.title.toLowerCase().includes(lq) ||
      b.author.toLowerCase().includes(lq) ||
      (b.genre || '').toLowerCase().includes(lq) ||
      (b.isbn || '').includes(lq)
    );
  }

  const tbody = document.getElementById('books-tbody');
  if (!books.length) {
    tbody.innerHTML = `<tr><td colspan="8">
      <div class="empty-state"><div class="empty-icon">📚</div><p>No books found.</p></div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = books.map(b => {
    const avStatus = b.available > 0
      ? `<span class="badge badge-green">${b.available} avail.</span>`
      : `<span class="badge badge-red">None</span>`;
    return `<tr>
      <td>${b.id}</td>
      <td><strong style="color:var(--ink);font-weight:600">${esc(b.title)}</strong></td>
      <td>${esc(b.author)}</td>
      <td><span class="badge badge-slate">${esc(b.genre||'—')}</span></td>
      <td style="font-size:11px;color:var(--mist)">${esc(b.isbn||'—')}</td>
      <td style="text-align:center">${b.copies}</td>
      <td style="text-align:center">${avStatus}</td>
      <td style="text-align:center">
        <button class="action-btn" title="Edit" onclick="openEditBook(${b.id})">✏️</button>
        <button class="action-btn" title="Delete" onclick="deleteBook(${b.id})">🗑️</button>
      </td>
    </tr>`;
  }).join('');
}

// ── Add book ─────────────────────────────────────
function addBook() {
  const title  = val('b-title');
  const author = val('b-author');
  const genre  = val('b-genre');
  const isbn   = val('b-isbn');
  const copies = parseInt(val('b-copies')) || 1;

  if (!title || !author) { toast('Title and Author are required.', 'error'); return; }

  const books = DB.books.all();
  if (isbn && books.find(b => b.isbn === isbn)) {
    toast('A book with that ISBN already exists.', 'error'); return;
  }

  books.push({ id: DB.nextId('books'), title, author, genre, isbn, copies, available: copies, addedOn: dateStr() });
  DB.books.save(books);
  closeModal('modal-add-book');
  clearFields(['b-title','b-author','b-genre','b-isbn','b-copies']);
  renderBooks();
  refreshStats();
  toast(`"${title}" added to catalogue.`, 'success');
}

// ── Edit book ─────────────────────────────────────
let _editBookId = null;
function openEditBook(id) {
  const b = DB.books.all().find(x => x.id === id);
  if (!b) return;
  _editBookId = id;
  setVal('eb-title', b.title);
  setVal('eb-author', b.author);
  setVal('eb-genre', b.genre || '');
  setVal('eb-isbn', b.isbn || '');
  setVal('eb-copies', b.copies);
  openModal('modal-edit-book');
}

function saveEditBook() {
  const books = DB.books.all();
  const idx = books.findIndex(b => b.id === _editBookId);
  if (idx < 0) return;
  const b = books[idx];
  const newCopies = parseInt(val('eb-copies')) || 1;
  const diff = newCopies - b.copies;
  books[idx] = {
    ...b,
    title:  val('eb-title')  || b.title,
    author: val('eb-author') || b.author,
    genre:  val('eb-genre'),
    isbn:   val('eb-isbn'),
    copies: newCopies,
    available: Math.max(0, b.available + diff),
  };
  DB.books.save(books);
  closeModal('modal-edit-book');
  renderBooks();
  refreshStats();
  toast('Book updated.', 'success');
}

// ── Delete book ───────────────────────────────────
function deleteBook(id) {
  const loans = DB.issues.all().filter(i => i.bookId === id && !i.returnedOn);
  if (loans.length) { toast('Cannot remove: book has active loans.', 'error'); return; }
  if (!confirm('Remove this book from the catalogue?')) return;
  DB.books.save(DB.books.all().filter(b => b.id !== id));
  renderBooks();
  refreshStats();
  toast('Book removed.', 'success');
}

// ── Helpers ───────────────────────────────────────
function esc(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function val(id) { return document.getElementById(id)?.value.trim() || ''; }
function setVal(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
function clearFields(ids) { ids.forEach(id => setVal(id, '')); }
