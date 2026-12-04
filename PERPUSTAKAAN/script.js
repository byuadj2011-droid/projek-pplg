function loadSaved(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

const authScreen = document.getElementById('authScreen');
const appView = document.getElementById('appView');
const authForm = document.getElementById('authForm');
const authNameField = document.getElementById('accountNameField');
const authName = document.getElementById('accountName');
const authEmail = document.getElementById('accountEmail');
const authPassword = document.getElementById('accountPassword');
const passwordToggle = document.getElementById('passwordToggle');
const authMessage = document.getElementById('authMessage');
let isRegisterMode = false;
let selectedRole = 'borrower';
let activeRole = 'borrower';
const STAFF_REGISTRATION_CODE = 'PUSTAKA11';
const staffCodeField = document.getElementById('staffCodeField');
const staffCode = document.getElementById('staffCode');

function savedAccounts() {
  const accounts = loadSaved('pustakaGoAccounts', []);
  return Array.isArray(accounts) ? accounts : [];
}

function showApp(account) {
  activeRole = account && account.role === 'staff' ? 'staff' : 'borrower';
  authScreen.hidden = true;
  appView.hidden = false;
  document.getElementById('staffTools').hidden = activeRole !== 'staff';
  document.querySelector('.loans-panel').hidden = activeRole !== 'staff';
  renderBooks();
  renderLoans();
}

function showAuthMessage(message, success = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle('success', success);
}

function setAuthMode(register) {
  isRegisterMode = register;
  document.getElementById('authHeading').textContent = register
    ? (selectedRole === 'staff' ? 'Daftar akun staff / guru' : 'Buat akun peminjam')
    : (selectedRole === 'staff' ? 'Masuk staff / guru' : 'Selamat datang');
  document.getElementById('authCopy').textContent = register
    ? (selectedRole === 'staff' ? 'Gunakan kode aktivasi dari pengelola perpustakaan.' : 'Daftar untuk mulai meminjam buku.')
    : (selectedRole === 'staff' ? 'Masuk untuk mengelola katalog dan peminjaman.' : 'Masuk untuk meminjam buku.');
  document.getElementById('authSubmit').innerHTML = register
    ? 'Buat akun <span aria-hidden="true">→</span>'
    : 'Masuk <span aria-hidden="true">→</span>';
  document.getElementById('authSwitchText').textContent = register ? 'Sudah punya akun?' : 'Belum punya akun?';
  document.getElementById('authSwitch').textContent = register ? 'Masuk' : 'Daftar sekarang';
  authNameField.hidden = !register;
  authName.required = register;
  staffCodeField.hidden = !(register && selectedRole === 'staff');
  staffCode.required = register && selectedRole === 'staff';
  staffCode.value = '';
  authPassword.autocomplete = register ? 'new-password' : 'current-password';
  authPassword.value = '';
  showAuthMessage('');
}

async function passwordDigest(password) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('Penyimpanan kata sandi aman tidak tersedia di browser ini.');
  }
  const data = new TextEncoder().encode(password);
  const hash = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

document.getElementById('authSwitch').addEventListener('click', () => setAuthMode(!isRegisterMode));

passwordToggle.addEventListener('click', () => {
  const showPassword = authPassword.type === 'password';
  authPassword.type = showPassword ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(showPassword));
  passwordToggle.setAttribute('aria-label', showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  passwordToggle.innerHTML = showPassword
    ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.7 10.7 0 0 0 4-.8"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
});

function chooseAuthRole(role) {
  selectedRole = role;
  document.getElementById('borrowerTab').classList.toggle('active', role === 'borrower');
  document.getElementById('staffTab').classList.toggle('active', role === 'staff');
  document.getElementById('borrowerTab').setAttribute('aria-selected', String(role === 'borrower'));
  document.getElementById('staffTab').setAttribute('aria-selected', String(role === 'staff'));
  setAuthMode(false);
}

document.getElementById('borrowerTab').addEventListener('click', () => chooseAuthRole('borrower'));
document.getElementById('staffTab').addEventListener('click', () => chooseAuthRole('staff'));
document.getElementById('logoutButton').addEventListener('click', () => {
  localStorage.removeItem('pustakaGoSession');
  appView.hidden = true;
  authScreen.hidden = false;
  authForm.reset();
  chooseAuthRole('borrower');
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = authEmail.value.trim().toLowerCase();
  const password = authPassword.value;
  try {
    const accounts = savedAccounts();
    const passwordHash = await passwordDigest(password);
    let account;
    if (isRegisterMode) {
      if (accounts.some((item) => item.email === email)) {
        showAuthMessage('Email ini sudah terdaftar. Silakan masuk.');
        return;
      }
      if (selectedRole === 'staff' && staffCode.value !== STAFF_REGISTRATION_CODE) {
        showAuthMessage('Kode aktivasi staff tidak sesuai.');
        return;
      }
      account = {
        name: authName.value.trim(),
        email,
        passwordHash,
        role: selectedRole
      };
      accounts.push(account);
      localStorage.setItem('pustakaGoAccounts', JSON.stringify(accounts));
    } else {
      account = accounts.find((item) => item.email === email && item.passwordHash === passwordHash
        && (item.role || 'borrower') === selectedRole);
      if (!account) {
        showAuthMessage('Email atau kata sandi tidak sesuai untuk jenis akun ini.');
        return;
      }
    }
    localStorage.setItem('pustakaGoSession', email);
    authForm.reset();
    showApp(account);
  } catch (error) {
    showAuthMessage(error.message || 'Tidak dapat menyimpan akun di browser ini.');
  }
});

const savedBooks = loadSaved('cendekiaBooks', []);
let books = Array.isArray(savedBooks) ? savedBooks : [];
let loans = loadSaved('cendekiaLoans', []);
const form = document.getElementById('loanForm');
const bookSelect = document.getElementById('bookSelect');
const messageBox = document.getElementById('availabilityMessage');
const messageText = document.getElementById('availabilityText');

function saveData() {
  localStorage.setItem('cendekiaBooks', JSON.stringify(books));
  localStorage.setItem('cendekiaLoans', JSON.stringify(loans));
}

function localDateString(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function renderBooks() {
  const selected = bookSelect.value;
  bookSelect.innerHTML = '<option value="">Pilih buku dari katalog</option>';
  books.forEach((book) => {
    const option = document.createElement('option');
    option.value = book.id;
    option.textContent = `${book.title} — ${book.stock > 0 ? `tersedia ${book.stock}` : 'tidak tersedia'}`;
    bookSelect.appendChild(option);
  });
  if (books.some((book) => book.id === selected)) bookSelect.value = selected;

  document.getElementById('catalogList').innerHTML = books.map((book) => `
    <li class="catalog-item">
      <span class="book-cover" style="background:${escapeHTML(book.color)}" aria-hidden="true">▤</span>
      <span class="book-info"><strong>${escapeHTML(book.title)}</strong><span>${escapeHTML(book.author)}</span></span>
      <span class="stock-badge ${book.stock === 0 ? 'unavailable' : ''}">${book.stock === 0 ? 'Habis' : `${book.stock} tersedia`}</span>
      ${activeRole === 'staff' ? `<button type="button" class="book-delete" data-delete-book="${escapeHTML(book.id)}">Hapus</button>` : ''}
    </li>`).join('');

  document.getElementById('totalTitles').textContent = books.length;
  document.getElementById('availableTitles').textContent = books.filter((book) => book.stock > 0).length;
  document.getElementById('catalogCount').textContent = `${books.length} judul`;
}

function renderLoans() {
  const body = document.getElementById('loansTableBody');
  body.innerHTML = loans.slice().reverse().map((loan) => `
    <tr>
      <td>${escapeHTML(loan.id)}</td>
      <td class="student-cell"><strong>${escapeHTML(loan.name)}</strong><span>${escapeHTML(loan.studentId)} · Kelas ${escapeHTML(loan.studentClass)}</span></td>
      <td>${escapeHTML(loan.bookTitle)}</td>
      <td>${formatDate(loan.borrowDate)}</td>
      <td>${formatDate(loan.returnDate)}</td>
      <td><span class="status-badge ${loan.returned ? 'returned' : ''}">${loan.returned ? 'Dikembalikan' : 'Dipinjam'}</span></td>
      <td>${loan.returned ? '' : `<button type="button" class="return-button" data-return-id="${escapeHTML(loan.id)}">Tandai kembali</button>`}</td>
    </tr>`).join('');
  document.getElementById('emptyState').hidden = loans.length > 0;
  document.getElementById('loanCount').textContent = `${loans.length} peminjaman`;
  document.getElementById('activeLoans').textContent = loans.filter((loan) => !loan.returned).length;
  renderPopularBooks();
}

function renderPopularBooks() {
  const period = document.getElementById('popularPeriod').value;
  const now = new Date();
  let periodStart;
  let periodEnd;

  if (period === 'week') {
    periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    periodStart.setDate(periodStart.getDate() - ((periodStart.getDay() + 6) % 7));
    periodEnd = new Date(periodStart);
    periodEnd.setDate(periodEnd.getDate() + 7);
  }

  const counts = new Map();
  loans.forEach((loan) => {
    if (!loan.borrowDate || !loan.bookTitle) return;
    let included = false;
    if (period === 'year') {
      included = loan.borrowDate.slice(0, 4) === String(now.getFullYear());
    } else if (period === 'month') {
      included = loan.borrowDate.slice(0, 7) === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    } else {
      const date = new Date(`${loan.borrowDate}T00:00:00`);
      included = !Number.isNaN(date.getTime()) && date >= periodStart && date < periodEnd;
    }
    if (included) counts.set(loan.bookTitle, (counts.get(loan.bookTitle) || 0) + 1);
  });

  const popularBooks = Array.from(counts, ([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'id'))
    .slice(0, 5);
  const list = document.getElementById('popularList');
  if (popularBooks.length === 0) {
    list.innerHTML = '<li class="popular-empty">Belum ada data peminjaman pada periode ini.</li>';
    return;
  }

  list.innerHTML = popularBooks.map((book, index) => `
    <li class="popular-item">
      <span class="popular-rank">${index + 1}</span>
      <span class="popular-info"><strong>${escapeHTML(book.title)}</strong><span>${book.count} kali dipinjam</span></span>
    </li>`).join('');
}

document.getElementById('popularPeriod').addEventListener('change', renderPopularBooks);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function showAvailabilityMessage(text) {
  messageText.textContent = text;
  messageBox.hidden = false;
}

document.getElementById('bookForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const title = document.getElementById('newBookTitle').value.trim();
  const author = document.getElementById('newBookAuthor').value.trim();
  const stock = Number(document.getElementById('newBookStock').value);
  if (activeRole !== 'staff' || !title || !author || !Number.isInteger(stock) || stock < 0) return;
  const colors = ['#d28b50', '#617eaa', '#8c6eaa', '#548b77', '#c26e66'];
  books.push({
    id: `b${Date.now()}`,
    title,
    author,
    stock,
    color: colors[books.length % colors.length]
  });
  saveData();
  renderBooks();
  document.getElementById('bookForm').reset();
  document.getElementById('newBookStock').value = 1;
});

document.getElementById('catalogList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-book]');
  if (!button || activeRole !== 'staff') return;
  const bookId = button.dataset.deleteBook;
  const hasActiveLoan = loans.some((loan) => loan.bookId === bookId && !loan.returned);
  if (hasActiveLoan) {
    window.alert('Buku tidak dapat dihapus selama masih dipinjam.');
    return;
  }
  books = books.filter((book) => book.id !== bookId);
  saveData();
  renderBooks();
});

bookSelect.addEventListener('change', () => {
  messageBox.hidden = true;
  const book = books.find((item) => item.id === bookSelect.value);
  if (book && book.stock === 0) {
    showAvailabilityMessage('Buku ini sedang tidak tersedia. ');
  }
});

document.getElementById('chooseAnother').addEventListener('click', () => {
  bookSelect.value = '';
  bookSelect.focus();
  messageBox.hidden = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const book = books.find((item) => item.id === bookSelect.value);
  if (!book) {
    bookSelect.focus();
    return;
  }
  if (book.stock < 1) {
    showAvailabilityMessage('Buku ini sedang tidak tersedia. Silakan pilih judul lain.');
    bookSelect.value = '';
    bookSelect.focus();
    return;
  }

  const borrowDate = document.getElementById('borrowDate').value;
  const returnDate = document.getElementById('returnDate').value;
  if (returnDate < borrowDate) {
    document.getElementById('returnDate').setCustomValidity('Tanggal pengembalian tidak boleh sebelum tanggal pinjam.');
    document.getElementById('returnDate').reportValidity();
    return;
  }

  const loanId = `PJM-${Date.now().toString().slice(-8)}`;
  loans.push({
    id: loanId,
    name: document.getElementById('studentName').value.trim(),
    studentClass: document.getElementById('studentClass').value.trim(),
    studentId: document.getElementById('studentId').value.trim(),
    bookId: book.id,
    bookTitle: book.title,
    borrowDate,
    returnDate,
    returned: false
  });
  book.stock -= 1;
  saveData();
  renderBooks();
  renderLoans();
  form.reset();
  document.getElementById('borrowDate').value = localDateString();
  document.getElementById('returnDate').value = localDateString(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  messageBox.hidden = true;
});

document.getElementById('returnDate').addEventListener('input', (event) => event.target.setCustomValidity(''));
document.getElementById('loansTableBody').addEventListener('click', (event) => {
  const button = event.target.closest('[data-return-id]');
  if (!button) return;
  const loan = loans.find((item) => item.id === button.dataset.returnId);
  if (!loan || loan.returned) return;
  loan.returned = true;
  const book = books.find((item) => item.id === loan.bookId);
  if (book) book.stock += 1;
  saveData();
  renderBooks();
  renderLoans();
});

document.getElementById('borrowDate').value = localDateString();
document.getElementById('returnDate').value = localDateString(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
renderBooks();
renderLoans();

const storedSession = localStorage.getItem('pustakaGoSession');
const sessionAccount = savedAccounts().find((account) => account.email === storedSession);
if (sessionAccount) {
  showApp(sessionAccount);
} else {
  localStorage.removeItem('pustakaGoSession');
  authScreen.hidden = false;
  appView.hidden = true;
}
