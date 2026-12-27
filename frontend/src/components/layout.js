import { ICONS } from "../core/icons.js";
import { ACTIVE_SEMESTER, LAYANAN_SUBMENUS } from "../data/mockSiakad.js";
import { getCalendarBriefing } from "../core/academic.js";
import { state, getCurrentStudent } from "../core/state.js";
import { escapeHtml, initials } from "../core/ui.js";

// Urutan & label persis 1:1 sesuai screenshot sidebar SIAKAD ITEBA
export const SIDEBAR_MENUS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "biodata", label: "Biodata" },
  { id: "jadwal_perkuliahan", label: "Jadwal Perkuliahan" },
  { id: "kartu_rencana_studi", label: "Kartu Rencana Studi" },
  { id: "tagihan", label: "Tagihan" },
  { id: "transkrip_sementara", label: "Transkrip Sementara" },
  { id: "kartu_hasil_studi", label: "Kartu Hasil Studi" },
  { id: "bimbingan_akademik", label: "Bimbingan Akademik" },
  { id: "jadwal_ujian", label: "Jadwal Ujian" },
  { id: "pengajuan_cuti", label: "Pengajuan Cuti" },
  { id: "layanan_akademik", label: "Layanan Akademik", hasSubmenu: true },
  { id: "aspirasi", label: "Aspirasi" },
  { id: "office_365", label: "Office 365" },
];

export function renderAppShell(pageHtml) {
  const student = getCurrentStudent();
  const activeMenu = SIDEBAR_MENUS.find((m) => m.id === state.activePage) || SIDEBAR_MENUS[0];
  const briefing = getCalendarBriefing().slice(0, 4);

  const navItems = SIDEBAR_MENUS.map((item) => {
    const isActive = state.activePage === item.id;
    const submenuHtml =
      item.hasSubmenu && state.layananMenuOpen
        ? `<div class="nav-submenu">
            ${LAYANAN_SUBMENUS.map(
              (sub) => `
              <button type="button" class="nav-subitem ${isActive && state.activeLayananTab === sub.id ? "active" : ""}" data-layanan-sub="${sub.id}">
                <span>•</span>
                <span>${escapeHtml(sub.label)}</span>
              </button>`
            ).join("")}
          </div>`
        : "";

    return `
      <button type="button" class="nav-item ${isActive ? "active" : ""}" data-nav="${item.id}" ${item.hasSubmenu ? 'data-toggle-sub="layanan"' : ""}>
        <span class="nav-icon">${ICONS[item.id] || ""}</span>
        <span class="nav-label">${escapeHtml(item.label)}</span>
        ${item.hasSubmenu ? `<span class="nav-chevron ${state.layananMenuOpen ? "open" : ""}">${ICONS.chevronDown}</span>` : ""}
      </button>
      ${submenuHtml}
    `;
  }).join("");

  return `
    <div class="app-shell ${state.sidebarCollapsed ? "sidebar-collapsed" : ""}">
      <div class="swipe-edge-hint" aria-hidden="true"></div>
      <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark">IT</div>
          <div>
            <div class="brand-title">SIAKAD ITEBA</div>
            <div class="brand-sub">Portal Akademik Mahasiswa</div>
          </div>
        </div>
        <nav class="sidebar-nav" aria-label="Menu SIAKAD ITEBA">
          ${navItems}
        </nav>
        <div class="sidebar-footer">
          <span>SIAKAD ITEBA</span>
          <span>Data Simulasi</span>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-toggle" id="menu-toggle-btn" aria-label="Buka menu">${ICONS.menu}</button>
            <div class="breadcrumb">
              <span class="breadcrumb-prefix">SIAKAD</span>
              <span class="breadcrumb-sep">/</span>
              <strong>${escapeHtml(activeMenu.label)}</strong>
            </div>
          </div>

          <div class="topbar-right">
            <span class="topbar-meta no-print">${escapeHtml(ACTIVE_SEMESTER)} &middot; Kelas ${escapeHtml(student.kelas)}</span>
            <button type="button" class="btn btn-sm ${state.xrayEnabled ? "badge-xray-active" : "btn-outline"} no-print" id="toggle-xray-top" aria-pressed="${state.xrayEnabled}" aria-label="Mode X-Ray AI" title="Mode inspeksi skor retrieval AI">
              ${ICONS.spark}
              <span class="xray-btn-label">X-Ray</span>
            </button>

            <div style="position:relative" class="no-print">
              <button type="button" class="icon-btn" id="notif-btn" aria-label="Notifikasi Kalender">
                ${ICONS.bell}
                ${briefing.length > 0 ? '<span class="dot"></span>' : ""}
              </button>
              <div class="dropdown-panel" id="notif-panel" hidden>
                <div class="font-bold text-sm mb-2" style="padding:4px 8px">Hitung Mundur Kalender</div>
                ${
                  briefing.length
                    ? briefing
                        .map(
                          (b) => `
                    <div class="dropdown-item" style="align-items:flex-start">
                      <div>
                        <div class="font-bold text-xs">${escapeHtml(b.title)}</div>
                        <div class="text-xs text-muted">${escapeHtml(b.category)}</div>
                      </div>
                      <span class="badge ${b.daysLeft <= 10 ? "badge-danger" : "badge-primary"}">${escapeHtml(b.label)}</span>
                    </div>`
                        )
                        .join("")
                    : `<div class="text-xs text-muted" style="padding:8px">Belum ada agenda mendatang.</div>`
                }
              </div>
            </div>

            <div style="position:relative" class="no-print">
              <button type="button" class="user-chip" id="user-menu-btn">
                <span class="avatar">${escapeHtml(initials(student.nama))}</span>
                <span class="user-chip-info">
                  <div class="user-chip-name">${escapeHtml(student.nama)}</div>
                  <div class="user-chip-nim">${escapeHtml(student.nim)} • ${escapeHtml(student.kelas)}</div>
                </span>
              </button>
              <div class="dropdown-panel" id="user-panel" hidden>
                <div style="padding:6px 10px">
                  <div class="font-bold text-sm">${escapeHtml(student.nama)}</div>
                  <div class="text-xs text-muted">${escapeHtml(student.prodi)} • Angkatan ${student.angkatan}</div>
                </div>
                <div class="dropdown-divider"></div>
                <button type="button" class="dropdown-item" data-nav="biodata"><span>Lihat Biodata</span></button>
                <button type="button" class="dropdown-item" id="switch-account-btn"><span>Ganti Akun Uji</span><span class="text-xs text-muted">6 akun</span></button>
                <button type="button" class="dropdown-item" id="reset-sim-btn"><span>Reset Data Simulasi</span></button>
                <div class="dropdown-divider"></div>
                <button type="button" class="dropdown-item" id="logout-btn" style="color:var(--danger)">
                  <span>Keluar</span>
                  ${ICONS.logout}
                </button>
              </div>
            </div>
          </div>
        </header>

        <main class="content ${state.pageSwipeClass || ""}" id="page-content">
          ${pageHtml}
        </main>
      </div>
    </div>
  `;
}
