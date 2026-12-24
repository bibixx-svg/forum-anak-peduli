/* ============================================================
   Forum Anak Peduli — Admin Script (FINAL)
   ============================================================ */
(function () {
  'use strict';

  const AUTH_KEY = 'forum_admin_auth';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtDate(v) {
    if (!v) return '-';
    const d = new Date(v);
    if (isNaN(d)) return v;
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------- DEFINSIKAN SEMUA FUNGSI DULU ---------- */
  window.loadAnggota = async function () {
    const tbody = document.getElementById('tableAnggota');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8"><div class="empty">Memuat...</div></td></tr>';
    try {
      const res = await fetch(API_URL + '?action=anggota&token=' + encodeURIComponent(ADMIN_TOKEN));
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Gagal memuat');
      const data = json.data || [];
      if (!data.length) {
        tbody.innerHTML = '<tr><td colspan="8"><div class="empty">Belum ada anggota.</div></td></tr>';
        return;
      }
      tbody.innerHTML = data.map(function (a) {
        return '<tr>' +
          '<td>' + esc(a.ID) + '</td>' +
          '<td>' + esc(a.NamaLengkap) + '</td>' +
          '<td>' + esc(a.Inisial) + '</td>' +
          '<td>' + esc(a.Umur) + '</td>' +
          '<td>' + esc(a.KategoriUsia) + '</td>' +
          '<td>' + esc(a.JenisKelamin) + '</td>' +
          '<td>' + esc(a.AsalSekolah) + '</td>' +
          '<td>' + esc(a.Dusun) + '</td>' +
        '</tr>';
      }).join('');
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty">Gagal: ' + esc(err.message) + '</div></td></tr>';
    }
  };

  window.loadAspirasi = async function () {
    const wrap = document.getElementById('aspirasiList');
    if (!wrap) return;
    wrap.innerHTML = '<div class="empty">Memuat...</div>';
    try {
      const res = await fetch(API_URL + '?action=aspirasi');
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Gagal memuat');
      const data = json.data || [];
      if (!data.length) {
        wrap.innerHTML = '<div class="empty">Belum ada aspirasi.</div>';
        return;
      }
      wrap.innerHTML = data.slice().reverse().map(function (a) {
        const nama = a['Nama/Inisial'] || a.Nama || 'Anonim';
        const status = a.Status || 'Baru';
        const statusClass = 'status-' + status.toLowerCase();
        return '<div class="aspirasi-card">' +
          '<div class="aspirasi-head">' +
            '<strong>' + esc(nama) + '</strong>' +
            '<span>' + esc(fmtDate(a.Tanggal)) + '</span>' +
          '</div>' +
          '<div class="aspirasi-meta">' +
            '<span class="status-badge ' + statusClass + '">' + esc(status) + '</span> ' +
            'Topik: ' + esc(a.Topik) + ' · 👍 ' + esc(a.Dukungan || 0) +
          '</div>' +
          '<p>' + esc(a.Isi) + '</p>' +
          (a.Tanggapan ? '<div class="aspirasi-tanggapan"><strong>Tanggapan:</strong> ' + esc(a.Tanggapan) + '</div>' : '') +
          '<div class="aspirasi-actions">' +
            '<button onclick="openModalTanggap(\'' + esc(a.ID) + '\')" class="btn-tanggap">💬 Tanggapi</button>' +
          '</div>' +
        '</div>';
      }).join('');
    } catch (err) {
      wrap.innerHTML = '<div class="empty">Gagal: ' + esc(err.message) + '</div>';
    }
  };

  let currentAspirasiId = null;

  window.openModalTanggap = function (id) {
    currentAspirasiId = id;
    const info = document.getElementById('tanggapInfo');
    if (info) info.innerHTML = 'ID Aspirasi: <strong>' + esc(id) + '</strong>';
    const sel = document.getElementById('tanggapStatus');
    if (sel) sel.value = 'Baru';
    const ta = document.getElementById('tanggapIsi');
    if (ta) ta.value = '';
    const modal = document.getElementById('modalTanggap');
    if (modal) modal.classList.add('open');
  };

  window.closeModalTanggap = function () {
    const modal = document.getElementById('modalTanggap');
    if (modal) modal.classList.remove('open');
    currentAspirasiId = null;
  };

  window.simpanTanggapan = async function () {
    if (!currentAspirasiId) return;
    const btn = document.getElementById('btnSimpanTanggap');
    const statusEl = document.getElementById('tanggapStatus');
    const isiEl = document.getElementById('tanggapIsi');
    const status = statusEl ? statusEl.value : 'Baru';
    const tanggapan = isiEl ? isiEl.value.trim() : '';

    if (!tanggapan) {
      alert('Tanggapan wajib diisi.');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'tanggapiaspirasi',
          id: currentAspirasiId,
          tanggapan: tanggapan,
          status: status,
          token: ADMIN_TOKEN
        })
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Gagal menyimpan');

      window.closeModalTanggap();
      window.loadAspirasi();
      alert('✅ Tanggapan tersimpan.');
    } catch (err) {
      alert('❌ ' + err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan'; }
    }
  };

  /* ---------- LOGIN ---------- */
  window.doLogin = function () {
    const token = (document.getElementById('loginToken') || {}).value || '';
    const loginError = document.getElementById('loginError');
    if (token.trim() === ADMIN_TOKEN) {
      localStorage.setItem(AUTH_KEY, token.trim());
      showAdmin();
    } else {
      if (loginError) {
        loginError.textContent = 'Token salah.';
        loginError.style.display = 'block';
      }
    }
  };

  window.doLogout = function () {
    localStorage.removeItem(AUTH_KEY);
    const loginScreen = document.getElementById('loginScreen');
    const adminWrap = document.getElementById('adminWrap');
    if (adminWrap) adminWrap.style.display = 'none';
    if (loginScreen) loginScreen.style.display = 'flex';
  };

  function showAdmin() {
    const loginScreen = document.getElementById('loginScreen');
    const adminWrap = document.getElementById('adminWrap');
    if (loginScreen) loginScreen.style.display = 'none';
    if (adminWrap) adminWrap.style.display = 'flex';
    window.loadAnggota();
  }

  /* ---------- NAVIGASI SECTION (pasang sebelum showAdmin) ---------- */
  document.querySelectorAll('#sidebarMenu a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      const name = a.dataset.section;
      document.querySelectorAll('.admin-section').forEach(function (s) {
        s.classList.toggle('active', s.id === 'sec-' + name);
      });
      document.querySelectorAll('#sidebarMenu a').forEach(function (x) {
        x.classList.toggle('active', x === a);
      });
      const pt = document.getElementById('pageTitle');
      if (pt) pt.textContent = name === 'anggota' ? 'Anggota' : 'Aspirasi';
      if (name === 'aspirasi') window.loadAspirasi();
    });
  });

  const mobileToggle = document.getElementById('mobileToggle');
  const sidebar = document.getElementById('sidebar');
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
  }

  const modalTanggap = document.getElementById('modalTanggap');
  if (modalTanggap) {
    modalTanggap.addEventListener('click', function (e) {
      if (e.target.id === 'modalTanggap') window.closeModalTanggap();
    });
  }

  const loginTokenEl = document.getElementById('loginToken');
  if (loginTokenEl) {
    loginTokenEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') window.doLogin();
    });
  }

  /* ---------- AUTO LOGIN (setelah semua fungsi siap) ---------- */
  if (localStorage.getItem(AUTH_KEY)) {
    showAdmin();
  }
})();