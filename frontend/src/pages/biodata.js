import { getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatTanggalID, initials, showToast } from "../core/ui.js";

let activeTab = "pribadi";

export function renderBiodata() {
  const s = getCurrentStudent();
  const b = s.biodata;

  const tabBody = {
    pribadi: `
      <div class="form-grid">
        <div class="field"><label>NIM</label><input class="input mono" value="${escapeHtml(s.nim)}" disabled /></div>
        <div class="field"><label>Nama Lengkap</label><input class="input" value="${escapeHtml(s.nama)}" disabled /></div>
        <div class="field"><label>NIK</label><input class="input mono" value="${escapeHtml(b.nik)}" disabled /></div>
        <div class="field"><label>Jenis Kelamin</label><input class="input" value="${escapeHtml(b.jenis_kelamin)}" disabled /></div>
        <div class="field"><label>Tempat Lahir</label><input class="input" value="${escapeHtml(b.tempat_lahir)}" disabled /></div>
        <div class="field"><label>Tanggal Lahir</label><input class="input" value="${escapeHtml(formatTanggalID(b.tanggal_lahir))}" disabled /></div>
        <div class="field"><label>Agama</label><input class="input" value="${escapeHtml(b.agama)}" disabled /></div>
        <div class="field"><label>Program Studi / Kelas</label><input class="input" value="${escapeHtml(`${s.prodi} — ${s.kelas}`)}" disabled /></div>
      </div>
    `,
    kontak: `
      <form id="biodata-form" class="list-stack">
        <div class="form-grid">
          <div class="field"><label for="bio-hp">Nomor HP / WhatsApp</label><input id="bio-hp" class="input" value="${escapeHtml(b.no_hp)}" required /></div>
          <div class="field"><label for="bio-email">Email Pribadi</label><input id="bio-email" type="email" class="input" value="${escapeHtml(b.email_pribadi)}" required /></div>
        </div>
        <div class="field"><label for="bio-alamat">Alamat Domisili</label><textarea id="bio-alamat" class="textarea" required>${escapeHtml(b.alamat)}</textarea></div>
        <div class="flex justify-between items-center wrap gap-1">
          <span class="text-xs text-muted">Perubahan tersimpan di browser ini.</span>
          <button type="submit" class="btn btn-primary">Simpan Perubahan Kontak</button>
        </div>
      </form>
    `,
    ortu: `
      <div class="form-grid">
        <div class="field"><label>Nama Ayah</label><input class="input" value="${escapeHtml(b.nama_ayah)}" disabled /></div>
        <div class="field"><label>Nama Ibu</label><input class="input" value="${escapeHtml(b.nama_ibu)}" disabled /></div>
        <div class="field"><label>No. HP Orang Tua / Wali</label><input class="input" value="${escapeHtml(b.no_hp_ortu)}" disabled /></div>
      </div>
    `,
    pendidikan: `
      <div class="form-grid">
        <div class="field"><label>Asal Sekolah (SMA/SMK)</label><input class="input" value="${escapeHtml(b.asal_sekolah)}" disabled /></div>
        <div class="field"><label>Tahun Lulus</label><input class="input" value="${escapeHtml(b.tahun_lulus)}" disabled /></div>
        <div class="field"><label>Angkatan Masuk ITEBA</label><input class="input" value="${escapeHtml(s.angkatan)}" disabled /></div>
        <div class="field"><label>Dosen Pembimbing Akademik</label><input class="input" value="${escapeHtml(s.dosen_pa.nama)}" disabled /></div>
      </div>
    `,
  };

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Biodata Mahasiswa</h1>
        <p class="page-subtitle">Data identitas, kontak, orang tua, dan riwayat pendidikan</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" data-nav="layanan_akademik">Lihat KTM Digital</button>
      </div>
    </div>

    <div class="card mb-3 flex items-center gap-2 wrap">
      <div class="avatar avatar-lg">${escapeHtml(initials(s.nama))}</div>
      <div style="flex:1;min-width:220px">
        <div class="flex items-center gap-1 wrap">
          <h2 style="font-size:19px">${escapeHtml(s.nama)}</h2>
          <span class="badge badge-success">${escapeHtml(s.status)}</span>
          <span class="badge ${s.kelas === "Pagi" ? "badge-info" : "badge-warning"}">Kelas ${escapeHtml(s.kelas)}</span>
        </div>
        <div class="text-sm text-muted mt-1">NIM <strong class="mono">${escapeHtml(s.nim)}</strong> • ${escapeHtml(s.prodi)} • Semester ${s.semester_aktif}</div>
        <div class="text-xs text-muted mt-1">Email Kampus: <span class="mono">${escapeHtml(s.nim)}@student.iteba.ac.id</span> • Dosen PA: ${escapeHtml(s.dosen_pa.nama)}</div>
      </div>
    </div>

    <div class="card">
      <div class="tabs">
        <button type="button" class="tab-btn ${activeTab === "pribadi" ? "active" : ""}" data-bio-tab="pribadi">Data Pribadi</button>
        <button type="button" class="tab-btn ${activeTab === "kontak" ? "active" : ""}" data-bio-tab="kontak">Alamat &amp; Kontak</button>
        <button type="button" class="tab-btn ${activeTab === "ortu" ? "active" : ""}" data-bio-tab="ortu">Orang Tua / Wali</button>
        <button type="button" class="tab-btn ${activeTab === "pendidikan" ? "active" : ""}" data-bio-tab="pendidikan">Riwayat Pendidikan</button>
      </div>
      ${tabBody[activeTab]}
    </div>
  `;
}

export function bindBiodataEvents({ rerender }) {
  document.querySelectorAll("[data-bio-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.bioTab;
      rerender();
    });
  });

  document.getElementById("biodata-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = getCurrentStudent();
    s.biodata.no_hp = document.getElementById("bio-hp").value.trim();
    s.biodata.email_pribadi = document.getElementById("bio-email").value.trim();
    s.biodata.alamat = document.getElementById("bio-alamat").value.trim();
    persistState();
    showToast("Data kontak mahasiswa berhasil diperbarui.");
    rerender();
  });
}
