import { ACTIVE_SEMESTER, GRADE_SCALE } from "../data/mockSiakad.js";
import { calculateTargetUas, getCourse } from "../core/academic.js";
import { ICONS } from "../core/icons.js";
import { getCurrentStudent, state } from "../core/state.js";
import { escapeHtml } from "../core/ui.js";

let selectedSemester = ACTIVE_SEMESTER;
let targetGrade = "A";

export function renderKartuHasilStudi() {
  const s = getCurrentStudent();
  const semesters = [...new Set(s.krs_khs.map((r) => r.tahun_akademik))];
  if (!semesters.includes(selectedSemester)) selectedSemester = ACTIVE_SEMESTER;

  const rows = s.krs_khs.filter((r) => r.tahun_akademik === selectedSemester);
  const isActiveSem = selectedSemester === ACTIVE_SEMESTER;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kartu Hasil Studi</h1>
        <p class="page-subtitle">Bobot komponen nilai: Tugas 30%, UTS 30%, UAS 40%.</p>
      </div>
      <div class="page-actions">
        <select id="khs-semester" class="select">
          ${semesters.map((sem) => `<option value="${escapeHtml(sem)}" ${selectedSemester === sem ? "selected" : ""}>${escapeHtml(sem)}${sem === ACTIVE_SEMESTER ? " (Aktif)" : ""}</option>`).join("")}
        </select>
        <button type="button" class="btn btn-outline" id="btn-print-khs">${ICONS.print} Cetak KHS</button>
      </div>
    </div>

    <div class="card card-flush">
      <div class="card-header">
        <div>
          <h3 class="card-title">Nilai Semester ${escapeHtml(selectedSemester)}</h3>
          <p class="card-subtitle">${isActiveSem ? "Ubah target huruf untuk menghitung minimal nilai UAS yang diperlukan." : "Nilai akhir semester yang sudah difinalisasi."}</p>
        </div>
        ${
          isActiveSem
            ? `<div class="flex items-center gap-1 no-print">
                <label for="khs-target-grade" class="text-xs font-bold text-muted">Target Huruf</label>
                <select id="khs-target-grade" class="select">
                  ${GRADE_SCALE.filter((g) => g.bobot >= 2.0)
                    .map((g) => `<option value="${g.grade}" ${targetGrade === g.grade ? "selected" : ""}>${g.grade} (&ge; ${g.minScore})</option>`)
                    .join("")}
                </select>
              </div>`
            : `<span class="badge badge-success">Final</span>`
        }
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Mata Kuliah</th>
              <th class="num">SKS</th>
              <th class="num">Tugas (30%)</th>
              <th class="num">UTS (30%)</th>
              <th class="num">UAS (40%)</th>
              ${isActiveSem ? `<th class="num">Target UAS (${escapeHtml(targetGrade)})</th>` : `<th class="num">Nilai Akhir</th>`}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((r) => {
                const c = getCourse(r.kode_matkul);
                const hl = state.highlightRowId === r.kode_matkul ? "row-highlight" : "";
                let rightCol = "";
                if (isActiveSem) {
                  const calc = calculateTargetUas(r.nilai_tugas, r.nilai_uts, targetGrade);
                  if (calc.status === "unreachable") {
                    rightCol = `
                      <div><span class="badge badge-danger">${calc.requiredUas} &middot; Tidak terjangkau</span></div>
                      <div class="text-xs text-muted mt-1">Realistis maks ${calc.highestRealisticGrade} (UAS &ge; ${calc.highestRealisticMinUas})</div>`;
                  } else if (calc.status === "already_safe") {
                    rightCol = `<span class="badge badge-success">Sudah aman (&ge; 0)</span>`;
                  } else {
                    rightCol = `<strong class="tabular">${calc.requiredUas}</strong>`;
                  }
                } else {
                  rightCol = `<strong>${escapeHtml(r.nilai_huruf)}</strong> <span class="text-xs text-muted tabular">(${r.bobot_mutu.toFixed(1)})</span>`;
                }

                return `
                  <tr data-row-id="${escapeHtml(r.kode_matkul)}" class="${hl}">
                    <td class="mono text-muted">${escapeHtml(r.kode_matkul)}</td>
                    <td><strong>${escapeHtml(c.nama_matkul)}</strong></td>
                    <td class="num">${c.sks}</td>
                    <td class="num">${r.nilai_tugas}</td>
                    <td class="num">${r.nilai_uts}</td>
                    <td class="num">${r.nilai_uas === null ? `<span class="text-muted">&mdash;</span>` : r.nilai_uas}</td>
                    <td class="num">${rightCol}</td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindKhsEvents({ rerender }) {
  document.getElementById("khs-semester")?.addEventListener("change", (e) => {
    selectedSemester = e.target.value;
    rerender();
  });
  document.getElementById("khs-target-grade")?.addEventListener("change", (e) => {
    targetGrade = e.target.value;
    rerender();
  });
  document.getElementById("btn-print-khs")?.addEventListener("click", () => window.print());
}
