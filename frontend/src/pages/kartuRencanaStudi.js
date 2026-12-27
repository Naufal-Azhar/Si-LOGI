import { ACTIVE_SEMESTER, COURSE_CATALOG, JADWAL_PERKULIAHAN } from "../data/mockSiakad.js";
import { getCourse } from "../core/academic.js";
import { ICONS } from "../core/icons.js";
import { getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, showToast } from "../core/ui.js";

export function renderKartuRencanaStudi() {
  const s = getCurrentStudent();
  const activeRows = s.krs_khs.filter((r) => r.tahun_akademik === ACTIVE_SEMESTER);
  const takenCodes = new Set(activeRows.map((r) => r.kode_matkul));
  const totalSks = activeRows.reduce((sum, r) => sum + getCourse(r.kode_matkul).sks, 0);
  const pct = Math.min(100, Math.round((totalSks / s.kuota_sks) * 100));

  const available = COURSE_CATALOG.filter((c) => c.semester === 5 && !takenCodes.has(c.kode_matkul));

  const statusBadge =
    s.krs_status === "Disetujui PA"
      ? "badge-success"
      : s.krs_status === "Menunggu PA"
      ? "badge-warning"
      : "badge-neutral";

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kartu Rencana Studi (KRS)</h1>
        <p class="page-subtitle">${escapeHtml(ACTIVE_SEMESTER)} • Dosen PA: ${escapeHtml(s.dosen_pa.nama)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" id="btn-print-krs">${ICONS.print} Cetak KRS</button>
        <button type="button" class="btn btn-primary" id="btn-submit-krs" ${s.krs_status === "Menunggu PA" ? "disabled" : ""}>Ajukan ke Dosen PA</button>
      </div>
    </div>

    <div class="summary-strip cols-3">
      <div class="summary-cell">
        <span class="summary-label">SKS Diambil</span>
        <span class="summary-value">${totalSks} / ${s.kuota_sks}</span>
        <div class="progress mt-1"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="summary-cell">
        <span class="summary-label">Status Persetujuan PA</span>
        <div class="mt-1"><span class="badge ${statusBadge}">${escapeHtml(s.krs_status)}</span></div>
        <span class="summary-note">Kelas ${escapeHtml(s.kelas)} &middot; ${activeRows.length} mata kuliah</span>
      </div>
      <div class="summary-cell">
        <span class="summary-label">Sisa Kuota SKS</span>
        <span class="summary-value">${Math.max(0, s.kuota_sks - totalSks)}</span>
        <span class="summary-note">Mengikuti IPS semester lalu</span>
      </div>
    </div>

    <div class="card card-flush mb-3">
      <div class="card-header">
        <h3 class="card-title">Mata Kuliah Diambil (${ACTIVE_SEMESTER})</h3>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Kode</th><th>Mata Kuliah</th><th>SKS</th><th>Jadwal (${escapeHtml(s.kelas)})</th><th>Aksi</th></tr></thead>
          <tbody>
            ${activeRows
              .map((r) => {
                const c = getCourse(r.kode_matkul);
                const sch = JADWAL_PERKULIAHAN.find((j) => j.kode_matkul === r.kode_matkul && j.kelas === s.kelas);
                return `<tr>
                  <td class="mono">${escapeHtml(r.kode_matkul)}</td>
                  <td><strong>${escapeHtml(c.nama_matkul)}</strong></td>
                  <td>${c.sks}</td>
                  <td class="text-sm">${sch ? `${escapeHtml(sch.hari)}, ${escapeHtml(sch.jam_mulai)}–${escapeHtml(sch.jam_selesai)} (${escapeHtml(sch.ruangan)})` : "-"}</td>
                  <td><button type="button" class="btn btn-danger-outline btn-sm no-print" data-drop-mk="${escapeHtml(r.kode_matkul)}">Hapus</button></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card no-print">
      <div class="card-header">
        <div>
          <h3 class="card-title">Tambah Mata Kuliah Semester 5</h3>
          <p class="card-subtitle">Katalog mata kuliah yang tersedia untuk ditambahkan ke KRS</p>
        </div>
      </div>
      ${
        available.length
          ? `<div class="table-wrap">
              <table>
                <thead><tr><th>Kode</th><th>Mata Kuliah</th><th>SKS</th><th>Aksi</th></tr></thead>
                <tbody>
                  ${available
                    .map(
                      (c) => `<tr>
                        <td class="mono">${escapeHtml(c.kode_matkul)}</td>
                        <td><strong>${escapeHtml(c.nama_matkul)}</strong></td>
                        <td>${c.sks}</td>
                        <td><button type="button" class="btn btn-primary btn-sm" data-add-mk="${escapeHtml(c.kode_matkul)}">+ Ambil MK</button></td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          : `<div class="alert alert-success" style="margin:0">Seluruh mata kuliah katalog Semester 5 sudah diambil.</div>`
      }
    </div>
  `;
}

export function bindKrsEvents({ rerender }) {
  const s = getCurrentStudent();

  document.querySelectorAll("[data-add-mk]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kode = btn.dataset.addMk;
      const course = getCourse(kode);
      const currentSks = s.krs_khs
        .filter((r) => r.tahun_akademik === ACTIVE_SEMESTER)
        .reduce((sum, r) => sum + getCourse(r.kode_matkul).sks, 0);
      if (currentSks + course.sks > s.kuota_sks) {
        showToast(`Gagal: total SKS melebihi kuota (${s.kuota_sks} SKS).`);
        return;
      }
      s.krs_khs.push({
        kode_matkul: kode,
        tahun_akademik: ACTIVE_SEMESTER,
        nilai_tugas: 0,
        nilai_uts: 0,
        nilai_uas: null,
        nilai_huruf: null,
        bobot_mutu: null,
      });
      s.krs_status = "Draft Perubahan";
      persistState();
      showToast(`${course.nama_matkul} ditambahkan ke KRS.`);
      rerender();
    });
  });

  document.querySelectorAll("[data-drop-mk]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kode = btn.dataset.dropMk;
      s.krs_khs = s.krs_khs.filter((r) => !(r.tahun_akademik === ACTIVE_SEMESTER && r.kode_matkul === kode));
      s.krs_status = "Draft Perubahan";
      persistState();
      showToast(`Mata kuliah ${kode} dihapus dari KRS.`);
      rerender();
    });
  });

  document.getElementById("btn-submit-krs")?.addEventListener("click", () => {
    s.krs_status = "Menunggu PA";
    persistState();
    showToast("KRS berhasil diajukan ke Dosen PA.");
    rerender();
  });

  document.getElementById("btn-print-krs")?.addEventListener("click", () => window.print());
}
