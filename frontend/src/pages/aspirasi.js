import { state, getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatTanggalID, showToast } from "../core/ui.js";

let catFilter = "Semua";

export function renderAspirasi() {
  const categories = ["Semua", "Fasilitas", "Akademik", "Dosen", "Layanan IT", "Keuangan", "Organisasi"];
  const items = state.aspirasi.filter((a) => catFilter === "Semua" || a.kategori === catFilter);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Aspirasi Mahasiswa</h1>
        <p class="page-subtitle">Saluran saran, masukan, dan pelaporan fasilitas kampus (mendukung opsi anonim)</p>
      </div>
    </div>

    <div class="grid grid-main-side">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Daftar Aspirasi (${items.length})</h3>
          <select id="asp-filter" class="select">
            ${categories.map((c) => `<option value="${c}" ${catFilter === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="row-list">
          ${items
            .map(
              (a) => `
            <div class="row-item" style="flex-direction:column;align-items:stretch;gap:6px">
              <div class="flex items-center justify-between wrap gap-1">
                <div class="flex items-center gap-1">
                  <span class="text-xs font-bold text-muted">${escapeHtml(a.kategori)}</span>
                  <span class="text-xs text-muted">&middot; ${escapeHtml(a.anonim ? "Anonim" : a.nama)} &middot; ${formatTanggalID(a.tanggal)}</span>
                </div>
                <span class="badge ${a.status === "Ditindaklanjuti" ? "badge-success" : a.status === "Ditinjau" ? "badge-info" : "badge-warning"}">${escapeHtml(a.status)}</span>
              </div>
              <div class="font-bold">${escapeHtml(a.judul)}</div>
              <p class="text-sm text-muted">${escapeHtml(a.isi)}</p>
              ${a.balasan ? `<div class="text-sm mt-1" style="padding:8px 12px;border-left:3px solid var(--brand-blue);background:var(--surface-subtle);border-radius:0 6px 6px 0"><strong>Tanggapan:</strong> ${escapeHtml(a.balasan)}</div>` : ""}
            </div>`
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Kirim Aspirasi Baru</h3></div>
        <form id="aspirasi-form" class="list-stack">
          <div class="field">
            <label for="asp-kat">Kategori</label>
            <select id="asp-kat" class="select">
              ${categories.slice(1).map((c) => `<option>${c}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="asp-judul">Judul Singkat</label>
            <input id="asp-judul" class="input" placeholder="Contoh: AC ruang 301 kurang dingin" required />
          </div>
          <div class="field">
            <label for="asp-isi">Isi Aspirasi</label>
            <textarea id="asp-isi" class="textarea" placeholder="Sampaikan saran atau laporan secara jelas dan sopan..." required></textarea>
          </div>
          <label class="flex items-center gap-1 text-sm" style="cursor:pointer">
            <input type="checkbox" id="asp-anon" /> Kirim sebagai Anonim
          </label>
          <button type="submit" class="btn btn-primary w-full" style="justify-content:center">Kirim Aspirasi</button>
        </form>
      </div>
    </div>
  `;
}

export function bindAspirasiEvents({ rerender }) {
  document.getElementById("asp-filter")?.addEventListener("change", (e) => {
    catFilter = e.target.value;
    rerender();
  });

  document.getElementById("aspirasi-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = getCurrentStudent();
    const anonim = document.getElementById("asp-anon").checked;
    state.aspirasi.unshift({
      id: `AS-${String(state.aspirasi.length + 1).padStart(2, "0")}`,
      nim: s.nim,
      anonim,
      nama: anonim ? "Anonim" : s.nama,
      kategori: document.getElementById("asp-kat").value,
      judul: document.getElementById("asp-judul").value.trim(),
      isi: document.getElementById("asp-isi").value.trim(),
      tanggal: new Date().toISOString().slice(0, 10),
      status: "Terkirim",
      balasan: null,
    });
    persistState();
    showToast("Aspirasi berhasil dikirim.");
    rerender();
  });
}
