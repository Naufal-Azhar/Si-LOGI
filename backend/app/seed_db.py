from sqlmodel import Session, delete
from app.auth import hash_password
from app.database import engine, init_db
from app.models import ChatHistory, JadwalKuliah, KrsKhs, Mahasiswa

GRADE_THRESHOLDS = [
    (80.0, "A", 4.0),
    (75.0, "B+", 3.5),
    (70.0, "B", 3.0),
    (65.0, "C+", 2.5),
    (55.0, "C", 2.0),
    (45.0, "D", 1.0),
    (0.0, "E", 0.0),
]


def score_to_grade(score: float) -> tuple[str, float]:
    for min_score, letter, point in GRADE_THRESHOLDS:
        if score >= min_score:
            return letter, point
    return "E", 0.0


# Katalog mata kuliah Teknik Komputer (Sem 1 s/d Sem 7) — dibuatkan jadwal Pagi & Malam
# sehingga setiap kode_matkul pada krs_khs selalu memiliki padanan nama_matkul & sks.
COURSES_CATALOG = [
    # Semester 1 (20 SKS)
    ("TK101", "Pengantar Teknik Komputer", 3, 1, "Dian Maharani, S.T., M.Kom.", "Senin", "08:00", "10:30", "18:30", "20:30", "Lab A-201", "2027-01-18"),
    ("TK102", "Matematika Diskrit", 3, 1, "Dr. Fadli Rahman, M.Si.", "Selasa", "08:00", "10:30", "18:30", "20:30", "R-302", "2027-01-19"),
    ("TK103", "Algoritma & Pemrograman I", 4, 1, "Bambang Wijaya, M.Kom.", "Rabu", "09:00", "12:00", "19:00", "21:30", "Lab C-102", "2027-01-20"),
    ("TK104", "Fisika Dasar", 3, 1, "Dr. Sari Wulandari, M.Si.", "Kamis", "08:00", "10:30", "18:30", "20:30", "R-204", "2027-01-21"),
    ("TK105", "Sistem Digital", 3, 1, "Ir. Agus Setiawan, M.Kom.", "Jumat", "08:00", "10:30", "18:30", "20:30", "Lab E-104", "2027-01-22"),
    ("UM101", "Bahasa Indonesia", 2, 1, "Lestari Putri, M.Pd.", "Senin", "13:00", "14:40", "20:40", "22:00", "R-105", "2027-01-25"),
    ("UM102", "Pancasila", 2, 1, "Drs. M. Yusuf, M.H.", "Selasa", "13:00", "14:40", "20:40", "22:00", "R-106", "2027-01-26"),

    # Semester 2 (20 SKS)
    ("TK201", "Algoritma & Pemrograman II", 4, 2, "Bambang Wijaya, M.Kom.", "Senin", "08:00", "11:00", "18:30", "21:00", "Lab C-102", "2026-06-15"),
    ("TK202", "Kalkulus I", 3, 2, "Dr. Fadli Rahman, M.Si.", "Selasa", "09:00", "11:30", "18:30", "20:30", "R-301", "2026-06-16"),
    ("TK203", "Rangkaian Listrik", 3, 2, "Dr. Hendra Gunawan, S.Kom., M.T.", "Rabu", "08:00", "10:30", "18:30", "20:30", "Lab E-101", "2026-06-17"),
    ("TK204", "Organisasi & Arsitektur Komputer", 3, 2, "Riko Prasetyo, M.T.", "Kamis", "10:00", "12:30", "19:00", "21:00", "R-205", "2026-06-18"),
    ("TK205", "Basis Data", 3, 2, "Dr. Nadia Kusuma, M.T.", "Jumat", "09:00", "11:30", "18:30", "20:30", "Lab A-202", "2026-06-19"),
    ("UM201", "Bahasa Inggris Teknik", 2, 2, "Amelia Tan, M.Hum.", "Rabu", "13:00", "14:40", "20:40", "22:00", "R-108", "2026-06-22"),
    ("UM202", "Kewarganegaraan", 2, 2, "Drs. M. Yusuf, M.H.", "Kamis", "13:00", "14:40", "20:40", "22:00", "R-106", "2026-06-23"),

    # Semester 3 (20 SKS)
    ("TK301", "Struktur Data & Algoritma", 4, 3, "Bambang Wijaya, M.Kom.", "Senin", "08:00", "11:00", "18:30", "21:00", "Lab C-101", "2027-01-18"),
    ("TK302", "Jaringan Komputer Dasar", 3, 3, "Dr. Nadia Kusuma, M.T.", "Selasa", "09:00", "11:30", "18:30", "20:30", "Lab Net-1", "2027-01-19"),
    ("TK303", "Elektronika Analog", 3, 3, "Ir. Agus Setiawan, M.Kom.", "Rabu", "08:00", "10:30", "18:30", "20:30", "Lab E-102", "2027-01-20"),
    ("TK304", "Sistem Operasi", 3, 3, "Riko Prasetyo, M.T.", "Kamis", "09:00", "11:30", "18:30", "20:30", "Lab A-203", "2027-01-21"),
    ("TK305", "Probabilitas & Statistika", 3, 3, "Dr. Fadli Rahman, M.Si.", "Jumat", "08:00", "10:30", "18:30", "20:30", "R-304", "2027-01-22"),
    ("TK306", "Pemrograman Web", 4, 3, "Dian Maharani, S.T., M.Kom.", "Rabu", "13:00", "16:00", "20:40", "22:30", "Lab Web-1", "2027-01-25"),

    # Semester 4 (22 SKS)
    ("TK401", "Mikrokontroler & Embedded System", 4, 4, "Dr. Hendra Gunawan, S.Kom., M.T.", "Senin", "08:00", "11:00", "18:30", "21:00", "Lab IoT-1", "2026-06-15"),
    ("TK402", "Routing & Switching", 4, 4, "Dr. Nadia Kusuma, M.T.", "Selasa", "08:00", "11:00", "18:30", "21:00", "Lab Net-2", "2026-06-16"),
    ("TK403", "Rekayasa Perangkat Lunak", 3, 4, "Dian Maharani, S.T., M.Kom.", "Rabu", "09:00", "11:30", "18:30", "20:30", "R-303", "2026-06-17"),
    ("TK404", "Pengolahan Sinyal Digital", 3, 4, "Ir. Agus Setiawan, M.Kom.", "Kamis", "08:00", "10:30", "18:30", "20:30", "Lab E-103", "2026-06-18"),
    ("TK405", "Interaksi Manusia & Komputer", 2, 4, "Amelia Tan, M.Hum.", "Jumat", "10:00", "11:40", "18:30", "20:00", "R-201", "2026-06-19"),
    ("TK406", "Keamanan Informasi Dasar", 3, 4, "Riko Prasetyo, M.T.", "Kamis", "13:00", "15:30", "20:40", "22:15", "Lab Net-1", "2026-06-22"),
    ("TK407", "Technopreneurship", 3, 4, "Prof. Rahmat Hidayat, Ph.D.", "Jumat", "13:30", "16:00", "20:40", "22:15", "R-401", "2026-06-23"),

    # Semester 5 (18 SKS aktif)
    ("TK501", "Kecerdasan Buatan", 3, 5, "Dr. Hendra Gunawan, S.Kom., M.T.", "Senin", "08:00", "10:30", "18:30", "20:30", "Lab AI-301", "2027-01-18"),
    ("TK502", "Administrasi Jaringan & Server", 3, 5, "Dr. Nadia Kusuma, M.T.", "Selasa", "09:00", "11:30", "18:30", "20:30", "Lab Net-2", "2027-01-19"),
    ("TK503", "Internet of Things (IoT)", 3, 5, "Ir. Agus Setiawan, M.Kom.", "Rabu", "08:00", "10:30", "18:30", "20:30", "Lab IoT-1", "2027-01-20"),
    ("TK504", "Pemrograman Framework Web", 3, 5, "Dian Maharani, S.T., M.Kom.", "Kamis", "09:00", "11:30", "18:30", "20:30", "Lab Web-1", "2027-01-21"),
    ("TK505", "Keamanan Jaringan", 3, 5, "Riko Prasetyo, M.T.", "Jumat", "08:00", "10:30", "18:30", "20:30", "Lab Sec-2", "2027-01-22"),
    ("TK506", "Komputasi Awan", 3, 5, "Prof. Rahmat Hidayat, Ph.D.", "Rabu", "13:00", "15:30", "20:40", "22:15", "R-402", "2027-01-25"),

    # Semester 6 (18 SKS)
    ("TK601", "Machine Learning Lanjut", 3, 6, "Dr. Hendra Gunawan, S.Kom., M.T.", "Senin", "09:00", "11:30", "18:30", "20:30", "Lab AI-301", "2026-06-15"),
    ("TK602", "Forensik Digital", 3, 6, "Riko Prasetyo, M.T.", "Selasa", "09:00", "11:30", "18:30", "20:30", "Lab Sec-2", "2026-06-16"),
    ("TK603", "Computer Vision", 3, 6, "Prof. Rahmat Hidayat, Ph.D.", "Rabu", "09:00", "11:30", "18:30", "20:30", "Lab AI-302", "2026-06-17"),
    ("TK604", "Manajemen Proyek TI", 3, 6, "Dian Maharani, S.T., M.Kom.", "Kamis", "09:00", "11:30", "18:30", "20:30", "R-302", "2026-06-18"),
    ("TK605", "Arsitektur Microservices", 3, 6, "Bambang Wijaya, M.Kom.", "Jumat", "09:00", "11:30", "18:30", "20:30", "Lab Web-1", "2026-06-19"),
    ("TK606", "Etika Profesi Teknik", 3, 6, "Amelia Tan, M.Hum.", "Selasa", "13:00", "15:30", "20:40", "22:15", "R-203", "2026-06-22"),

    # Semester 7 (12 SKS aktif - siap KP / Skripsi)
    ("TK701", "Kerja Praktik (KP)", 4, 7, "Prof. Rahmat Hidayat, Ph.D.", "Senin", "10:00", "12:00", "18:30", "20:10", "R-405", "2027-01-18"),
    ("TK702", "Metodologi Penelitian", 2, 7, "Dr. Hendra Gunawan, S.Kom., M.T.", "Selasa", "10:00", "11:40", "18:30", "20:00", "R-402", "2027-01-19"),
    ("TK703", "Seminar Proposal Skripsi", 2, 7, "Dr. Nadia Kusuma, M.T.", "Rabu", "10:00", "11:40", "18:30", "20:00", "R-403", "2027-01-20"),
    ("TK704", "Sistem Terdistribusi Lanjut", 2, 7, "Bambang Wijaya, M.Kom.", "Kamis", "10:00", "11:40", "18:30", "20:00", "Lab A-204", "2027-01-21"),
    ("TK705", "Audit & Tata Kelola TI", 2, 7, "Riko Prasetyo, M.T.", "Jumat", "10:00", "11:40", "18:30", "20:00", "R-301", "2027-01-22"),
]

# Helper lookup: kode -> (nama, sks, sem)
COURSE_META = {c[0]: {"nama": c[1], "sks": c[2], "sem": c[3]} for c in COURSES_CATALOG}


def _make_past_rows(nim: str, sem_list: list[int], grade_pattern: dict[str, tuple[float, float, float]]):
    """Bangun baris krs_khs lampau & hitung total SKS lulus, IPK, IPS semester lalu."""
    rows = []
    total_sks = 0
    total_bobot = 0.0
    last_sem = max(sem_list) if sem_list else 0
    last_sks = 0
    last_bobot = 0.0

    for kode, nama, sks, sem, *_ in COURSES_CATALOG:
        if sem not in sem_list:
            continue
        tugas, uts, uas = grade_pattern[kode]
        akhir = round(tugas * 0.30 + uts * 0.30 + uas * 0.40, 2)
        huruf, bobot = score_to_grade(akhir)
        rows.append(
            KrsKhs(
                nim=nim,
                semester=sem,
                kode_matkul=kode,
                nilai_tugas=tugas,
                bobot_tugas=30,
                nilai_uts=uts,
                bobot_uts=30,
                nilai_uas=uas,
                bobot_uas=40,
                nilai_akhir=akhir,
                huruf_mutu=huruf,
            )
        )
        if bobot >= 1.0:
            total_sks += sks
        total_bobot += bobot * sks
        if sem == last_sem:
            last_sks += sks
            last_bobot += bobot * sks

    ipk = round(total_bobot / total_sks, 2) if total_sks > 0 else 0.0
    ips_lalu = round(last_bobot / last_sks, 2) if last_sks > 0 else 0.0
    return rows, total_sks, ipk, ips_lalu


def _build_seed_data():
    pw_hash = hash_password("123456")

    # 1. Jadwal Kuliah Pagi & Malam (bukti PK id + Unique(kode_matkul, kelas) aman!)
    jadwal_rows = []
    for kode, nama, sks, sem, dosen, hari, p_mulai, p_selesai, m_mulai, m_selesai, ruang, uas in COURSES_CATALOG:
        jadwal_rows.append(
            JadwalKuliah(
                kode_matkul=kode,
                nama_matkul=nama,
                sks=sks,
                dosen=dosen,
                kelas="Pagi",
                hari=hari,
                jam_mulai=p_mulai,
                jam_selesai=p_selesai,
                ruangan=ruang,
                tanggal_uas=uas,
            )
        )
        jadwal_rows.append(
            JadwalKuliah(
                kode_matkul=kode,
                nama_matkul=nama,
                sks=sks,
                dosen=dosen,
                kelas="Malam",
                hari=hari,
                jam_mulai=m_mulai,
                jam_selesai=m_selesai,
                ruangan=f"{ruang}B",
                tanggal_uas=uas,
            )
        )

    # 2. Nilai lampau realistis untuk setiap profil mahasiswa
    budi_grades = {
        # Sem 1 (20 SKS)
        "TK101": (86, 84, 88), "TK102": (80, 76, 82), "TK103": (88, 85, 86),
        "TK104": (76, 74, 78), "TK105": (82, 80, 84), "UM101": (84, 82, 85), "UM102": (78, 76, 77),
        # Sem 2 (20 SKS)
        "TK201": (85, 82, 84), "TK202": (74, 72, 76), "TK203": (79, 78, 80),
        "TK204": (83, 80, 82), "TK205": (88, 86, 90), "UM201": (81, 80, 84), "UM202": (78, 76, 76),
        # Sem 3 (20 SKS)
        "TK301": (86, 84, 88), "TK302": (82, 80, 85), "TK303": (75, 72, 74),
        "TK304": (84, 82, 83), "TK305": (77, 74, 76), "TK306": (90, 88, 91),
        # Sem 4 (22 SKS) — IPS Lalu tinggi
        "TK401": (85, 82, 84), "TK402": (88, 84, 87), "TK403": (82, 80, 83),
        "TK404": (76, 74, 77), "TK405": (86, 84, 85), "TK406": (81, 78, 82), "TK407": (80, 78, 80),
    }

    rina_grades = {
        # Sem 1 (20 SKS)
        "TK101": (68, 60, 62), "TK102": (58, 52, 55), "TK103": (64, 58, 60),
        "TK104": (55, 50, 56), "TK105": (62, 56, 58), "UM101": (74, 70, 72), "UM102": (72, 68, 70),
        # Sem 2 (20 SKS)
        "TK201": (66, 60, 64), "TK202": (52, 48, 56), "TK203": (60, 54, 58),
        "TK204": (68, 62, 66), "TK205": (70, 66, 68), "UM201": (72, 68, 70), "UM202": (68, 66, 68),
        # Sem 3 (20 SKS)
        "TK301": (62, 56, 58), "TK302": (68, 64, 66), "TK303": (56, 50, 54),
        "TK304": (64, 58, 62), "TK305": (58, 52, 55), "TK306": (72, 68, 70),
        # Sem 4 (22 SKS) — nilai mepet
        "TK401": (60, 54, 58), "TK402": (66, 60, 64), "TK403": (68, 64, 66),
        "TK404": (55, 50, 52), "TK405": (74, 70, 72), "TK406": (62, 58, 60), "TK407": (70, 66, 68),
    }

    andi_grades = {
        # Sem 1 (20 SKS)
        "TK101": (78, 74, 76), "TK102": (72, 70, 74), "TK103": (80, 78, 82),
        "TK104": (68, 66, 70), "TK105": (76, 74, 76), "UM101": (82, 80, 80), "UM102": (78, 76, 76),
        # Sem 2 (20 SKS)
        "TK201": (80, 76, 78), "TK202": (70, 68, 72), "TK203": (74, 70, 72),
        "TK204": (78, 74, 76), "TK205": (82, 80, 84), "UM201": (80, 76, 78), "UM202": (76, 74, 74),
    }

    siti_grades = {
        **budi_grades,
        # Sem 5 (18 SKS)
        "TK501": (84, 80, 85), "TK502": (82, 78, 80), "TK503": (86, 82, 84),
        "TK504": (88, 85, 87), "TK505": (79, 76, 78), "TK506": (81, 78, 82),
        # Sem 6 (18 SKS) -> Total Sem 1-6 = 20+20+20+22+18+18 = 118 SKS lulus!
        "TK601": (84, 82, 85), "TK602": (78, 76, 80), "TK603": (85, 80, 84),
        "TK604": (86, 84, 88), "TK605": (82, 79, 81), "TK606": (80, 78, 82),
    }

    dosen_grades = {
        # Sem 1-4 total 82 SKS, nilai rata-rata ~3.00 (B)
        **{k: (72, 70, 73) for k in budi_grades}
    }

    budi_past, budi_sks, budi_ipk, budi_ips = _make_past_rows("2421001", [1, 2, 3, 4], budi_grades)
    rina_past, rina_sks, rina_ipk, rina_ips = _make_past_rows("2421002", [1, 2, 3, 4], rina_grades)
    andi_past, andi_sks, andi_ipk, andi_ips = _make_past_rows("2521003", [1, 2], andi_grades)
    siti_past, siti_sks, siti_ipk, siti_ips = _make_past_rows("2321004", [1, 2, 3, 4, 5, 6], siti_grades)
    dosen_past, dosen_sks, dosen_ipk, dosen_ips = _make_past_rows("9999999", [1, 2, 3, 4], dosen_grades)

    # 3. 6 Akun Dummy Wajib SOP
    mahasiswa_rows = [
        Mahasiswa(
            nim="2421001",
            password_hash=pw_hash,
            nama="Budi Santoso",
            prodi="Teknik Komputer",
            kelas="Pagi",
            semester=5,
            dosen_wali="Dr. Hendra Gunawan, S.Kom., M.T.",
            ipk=budi_ipk,
            total_sks_lulus=budi_sks,
            ips_lalu=budi_ips,
            jatah_sks_maks=24,
        ),
        Mahasiswa(
            nim="2421002",
            password_hash=pw_hash,
            nama="Rina Wijaya",
            prodi="Teknik Komputer",
            kelas="Malam",
            semester=5,
            dosen_wali="Ir. Agus Setiawan, M.Kom.",
            ipk=rina_ipk,
            total_sks_lulus=rina_sks,
            ips_lalu=rina_ips,
            jatah_sks_maks=18,
        ),
        Mahasiswa(
            nim="2521003",
            password_hash=pw_hash,
            nama="Andi Pratama",
            prodi="Teknik Komputer",
            kelas="Pagi",
            semester=3,
            dosen_wali="Dr. Nadia Kusuma, M.T.",
            ipk=andi_ipk,
            total_sks_lulus=andi_sks,
            ips_lalu=andi_ips,
            jatah_sks_maks=22,
        ),
        Mahasiswa(
            nim="2321004",
            password_hash=pw_hash,
            nama="Siti Lestari",
            prodi="Teknik Komputer",
            kelas="Malam",
            semester=7,
            dosen_wali="Prof. Rahmat Hidayat, Ph.D.",
            ipk=siti_ipk,
            total_sks_lulus=siti_sks,
            ips_lalu=siti_ips,
            jatah_sks_maks=24,
        ),
        Mahasiswa(
            nim="2621005",
            password_hash=pw_hash,
            nama="Doni Saputra",
            prodi="Teknik Komputer",
            kelas="Pagi",
            semester=1,
            dosen_wali="Dian Maharani, S.T., M.Kom.",
            ipk=0.0,
            total_sks_lulus=0,
            ips_lalu=0.0,
            jatah_sks_maks=20,
        ),
        Mahasiswa(
            nim="9999999",
            password_hash=pw_hash,
            nama="Akun Uji Dosen",
            prodi="Teknik Komputer",
            kelas="Pagi",
            semester=5,
            dosen_wali="Tim Akademik ITEBA",
            ipk=dosen_ipk,
            total_sks_lulus=dosen_sks,
            ips_lalu=dosen_ips,
            jatah_sks_maks=22,
        ),
    ]

    # 4. Mata kuliah semester aktif (nilai_uas WAJIB None agar AI bisa hitung target UAS!)
    active_scores = [
        # Budi (Sem 5 Pagi) — TK501 Tugas 85, UTS 72 -> Target UAS untuk A (80) = 82.25
        ("2421001", 5, "TK501", 85.0, 72.0),
        ("2421001", 5, "TK502", 82.0, 78.0),
        ("2421001", 5, "TK503", 88.0, 84.0),
        ("2421001", 5, "TK504", 90.0, 82.0),
        ("2421001", 5, "TK505", 76.0, 70.0),
        ("2421001", 5, "TK506", 80.0, 74.0),

        # Rina (Sem 5 Malam) — nilai mepet! TK501 Tugas 62, UTS 54 -> A mustahil (>100)
        ("2421002", 5, "TK501", 62.0, 54.0),
        ("2421002", 5, "TK502", 68.0, 58.0),
        ("2421002", 5, "TK503", 64.0, 60.0),
        ("2421002", 5, "TK504", 70.0, 62.0),
        ("2421002", 5, "TK505", 58.0, 50.0),
        ("2421002", 5, "TK506", 65.0, 56.0),

        # Andi (Sem 3 Pagi)
        ("2521003", 3, "TK301", 80.0, 74.0),
        ("2521003", 3, "TK302", 78.0, 72.0),
        ("2521003", 3, "TK303", 70.0, 66.0),
        ("2521003", 3, "TK304", 76.0, 74.0),
        ("2521003", 3, "TK305", 74.0, 68.0),
        ("2521003", 3, "TK306", 86.0, 80.0),

        # Siti (Sem 7 Malam) — siap KP & Skripsi
        ("2321004", 7, "TK701", 88.0, 85.0),
        ("2321004", 7, "TK702", 82.0, 78.0),
        ("2321004", 7, "TK703", 84.0, 80.0),
        ("2321004", 7, "TK704", 80.0, 76.0),
        ("2321004", 7, "TK705", 78.0, 75.0),

        # Doni (Sem 1 Pagi Maba)
        ("2621005", 1, "TK101", 80.0, 75.0),
        ("2621005", 1, "TK102", 74.0, 68.0),
        ("2621005", 1, "TK103", 82.0, 76.0),
        ("2621005", 1, "TK104", 72.0, 65.0),
        ("2621005", 1, "TK105", 78.0, 72.0),
        ("2621005", 1, "UM101", 84.0, 80.0),
        ("2621005", 1, "UM102", 80.0, 78.0),

        # Akun Uji Dosen (Sem 5 Pagi)
        ("9999999", 5, "TK501", 75.0, 70.0),
        ("9999999", 5, "TK502", 78.0, 72.0),
        ("9999999", 5, "TK503", 74.0, 68.0),
        ("9999999", 5, "TK504", 80.0, 75.0),
        ("9999999", 5, "TK505", 72.0, 66.0),
        ("9999999", 5, "TK506", 76.0, 70.0),
    ]

    active_rows = [
        KrsKhs(
            nim=nim,
            semester=sem,
            kode_matkul=kode,
            nilai_tugas=tugas,
            bobot_tugas=30,
            nilai_uts=uts,
            bobot_uts=30,
            nilai_uas=None,
            bobot_uas=40,
            nilai_akhir=None,
            huruf_mutu=None,
        )
        for nim, sem, kode, tugas, uts in active_scores
    ]

    all_krs_khs = budi_past + rina_past + andi_past + siti_past + dosen_past + active_rows
    return mahasiswa_rows, jadwal_rows, all_krs_khs


def seed():
    init_db()
    mahasiswa_rows, jadwal_rows, all_krs_khs = _build_seed_data()

    with Session(engine) as session:
        # ATURAN KERAS: DILARANG memanggil drop_all() agar tabel dokumen_vectors Ketua AMAN!
        session.exec(delete(ChatHistory))
        session.exec(delete(KrsKhs))
        session.exec(delete(JadwalKuliah))
        session.exec(delete(Mahasiswa))
        session.commit()

        session.add_all(mahasiswa_rows)
        session.add_all(jadwal_rows)
        session.commit()

        session.add_all(all_krs_khs)
        session.commit()

    print("=== SEED DATABASE SELESAI ===")
    print(f"Total mahasiswa : {len(mahasiswa_rows)} akun (password semua: 123456)")
    print(f"Total jadwal    : {len(jadwal_rows)} baris (Pagi + Malam)")
    print(f"Total krs_khs   : {len(all_krs_khs)} baris")
    for m in mahasiswa_rows:
        print(f"  - {m.nim} | {m.nama:<16} | {m.kelas:<5} | Sem {m.semester} | SKS {m.total_sks_lulus:>3} | IPK {m.ipk:.2f}")


if __name__ == "__main__":
    seed()
