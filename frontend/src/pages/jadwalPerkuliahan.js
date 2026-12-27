import { ACTIVE_SEMESTER, JADWAL_PERKULIAHAN } from "../data/mockSiakad.js";
import { downloadIcsFile, getCourse } from "../core/academic.js";
import { ICONS } from "../core/icons.js";
import { getCurrentStudent, state } from "../core/state.js";
import { escapeHtml, showToast } from "../core/ui.js";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
let viewMode = "table";
let filterDay = "Semua";
let searchQuery = "";

export function renderJadwalPerkuliahan() {
  const s = getCurrentStudent();
  const activeCodes = new Set(s.krs_khs.filter((r) => r.tahun_akademik === ACTIVE_SEMESTER).map((r) => r.kode_matkul));
  const baseRows = JADWAL_PERKULIAHAN.filter((j) => j.kelas === s.kelas && activeCodes.has(j.kode_matkul));

  const filtered = baseRows.filter((j) => {
    const c = getCourse(j.kode_matkul);
    const matchDay = filterDay === "Semua" || j.hari === filterDay;
    const matchQ =
      !searchQuery ||
      j.kode_matkul.toLowerCase().includes(searchQuery) ||
      c.nama_matkul.toLowerCase().includes(searchQuery) ||
      j.nama_dosen.toLowerCase().includes(searchQuery) ||
      j.ruangan.toLowerCase().includes(searchQuery);
    return matchDay && matchQ;
  });

  const tableHtml = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Hari</th><th>Jam</th><th>Kode</th><th>Mata Kuliah</th><th class="num">SKS</th><th>Ruangan</th><th>Dosen Pengampu</th></tr>
        </thead>
        <tbody>
          ${
            filtered.length
              ? filtered
                  .map((j) => {
                    const c = getCourse(j.kode_matkul);
                    const hl = state.highlightRowId === j.kode_matkul ? "row-highlight" : "";
                    return `<tr data-row-id="${escapeHtml(j.kode_matkul)}" class="${hl}">
                      <td><strong>${escapeHtml(j.hari)}</strong></td>
                      <td class="mono">${escapeHtml(j.jam_mulai)} – ${escapeHtml(j.jam_selesai)}</td>
                      <td class="mono">${escapeHtml(j.kode_matkul)}</td>
                      <td><strong>${escapeHtml(c.nama_matkul)}</strong></td>
                      <td class="num tabular">${c.sks}</td>
                      <td>${escapeHtml(j.ruangan)}</td>
                      <td>${escapeHtml(j.nama_dosen)}</td>
                    </tr>`;
                  })
                  .join("")
              : `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px">Tidak ada jadwal sesuai filter.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  const weekHtml = `
    <div class="week-grid" style="padding:16px">
      ${DAYS.map((day) => {
        const items = filtered.filter((r) => r.hari === day);
        return `
          <div class="day-col">
            <h4>${day} (${items.length})</h4>
            ${
              items.length
                ? items
                    .map((j) => {
                      const c = getCourse(j.kode_matkul);
                      const hl = state.highlightRowId === j.kode_matkul ? "row-highlight" : "";
                      return `
                        <div class="slot-card hover-3d hover-3d-light ${hl}" data-tilt="5" data-row-id="${escapeHtml(j.kode_matkul)}">
                          <div class="flex justify-between items-center">
                            <span class="mono font-bold text-xs">${escapeHtml(j.jam_mulai)}–${escapeHtml(j.jam_selesai)}</span>
                            <span class="badge badge-neutral">${c.sks} SKS</span>
                          </div>
                          <div class="font-bold text-sm mt-1">${escapeHtml(c.nama_matkul)}</div>
                          <div class="text-xs text-muted">${escapeHtml(j.kode_matkul)} • ${escapeHtml(j.ruangan)}</div>
                          <div class="text-xs text-muted mt-1">${escapeHtml(j.nama_dosen)}</div>
                        </div>`;
                    })
                    .join("")
                : `<div class="text-xs text-muted">Tidak ada kelas.</div>`
            }
          </div>`;
      }).join("")}
    </div>
  `;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Jadwal Perkuliahan</h1>
        <p class="page-subtitle">${escapeHtml(ACTIVE_SEMESTER)} • Kelas ${escapeHtml(s.kelas)} (${baseRows.length} mata kuliah aktif)</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" id="btn-export-ics">${ICONS.download} Ekspor .ics</button>
        <button type="button" class="btn btn-outline" id="btn-print-jadwal">${ICONS.print} Cetak</button>
      </div>
    </div>

    <div class="card card-flush">
      <div class="card-header">
        <div class="flex items-center gap-1 wrap">
          <input type="search" id="jadwal-search" class="input input-inline" placeholder="Cari MK, dosen, ruang..." value="${escapeHtml(searchQuery)}" />
          <select id="jadwal-day" class="select">
            <option value="Semua">Semua Hari</option>
            ${DAYS.map((d) => `<option value="${d}" ${filterDay === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
        </div>
        <div class="flex gap-1">
          <button type="button" class="btn btn-sm ${viewMode === "table" ? "btn-dark" : "btn-outline"}" data-jview="table">Tabel</button>
          <button type="button" class="btn btn-sm ${viewMode === "week" ? "btn-dark" : "btn-outline"}" data-jview="week">Mingguan</button>
        </div>
      </div>
      ${viewMode === "table" ? tableHtml : weekHtml}
    </div>
  `;
}

export function bindJadwalEvents({ rerender }) {
  const s = getCurrentStudent();
  document.querySelectorAll("[data-jview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewMode = btn.dataset.jview;
      rerender();
    });
  });

  document.getElementById("jadwal-day")?.addEventListener("change", (e) => {
    filterDay = e.target.value;
    rerender();
  });

  document.getElementById("jadwal-search")?.addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase();
    const pos = e.target.selectionStart;
    rerender();
    const inp = document.getElementById("jadwal-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  });

  document.getElementById("btn-export-ics")?.addEventListener("click", () => {
    const activeCodes = new Set(s.krs_khs.filter((r) => r.tahun_akademik === ACTIVE_SEMESTER).map((r) => r.kode_matkul));
    const rows = JADWAL_PERKULIAHAN.filter((j) => j.kelas === s.kelas && activeCodes.has(j.kode_matkul));
    const path = downloadIcsFile(s.nim, s.kelas, rows);
    showToast(`Jadwal kelas ${s.kelas} diunduh (${path}).`);
  });

  document.getElementById("btn-print-jadwal")?.addEventListener("click", () => window.print());
}
