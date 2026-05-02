/* ═══════════════════════════════════════════════
   LIBRARY MANAGEMENT SYSTEM — Core JS
   Uses localStorage as an in-browser database
   ═══════════════════════════════════════════════ */

// ─── DB LAYER (localStorage) ─────────────────────
const DB = {
  _get(key) {
    try { return JSON.parse(localStorage.getItem('lms_' + key)) || []; }
    catch { return []; }
  },
  _set(key, val) { localStorage.setItem('lms_' + key, JSON.stringify(val)); },

  books:   { all: () => DB._get('books'),   save: v => DB._set('books', v) },
  members: { all: () => DB._get('members'), save: v => DB._set('members', v) },
  issues:  { all: () => DB._get('issues'),  save: v => DB._set('issues', v) },

  nextId(table) {
    const rows = DB[table].all();
    return rows.length ? Math.max(...rows.map(r => r.id)) + 1 : 1;
  },

  seed() {
    if (DB.books.all().length) return;
    const today = dateStr();
    DB.books.save([
      { id:1, title:'The Great Gatsby',       author:'F. Scott Fitzgerald', genre:'Classic',   isbn:'9780743273565', copies:3, available:3, addedOn:today },
      { id:2, title:'To Kill a Mockingbird',  author:'Harper Lee',          genre:'Classic',   isbn:'9780061935466', copies:2, available:2, addedOn:today },
      { id:3, title:'1984',                   author:'George Orwell',       genre:'Dystopia',  isbn:'9780451524935', copies:4, available:4, addedOn:today },
      { id:4, title:'Dune',                   author:'Frank Herbert',       genre:'Sci-Fi',    isbn:'9780441013593', copies:2, available:2, addedOn:today },
      { id:5, title:'The Alchemist',          author:'Paulo Coelho',        genre:'Fiction',   isbn:'9780062315007', copies:3, available:3, addedOn:today },
      { id:6, title:'Sapiens',                author:'Yuval Noah Harari',   genre:'History',   isbn:'9780062316110', copies:2, available:2, addedOn:today },
      { id:7, title:'Atomic Habits',          author:'James Clear',         genre:'Self-Help', isbn:'9780735211292', copies:5, available:5, addedOn:today },
      { id:8, title:'The Hobbit',             author:'J.R.R. Tolkien',      genre:'Fantasy',   isbn:'9780547928227', copies:3, available:3, addedOn:today },
    ]);
    DB.members.save([
      { id:1, name:'Alice Johnson', email:'alice@email.com', joinedOn:today },
      { id:2, name:'Bob Smith',     email:'bob@email.com',   joinedOn:today },
      { id:3, name:'Carol White',   email:'carol@email.com', joinedOn:today },
    ]);
  }
};

// ─── UTILITIES ────────────────────────────────────
function dateStr(d = new Date()) {
  return d.toISOString().split('T')[0];
}
function formatDate(s) {
  if (!s) return '—';
  const [y,m,d] = s.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d} ${months[m-1]} ${y}`;
}
function isOverdue(dueOn) {
  return dueOn && dueOn < dateStr();
}
function daysLeft(dueOn) {
  const diff = Math.ceil((new Date(dueOn) - new Date()) / 86400000);
  return diff;
}

// ─── TOAST ───────────────────────────────────────
function toast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// ─── MODAL ───────────────────────────────────────
function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ─── STATS ───────────────────────────────────────
function refreshStats() {
  const books   = DB.books.all();
  const members = DB.members.all();
  const issues  = DB.issues.all().filter(i => !i.returnedOn);

  document.querySelectorAll('[data-stat]').forEach(el => {
    const k = el.dataset.stat;
    if (k === 'total-books')  el.textContent = books.length;
    if (k === 'available')    el.textContent = books.reduce((s,b) => s + b.available, 0);
    if (k === 'members')      el.textContent = members.length;
    if (k === 'active-loans') el.textContent = issues.length;
  });

  // Sidebar mini-stats
  document.getElementById('sb-books')   && (document.getElementById('sb-books').textContent = books.length);
  document.getElementById('sb-members') && (document.getElementById('sb-members').textContent = members.length);
  document.getElementById('sb-loans')   && (document.getElementById('sb-loans').textContent = issues.length);
}

// ─── NAVIGATION ──────────────────────────────────
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + pageId)?.classList.add('active');
  document.querySelector(`[data-page="${pageId}"]`)?.classList.add('active');

  const titles = {
    dashboard: ['Dashboard', 'Overview & quick stats'],
    books:     ['Books Catalogue', 'Manage your collection'],
    members:   ['Members', 'Registered library members'],
    issue:     ['Issue / Return', 'Check books in and out'],
    loans:     ['Active Loans', 'All outstanding loans'],
  };
  const [title, sub] = titles[pageId] || ['', ''];
  document.getElementById('page-title').textContent = title;
  document.getElementById('page-subtitle').textContent = sub;

  // Refresh page data
  if (pageId === 'dashboard') renderDashboard();
  if (pageId === 'books')     renderBooks();
  if (pageId === 'members')   renderMembers();
  if (pageId === 'issue')     renderIssueRefs();
  if (pageId === 'loans')     renderLoans();
  refreshStats();
}

// ─── CLOCK ───────────────────────────────────────
function startClock() {
  function tick() {
    const now = new Date();
    const s = now.toLocaleDateString('en-GB', { weekday:'short', day:'2-digit', month:'short', year:'numeric' })
             + '  ' + now.toLocaleTimeString('en-GB');
    document.getElementById('clock').textContent = s;
  }
  tick(); setInterval(tick, 1000);
}

// ─── INIT ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  DB.seed();
  startClock();
  showPage('dashboard');
});
