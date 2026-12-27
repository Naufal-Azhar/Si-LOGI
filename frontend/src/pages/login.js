import { state, persistState } from "../core/state.js";
import { escapeHtml, showToast } from "../core/ui.js";

export function renderLoginPage() {
  const accountButtons = state.students
    .map(
      (s) => `
      <button type="button" class="account-tile hover-3d hover-3d-light" data-tilt="5" data-quick-nim="${escapeHtml(s.nim)}">
        <div class="flex items-center justify-between gap-1">
          <strong class="tabular">${escapeHtml(s.nim)}</strong>
          <span class="text-xs text-muted">${escapeHtml(s.kelas)}</span>
        </div>
        <div class="text-xs mt-1">${escapeHtml(s.nama)}</div>
      </button>`
    )
    .join("");

  return `
    <div class="login-page">
      <section class="login-hero" id="login-hero-3d">
        <div class="flex items-center gap-2">
          <div class="brand-mark" style="width:42px;height:42px;font-size:14px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28)">IT</div>
          <div>
            <div style="font-size:18px;font-weight:900;letter-spacing:0.3px">ITEBA</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.85)">Institut Teknologi Batam</div>
          </div>
        </div>

        <div>
          <h1>Sistem Informasi Akademik</h1>
          <p>Akses jadwal kuliah, KRS, nilai KHS, tagihan, dan layanan akademik mahasiswa dalam satu portal.</p>
        </div>

        <div class="login-hero-foot">Simulasi lokal untuk pengujian CampusHelp AI</div>
      </section>

      <section class="login-panel">
        <div class="login-card">
          <div class="login-mobile-brand">
            <div class="brand-mark" style="width:36px;height:36px;font-size:12px">IT</div>
            <div>
              <div style="font-size:16px;font-weight:900;color:var(--text-strong);line-height:1.15">SIAKAD ITEBA</div>
              <div class="text-xs text-muted">Institut Teknologi Batam</div>
            </div>
          </div>
          <h2>Login</h2>
          <p class="page-subtitle mb-3">Masuk dengan NIM dan kata sandi akun mahasiswa.</p>

          <form id="login-form" class="list-stack">
            <div class="field">
              <label for="login-nim">NIM / Email</label>
              <input id="login-nim" class="input" placeholder="Contoh: 2311001" autocomplete="username" required />
            </div>
            <div class="field">
              <label for="login-password">Kata Sandi</label>
              <input id="login-password" type="password" class="input" value="123" autocomplete="current-password" required />
            </div>
            <button type="submit" class="btn btn-primary w-full" style="justify-content:center;padding:10px 24px">Masuk</button>
          </form>

          <div class="login-links">
            <a href="#lupa" id="login-forgot-link">Lupa kata sandi</a>
            <span>atau</span>
            <a href="#info" id="login-info-link">Lihat daftar akun uji</a>
          </div>

          <hr class="login-divider" />
          <div>
            <div class="text-xs font-bold text-muted">Akun Uji (kata sandi: 123)</div>
            <div class="account-grid">
              ${accountButtons}
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindLoginEvents({ rerender }) {
  const doLogin = (nim, password) => {
    const found = state.students.find((s) => s.nim === nim.trim() && s.password === password);
    if (!found) {
      showToast("NIM atau kata sandi tidak cocok. Gunakan salah satu akun uji (sandi: 123).");
      return;
    }
    state.sessionNim = found.nim;
    state.activePage = "dashboard";
    persistState();
    showToast(`Masuk sebagai ${found.nama} (${found.kelas}).`);
    rerender();
  };

  document.getElementById("login-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    doLogin(
      document.getElementById("login-nim")?.value || "",
      document.getElementById("login-password")?.value || ""
    );
  });

  document.querySelectorAll("[data-quick-nim]").forEach((btn) => {
    btn.addEventListener("click", () => doLogin(btn.dataset.quickNim, "123"));
  });

  document.getElementById("login-forgot-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    showToast("Pada mode simulasi, semua akun uji memakai kata sandi 123.");
  });
  document.getElementById("login-info-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    showToast("2311001–2311003 adalah Kelas Pagi, 2312001–2312003 adalah Kelas Malam.");
  });
}
