import { state, getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatTanggalID, showToast } from "../core/ui.js";

const STEPS = ["Diajukan", "Verifikasi PA", "Verifikasi Prodi", "Disetujui"];

export function renderPengajuanCuti() {
  const s = getCurrentStudent();
  const rows = state.cuti.filter((c) => c.nim === s.nim);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Pengajuan Cuti Akademik</h1>
        <p class="page-subtitle">Permohonan berhenti studi sementara dan pelacakan status persetujuan</p>
      </div>
    </div>

    <div class="alert alert-info">Ajukan cuti sebelum batas akhir kalender akademik. Persetujuan diproses berjenjang oleh Dosen PA dan Program Studi.</div>

    <div class="card mb-3">
      <div class="card-header"><h3 class="card-title">Form Pengajuan Cuti</h3></div>
      <form id="cuti-form" class="list-stack">
        <div class="form-grid">
          <div class="field">
            <label for="cuti-semester">Semester Cuti</label>
            <select id="cuti-semester" class="select">
              <option>Genap 2026/2027</option>
              <option>Ganjil 2027/2028</option>
            </select>
          </div>
          <div class="field">
            <label for="cuti-durasi">Durasi</label>
            <select id="cuti-durasi" class="select">
              <option>1 Semester</option>
              <option>2 Semester</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="cuti-alasan">Alasan Pengajuan Cuti</label>
          <textarea id="cuti-alasan" class="textarea" placeholder="Contoh: alasan kesehatan, pekerjaan luar kota, atau keluarga..." required></textarea>
        </div>
        <div class="field">
          <label for="cuti-file">Nama Lampiran Pendukung</label>
          <input id="cuti-file" class="input" placeholder="surat_pendukung.pdf" />
        </div>
        <div class="flex justify-between items-center wrap gap-1">
          <span class="text-xs text-muted">Status awal: Diajukan.</span>
          <button type="submit" class="btn btn-primary">Ajukan Cuti</button>
        </div>
      </form>
    </div>

    <div class="card card-flush">
      <div class="card-header"><h3 class="card-title">Riwayat Pengajuan (${rows.length})</h3></div>
      ${
        rows.length
          ? `<div class="row-list">
              ${rows
                .map(
                  (r) => `
                <div class="row-item" style="flex-direction:column;align-items:stretch;gap:8px">
                  <div class="flex justify-between items-center wrap gap-1">
                    <div>
                      <strong class="mono">${escapeHtml(r.id)}</strong> &middot; <strong>${escapeHtml(r.semester)}</strong> (${escapeHtml(r.durasi)})
                      <div class="text-xs text-muted">Diajukan ${formatTanggalID(r.tanggal)} &middot; Lampiran: ${escapeHtml(r.lampiran || "-")}</div>
                    </div>
                    <span class="badge ${r.status === "Disetujui" ? "badge-success" : "badge-warning"}">${escapeHtml(r.status)}</span>
                  </div>
                  <div class="text-sm">${escapeHtml(r.alasan)}</div>
                  <div class="stepper">
                    ${STEPS.map((st, idx) => `<span class="step-node ${idx + 1 <= r.step ? "done" : ""}"><span class="step-dot"></span>${st}</span>`).join("")}
                  </div>
                </div>`
                )
                .join("")}
            </div>`
          : `<div style="padding:24px;text-align:center" class="text-muted">Belum ada pengajuan cuti untuk akun ${escapeHtml(s.nim)}.</div>`
      }
    </div>
  `;
}

export function bindCutiEvents({ rerender }) {
  document.getElementById("cuti-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = getCurrentStudent();
    state.cuti.unshift({
      id: `CT-2026-${String(state.cuti.length + 1).padStart(2, "0")}`,
      nim: s.nim,
      semester: document.getElementById("cuti-semester").value,
      durasi: document.getElementById("cuti-durasi").value,
      alasan: document.getElementById("cuti-alasan").value.trim(),
      lampiran: document.getElementById("cuti-file").value.trim() || "lampiran_cuti.pdf",
      tanggal: new Date().toISOString().slice(0, 10),
      step: 1,
      status: "Diajukan",
    });
    persistState();
    showToast("Pengajuan cuti akademik berhasil dikirim.");
    rerender();
  });
}
