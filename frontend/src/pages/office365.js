import { getCurrentStudent } from "../core/state.js";
import { escapeHtml, showToast } from "../core/ui.js";

let showPass = false;

const APPS = [
  { abbr: "O", name: "Outlook", desc: "Email resmi kampus & kalender", color: "#0078d4" },
  { abbr: "T", name: "Teams", desc: "Kelas daring & grup bimbingan", color: "#4f52b2" },
  { abbr: "OD", name: "OneDrive", desc: "Penyimpanan cloud 1 TB (A1 Plus)", color: "#0364b8" },
  { abbr: "W", name: "Word", desc: "Penyusunan laporan & tugas", color: "#185abd" },
  { abbr: "X", name: "Excel", desc: "Olah data & evaluasi proyek", color: "#107c41" },
  { abbr: "P", name: "PowerPoint", desc: "Slide presentasi seminar/UAS", color: "#c43e1c" },
  { abbr: "N", name: "OneNote", desc: "Catatan kuliah sinkron", color: "#7719aa" },
  { abbr: "S", name: "SharePoint", desc: "Portal dokumen prodi", color: "#038387" },
];

export function renderOffice365() {
  const s = getCurrentStudent();
  const email = `${s.nim}@student.iteba.ac.id`;
  const tempPass = `Iteba#${s.nim.slice(-4)}!`;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Office 365 Kampus</h1>
        <p class="page-subtitle">Akses akun Microsoft 365 Education (Lisensi A1 Plus Mahasiswa ITEBA)</p>
      </div>
    </div>

    <div class="grid grid-main-side mb-3">
      <div class="card">
        <div class="card-header">
          <div><h3 class="card-title">Kredensial Akun Microsoft 365</h3><p class="card-subtitle">Data akun simulasi untuk mahasiswa aktif</p></div>
          <span class="badge badge-success">Lisensi Aktif</span>
        </div>
        <div class="kv-list">
          <div class="kv-row">
            <div><div class="text-xs text-muted">Email Kampus</div><strong class="mono">${escapeHtml(email)}</strong></div>
            <button type="button" class="btn btn-outline btn-sm" id="copy-m365-email">Salin</button>
          </div>
          <div class="kv-row">
            <div><div class="text-xs text-muted">Kata Sandi Awal</div><strong class="mono">${showPass ? escapeHtml(tempPass) : "••••••••••"}</strong></div>
            <button type="button" class="btn btn-outline btn-sm" id="toggle-m365-pass">${showPass ? "Tutup" : "Lihat"}</button>
          </div>
        </div>
        <div class="flex gap-1 wrap mt-3">
          <button type="button" class="btn btn-primary" id="btn-launch-m365">Buka Office 365</button>
          <button type="button" class="btn btn-outline" id="btn-reset-m365">Reset Kata Sandi</button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title mb-2">Langkah Aktivasi</h3>
        <ol class="text-sm text-muted" style="padding-left:18px;display:flex;flex-direction:column;gap:6px">
          <li>Salin email resmi kampus di samping.</li>
          <li>Masuk di <span class="mono">office.com</span> menggunakan password awal.</li>
          <li>Ubah password dan aktifkan Microsoft Authenticator (MFA).</li>
          <li>Unduh aplikasi desktop Word/Excel/Teams sesuai kebutuhan kuliah.</li>
        </ol>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Aplikasi Microsoft 365 Tersedia</h3></div>
      <div class="office-grid">
        ${APPS.map(
          (a) => `
          <div class="office-tile hover-3d hover-3d-light" data-tilt="7">
            <div class="office-badge" style="background:${a.color}">${escapeHtml(a.abbr)}</div>
            <div class="font-bold">${escapeHtml(a.name)}</div>
            <div class="text-xs text-muted">${escapeHtml(a.desc)}</div>
            <button type="button" class="btn btn-outline btn-sm mt-1" data-open-app="${escapeHtml(a.name)}">Buka</button>
          </div>`
        ).join("")}
      </div>
    </div>
  `;
}

export function bindOffice365Events({ rerender }) {
  const s = getCurrentStudent();
  const email = `${s.nim}@student.iteba.ac.id`;

  document.getElementById("copy-m365-email")?.addEventListener("click", () => {
    navigator.clipboard?.writeText(email).catch(() => {});
    showToast(`Email ${email} disalin.`);
  });
  document.getElementById("toggle-m365-pass")?.addEventListener("click", () => {
    showPass = !showPass;
    rerender();
  });
  document.getElementById("btn-launch-m365")?.addEventListener("click", () => {
    showToast("Simulasi: mengarahkan ke portal Microsoft 365.");
  });
  document.getElementById("btn-reset-m365")?.addEventListener("click", () => {
    showToast(`Permintaan reset password untuk ${email} dikirim ke tim IT (simulasi).`);
  });
  document.querySelectorAll("[data-open-app]").forEach((btn) => {
    btn.addEventListener("click", () => {
      showToast(`Simulasi membuka ${btn.dataset.openApp} dengan akun ${email}.`);
    });
  });
}
