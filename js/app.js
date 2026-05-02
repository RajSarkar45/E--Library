/* ─── MEMBERS MODULE ─────────────────────────────── */

function renderMembers() {
  const members = DB.members.all();
  const issues  = DB.issues.all();

  const tbody = document.getElementById('members-tbody');
  if (!members.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">👤</div><p>No members registered.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = members.map(m => {
    const active = issues.filter(i => i.memberId === m.id && !i.returnedOn).length;
    const total  = issues.filter(i => i.memberId === m.id).length;
    return `<tr>
      <td>${m.id}</td>
      <td><strong style="color:var(--ink);font-weight:600">${esc(m.name)}</strong></td>
      <td style="color:var(--mist)">${esc(m.email||'—')}</td>
      <td>${formatDate(m.joinedOn)}</td>
      <td>${active > 0 ? `<span class="badge badge-gold">${active} active</span>` : `<span class="badge badge-slate">${total} total</span>`}</td>
      <td style="text-align:center">
        <button class="action-btn" title="Delete" onclick="deleteMember(${m.id})">🗑️</button>
      </td>
    </tr>`;
  }).join('');
}

function addMember() {
  const name  = val('m-name');
  const email = val('m-email');
  if (!name) { toast('Name is required.', 'error'); return; }
  const members = DB.members.all();
  if (email && members.find(m => m.email === email)) {
    toast('Email already registered.', 'error'); return;
  }
  members.push({ id: DB.nextId('members'), name, email, joinedOn: dateStr() });
  DB.members.save(members);
  closeModal('modal-add-member');
  clearFields(['m-name','m-email']);
  renderMembers();
  refreshStats();
  toast(`Member "${name}" registered.`, 'success');
}

function deleteMember(id) {
  const loans = DB.issues.all().filter(i => i.memberId === id && !i.returnedOn);
  if (loans.length) { toast('Member has unreturned books.', 'error'); return; }
  if (!confirm('Remove this member?')) return;
  DB.members.save(DB.members.all().filter(m => m.id !== id));
  renderMembers();
  refreshStats();
  toast('Member removed.', 'success');
}

/* ─── ISSUE / RETURN MODULE ──────────────────────── */

function renderIssueRefs() {
  // Available books dropdown
  const books = DB.books.all().filter(b => b.available > 0);
  const bSel  = document.getElementById('issue-book-id');
  if (bSel) {
    bSel.innerHTML = '<option value="">— Select Book —</option>' +
      books.map(b => `<option value="${b.id}">[${b.id}] ${esc(b.title)} (${b.available} avail)</option>`).join('');
  }

  // Members dropdown
  const members = DB.members.all();
  const mSel    = document.getElementById('issue-member-id');
  if (mSel) {
    mSel.innerHTML = '<option value="">— Select Member —</option>' +
      members.map(m => `<option value="${m.id}">[${m.id}] ${esc(m.name)}</option>`).join('');
  }

  // Active issues dropdown for return
  const active = DB.issues.all().filter(i => !i.returnedOn);
  const rSel   = document.getElementById('return-issue-id');
  if (rSel) {
    rSel.innerHTML = '<option value="">— Select Issue Record —</option>' +
      active.map(i => {
        const b = DB.books.all().find(x => x.id === i.bookId);
        const m = DB.members.all().find(x => x.id === i.memberId);
        const over = isOverdue(i.dueOn) ? ' ⚠️ OVERDUE' : '';
        return `<option value="${i.id}">[#${i.id}] ${esc(b?.title||'?')} → ${esc(m?.name||'?')} (due ${i.dueOn})${over}</option>`;
      }).join('');
  }
}

function issueBook() {
  const bookId   = parseInt(document.getElementById('issue-book-id').value);
  const memberId = parseInt(document.getElementById('issue-member-id').value);
  const days     = parseInt(val('issue-days')) || 14;

  if (!bookId || !memberId) { toast('Select both a book and a member.', 'error'); return; }

  const books = DB.books.all();
  const bIdx  = books.findIndex(b => b.id === bookId);
  if (bIdx < 0 || books[bIdx].available <= 0) {
    toast('No copies available.', 'error'); return;
  }

  const dueDate = dateStr(new Date(Date.now() + days * 86400000));
  const issues  = DB.issues.all();
  issues.push({
    id: DB.nextId('issues'),
    bookId, memberId,
    issuedOn: dateStr(),
    dueOn: dueDate,
    returnedOn: null
  });
  DB.issues.save(issues);
  books[bIdx].available -= 1;
  DB.books.save(books);

  const bk = books[bIdx];
  const mb = DB.members.all().find(m => m.id === memberId);
  renderIssueRefs();
  refreshStats();
  toast(`"${bk.title}" issued to ${mb?.name}. Due: ${dueDate}`, 'success');
}

function returnBook() {
  const issueId = parseInt(document.getElementById('return-issue-id').value);
  if (!issueId) { toast('Select an issue record.', 'error'); return; }

  const issues = DB.issues.all();
  const iIdx   = issues.findIndex(i => i.id === issueId);
  if (iIdx < 0 || issues[iIdx].returnedOn) {
    toast('Already returned or not found.', 'error'); return;
  }

  const bookId = issues[iIdx].bookId;
  issues[iIdx].returnedOn = dateStr();
  DB.issues.save(issues);

  const books = DB.books.all();
  const bIdx  = books.findIndex(b => b.id === bookId);
  if (bIdx >= 0) { books[bIdx].available += 1; DB.books.save(books); }

  renderIssueRefs();
  refreshStats();
  toast(`Book returned successfully.`, 'success');
}

/* ─── LOANS (ACTIVE) MODULE ──────────────────────── */

function renderLoans() {
  const issues  = DB.issues.all().filter(i => !i.returnedOn);
  const tbody   = document.getElementById('loans-tbody');

  if (!issues.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📋</div><p>No active loans.</p></div></td></tr>`;
    return;
  }

  const books   = DB.books.all();
  const members = DB.members.all();

  tbody.innerHTML = issues
    .sort((a,b) => a.dueOn > b.dueOn ? 1 : -1)
    .map(i => {
      const bk = books.find(b => b.id === i.bookId);
      const mb = members.find(m => m.id === i.memberId);
      const over = isOverdue(i.dueOn);
      const dl   = daysLeft(i.dueOn);
      const statusBadge = over
        ? `<span class="badge badge-red">Overdue ${-dl}d</span>`
        : dl <= 3
          ? `<span class="badge badge-gold">Due soon</span>`
          : `<span class="badge badge-green">On time</span>`;
      return `<tr style="${over ? 'background:rgba(192,68,42,0.04)' : ''}">
        <td>${i.id}</td>
        <td><strong style="color:var(--ink)">${esc(bk?.title||'?')}</strong></td>
        <td>${esc(mb?.name||'?')}</td>
        <td>${formatDate(i.issuedOn)}</td>
        <td ${over ? 'style="color:var(--rust);font-weight:600"' : ''}>${formatDate(i.dueOn)}</td>
        <td>${statusBadge}</td>
        <td style="text-align:center">
          <button class="btn btn-sm btn-success" onclick="quickReturn(${i.id})">↩ Return</button>
        </td>
      </tr>`;
    }).join('');
}

function quickReturn(issueId) {
  const issues = DB.issues.all();
  const iIdx   = issues.findIndex(i => i.id === issueId);
  if (iIdx < 0) return;
  const bookId = issues[iIdx].bookId;
  issues[iIdx].returnedOn = dateStr();
  DB.issues.save(issues);
  const books = DB.books.all();
  const bIdx  = books.findIndex(b => b.id === bookId);
  if (bIdx >= 0) { books[bIdx].available += 1; DB.books.save(books); }
  renderLoans();
  refreshStats();
  toast('Book returned.', 'success');
}

/* ─── DASHBOARD MODULE ───────────────────────────── */

function renderDashboard() {
  // Recent books
  const books = DB.books.all().slice(-5).reverse();
  const rbl = document.getElementById('recent-books-list');
  if (rbl) {
    rbl.innerHTML = books.length
      ? books.map(b => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
          <div>
            <div style="font-weight:600;color:var(--ink);font-size:12px">${esc(b.title)}</div>
            <div style="font-size:11px;color:var(--mist)">${esc(b.author)} · ${esc(b.genre||'')}</div>
          </div>
          <span class="badge ${b.available > 0 ? 'badge-green' : 'badge-red'}">${b.available}/${b.copies}</span>
        </div>`).join('')
      : '<div class="empty-state" style="padding:24px"><p>No books yet.</p></div>';
  }

  // Overdue list
  const issues  = DB.issues.all().filter(i => !i.returnedOn && isOverdue(i.dueOn));
  const bks     = DB.books.all();
  const mbs     = DB.members.all();
  const odl     = document.getElementById('overdue-list');
  if (odl) {
    odl.innerHTML = issues.length
      ? issues.map(i => {
          const bk = bks.find(b => b.id === i.bookId);
          const mb = mbs.find(m => m.id === i.memberId);
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border)">
              <div>
                <div style="font-weight:600;color:var(--rust);font-size:12px">${esc(bk?.title||'?')}</div>
                <div style="font-size:11px;color:var(--mist)">${esc(mb?.name||'?')}</div>
              </div>
              <span class="badge badge-red">Due ${i.dueOn}</span>
            </div>`;
        }).join('')
      : '<div style="padding:24px;text-align:center;color:var(--mist);font-size:12px">✅ No overdue books!</div>';
  }
}
