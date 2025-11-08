/* Simple client-side app for EduClass (localStorage)
   - Auth (register/login) stored in localStorage
   - Profile (avatar base64), Materi, Tugas, Chat, Notifikasi
   - SPA-like navigation using hash
*/

// ==== Helpers ====
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const load = (k, def=[]) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? def; }
  catch(e){ return def; }
};
const uid = () => Date.now() + Math.floor(Math.random()*999);

// ==== Init UI ====
document.getElementById('year').textContent = new Date().getFullYear();

// theme: auto -> follow system, user choice -> persisted
const themeToggle = $('#theme-toggle');
const applyTheme = (mode) => {
  if(mode === 'dark') document.documentElement.style.setProperty('color-scheme','dark'), document.documentElement.setAttribute('data-theme','dark');
  else document.documentElement.removeAttribute('data-theme');
  save('ec_theme', mode);
};
const initTheme = () => {
  const saved = localStorage.getItem('ec_theme') || 'auto';
  if(saved === 'auto'){
    const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(dark ? 'dark' : 'light');
  } else applyTheme(saved);
};
themeToggle.addEventListener('click', ()=>{
  const cur = localStorage.getItem('ec_theme') || 'auto';
  if(cur === 'auto') applyTheme('dark');
  else if(cur === 'dark') applyTheme('light');
  else applyTheme('auto');
});
initTheme();

// ==== Router (hash) ====
const pages = $$('.page');
function navigateHash(){
  const hash = location.hash.replace('#','') || 'login';
  pages.forEach(p => p.classList.remove('active'));
  pages.forEach(p => p.classList.toggle('active', p.id === hash));
  // show top nav links state
  $$('.nav-link').forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${hash}`));
}
window.addEventListener('hashchange', navigateHash);
navigateHash();

// ==== Auth: register / login ====
const usersKey = 'ec_users';
const currentKey = 'ec_current';

function persistUser(user){
  const users = load(usersKey, []);
  const idx = users.findIndex(u => u.email === user.email);
  if(idx >= 0) users[idx] = user; else users.push(user);
  save(usersKey, users);
  save(currentKey, user);
  refreshProfileUI();
}

function registerHandler(e){
  e.preventDefault();
  const name = $('#reg-name').value.trim();
  const email = $('#reg-email').value.trim().toLowerCase();
  const pwd = $('#reg-password').value;
  const role = $('#reg-role').value;
  if(!name||!email||!pwd||!role) return alert('Lengkapi data pendaftaran');
  const users = load(usersKey, []);
  if(users.some(u=>u.email===email)) return alert('Email sudah terdaftar');
  // optional avatar read and save as base64
  const file = $('#reg-avatar').files[0];
  if(file){
    const reader = new FileReader();
    reader.onload = () => {
      persistUser({ id: uid(), nama: name, email, password: pwd, role, avatar: reader.result });
      alert('Terdaftar! Selamat. Silakan login.');
      location.hash = 'login';
    };
    reader.readAsDataURL(file);
  } else {
    persistUser({ id: uid(), nama: name, email, password: pwd, role, avatar: '' });
    alert('Terdaftar! Silakan login.');
    location.hash = 'login';
  }
}

function loginHandler(e){
  e.preventDefault();
  const email = $('#login-email').value.trim().toLowerCase();
  const pwd = $('#login-password').value;
  const users = load(usersKey, []);
  const u = users.find(x => x.email === email && x.password === pwd);
  if(!u) return alert('Email atau password salah. Pastikan sudah terdaftar.');
  save(currentKey, u);
  refreshProfileUI();
  location.hash = 'dashboard';
}

// profile UI
function refreshProfileUI(){
  const cur = load(currentKey, null);
  if(cur){
    $('#profile-area').classList.remove('hidden');
    $('#nav-login').classList.add('hidden');
    $('#nav-register').classList.add('hidden');
    $('#avatar-img').src = cur.avatar || $('#avatar-img').src;
    $('#avatar-menu').src = cur.avatar || $('#avatar-menu').src;
    $('#pm-name').textContent = cur.nama;
    $('#pm-role').textContent = cur.role;
    $('#welcome').textContent = `Halo, ${cur.nama}`;
    // fill profile edit fields
    $('#profile-name').value = cur.nama;
    $('#profile-email').value = cur.email;
    $('#profile-role').value = cur.role || 'mahasiswa';
    $('#profile-preview').src = cur.avatar || $('#avatar-img').src;
  } else {
    $('#profile-area').classList.add('hidden');
    $('#nav-login').classList.remove('hidden');
    $('#nav-register').classList.remove('hidden');
  }
}

// logout
$('#logout').addEventListener('click', ()=>{
  localStorage.removeItem(currentKey);
  refreshProfileUI();
  location.hash = 'home';
});

// toggle profile menu
$('#profile-btn').addEventListener('click', (e)=>{
  e.stopPropagation();
  $('#profile-menu').classList.toggle('hidden');
});
document.addEventListener('click', ()=> $('#profile-menu').classList.add('hidden'));

// form events
$('#register-form').addEventListener('submit', registerHandler);
$('#login-form').addEventListener('submit', loginHandler);

// profile save
$('#save-profile').addEventListener('click', (e)=>{
  e.preventDefault();
  const cur = load(currentKey, null);
  if(!cur) return alert('Login dulu');
  const name = $('#profile-name').value.trim();
  const role = $('#profile-role').value;
  const file = $('#profile-avatar').files[0];
  if(file){
    const reader = new FileReader();
    reader.onload = ()=> {
      cur.avatar = reader.result;
      cur.nama = name;
      cur.role = role;
      persistUser(cur);
      alert('Profil tersimpan');
      refreshProfileUI();
    };
    reader.readAsDataURL(file);
  } else {
    cur.nama = name; cur.role = role; persistUser(cur);
    alert('Profil tersimpan');
    refreshProfileUI();
  }
});

// init profile if any
refreshProfileUI();

// ==== Contact form (frontend-only) ====
$('#contact-form').addEventListener('submit', (e)=>{
  e.preventDefault();
  alert('Terima kasih! Pesan sudah terkirim (simulasi).');
  $('#contact-form').reset();
});

// ==== Storage: Materi, Tugas, Chat, Notif ====
const materiKey = 'ec_materi';
const tugasKey = 'ec_tugas';
const chatKey = 'ec_chat';
const notifKey = 'ec_notif';

// render functions
function renderMateri(){ 
  const list = load(materiKey, []);
  const ul = $('#materi-list'); ul.innerHTML = '';
  if(!list.length) ul.innerHTML = '<li class="muted">Belum ada materi</li>';
  list.forEach(m => {
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${m.judul}</strong><div class="muted small">${m.deskripsi||''}</div></div>
                    <div><button class="btn small ghost" data-id="${m.id}" onclick="downloadMateri('${m.id}')">Buka</button></div>`;
    ul.appendChild(li);
  });
}

function renderTugas(){
  const list = load(tugasKey, []);
  const ul = $('#tugas-list'); ul.innerHTML = '';
  if(!list.length) ul.innerHTML = '<li class="muted">Belum ada tugas</li>';
  list.forEach(t=>{
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${t.judul}</strong><div class="muted small">Deadline: ${t.deadline||'-'}</div></div>
                    <div><button class="btn small" data-id="${t.id}" onclick="submitTugasPrompt('${t.id}')">Submit</button></div>`;
    ul.appendChild(li);
  });
}

function renderChat(){
  const msgs = load(chatKey, []);
  const box = $('#chat-box'); box.innerHTML = '';
  if(!msgs.length) box.innerHTML = '<div class="muted small">Belum ada pesan</div>';
  msgs.forEach(m=>{
    const div = document.createElement('div');
    div.className = 'list-item';
    div.innerHTML = `<div style="font-weight:600">${m.nama}</div><div class="muted small">${m.pesan}</div><div class="muted small">${new Date(m.t).toLocaleString()}</div>`;
    box.appendChild(div);
  });
}

function renderNotif(){
  const n = load(notifKey, []);
  const ul = $('#notif-list'); ul.innerHTML = '';
  if(!n.length) ul.innerHTML = '<li class="muted">Tidak ada notifikasi</li>';
  n.forEach(x=>{
    const li = document.createElement('li');
    li.textContent = x.text;
    ul.appendChild(li);
  });
}

// add materi modal prompt
$('#add-materi-btn').addEventListener('click', ()=>{
  const judul = prompt('Judul materi:');
  if(!judul) return;
  const deskripsi = prompt('Deskripsi (opsional):') || '';
  const link = prompt('Link materi (opsional, contoh: Google Drive URL):') || '';
  const list = load(materiKey, []);
  list.unshift({ id: uid(), judul, deskripsi, link });
  save(materiKey, list);
  renderMateri();
  // add notif
  const n = load(notifKey, []); n.unshift({ id: uid(), text: `Materi baru: ${judul}`, t: Date.now() }); save(notifKey, n); renderNotif();
});

// add tugas
$('#add-tugas-btn').addEventListener('click', ()=>{
  const judul = prompt('Judul tugas:');
  if(!judul) return;
  const deskripsi = prompt('Deskripsi tugas (opsional):') || '';
  const deadline = prompt('Deadline (YYYY-MM-DD) (opsional):') || '';
  const list = load(tugasKey, []); list.unshift({ id: uid(), judul, deskripsi, deadline }); save(tugasKey, list); renderTugas();
  const n = load(notifKey, []); n.unshift({ id: uid(), text: `Tugas dibuat: ${judul}`, t: Date.now() }); save(notifKey, n); renderNotif();
});

// submit tugas prompt function available in global scope
window.submitTugasPrompt = function(id){
  const cur = load(currentKey, null); if(!cur) return alert('Login dulu untuk submit');
  const note = prompt('Pesan/Deskripsi (opsional):') || '';
  // optionally upload file -> use base64 prompt (not recommended for big files). We'll simulate by storing note.
  const subs = load('ec_submissions', []); subs.unshift({ id: uid(), tugasId: id, mahasiswaId: cur.id, note, t: Date.now() }); save('ec_submissions', subs);
  alert('Tugas disubmit (simulasi).');
  const n = load(notifKey, []); n.unshift({ id: uid(), text: `${cur.nama} mengumpulkan tugas ${id}`, t: Date.now() }); save(notifKey, n); renderNotif();
};

// open materi (if link exists open in new tab)
window.downloadMateri = function(id){
  const m = load(materiKey, []).find(x=>x.id===id);
  if(!m) return;
  if(m.link) window.open(m.link,'_blank');
  else alert('Materi tidak memiliki link/file (simulasi).');
};

// chat send
$('#send-chat').addEventListener('click', ()=>{
  const cur = load(currentKey, null);
  const text = $('#chat-input').value.trim();
  if(!text) return;
  const msgs = load(chatKey, []);
  msgs.push({ id: uid(), nama: cur?cur.nama:'Anonim', pesan: text, t: Date.now() });
  save(chatKey, msgs);
  $('#chat-input').value = '';
  renderChat();
});

// initial render
renderMateri(); renderTugas(); renderChat(); renderNotif();

// try to initialize demo data if empty
(function initDemo(){
  if(!load(usersKey, []).length){
    const demo = { id: uid(), nama: 'Dosen Demo', email: 'dosen@demo', password: 'demo123', role: 'dosen', avatar: '' };
    save(usersKey, [demo]);
    save(materiKey, [{ id: uid(), judul: 'Panduan Pengantar', deskripsi: 'Ringkasan minggu 1', link: '' }]);
    save(tugasKey, [{ id: uid(), judul: 'Tugas 1 - Observasi', deskripsi: 'Kerjakan observasi', deadline: (new Date(Date.now()+7*86400000)).toISOString().slice(0,10) }]);
    save(chatKey, [{ id: uid(), nama: 'Dosen Demo', pesan: 'Selamat datang di kelas demo!', t: Date.now() }]);
    save(notifKey, [{ id: uid(), text: 'Pengumuman: Tugas deadline besok!', t: Date.now() }]);
  }
})();

// expose some functions for debugging (optional)
window._ec = { load, save, uid };
