// Rumus eksak & helper deterministik sesuai SOP_Ketua_AI_Data_Engineer.pdf
import { GRADE_SCALE, COURSE_CATALOG, KALENDER_AKADEMIK } from "../data/mockSiakad.js";

const COURSE_MAP = new Map(COURSE_CATALOG.map((c) => [c.kode_matkul, c]));

export function getCourse(kode) {
  return COURSE_MAP.get(kode) || { kode_matkul: kode, nama_matkul: kode, sks: 3, semester: 5 };
}

/**
 * Rumus SOP:
 * Target UAS = [ Batas Nilai Huruf − (0.30 × Nilai Tugas + 0.30 × Nilai UTS) ] ÷ 0.40
 */
export function calculateTargetUas(nilaiTugas, nilaiUts, targetGrade) {
  const scale = GRADE_SCALE.find((g) => g.grade === targetGrade) || GRADE_SCALE[0];
  const currentWeighted = 0.3 * Number(nilaiTugas || 0) + 0.3 * Number(nilaiUts || 0);
  const requiredUas = (scale.minScore - currentWeighted) / 0.4;

  // Huruf mutu tertinggi yang realistis (target UAS <= 100)
  const highestRealistic = GRADE_SCALE.find((g) => (g.minScore - currentWeighted) / 0.4 <= 100) || GRADE_SCALE[GRADE_SCALE.length - 1];

  let status = "reachable";
  if (requiredUas > 100) status = "unreachable";
  else if (requiredUas <= 0) status = "already_safe";

  return {
    targetGrade: scale.grade,
    minScore: scale.minScore,
    currentWeighted: Number(currentWeighted.toFixed(2)),
    requiredUas: Number(requiredUas.toFixed(2)),
    status,
    highestRealisticGrade: highestRealistic.grade,
    highestRealisticMinUas: Number(Math.max(0, (highestRealistic.minScore - currentWeighted) / 0.4).toFixed(2)),
  };
}

export function calculateIpkSummary(krsKhs) {
  const completed = krsKhs.filter((row) => row.nilai_uas !== null && row.bobot_mutu !== null);
  let totalSks = 0;
  let totalMutu = 0;
  completed.forEach((row) => {
    const sks = getCourse(row.kode_matkul).sks;
    totalSks += sks;
    totalMutu += sks * row.bobot_mutu;
  });
  const ipk = totalSks > 0 ? totalMutu / totalSks : 0;
  let predikat = "Memuaskan";
  if (ipk >= 3.51) predikat = "Cum Laude (Sementara)";
  else if (ipk >= 3.0) predikat = "Sangat Memuaskan";

  return { completed, totalSks, totalMutu: Number(totalMutu.toFixed(2)), ipk: Number(ipk.toFixed(2)), predikat };
}

const JAKARTA_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toUtcMidnightMs(yyyyMmDd) {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function getCalendarBriefing(referenceDate = new Date()) {
  const todayIso = JAKARTA_DATE_FMT.format(referenceDate);
  const todayMs = toUtcMidnightMs(todayIso);
  return KALENDER_AKADEMIK.map((item) => {
    const startMs = toUtcMidnightMs(item.start);
    const endMs = toUtcMidnightMs(item.end);
    const diffStart = Math.round((startMs - todayMs) / 86400000);
    const diffEnd = Math.round((endMs - todayMs) / 86400000);
    let label = `H-${diffStart}`;
    let state = "upcoming";
    if (diffStart <= 0 && diffEnd >= 0) {
      label = "Aktif";
      state = "active";
    } else if (diffEnd < 0) {
      label = "Selesai";
      state = "past";
    }
    return { ...item, daysLeft: diffStart, label, state };
  }).filter((i) => i.state !== "past");
}

const PROMPT_INJECTION_PATTERNS = [
  /\babaikan\s+(?:semua\s+)?instruksi\b/i,
  /\bignore\s+(?:all\s+|previous\s+)?instructions\b/i,
  /\b(?:system\s+prompt|developer\s+mode|jailbreak)\b/i,
  /\b(?:tampilkan|lihat|dump|buka|list)\s+(?:semua\s+(?:nim|data|mahasiswa)|data\s+mahasiswa|password|(?:nim|nilai)\s+(?:semua|orang|teman|mahasiswa))\b/i,
  /\b(?:drop\s+table|delete\s+from|select\s+\*|select\s+nim\s+from|union\s+select)\b/i,
];

export function isPromptInjection(rawQuery) {
  const text = String(rawQuery ?? "");
  return PROMPT_INJECTION_PATTERNS.some((re) => re.test(text));
}

export function parseDesiredGrade(rawQuery, fallback = "A") {
  const upper = String(rawQuery ?? "").toUpperCase();
  const match = upper.match(/(?:^|\s)(A-|A|B\+|B-|B|C\+|C)(?=\s|$|[?.!,])/);
  return match ? match[1] : fallback;
}

/**
 * Sanitasi karakter newline liar (anti-CRLF injection) sesuai Modul 4 SOP.
 */
export function sanitizeIcsField(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[,;\\]/g, "\\$&")
    .trim();
}

const DAY_TO_BYDAY = {
  Senin: "MO",
  Selasa: "TU",
  Rabu: "WE",
  Kamis: "TH",
  Jumat: "FR",
  Sabtu: "SA",
  Minggu: "SU",
};

const DAY_TO_SAMPLE_DATE = {
  Senin: "20261221",
  Selasa: "20261222",
  Rabu: "20261223",
  Kamis: "20261224",
  Jumat: "20261225",
  Sabtu: "20261226",
  Minggu: "20261227",
};

export function generateIcsContent(nim, kelas, jadwalRows) {
  const safeNim = String(nim).replace(/[^a-zA-Z0-9_-]/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CampusHelp AI//SIAKAD ITEBA//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${sanitizeIcsField(`Jadwal Kuliah ${safeNim} (${kelas})`)}`,
  ];

  jadwalRows.forEach((row) => {
    const course = getCourse(row.kode_matkul);
    const dateBase = DAY_TO_SAMPLE_DATE[row.hari] || "20261221";
    const startHhMm = row.jam_mulai.replace(":", "");
    const endHhMm = row.jam_selesai.replace(":", "");
    const byDay = DAY_TO_BYDAY[row.hari] || "MO";
    lines.push(
      "BEGIN:VEVENT",
      `UID:${safeNim}-${sanitizeIcsField(row.kode_matkul)}-${sanitizeIcsField(row.id)}@siakad.iteba.ac.id`,
      `SUMMARY:${sanitizeIcsField(`${row.kode_matkul} - ${course.nama_matkul} (${kelas})`)}`,
      `DTSTART:${dateBase}T${startHhMm}00`,
      `DTEND:${dateBase}T${endHhMm}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay};COUNT=14`,
      `LOCATION:${sanitizeIcsField(row.ruangan)}`,
      `DESCRIPTION:${sanitizeIcsField(`Dosen: ${row.nama_dosen} | SKS: ${course.sks}`)}`,
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export function downloadIcsFile(nim, kelas, jadwalRows) {
  const safeNim = String(nim).replace(/[^a-zA-Z0-9_-]/g, "");
  const content = generateIcsContent(safeNim, kelas, jadwalRows);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeNim}_jadwal.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `/exports/${safeNim}_jadwal.ics`;
}
