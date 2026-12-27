import { state, persistState, resetAllSimulationData, resetAiChat, getCurrentStudent, getSimulatedJwt } from "./core/state.js";
import { openModal, closeModal, showToast, escapeHtml } from "./core/ui.js";
import { renderAppShell, SIDEBAR_MENUS } from "./components/layout.js";
import { renderAiCopilot, bindAiCopilotEvents } from "./components/aiCopilot.js";
import { mountThreeScene, disposeThreeScenes } from "./core/threeBg.js";
import { initHoverboardCards, initGlobalSwipeGestures } from "./core/motion.js";

import { renderLoginPage, bindLoginEvents } from "./pages/login.js";
import { renderDashboard, bindDashboardEvents } from "./pages/dashboard.js";
import { renderBiodata, bindBiodataEvents } from "./pages/biodata.js";
import { renderJadwalPerkuliahan, bindJadwalEvents } from "./pages/jadwalPerkuliahan.js";
import { renderKartuRencanaStudi, bindKrsEvents } from "./pages/kartuRencanaStudi.js";
import { renderTagihan, bindTagihanEvents } from "./pages/tagihan.js";
import { renderTranskripSementara, bindTranskripEvents } from "./pages/transkripSementara.js";
import { renderKartuHasilStudi, bindKhsEvents } from "./pages/kartuHasilStudi.js";
import { renderBimbinganAkademik, bindBimbinganEvents } from "./pages/bimbinganAkademik.js";
import { renderJadwalUjian, bindJadwalUjianEvents } from "./pages/jadwalUjian.js";
import { renderPengajuanCuti, bindCutiEvents } from "./pages/pengajuanCuti.js";
import { renderLayananAkademik, bindLayananEvents } from "./pages/layananAkademik.js";
import { renderAspirasi, bindAspirasiEvents } from "./pages/aspirasi.js";
import { renderOffice365, bindOffice365Events } from "./pages/office365.js";

const ROUTES = {
  dashboard: { render: renderDashboard, bind: bindDashboardEvents },
  biodata: { render: renderBiodata, bind: bindBiodataEvents },
  jadwal_perkuliahan: { render: renderJadwalPerkuliahan, bind: bindJadwalEvents },
  kartu_rencana_studi: { render: renderKartuRencanaStudi, bind: bindKrsEvents },
  tagihan: { render: renderTagihan, bind: bindTagihanEvents },
  transkrip_sementara: { render: renderTranskripSementara, bind: bindTranskripEvents },
  kartu_hasil_studi: { render: renderKartuHasilStudi, bind: bindKhsEvents },
  bimbingan_akademik: { render: renderBimbinganAkademik, bind: bindBimbinganEvents },
  jadwal_ujian: { render: renderJadwalUjian, bind: bindJadwalUjianEvents },
  pengajuan_cuti: { render: renderPengajuanCuti, bind: bindCutiEvents },
  layanan_akademik: { render: renderLayananAkademik, bind: bindLayananEvents },
  aspirasi: { render: renderAspirasi, bind: bindAspirasiEvents },
  office_365: { render: renderOffice365, bind: bindOffice365Events },
};

let highlightTimer = null;

function navigateTo(pageId, { highlightRowId = null } = {}) {
  if (!ROUTES[pageId]) return;
  const order = SIDEBAR_MENUS.map((m) => m.id);
  const prevIdx = order.indexOf(state.activePage);
  const nextIdx = order.indexOf(pageId);
  state.pageSwipeClass = nextIdx >= prevIdx ? "page-swipe-next" : "page-swipe-prev";

  state.activePage = pageId;
  if (pageId === "layanan_akademik") state.layananMenuOpen = true;
  state.highlightRowId = highlightRowId;
  persistState();
  render();

  if (highlightRowId) {
    setTimeout(() => {
      const target = document.querySelector(`[data-row-id="${CSS.escape(highlightRowId)}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    if (highlightTimer) clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      state.highlightRowId = null;
      document.querySelectorAll(".row-highlight").forEach((el) => el.classList.remove("row-highlight"));
    }, 3200);
  }
}

function applyUiAction(uiAction) {
  if (!uiAction || !uiAction.navigate_to) {
    persistState();
    render();
    return;
  }
  navigateTo(uiAction.navigate_to, { highlightRowId: uiAction.highlight_row_id || null });
}

function setSidebarOpen(open) {
  const isMobile = window.innerWidth <= 960;
  if (isMobile) {
    document.getElementById("sidebar")?.classList.toggle("open", open);
    document.getElementById("sidebar-backdrop")?.classList.toggle("open", open);
  } else {
    state.sidebarCollapsed = !open;
    document.querySelector(".app-shell")?.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
    persistState();
  }
}

function bindShellEvents() {
  const closeDrawer = () => {
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebar-backdrop")?.classList.remove("open");
  };

  document.getElementById("menu-toggle-btn")?.addEventListener("click", () => {
    if (window.innerWidth <= 960) {
      const willOpen = !document.getElementById("sidebar")?.classList.contains("open");
      setSidebarOpen(willOpen);
    } else {
      setSidebarOpen(Boolean(state.sidebarCollapsed));
    }
  });
  document.getElementById("sidebar-backdrop")?.addEventListener("click", closeDrawer);

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = el.dataset.nav;
      if (el.dataset.toggleSub === "layanan") {
        if (state.activePage === "layanan_akademik") {
          state.layananMenuOpen = !state.layananMenuOpen;
        } else {
          state.layananMenuOpen = true;
          state.activePage = "layanan_akademik";
        }
        persistState();
        render();
        return;
      }
      closeDrawer();
      navigateTo(id);
    });
  });

  document.querySelectorAll("[data-layanan-sub]").forEach((el) => {
    el.addEventListener("click", () => {
      state.activeLayananTab = el.dataset.layananSub;
      state.activePage = "layanan_akademik";
      state.layananMenuOpen = true;
      closeDrawer();
      persistState();
      render();
    });
  });

  document.getElementById("toggle-xray-top")?.addEventListener("click", () => {
    state.xrayEnabled = !state.xrayEnabled;
    persistState();
    showToast(`Live AI X-Ray Mode: ${state.xrayEnabled ? "ON" : "OFF"}`);
    render();
  });

  document.getElementById("notif-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const np = document.getElementById("notif-panel");
    const up = document.getElementById("user-panel");
    if (up) up.hidden = true;
    if (np) np.hidden = !np.hidden;
  });

  document.getElementById("user-menu-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const np = document.getElementById("notif-panel");
    const up = document.getElementById("user-panel");
    if (np) np.hidden = true;
    if (up) up.hidden = !up.hidden;
  });

  document.getElementById("switch-account-btn")?.addEventListener("click", () => {
    openModal({
      title: "Ganti Akun Dummy (Simulasi JWT)",
      bodyHtml: `
        <div class="account-grid">
          ${state.students
            .map(
              (s) => `
              <button type="button" class="account-tile" data-switch-nim="${escapeHtml(s.nim)}" style="${s.nim === state.sessionNim ? "border-color:var(--primary);background:var(--primary-soft)" : ""}">
                <div class="flex justify-between items-center">
                  <strong class="mono">${escapeHtml(s.nim)}</strong>
                  <span class="badge ${s.kelas === "Pagi" ? "badge-info" : "badge-warning"}">${escapeHtml(s.kelas)}</span>
                </div>
                <div class="text-xs mt-1">${escapeHtml(s.nama)}</div>
              </button>`
            )
            .join("")}
        </div>
      `,
    });
    document.querySelectorAll("[data-switch-nim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sessionNim = btn.dataset.switchNim;
        state.highlightRowId = null;
        resetAiChat();
        persistState();
        closeModal();
        showToast(`Beralih ke akun ${state.sessionNim}.`);
        render();
      });
    });
  });

  document.getElementById("reset-sim-btn")?.addEventListener("click", () => {
    resetAllSimulationData();
    showToast("Seluruh data simulasi direset ke awal.");
    render();
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => {
    state.sessionNim = null;
    state.aiDrawerOpen = false;
    resetAiChat();
    persistState();
    render();
  });
}

function render() {
  const app = document.getElementById("app");
  if (!app) return;

  disposeThreeScenes();

  const student = getCurrentStudent();
  if (!student) {
    app.innerHTML = renderLoginPage();
    bindLoginEvents({ rerender: render });
    initHoverboardCards(app);
    mountThreeScene(document.getElementById("login-hero-3d"), { variant: "login" });
    return;
  }

  const route = ROUTES[state.activePage] || ROUTES.dashboard;
  app.innerHTML = renderAppShell(route.render()) + renderAiCopilot();
  state.pageSwipeClass = "";
  bindShellEvents();
  route.bind({ rerender: render, navigateTo });
  bindAiCopilotEvents({ rerender: render, applyUiAction });
  initHoverboardCards(app);
}

initGlobalSwipeGestures({
  onSidebarStateChange: (open) => setSidebarOpen(open),
  onAiDrawerClose: () => {
    state.aiDrawerOpen = false;
    persistState();
    render();
  },
});

document.addEventListener("click", () => {
  const np = document.getElementById("notif-panel");
  const up = document.getElementById("user-panel");
  if (np) np.hidden = true;
  if (up) up.hidden = true;
});

// Hook global untuk integrasi backend orchestrator.py (ui_action) nanti
window.campusHelpUiAction = applyUiAction;
window.campusHelpContext = () => {
  const s = getCurrentStudent();
  return {
    nim: s?.nim || null,
    kelas: s?.kelas || null,
    activePage: state.activePage,
    simulatedJwt: getSimulatedJwt(s),
    supportedRoutes: SIDEBAR_MENUS.map((m) => m.id),
  };
};

render();
