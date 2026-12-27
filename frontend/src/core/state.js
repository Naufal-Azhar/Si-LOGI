import {
  INITIAL_STUDENTS,
  INITIAL_BIMBINGAN,
  INITIAL_CUTI,
  INITIAL_LAYANAN,
  INITIAL_ASPIRASI,
} from "../data/mockSiakad.js";

const STORAGE_KEY = "siakad_iteba_sim_v1";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function defaultAiMessages() {
  return [
    {
      role: "ai",
      text: "Halo! Saya CampusHelp AI (Mode Simulasi Lokal).\nCoba pilih tombol cepat di bawah untuk menguji auto-navigate, rumus Target UAS, anti prompt-injection, atau Live AI X-Ray Mode.",
      xray: null,
    },
  ];
}

function defaultState() {
  return {
    sessionNim: null,
    activePage: "dashboard",
    activeLayananTab: "aktif_kuliah",
    layananMenuOpen: false,
    xrayEnabled: false,
    aiDrawerOpen: false,
    sidebarCollapsed: false,
    pageSwipeClass: "",
    highlightRowId: null,
    students: clone(INITIAL_STUDENTS),
    bimbingan: clone(INITIAL_BIMBINGAN),
    cuti: clone(INITIAL_CUTI),
    layanan: clone(INITIAL_LAYANAN),
    aspirasi: clone(INITIAL_ASPIRASI),
    aiMessages: defaultAiMessages(),
  };
}

export function resetAiChat() {
  state.aiMessages = defaultAiMessages();
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed, highlightRowId: null };
  } catch {
    return defaultState();
  }
}

export const state = loadState();

export function persistState() {
  try {
    const copy = { ...state, highlightRowId: null, pageSwipeClass: "" };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
  } catch {
    // Abaikan jika quota storage penuh
  }
}

export function resetAllSimulationData() {
  localStorage.removeItem(STORAGE_KEY);
  const fresh = defaultState();
  Object.keys(fresh).forEach((k) => {
    state[k] = fresh[k];
  });
}

export function getCurrentStudent() {
  if (!state.sessionNim) return null;
  return state.students.find((s) => s.nim === state.sessionNim) || null;
}

export function getSimulatedJwt(student) {
  if (!student) return null;
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    JSON.stringify({
      sub: student.nim,
      nim: student.nim,
      kelas: student.kelas,
      role: "mahasiswa",
      sim: true,
    })
  );
  return `${header}.${payload}.sim_signature`;
}
