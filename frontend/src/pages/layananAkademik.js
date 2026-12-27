import { LAYANAN_SUBMENUS } from "../data/mockSiakad.js";
import { state, getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatTanggalID, initials, openModal, renderMockQrSvg, showToast } from "../core/ui.js";

export function renderLayananAkademik() {
  const s = getCurrentStudent();
  const currentTab = LAYANAN_SUBMENUS.find((t) => t.id === state.activeLayananTab) || LAYANAN_SUBMENUS[0];
  const rows = state.layanan.filter((l) => l.nim === s.nim);

  const ktmHtml = `
    <div class="grid grid-2" style="align-items:start">
      <div class="ktm-card hover-3d" data-tilt="10">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1">
            <div class="brand-mark" style="background:rgba(255,255,255,0.2)">IT</div>
            <div>
              <div style="font-weight:800;font-size:13px">INSTITUT TEKNOLOGI BATAM</div>
              <div style="font-size:10px;opacity:0.85">KARTU TANDA MAHASISWA DIGITAL</div>
            </div>
          </div>
          <span class="badge badge-success">Aktif</span>
        </div>

        <div class="flex items-center gap-2">
          <div class="avatar avatar-lg" style="background:rgba(255,255,255,0.2);border:2px solid rgba(255,255,255,0.4)">${escapeHtml(initials(s.nama))}</div>
          <div style="flex:1">
            <div style="font-size:17px;font-weight:800">${escapeHtml(s.nama)}</div>
            <div class="mono" style="font-size:14px;color:#d7dee9">${escapeHtml(s.nim)}</div>
            <div style="font-size:12px;opacity:0.9;margin-top:3px">${escapeHtml(s.prodi)} • Kelas ${escapeHtml(s.kelas)}</div>
          </div>
        </div>

        <div class="flex items-center justify-between" style="border-top:1px solid rgba(255,255,255,0.2);padding-top:12px">
          <div style="font-size:11px;opacity:0.9">
            <div>Angkatan: <strong>${s.angkatan}</strong></div>
            <div>Berlaku s.d.: <strong>Agustus ${s.angkatan + 4}</strong></div>
          </div>
          ${renderMockQrSvg(`${s.nim}-${s.nama}`)}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title mb-2">Panduan KTM Digital</h3>
        <p class="text-sm text-muted">KTM Digital dapat digunakan untuk akses perpustakaan, laboratorium, dan verifikasi kehadiran ujian di lingkungan kampus ITEBA.</p>
        <div class="mt-3">
          <button type="button" class="btn btn-primary" id="btn-print-ktm">Cetak KTM Digital</button>
        </div>
      </div>
    </div>
  `;

  const formHtml = `
    <div class="card mb-3">
      <div class="card-header">
        <div>
          <h3 class="card-title">Permohonan: ${escapeHtml(currentTab.label)}</h3>
          <p class="card-subtitle">Isi formulir pengajuan surat / dokumen akademik</p>
        </div>
      </div>
      <form id="layanan-form" class="list-stack">
        <div class="form-grid">
          <div class="field"><label for="ly-instansi">Instansi / Tujuan</label><input id="ly-instansi" class="input" placeholder="Contoh: PT Batam Teknologi / Disdik" required /></div>
          <div class="field"><label for="ly-keperluan">Keperluan</label><input id="ly-keperluan" class="input" placeholder="Contoh: Pengajuan magang / beasiswa" required /></div>
        </div>
        <div class="flex justify-between items-center wrap gap-1">
          <span class="text-xs text-muted">Estimasi proses layanan simulasi: 1–2 hari kerja.</span>
          <button type="submit" class="btn btn-primary">Ajukan ${escapeHtml(currentTab.label)}</button>
        </div>
      </form>
    </div>
  `;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Layanan Akademik</h1>
        <p class="page-subtitle">Pengajuan surat resmi kampus, legalisir, dan KTM Digital</p>
      </div>
    </div>

    <div class="tabs">
      ${LAYANAN_SUBMENUS.map((t) => `<button type="button" class="tab-btn ${currentTab.id === t.id ? "active" : ""}" data-ly-tab="${t.id}">${escapeHtml(t.label)}</button>`).join("")}
    </div>

    ${currentTab.id === "ktm_digital" ? ktmHtml : formHtml}

    <div class="card card-flush mt-3">
      <div class="card-header"><h3 class="card-title">Riwayat Permohonan Layanan (${rows.length})</h3></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Jenis Layanan</th><th>Instansi &amp; Keperluan</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows
                    .map((r) => `<tr>
                      <td class="mono">${escapeHtml(r.id)}</td>
                      <td><strong>${escapeHtml(r.nama_jenis)}</strong></td>
                      <td><div>${escapeHtml(r.instansi)}</div><div class="text-xs text-muted">${escapeHtml(r.keperluan)}</div></td>
                      <td>${formatTanggalID(r.tanggal)}</td>
                      <td><span class="badge ${r.status.includes("Selesai") ? "badge-success" : "badge-warning"}">${escapeHtml(r.status)}</span></td>
                      <td><button type="button" class="btn btn-outline btn-sm" data-preview-ly="${escapeHtml(r.id)}">Preview</button></td>
                    </tr>`)
                    .join("")
                : `<tr><td colspan="6" class="text-muted" style="text-align:center;padding:22px">Belum ada permohonan layanan.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindLayananEvents({ rerender }) {
  const s = getCurrentStudent();

  document.querySelectorAll("[data-ly-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeLayananTab = btn.dataset.lyTab;
      persistState();
      rerender();
    });
  });

  document.getElementById("btn-print-ktm")?.addEventListener("click", () => window.print());

  document.getElementById("layanan-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const tab = LAYANAN_SUBMENUS.find((t) => t.id === state.activeLayananTab) || LAYANAN_SUBMENUS[0];
    state.layanan.unshift({
      id: `LY-2026-${100 + state.layanan.length + 1}`,
      nim: s.nim,
      jenis: tab.id,
      nama_jenis: tab.label,
      instansi: document.getElementById("ly-instansi").value.trim(),
      keperluan: document.getElementById("ly-keperluan").value.trim(),
      tanggal: new Date().toISOString().slice(0, 10),
      status: "Diproses",
    });
    persistState();
    showToast(`Permohonan ${tab.label} berhasil diajukan.`);
    rerender();
  });

  document.querySelectorAll("[data-preview-ly]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = state.layanan.find((r) => r.id === btn.dataset.previewLy);
      if (!item) return;
      openModal({
        title: `Pratinjau Dokumen — ${item.id}`,
        bodyHtml: `
          <div style="border:1px solid var(--border);border-radius:8px;padding:18px;background:#fff">
            <div style="text-align:center;border-bottom:2px solid var(--sidebar-bg);padding-bottom:10px;margin-bottom:14px">
              <div style="font-weight:800;font-size:15px">INSTITUT TEKNOLOGI BATAM (ITEBA)</div>
              <div class="text-xs text-muted">Dokumen Simulasi Layanan Akademik</div>
            </div>
            <h4 style="text-align:center;margin-bottom:12px">${escapeHtml(item.nama_jenis.toUpperCase())}</h4>
            <p class="text-sm">Yang bertanda tangan di bawah ini menerangkan bahwa:</p>
            <div class="text-sm mt-2 mb-2">
              <div>Nama: <strong>${escapeHtml(s.nama)}</strong></div>
              <div>NIM: <strong class="mono">${escapeHtml(s.nim)}</strong></div>
              <div>Program Studi: <strong>${escapeHtml(s.prodi)} (Kelas ${escapeHtml(s.kelas)})</strong></div>
            </div>
            <p class="text-sm">Surat ini diajukan untuk keperluan <strong>${escapeHtml(item.keperluan)}</strong> pada <strong>${escapeHtml(item.instansi)}</strong>.</p>
          </div>
        `,
        footerHtml: `<button type="button" class="btn btn-primary" onclick="window.print()">Cetak</button>`,
      });
    });
  });
}
