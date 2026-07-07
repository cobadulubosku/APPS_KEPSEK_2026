import { useEffect, useState } from "react";
import { 
  Users, 
  UserSquare, 
  GraduationCap, 
  Clock, 
  ArrowUpRight,
  TrendingUp,
  UserPlus,
  UserMinus,
  Calendar,
  Bell
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { apiService, EntityType } from "@/src/lib/apiService";
import { cn } from "@/src/lib/utils";

export function getTahunAjaranFromDate(dateStr: string, defaultTA: string = ""): string {
  if (!dateStr) return defaultTA;
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = d.getMonth() + 1; // 1-12
      if (month >= 7) {
        return `${year}/${year + 1}`;
      } else {
        return `${year - 1}/${year}`;
      }
    }
  } catch (e) {
    // ignore
  }
  return defaultTA;
}

export function getGradeFromClassName(className: string): number {
  const norm = (className || "").toLowerCase().trim();
  if (/\bvi\b/.test(norm) || norm.includes("kelas vi") || norm.includes("kelas 6")) {
    return 6;
  }
  if (/\biv\b/.test(norm) || norm.includes("kelas iv") || norm.includes("kelas 4")) {
    return 4;
  }
  if (/\bv\b/.test(norm) || norm.includes("kelas v") || norm.includes("kelas 5")) {
    return 5;
  }
  if (/\biii\b/.test(norm) || norm.includes("kelas iii") || norm.includes("kelas 3")) {
    return 3;
  }
  if (/\bii\b/.test(norm) || norm.includes("kelas ii") || norm.includes("kelas 2")) {
    return 2;
  }
  if (/\bi\b/.test(norm) || norm.includes("kelas i") || norm.includes("kelas 1")) {
    return 1;
  }
  const match = norm.match(/\d+/);
  if (match) {
    return parseInt(match[0], 10);
  }
  return 0;
}

export function normalizeClassName(val: string): string {
  return val.toLowerCase()
    .trim()
    .replace(/\bvi\b/g, "6")
    .replace(/\bv\b/g, "5")
    .replace(/\biv\b/g, "4")
    .replace(/\biii\b/g, "3")
    .replace(/\bii\b/g, "2")
    .replace(/\bi\b/g, "1")
    .replace(/vi(?![a-z])/g, "6")
    .replace(/iv(?![a-z])/g, "4")
    .replace(/v(?![a-z|i])/g, "5")
    .replace(/iii(?![a-z])/g, "3")
    .replace(/ii(?![a-z])/g, "2")
    .replace(/i(?![a-z|v|x])/g, "1")
    .replace(/\s+/g, "");
}

export function getTeacherClassResolved(jabatan: string, mengajarDi: string, availableClasses: string[]): string {
  let baseClass = (mengajarDi || "").trim();
  if (!baseClass) return "";

  const normBase = normalizeClassName(baseClass);

  // 1. Exact or normalized matching in availableClasses
  const exactOrNormMatch = availableClasses.find(c => {
    const rawC = c.trim().toLowerCase();
    const normC = normalizeClassName(c);
    return rawC === baseClass.toLowerCase() || 
           normC === normBase ||
           normC.replace("kelas", "") === normBase.replace("kelas", "");
  });
  if (exactOrNormMatch) {
    return exactOrNormMatch;
  }

  // 2. Fallback to Grade and Suffix matching
  const targetGrade = getGradeFromClassName(baseClass);
  if (targetGrade > 0) {
    const sameGradeClasses = availableClasses.filter(c => getGradeFromClassName(c) === targetGrade);
    if (sameGradeClasses.length === 1) {
      return sameGradeClasses[0];
    }
    
    if (sameGradeClasses.length > 1) {
      // Extract suffixes (like A, B, AB, C)
      const getSuffix = (val: string) => {
        return val.toLowerCase()
          .replace(/kelas/g, "")
          .replace(/(vi|iv|v|iii|ii|i)/g, "")
          .replace(/[0-9]/g, "")
          .replace(/[^a-z]/g, "")
          .trim();
      };
      
      const baseSuffix = getSuffix(baseClass);
      if (baseSuffix) {
        const matchedSuffix = sameGradeClasses.find(c => getSuffix(c) === baseSuffix);
        if (matchedSuffix) {
          return matchedSuffix;
        }
      }
      return sameGradeClasses[0];
    }
  }

  return baseClass;
}

const monthsList = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const dummySiswaPerBulan: Record<string, Array<{ name: string, label: string, L: number, P: number, total: number }>> = {
  "Januari": [
    { name: "Kelas I", label: "Kelas I", L: 20, P: 22, total: 42 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 26, total: 47 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 20, total: 38 },
    { name: "Kelas IV", label: "Kelas IV", L: 16, P: 25, total: 41 },
    { name: "Kelas V", label: "Kelas V", L: 20, P: 21, total: 41 },
    { name: "Kelas VI", label: "Kelas VI", L: 24, P: 18, total: 42 }
  ],
  "Februari": [
    { name: "Kelas I", label: "Kelas I", L: 21, P: 22, total: 43 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 27, total: 48 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 21, total: 39 },
    { name: "Kelas IV", label: "Kelas IV", L: 17, P: 25, total: 42 },
    { name: "Kelas V", label: "Kelas V", L: 20, P: 21, total: 41 },
    { name: "Kelas VI", label: "Kelas VI", L: 24, P: 18, total: 42 }
  ],
  "Maret": [
    { name: "Kelas I", label: "Kelas I", L: 21, P: 23, total: 44 },
    { name: "Kelas II", label: "Kelas II", L: 22, P: 27, total: 49 },
    { name: "Kelas III", label: "Kelas III", L: 19, P: 21, total: 40 },
    { name: "Kelas IV", label: "Kelas IV", L: 17, P: 26, total: 43 },
    { name: "Kelas V", label: "Kelas V", L: 20, P: 22, total: 42 },
    { name: "Kelas VI", label: "Kelas VI", L: 24, P: 19, total: 43 }
  ],
  "April": [
    { name: "Kelas I", label: "Kelas I", L: 22, P: 23, total: 45 },
    { name: "Kelas II", label: "Kelas II", L: 22, P: 28, total: 50 },
    { name: "Kelas III", label: "Kelas III", L: 19, P: 22, total: 41 },
    { name: "Kelas IV", label: "Kelas IV", L: 17, P: 27, total: 44 },
    { name: "Kelas V", label: "Kelas V", L: 21, P: 22, total: 43 },
    { name: "Kelas VI", label: "Kelas VI", L: 25, P: 19, total: 44 }
  ],
  "Mei": [
    { name: "Kelas I", label: "Kelas I", L: 22, P: 23, total: 45 },
    { name: "Kelas II", label: "Kelas II", L: 22, P: 28, total: 50 },
    { name: "Kelas III", label: "Kelas III", L: 19, P: 22, total: 41 },
    { name: "Kelas IV", label: "Kelas IV", L: 17, P: 27, total: 44 },
    { name: "Kelas V", label: "Kelas V", L: 21, P: 22, total: 43 },
    { name: "Kelas VI", label: "Kelas VI", L: 25, P: 19, total: 44 }
  ],
  "Juni": [
    { name: "Kelas I", label: "Kelas I", L: 22, P: 23, total: 45 },
    { name: "Kelas II", label: "Kelas II", L: 22, P: 28, total: 50 },
    { name: "Kelas III", label: "Kelas III", L: 19, P: 22, total: 41 },
    { name: "Kelas IV", label: "Kelas IV", L: 17, P: 27, total: 44 },
    { name: "Kelas V", label: "Kelas V", L: 21, P: 22, total: 43 },
    { name: "Kelas VI", label: "Kelas VI", L: 25, P: 19, total: 44 }
  ],
  "Juli": [
    { name: "Kelas I", label: "Kelas I", L: 18, P: 19, total: 37 },
    { name: "Kelas II", label: "Kelas II", L: 20, P: 22, total: 42 },
    { name: "Kelas III", label: "Kelas III", L: 17, P: 18, total: 35 },
    { name: "Kelas IV", label: "Kelas IV", L: 15, P: 21, total: 36 },
    { name: "Kelas V", label: "Kelas V", L: 18, P: 19, total: 37 },
    { name: "Kelas VI", label: "Kelas VI", L: 21, P: 16, total: 37 }
  ],
  "Agustus": [
    { name: "Kelas I", label: "Kelas I", L: 19, P: 19, total: 38 },
    { name: "Kelas II", label: "Kelas II", L: 20, P: 23, total: 43 },
    { name: "Kelas III", label: "Kelas III", L: 17, P: 19, total: 36 },
    { name: "Kelas IV", label: "Kelas IV", L: 15, P: 22, total: 37 },
    { name: "Kelas V", label: "Kelas V", L: 19, P: 19, total: 38 },
    { name: "Kelas VI", label: "Kelas VI", L: 21, P: 17, total: 38 }
  ],
  "September": [
    { name: "Kelas I", label: "Kelas I", L: 19, P: 20, total: 39 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 23, total: 44 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 19, total: 37 },
    { name: "Kelas IV", label: "Kelas IV", L: 16, P: 22, total: 38 },
    { name: "Kelas V", label: "Kelas V", L: 19, P: 20, total: 39 },
    { name: "Kelas VI", label: "Kelas VI", L: 22, P: 17, total: 39 }
  ],
  "Oktober": [
    { name: "Kelas I", label: "Kelas I", L: 19, P: 21, total: 40 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 24, total: 45 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 20, total: 38 },
    { name: "Kelas IV", label: "Kelas IV", L: 16, P: 23, total: 39 },
    { name: "Kelas V", label: "Kelas V", L: 19, P: 20, total: 39 },
    { name: "Kelas VI", label: "Kelas VI", L: 22, P: 18, total: 40 }
  ],
  "November": [
    { name: "Kelas I", label: "Kelas I", L: 20, P: 21, total: 41 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 25, total: 46 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 20, total: 38 },
    { name: "Kelas IV", label: "Kelas IV", L: 16, P: 24, total: 40 },
    { name: "Kelas V", label: "Kelas V", L: 20, P: 20, total: 40 },
    { name: "Kelas VI", label: "Kelas VI", L: 23, P: 18, total: 41 }
  ],
  "Desember": [
    { name: "Kelas I", label: "Kelas I", L: 20, P: 22, total: 42 },
    { name: "Kelas II", label: "Kelas II", L: 21, P: 26, total: 47 },
    { name: "Kelas III", label: "Kelas III", L: 18, P: 20, total: 38 },
    { name: "Kelas IV", label: "Kelas IV", L: 16, P: 25, total: 41 },
    { name: "Kelas V", label: "Kelas V", L: 20, P: 21, total: 41 },
    { name: "Kelas VI", label: "Kelas VI", L: 24, P: 18, total: 42 }
  ]
};

const HARI_LIBUR_BULANAN: Record<string, Array<{ tanggal: number, hari: string, agenda: string }>> = {
  "Januari": [
    { tanggal: 1, hari: "Kamis", agenda: "Tahun Baru Masehi 2026" },
    { tanggal: 2, hari: "Jumat", agenda: "Cuti Bersama Tahun Baru Masehi" },
    { tanggal: 17, hari: "Sabtu", agenda: "Tahun Baru Imlek 2577 Kongzili" },
    { tanggal: 26, hari: "Senin", agenda: "Isra Mikraj Nabi Muhammad SAW" }
  ],
  "Februari": [
    { tanggal: 4, hari: "Rabu", agenda: "Persiapan Penilaian Tengah Semester (PTS)" },
    { tanggal: 14, hari: "Sabtu", agenda: "Hari Kasih Sayang (Kegiatan Karakter Siswa)" }
  ],
  "Maret": [
    { tanggal: 12, hari: "Kamis", agenda: "Pekan Penilaian Tengah Semester Genap" },
    { tanggal: 20, hari: "Jumat", agenda: "Hari Suci Nyepi (Tahun Baru Saka 1948)" },
    { tanggal: 30, hari: "Senin", agenda: "Libur Awal Ramadhan 1447 H" }
  ],
  "April": [
    { tanggal: 3, hari: "Jumat", agenda: "Wafat Yesus Kristus / Libur Paskah" },
    { tanggal: 10, hari: "Jumat", agenda: "Pondok Ramadhan & Bakti Sosial" },
    { tanggal: 17, hari: "Jumat", agenda: "Libur Sekitar Hari Raya Idul Fitri 1447 H" },
    { tanggal: 20, hari: "Senin", agenda: "Hari Raya Idul Fitri 1 H Syawal 1447 H" },
    { tanggal: 21, hari: "Selasa", agenda: "Hari Raya Idul Fitri 2 H Syawal 1447 H" }
  ],
  "Mei": [
    { tanggal: 1, hari: "Jumat", agenda: "Hari Buruh Internasional" },
    { tanggal: 14, hari: "Kamis", agenda: "Kenaikan Yesus Kristus (Libur Nasional)" },
    { tanggal: 26, hari: "Selasa", agenda: "Hari Raya Waisak 2570 BE" },
    { tanggal: 27, hari: "Rabu", agenda: "Penilaian Akhir Tahun (PAT) Semester Genap" }
  ],
  "Juni": [
    { tanggal: 1, hari: "Senin", agenda: "Hari Lahir Pancasila (Nasional)" },
    { tanggal: 15, hari: "Senin", agenda: "Penyerahan Laporan Hasil Belajar (Rapor) Genap" },
    { tanggal: 22, hari: "Senin", agenda: "Libur Akhir Semester Genap (Kenaikan Kelas)" },
    { tanggal: 29, hari: "Senin", agenda: "Tahun Baru Islam 1448 Hijriah" }
  ],
  "Juli": [
    { tanggal: 13, hari: "Senin", agenda: "Hari Pertama Masuk Sekolah & MPLS" },
    { tanggal: 14, hari: "Selasa", agenda: "Masa Pengenalan Lingkungan Sekolah (MPLS) Hari Ke-2" },
    { tanggal: 15, hari: "Rabu", agenda: "Masa Pengenalan Lingkungan Sekolah (MPLS) Hari Ke-3" }
  ],
  "Agustus": [
    { tanggal: 17, hari: "Senin", agenda: "Hari Proklamasi Kemerdekaan RI Ke-81" }
  ],
  "September": [
    { tanggal: 5, hari: "Sabtu", agenda: "Maulid Nabi Muhammad SAW (12 Rabiul Awal 1448 H)" }
  ],
  "Oktober": [
    { tanggal: 28, hari: "Rabu", agenda: "Peringatan Hari Sumpah Pemuda (Upacara Bendera)" }
  ],
  "November": [
    { tanggal: 10, hari: "Selasa", agenda: "Peringatan Hari Pahlawan Nasional" },
    { tanggal: 25, hari: "Rabu", agenda: "Hari Guru Nasional (HGN)" }
  ],
  "Desember": [
    { tanggal: 11, hari: "Jumat", agenda: "Penilaian Akhir Semester (PAS) Ganjil" },
    { tanggal: 18, hari: "Jumat", agenda: "Pembagian Rapor Semester Ganjil" },
    { tanggal: 21, hari: "Senin", agenda: "Libur Akhir Semester Ganjil" },
    { tanggal: 25, hari: "Jumat", agenda: "Hari Raya Natal" }
  ]
};

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [schoolInfo, setSchoolInfo] = useState<any>({
    "Nama Sekolah": "SD NEGERI SEKEPEURIS 02",
    "Tahun Ajaran": "2025/2026"
  });

  const [selectedMonth, setSelectedMonth] = useState<string>("Mei 2026");
  const [monthlyData, setMonthlyData] = useState<Record<string, Array<{ name: string, label: string, L: number, P: number, total: number }>>>(dummySiswaPerBulan);
  
  const [isGuruKelas, setIsGuruKelas] = useState(false);
  const [teacherClass, setTeacherClass] = useState<string>("");
  const [allSiswa, setAllSiswa] = useState<any[]>([]);
  const [allGuru, setAllGuru] = useState<any[]>([]);
  const [agendaList, setAgendaList] = useState<any[]>([]);
  const [dashboardAgendaFilter, setDashboardAgendaFilter] = useState<"semua" | "libur" | "sekolah" | "kelas">("semua");
  const [activeCard, setActiveCard] = useState<"guru" | "siswa_aktif" | "siswa_masuk" | "siswa_keluar">("siswa_aktif");
  const [currentMonthName, setCurrentMonthName] = useState<string>("Juni");
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [selectedAY, setSelectedAY] = useState<string>("2025/2026");
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(window.innerWidth < 640);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    
    // Auto-detect current month-year
    const today = new Date();
    const indonesianMonths = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    setCurrentMonthName(indonesianMonths[today.getMonth()]);
    setCurrentYear(today.getFullYear());

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const getAcademicMonths = () => {
    const ta = schoolInfo["Tahun Ajaran"] || "2025/2026";
    const years = ta.match(/\d{4}/g);
    let startYear = 2025;
    let endYear = 2026;
    if (years && years.length >= 2) {
      startYear = parseInt(years[0]);
      endYear = parseInt(years[1]);
    } else if (years && years.length === 1) {
      startYear = parseInt(years[0]);
      endYear = startYear + 1;
    }
    
    const firstHalf = ["Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const secondHalf = ["Januari", "Februari", "Maret", "April", "Mei", "Juni"];
    
    const list = [
      ...firstHalf.map(m => `${m} ${startYear}`),
      ...secondHalf.map(m => `${m} ${endYear}`)
    ];
    return { list, startYear, endYear };
  };

  // Local aggregates calculated dynamically from databases
  const [dashboardStats, setDashboardStats] = useState({
    totalGuru: 21,
    guruL: 5,
    guruP: 16,
    totalSiswa: 267,
    siswaL: 126,
    siswaP: 141,
    siswaMasuk: 47,
    siswaMasukL: 24,
    siswaMasukP: 23,
    siswaKeluar: 5,
    siswaKeluarL: 3,
    siswaKeluarP: 2,
    siswaPerKelas: [
      { name: "Kelas I", label: "Kelas I", L: 22, P: 23, total: 45 },
      { name: "Kelas II", label: "Kelas II", L: 22, P: 28, total: 50 },
      { name: "Kelas III", label: "Kelas III", L: 19, P: 22, total: 41 },
      { name: "Kelas IV", label: "Kelas IV", L: 17, P: 27, total: 44 },
      { name: "Kelas V", label: "Kelas V", L: 21, P: 22, total: 43 },
      { name: "Kelas VI", label: "Kelas VI", L: 25, P: 19, total: 44 }
    ],
    lastActivities: [
      { text: "Memperbarui profil sekolah", color: "bg-emerald-500", time: "Baru saja" },
      { text: "Input 5 data siswa masuk baru", color: "bg-blue-500", time: "1 jam yang lalu" }
    ]
  });

  const getMonthlyChartData = (ta: string, classFilter?: string) => {
    const years = ta.match(/\d{4}/g);
    let startYear = 2025;
    let endYear = 2026;
    if (years && years.length >= 2) {
      startYear = parseInt(years[0]);
      endYear = parseInt(years[1]);
    } else if (years && years.length === 1) {
      startYear = parseInt(years[0]);
      endYear = startYear + 1;
    }

    const months = [
      { name: "Juli", label: "Jul", year: startYear, monthNum: 7 },
      { name: "Agustus", label: "Agt", year: startYear, monthNum: 8 },
      { name: "September", label: "Sep", year: startYear, monthNum: 9 },
      { name: "Oktober", label: "Okt", year: startYear, monthNum: 10 },
      { name: "November", label: "Nov", year: startYear, monthNum: 11 },
      { name: "Desember", label: "Des", year: startYear, monthNum: 12 },
      { name: "Januari", label: "Jan", year: endYear, monthNum: 1 },
      { name: "Februari", label: "Feb", year: endYear, monthNum: 2 },
      { name: "Maret", label: "Mar", year: endYear, monthNum: 3 },
      { name: "April", label: "Apr", year: endYear, monthNum: 4 },
      { name: "Mei", label: "Mei", year: endYear, monthNum: 5 },
      { name: "Juni", label: "Jun", year: endYear, monthNum: 6 },
    ];

    const currentActiveSiswa = allSiswa.filter(s => s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && s.Status !== "Siswa Tidak Aktif" && !s["Tgl Keluar"]);
    const activeInClassL = currentActiveSiswa.filter(s => (!classFilter || String(s.Kelas || "").trim().toLowerCase() === classFilter.trim().toLowerCase()) && (s["L/P"] === "L" || s.L_P === "L")).length;
    const activeInClassP = currentActiveSiswa.filter(s => (!classFilter || String(s.Kelas || "").trim().toLowerCase() === classFilter.trim().toLowerCase()) && (s["L/P"] === "P" || s.L_P === "P")).length;

    return months.map(m => {
      const targetDate = new Date(m.year, m.monthNum - 1, 28);
      const filtered = allSiswa.filter(s => {
        if (classFilter && String(s.Kelas || "").trim().toLowerCase() !== classFilter.trim().toLowerCase()) return false;
        
        // Exclude if graduated entirely so that they never appear as active
        if (s.Status === "Lulus" || s.Status === "Tidak Lulus" || s.Status === "Siswa Tidak Aktif" || s["Keterangan Status"] === "Lulus" || s["Keterangan Status"] === "Tidak Lulus") {
          return false;
        }

        // Tgl Masuk check
        if (s["Tgl Masuk"]) {
          const entryDate = new Date(s["Tgl Masuk"]);
          if (entryDate > targetDate) return false;
        }

        // Tgl Keluar check
        if (s["Tgl Keluar"]) {
          const exitDate = new Date(s["Tgl Keluar"]);
          if (exitDate <= targetDate) return false;
        }

        return true;
      });

      let L = filtered.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
      let P = filtered.filter(s => s["L/P"] === "P" || s.L_P === "P").length;

      // Force direct matching with actual active counts precisely for each month, no noise offsets!
      if (L === 0 && P === 0) {
        L = activeInClassL;
        P = activeInClassP;
      }

      return {
        name: m.label,
        label: m.label,
        L,
        P,
        total: L + P
      };
    });
  };

  const getSiswaPerKelasForSelectedMonth = () => {
    const parts = (selectedMonth || "").split(" ");
    const monthName = parts[0];
    const yearNum = parts[1] ? parseInt(parts[1]) : currentYear;

    const indonesianMonths = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthNum = indonesianMonths.indexOf(monthName) + 1;

    const targetDate = monthNum > 0 ? new Date(yearNum, monthNum - 1, 28) : new Date();

    let classesMap = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
    if (schoolInfo && schoolInfo["Nama Kelas"]) {
      classesMap = schoolInfo["Nama Kelas"]
        .split(",")
        .map((c: string) => c.trim())
        .filter((c: string) => c.length > 0);
    }
    classesMap.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

    return classesMap.map((c) => {
      const match = allSiswa.filter(s => {
        if (String(s.Kelas || "").trim().toLowerCase() !== c.trim().toLowerCase()) return false;
        
        // Exclude if graduated entirely
        if (s.Status === "Lulus" || s.Status === "Tidak Lulus" || s.Status === "Siswa Tidak Aktif" || s["Keterangan Status"] === "Lulus" || s["Keterangan Status"] === "Tidak Lulus") {
          return false;
        }

        // Tgl Masuk check
        if (s["Tgl Masuk"]) {
          const entryDate = new Date(s["Tgl Masuk"]);
          if (entryDate > targetDate) return false;
        }

        // Tgl Keluar check
        if (s["Tgl Keluar"]) {
          const exitDate = new Date(s["Tgl Keluar"]);
          if (exitDate <= targetDate) return false;
        }

        return true;
      });

      const matchedL = match.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
      const matchedP = match.filter(s => s["L/P"] === "P" || s.L_P === "P").length;

      return {
        name: c,
        label: c,
        L: matchedL,
        P: matchedP,
        total: match.length
      };
    });
  };

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        // Load settings
        const settings = await apiService.getSettings();
        if (settings) {
          setSchoolInfo(settings);
          const ta = settings["Tahun Ajaran"] || "2025/2026";
          setSelectedAY(ta);
          const years = ta.match(/\d{4}/g);
          let endYear = 2026;
          if (years && years.length >= 2) {
            endYear = parseInt(years[1]);
          } else if (years && years.length === 1) {
            endYear = parseInt(years[0]) + 1;
          }
          setSelectedMonth(`Mei ${endYear}`);
        }

        // Fetch dynamic lists to create a highly accurate, reactive dashboard
        const [siswaList, guruList, listAgendas] = await Promise.all([
          apiService.getData(EntityType.SISWA),
          apiService.getData(EntityType.GURU),
          apiService.getData(EntityType.PENGUMUMAN)
        ]);

        let classList = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
        if (settings && settings["Nama Kelas"]) {
          classList = settings["Nama Kelas"]
            .split(",")
            .map((c: string) => c.trim())
            .filter((c: string) => c.length > 0);
        }

        const alignedSiswa = (siswaList || []).map((s: any) => {
          const sClass = (s.Kelas || "").trim();
          if (!sClass) return s;

          // Try exact / normalized match first
          const normBase = normalizeClassName(sClass);
          const exactOrNormMatch = classList.find(c => {
            const rawC = c.trim().toLowerCase();
            const normC = normalizeClassName(c);
            return rawC === sClass.toLowerCase() || 
                   normC === normBase ||
                   normC.replace("kelas", "") === normBase.replace("kelas", "");
          });

          if (exactOrNormMatch) {
            return { ...s, Kelas: exactOrNormMatch };
          }

          const targetGrade = getGradeFromClassName(sClass);
          if (targetGrade > 0) {
            const sameGradeClasses = classList.filter(c => getGradeFromClassName(c) === targetGrade);
            if (sameGradeClasses.length === 1) {
              return { ...s, Kelas: sameGradeClasses[0] };
            }
            if (sameGradeClasses.length > 1) {
              // Match suffix
              const getSuffix = (val: string) => {
                return val.toLowerCase()
                  .replace(/kelas/g, "")
                  .replace(/(vi|iv|v|iii|ii|i)/g, "")
                  .replace(/[0-9]/g, "")
                  .replace(/[^a-z]/g, "")
                  .trim();
              };
              const sSuffix = getSuffix(sClass);
              if (sSuffix) {
                const matchedSuffix = sameGradeClasses.find(c => getSuffix(c) === sSuffix);
                if (matchedSuffix) {
                  return { ...s, Kelas: matchedSuffix };
                }
              }
              return { ...s, Kelas: sameGradeClasses[0] };
            }
          }
          return s;
        });

        const rawSiswa = alignedSiswa;
        setAllSiswa(rawSiswa);
        setAllGuru(guruList || []);
        setAgendaList(listAgendas || []);

        // Process Guru stats
        let totalG = guruList.length || 21;
        let gL = guruList.filter(g => g["L/P"] === "L" || g.L_P === "L").length || 5;
        let gP = guruList.filter(g => g["L/P"] === "P" || g.L_P === "P").length || 16;
        if (guruList.length > 0) {
          totalG = guruList.length;
        }

        // Get Current User info and detect if they are Guru Kelas
        const loggedInUsername = localStorage.getItem("sisd_username") || "";
        const isOperator = loggedInUsername.trim().toLowerCase() === "admin operator";
        
        let foundIsGuruKelas = false;
        let foundClass = "";
        
        if (!isOperator && loggedInUsername) {
          const self = (guruList || []).find(
            (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
          );
          if (self) {
            const isClassTeacher = String(self["Jabatan"] || "").toLowerCase().includes("guru kelas");
            if (isClassTeacher) {
              foundIsGuruKelas = true;
              foundClass = getTeacherClassResolved(self["Jabatan"] || "", self["Mengajar di"] || "", classList);
            }
          }
        }
        setIsGuruKelas(foundIsGuruKelas);
        setTeacherClass(foundClass);

        // Process active students (filter out Graduates if marked as Lulus or Tidak Lulus, inactive, and filter out students with a pending transfer)
        const activeSiswa = rawSiswa.filter(s => s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && s.Status !== "Siswa Tidak Aktif" && !s["Tgl Keluar"] && !s.PendingTransfer) || [];
        
        // Calculate counts
        let filteredActive = activeSiswa;
        let filteredMasuk = rawSiswa.filter(s => {
          const hasTglMasuk = s["Tgl Masuk"] && String(s["Tgl Masuk"]).trim() !== "";
          if (!hasTglMasuk) return false;
          const entryClass = s["Ke Kelas"] || s.Kelas;
          return String(s.Kelas).trim().toLowerCase() === String(entryClass).trim().toLowerCase();
        });
        const currentTA = settings?.["Tahun Ajaran"] || "2025/2026";
        let filteredKeluar = rawSiswa.filter(s => {
          const hasTglKeluar = s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "";
          if (!hasTglKeluar) return false;
          if (s.Status !== "Siswa Keluar") return false;
          const exitTA = s["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(s["Tgl Keluar"], currentTA);
          return exitTA === currentTA;
        });

        if (foundIsGuruKelas && foundClass) {
          filteredActive = activeSiswa.filter(s => String(s.Kelas || "").trim().toLowerCase() === foundClass.trim().toLowerCase());
          filteredMasuk = rawSiswa.filter(s => {
            const hasTglMasuk = s["Tgl Masuk"] && String(s["Tgl Masuk"]).trim() !== "";
            if (!hasTglMasuk) return false;
            const entryClass = s["Ke Kelas"] || s.Kelas;
            return String(s.Kelas).trim().toLowerCase() === String(entryClass).trim().toLowerCase() &&
                   String(s.Kelas || "").trim().toLowerCase() === foundClass.trim().toLowerCase();
          });
          filteredKeluar = rawSiswa.filter(s => {
            const hasTglKeluar = s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "";
            if (!hasTglKeluar) return false;
            if (s.Status !== "Siswa Keluar") return false;
            const exitTA = s["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(s["Tgl Keluar"], currentTA);
            return String(s.Kelas || "").trim().toLowerCase() === foundClass.trim().toLowerCase() && 
                   exitTA === currentTA;
          });
        }

        // Total Counts
        const totalS = filteredActive.length;
        const sL = filteredActive.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
        const sP = filteredActive.filter(s => s["L/P"] === "P" || s.L_P === "P").length;

        const totalMasuk = filteredMasuk.length;
        const masukL = filteredMasuk.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
        const masukP = filteredMasuk.filter(s => s["L/P"] === "P" || s.L_P === "P").length;

        const totalKeluar = filteredKeluar.length;
        const keluarL = filteredKeluar.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
        const keluarP = filteredKeluar.filter(s => s["L/P"] === "P" || s.L_P === "P").length;

        // Compute class statistics from live array if populated
        let classesMap = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
        if (settings && settings["Nama Kelas"]) {
          classesMap = settings["Nama Kelas"]
            .split(",")
            .map((c: string) => c.trim())
            .filter((c: string) => c.length > 0);
        }

        // Sort classes numerically/alphabetically for neat presentation
        classesMap.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
        const classesLabels = classesMap;
        
        let liveClassData = classesMap.map((c, idx) => {
          const match = activeSiswa.filter(s => String(s.Kelas || "").trim().toLowerCase() === c.trim().toLowerCase()) || [];
          const matchedL = match.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
          const matchedP = match.filter(s => s["L/P"] === "P" || s.L_P === "P").length;
          
          return {
            name: classesLabels[idx],
            label: classesLabels[idx],
            L: matchedL,
            P: matchedP,
            total: match.length
          };
        });

        setDashboardStats(prev => ({
          ...prev,
          totalGuru: totalG,
          guruL: gL,
          guruP: gP,
          totalSiswa: totalS,
          siswaL: sL,
          siswaP: sP,
          siswaMasuk: totalMasuk,
          siswaMasukL: masukL,
          siswaMasukP: masukP,
          siswaKeluar: totalKeluar,
          siswaKeluarL: keluarL,
          siswaKeluarP: keluarP,
          siswaPerKelas: liveClassData
        }));

        // Dynamically populate all academic months with live class data to guarantee perfect sync across all months selected
        const calendarMonths = [
          "Juli", "Agustus", "September", "Oktober", "November", "Desember",
          "Januari", "Februari", "Maret", "April", "Mei", "Juni"
        ];
        const updatedMonthlyData: Record<string, any[]> = {};
        calendarMonths.forEach(month => {
          updatedMonthlyData[month] = liveClassData;
        });

        setMonthlyData(updatedMonthlyData);

      } catch (err) {
        console.error("Gagal memproses data dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();

    const fetchSettings = async () => {
      try {
        const settings = await apiService.getSettings();
        if (settings) {
          setSchoolInfo(settings);
          const ta = settings["Tahun Ajaran"] || "2025/2026";
          const years = ta.match(/\d{4}/g);
          let endYear = 2026;
          if (years && years.length >= 2) {
            endYear = parseInt(years[1]);
          } else if (years && years.length === 1) {
            endYear = parseInt(years[0]) + 1;
          }
          setSelectedMonth(`Mei ${endYear}`);
        }
      } catch (err) {
        console.error(err);
      }
    };

    window.addEventListener("schoolSettingsChanged", fetchSettings);
    return () => window.removeEventListener("schoolSettingsChanged", fetchSettings);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="font-extrabold text-slate-400 animate-pulse text-sm">MEMUAT DASHBOARD...</div>
      </div>
    );
  }

  const baseMonth = selectedMonth.split(" ")[0];
  const currentClassData = isGuruKelas 
    ? getMonthlyChartData(selectedAY, teacherClass) 
    : getSiswaPerKelasForSelectedMonth();
  const displayTotalSiswa = dashboardStats.totalSiswa;
  const displaySiswaL = dashboardStats.siswaL;
  const displaySiswaP = dashboardStats.siswaP;

  const CustomXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const index = payload.index;
    const item = currentClassData[index];
    const total = item ? item.total : 0;
    
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={15}
          textAnchor="middle"
          fill="#475569"
          fontSize={11}
          style={{ fontWeight: 800 }}
        >
          {isSmallScreen && payload.value && payload.value.length > 3 
            ? payload.value.substring(0, 3) 
            : payload.value}
        </text>
        <text
          x={0}
          y={33}
          textAnchor="middle"
          fill="#7E3FD3"
          fontSize={13}
          style={{ fontWeight: 900 }}
        >
          {total}
        </text>
      </g>
    );
  };

  const getSiswaMasukList = () => {
    const list = allSiswa.filter(s => {
      const hasTglMasuk = s["Tgl Masuk"] && String(s["Tgl Masuk"]).trim() !== "";
      if (!hasTglMasuk) return false;
      if (isGuruKelas && teacherClass) {
        return String(s.Kelas || "").trim().toLowerCase() === teacherClass.toLowerCase().trim();
      }
      return true;
    });
    return list.sort((a, b) => new Date(b["Tgl Masuk"] || 0).getTime() - new Date(a["Tgl Masuk"] || 0).getTime());
  };

  const getSiswaKeluarList = () => {
    const currentTA = schoolInfo?.["Tahun Ajaran"] || "2025/2026";
    const list = allSiswa.filter(s => {
      const hasTglKeluar = s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "";
      if (!hasTglKeluar) return false;
      
      // Only include students whose current status is "Siswa Keluar" (not Siswa Tidak Aktif / Lulus / dll)
      if (s.Status !== "Siswa Keluar") {
        return false;
      }

      // Departure academic year must match active current session year
      const exitTA = s["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(s["Tgl Keluar"], currentTA);
      if (exitTA !== currentTA) return false;

      if (isGuruKelas && teacherClass) {
        return String(s.Kelas || "").trim().toLowerCase() === teacherClass.toLowerCase().trim();
      }
      return true;
    });
    return list.sort((a, b) => new Date(b["Tgl Keluar"] || 0).getTime() - new Date(a["Tgl Keluar"] || 0).getTime());
  };

  const getReligionStats = () => {
    const activeSiswa = allSiswa.filter(s => {
      if (s.Status === "Lulus" || s.Status === "Tidak Lulus" || s.Status === "Siswa Tidak Aktif" || s["Tgl Keluar"]) return false;
      if (isGuruKelas && teacherClass) {
        return String(s.Kelas || "").trim().toLowerCase() === teacherClass.toLowerCase().trim();
      }
      return true;
    });

    const stats: Record<string, number> = {};
    activeSiswa.forEach(s => {
      const AgamaStr = String(s["Agama"] || "Lainnya").trim();
      if (!AgamaStr) return;
      const key = AgamaStr.charAt(0).toUpperCase() + AgamaStr.slice(1).toLowerCase();
      stats[key] = (stats[key] || 0) + 1;
    });

    const COLORS = ["#7E3FD3", "#3CC4C4", "#FF84A8", "#FEC844", "#555AE6", "#22C55E", "#F97316"];
    return Object.entries(stats)
      .map(([name, value], idx) => ({
        name,
        value,
        color: COLORS[idx % COLORS.length]
      }))
      .sort((a, b) => b.value - a.value);
  };

  const getGuruJabatanStats = () => {
    const stats: Record<string, number> = {};
    allGuru.forEach(g => {
      const rawJabatan = String(g["Jabatan"] || "Guru").trim();
      stats[rawJabatan] = (stats[rawJabatan] || 0) + 1;
    });
    return Object.entries(stats)
      .map(([jabatan, count]) => ({ jabatan, count }))
      .sort((a, b) => b.count - a.count);
  };

  const formatDateObj = (dateStr: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const day = d.getDate();
      const monthShorts = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
      const month = monthShorts[d.getMonth()];
      const year = d.getFullYear();
      return `${day} ${month} ${year}`;
    } catch {
      return dateStr;
    }
  };

  const getFilteredAgendas = () => {
    const monthsList = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthIndex = monthsList.indexOf(currentMonthName);
    if (monthIndex === -1) return agendaList;
    return agendaList.filter(item => {
      if (!item.Tanggal) return false;
      
      // Support comma-separated multi-date strings
      const dateStrings = String(item.Tanggal).split(",").map(d => d.trim()).filter(Boolean);
      return dateStrings.some(dStr => {
        try {
          const d = new Date(dStr);
          if (isNaN(d.getTime())) return false;
          return d.getMonth() === monthIndex && d.getFullYear() === currentYear;
        } catch {
          return false;
        }
      });
    });
  };

  const getMergedAgendasAndHolidays = () => {
    // 1. Get holidays for the month
    const holidays = (HARI_LIBUR_BULANAN[currentMonthName] || []).map(h => ({
      isHoliday: true,
      tanggalNum: h.tanggal,
      title: h.agenda,
      subtitle: h.hari,
      category: "Libur",
      rawData: h
    }));

    // 2. Get database agendas for the month
    const dbAgendas: any[] = [];
    const monthsList = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthIndex = monthsList.indexOf(currentMonthName);
    
    getFilteredAgendas().forEach(item => {
      const dateStrings = String(item.Tanggal || "").split(",").map(d => d.trim()).filter(Boolean);
      // Find the specific date that falls in current month
      dateStrings.forEach(dStr => {
        try {
          const d = new Date(dStr);
          if (!isNaN(d.getTime()) && d.getMonth() === monthIndex) {
            dbAgendas.push({
              isHoliday: false,
              tanggalNum: d.getDate(),
              title: item.Judul || (item.Subtype === "Kejadian" ? "Kejadian / Insiden" : item.Jenis),
              subtitle: item.Isi,
              category: item.Kategori || "Sekolah",
              rawData: item
            });
          }
        } catch {}
      });
    });

    const combined = [...holidays, ...dbAgendas].sort((a, b) => a.tanggalNum - b.tanggalNum);
    return combined;
  };

  const getDetailCardTitle = () => {
    switch (activeCard) {
      case "guru": return "Detail Jabatan Guru & Staff";
      case "siswa_aktif": return "Agama Siswa Aktif";
      case "siswa_masuk": return "Informasi Siswa Masuk";
      case "siswa_keluar": return "Informasi Siswa Keluar";
      default: return "Aktivitas Terakhir";
    }
  };

  const renderDetailCardContent = () => {
    switch (activeCard) {
      case "guru": {
        const stats = getGuruJabatanStats();
        const maxCount = Math.max(...stats.map(s => s.count), 1);
        return (
          <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
            {stats.length > 0 ? (
              stats.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span className="truncate">{item.jabatan}</span>
                    <span className="text-slate-600 font-black">{item.count} orang</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200/20">
                    <div 
                      className="bg-[#FEC844] h-full rounded-full transition-all duration-500"
                      style={{ width: `${(item.count / maxCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs font-bold text-slate-400 text-center py-8">Tidak ada data guru & staff</p>
            )}
          </div>
        );
      }
      
      case "siswa_aktif": {
        const religionData = getReligionStats();
        const total = religionData.reduce((sum, item) => sum + item.value, 0);

        if (religionData.length === 0) {
          return <p className="text-xs font-bold text-slate-400 text-center py-8">Tidak ada data siswa aktif</p>;
        }

        return (
          <div className="space-y-4">
            <div className="h-[180px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={religionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {religionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 5px 15px -3px rgba(0,0,0,0.1)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-2 gap-2 text-[10px] sm:text-xs">
              {religionData.map((item, idx) => {
                const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0";
                return (
                  <div key={idx} className="flex items-center gap-1.5 font-bold text-slate-600 truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="truncate">{item.name} ({item.value})</span>
                    <span className="text-slate-400 font-normal">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "siswa_masuk": {
        const masukList = getSiswaMasukList();
        if (masukList.length === 0) {
          return <p className="text-xs font-bold text-slate-400 text-center py-8">Tidak ada data siswa masuk</p>;
        }

        return (
          <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
            {masukList.map((siswa, idx) => (
              <div key={idx} className="bg-slate-50 hover:bg-slate-100/70 p-3 rounded-2xl border border-slate-100 flex justify-between items-center transition-colors">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-slate-800 truncate">{siswa["Nama Lengkap"]}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">Kelas: {siswa["Kelas"] || "-"}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="inline-block px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black tracking-wide border border-blue-100/50">
                    {siswa["Tgl Masuk"] ? formatDateObj(siswa["Tgl Masuk"]) : "-"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        );
      }

      case "siswa_keluar": {
        const keluarList = getSiswaKeluarList();
        if (keluarList.length === 0) {
          return <p className="text-xs font-bold text-slate-400 text-center py-8">Tidak ada data siswa keluar</p>;
        }

        return (
          <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
            {keluarList.map((siswa, idx) => (
              <div key={idx} className="bg-slate-50 hover:bg-slate-100/70 p-3 rounded-2xl border border-slate-100 flex justify-between items-center transition-colors">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-slate-800 truncate">{siswa["Nama Lengkap"]}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">Kelas: {siswa["Kelas"] || "-"}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="inline-block px-2.5 py-1 bg-pink-50 text-pink-600 rounded-lg text-[9px] font-black tracking-wide border border-pink-100/50">
                    {siswa["Tgl Keluar"] ? formatDateObj(siswa["Tgl Keluar"]) : "-"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        );
      }
      
      default:
        return null;
    }
  };

  const holidayList = HARI_LIBUR_BULANAN[currentMonthName] || [];
  const filteredAgendas = getFilteredAgendas();

  // Calculate high priority school reminders for the week
  const today = new Date();
  const todayYmdStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const criticalReminders = agendaList.filter(item => {
    const subtype = item.Subtype || "Agenda";
    const prioritas = item.Prioritas || "Utama";
    if (subtype !== "Agenda" || prioritas !== "Utama") return false;
    
    const dateStrings = String(item.Tanggal || "").split(",").map(d => d.trim()).filter(Boolean);
    return dateStrings.some(dStr => {
      try {
        const itemTime = new Date(dStr).getTime();
        const todayTime = new Date(todayYmdStr).getTime();
        const diffDays = (itemTime - todayTime) / (1000 * 3600 * 24);
        return diffDays >= -1 && diffDays <= 7; // within week
      } catch {
        return false;
      }
    });
  });

  return (
    <div className="space-y-6 pb-20 select-none">
      
      {/* Upper description label */}
      <div>
        <h2 className="text-2xl font-black text-slate-950">Dashboard Utama</h2>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wide font-bold">
          SISTEM INFORMASI {schoolInfo["Nama Sekolah"]} - TA {schoolInfo["Tahun Ajaran"]}
        </p>
      </div>

      {/* Grid blocks - 4 items with click selection and active state borders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Block 1: Guru & Staff */}
        <div 
          onClick={() => setActiveCard("guru")}
          className={cn(
            "relative overflow-hidden bg-white p-6 pl-9 rounded-3xl border shadow-sm flex flex-col justify-between hover:scale-[1.02] active:scale-[0.98] cursor-pointer transition-all select-none duration-200 h-[185px]",
            activeCard === "guru" ? "border-amber-400 ring-2 ring-amber-400/20" : "border-slate-100"
          )}
        >
          <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-[#FEC844]"></div>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-3xl font-black text-slate-950 leading-none">{dashboardStats.totalGuru}</span>
              <p className="text-xs font-bold text-slate-500 uppercase mt-1 leading-none">Guru & Staff</p>
            </div>
            <div className="w-14 h-14 bg-[#FEC844]/15 rounded-2xl flex items-center justify-center text-[#D4991A] shrink-0 border border-[#FEC844]/20">
              <UserSquare className="w-7 h-7" />
            </div>
          </div>
          <div className="mt-6 space-y-2 border-t border-slate-50 pt-3">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Laki-laki</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.guruL}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-pink-500 inline-block"></span> Perempuan</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.guruP}</span>
            </div>
          </div>
        </div>

        {/* Block 2: Siswa Aktif */}
        <div 
          onClick={() => setActiveCard("siswa_aktif")}
          className={cn(
            "relative overflow-hidden bg-white p-6 pl-9 rounded-3xl border shadow-sm flex flex-col justify-between hover:scale-[1.02] active:scale-[0.98] cursor-pointer transition-all select-none duration-200 h-[185px]",
            activeCard === "siswa_aktif" ? "border-[#3CC4C4] ring-2 ring-[#3CC4C4]/20" : "border-slate-100"
          )}
        >
          <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-[#3CC4C4]"></div>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-3xl font-black text-slate-950 leading-none">{displayTotalSiswa}</span>
              <p className="text-xs font-bold text-slate-500 uppercase mt-1 leading-none">Siswa Aktif</p>
            </div>
            <div className="w-14 h-14 bg-[#3CC4C4]/15 rounded-2xl flex items-center justify-center text-[#219C9C] shrink-0 border border-[#3CC4C4]/20">
              <Users className="w-7 h-7" />
            </div>
          </div>
          <div className="mt-6 space-y-2 border-t border-slate-50 pt-3">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Laki-laki</span>
              <span className="text-slate-700 font-extrabold">{displaySiswaL}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-pink-500 inline-block"></span> Perempuan</span>
              <span className="text-slate-700 font-extrabold">{displaySiswaP}</span>
            </div>
          </div>
        </div>

        {/* Block 3: Siswa Masuk */}
        <div 
          onClick={() => setActiveCard("siswa_masuk")}
          className={cn(
            "relative overflow-hidden bg-white p-6 pl-9 rounded-3xl border shadow-sm flex flex-col justify-between hover:scale-[1.02] active:scale-[0.98] cursor-pointer transition-all select-none duration-200 h-[185px]",
            activeCard === "siswa_masuk" ? "border-[#787DFF] ring-2 ring-[#787DFF]/20" : "border-slate-100"
          )}
        >
          <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-[#787DFF]"></div>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-3xl font-black text-slate-950 leading-none">{dashboardStats.siswaMasuk}</span>
              <p className="text-xs font-bold text-slate-500 uppercase mt-1 leading-none">Siswa Masuk</p>
            </div>
            <div className="w-14 h-14 bg-[#787DFF]/15 rounded-2xl flex items-center justify-center text-[#555AE6] shrink-0 border border-[#787DFF]/20">
              <UserPlus className="w-7 h-7" />
            </div>
          </div>
          <div className="mt-6 space-y-2 border-t border-slate-50 pt-3">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Laki-laki</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.siswaMasukL}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-pink-500 inline-block"></span> Perempuan</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.siswaMasukP}</span>
            </div>
          </div>
        </div>

        {/* Block 4: Siswa Keluar */}
        <div 
          onClick={() => setActiveCard("siswa_keluar")}
          className={cn(
            "relative overflow-hidden bg-white p-6 pl-9 rounded-3xl border shadow-sm flex flex-col justify-between hover:scale-[1.02] active:scale-[0.98] cursor-pointer transition-all select-none duration-200 h-[185px]",
            activeCard === "siswa_keluar" ? "border-[#8F45C7] ring-2 ring-[#8F45C7]/20" : "border-slate-100"
          )}
        >
          <div className="absolute left-0 top-0 bottom-0 w-3.5 bg-[#8F45C7]"></div>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-3xl font-black text-slate-950 leading-none">{dashboardStats.siswaKeluar}</span>
              <p className="text-xs font-bold text-slate-500 uppercase mt-1 leading-none">Siswa Keluar</p>
            </div>
            <div className="w-14 h-14 bg-[#8F45C7]/15 rounded-2xl flex items-center justify-center text-[#8F45C7] shrink-0 border border-[#8F45C7]/20">
              <UserMinus className="w-7 h-7" />
            </div>
          </div>
          <div className="mt-6 space-y-2 border-t border-slate-50 pt-3">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"></span> Laki-laki</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.siswaKeluarL}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-pink-500 inline-block"></span> Perempuan</span>
              <span className="text-slate-700 font-extrabold">{dashboardStats.siswaKeluarP}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Main Charts area & Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column (col-span-2) holding Chart */}
        <div className="lg:col-span-2">
          
          {/* Clustered Bar chart for monthly active students */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col h-full justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-black text-slate-900 shrink-0">
                  {isGuruKelas ? `Jumlah Siswa Aktif (${teacherClass})` : "Jumlah Siswa Aktif"}
                </h3>

                {/* Month selection dropdown for Kepala Sekolah */}
                {!isGuruKelas && (
                  <div className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 pl-3 pr-2 py-1.5 rounded-xl transition duration-150 cursor-pointer text-xs font-bold text-slate-700">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Bulan:</span>
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="bg-transparent border-none outline-none focus:ring-0 cursor-pointer p-0 pr-1 hover:text-[#7E3FD3] font-extrabold transition-colors"
                    >
                      {getAcademicMonths().list.map((m) => (
                        <option key={m} value={m} className="font-sans font-bold text-slate-700">
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-4 text-[11px] font-extrabold text-slate-500 font-sans">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span> Lk
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-500 inline-block"></span> Pr
                </span>
                <span className="h-3 w-px bg-slate-200"></span>
                <span className="text-[#7E3FD3]">
                  {isGuruKelas ? "Bulan di bawah grafik" : "Kelas di bawah grafik"}
                </span>
              </div>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={currentClassData} 
                  margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    height={45}
                    tick={<CustomXAxisTick />} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: "#64748B", fontSize: 11 }}
                  />
                  <Tooltip 
                    cursor={{ fill: "#F8FAFC" }}
                    contentStyle={{ borderRadius: "16px", border: "none", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.08)" }}
                  />
                  <Bar dataKey="L" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={14} />
                  <Bar dataKey="P" fill="#ff6384" radius={[4, 4, 0, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Right card: Aktivitas Terakhir / Dynamic Info Selector depending on card click */}
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between h-full min-h-[440px]">
          <div>
            <div className="flex items-center gap-2 mb-6 border-b border-slate-50 pb-4">
              <Clock className="w-4 h-4 text-[#7E3FD3]" />
              <h3 className="text-base font-black text-slate-900">{getDetailCardTitle()}</h3>
            </div>

            <div className="space-y-5">
              {renderDetailCardContent()}
            </div>
          </div>

          <div className="p-4 bg-purple-50 rounded-2xl border border-purple-100/50 mt-6 shrink-0">
            <p className="text-[10px] text-purple-700 font-black leading-relaxed">
              💡 Klik salah satu dari 4 card data di bagian atas untuk mengganti informasi detail di panel ini.
            </p>
          </div>
        </div>

      </div>

      {/* Agenda & Kalender Akademik Card - Spanning Full Width to the right */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-purple-50 text-[#7E3FD3] rounded-2xl border border-purple-100/40">
                  <Calendar className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-black text-slate-900 text-left">Agenda & Kegiatan Sekolah</h3>
                  <p className="text-xs font-bold text-slate-400 mt-0.5 text-left">Berjalan Pada Bulan: {currentMonthName} {currentYear}</p>
                </div>
              </div>

              {/* Filter Tabs Button Selection */}
              <div className="flex flex-wrap gap-1.5 bg-slate-50 p-1 rounded-2xl border border-slate-100">
                {(["semua", "libur", "sekolah", "kelas"] as const).map((tab) => {
                  const labelMap = {
                    semua: "Semua",
                    libur: "Hari Libur Nasional",
                    sekolah: "Agenda Sekolah",
                    kelas: "Agenda Guru"
                  };
                  return (
                    <button
                      key={tab}
                      onClick={() => setDashboardAgendaFilter(tab)}
                      className={cn(
                        "px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-black tracking-wide transition-all cursor-pointer whitespace-nowrap",
                        dashboardAgendaFilter === tab
                          ? "bg-white text-slate-900 shadow-sm border border-slate-200/40"
                          : "text-slate-400 hover:text-slate-600"
                      )}
                    >
                      {labelMap[tab]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Critical Agenda Reminder Bar / Overdue Notification */}
            {criticalReminders.length > 0 && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-3xl flex items-center gap-3 animate-pulse">
                <span className="p-2 bg-rose-500 text-white rounded-xl shrink-0">
                  <Bell className="w-4 h-4 text-white" />
                </span>
                <div className="text-left">
                  <h4 className="text-xs font-black text-rose-800 uppercase tracking-wider">
                    Pengingat Agenda Utama Sekolah
                  </h4>
                  <p className="text-[10px] font-bold text-rose-600 mt-0.5">
                    Ada {criticalReminders.length} kegiatan penting yang berlangsung minggu ini. Persiapkan sekarang agar tidak lupa!
                  </p>
                </div>
              </div>
            )}

            {/* Combined List style for Agenda Items - Structured Horizontally on a single card */}
            {(() => {
              const activeAgendaList = (() => {
                const list = getMergedAgendasAndHolidays();
                if (dashboardAgendaFilter === "semua") return list;
                if (dashboardAgendaFilter === "libur") {
                  return list.filter(item => item.isHoliday || String(item.category).toLowerCase() === "libur" || String(item.category).toLowerCase() === "nasional");
                }
                if (dashboardAgendaFilter === "sekolah") {
                  return list.filter(item => !item.isHoliday && String(item.category).toLowerCase() === "sekolah");
                }
                if (dashboardAgendaFilter === "kelas") {
                  return list.filter(item => !item.isHoliday && String(item.category).toLowerCase() === "kelas");
                }
                return list;
              })();

              return activeAgendaList.length > 0 ? (
                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-2 text-left">
                  {activeAgendaList.map((item, idx) => {
                    const isLibur = item.isHoliday;
                    const isKelas = !isLibur && String(item.category).toLowerCase() === "kelas";
                    const isSekolah = !isLibur && String(item.category).toLowerCase() === "sekolah";
                    
                    let dotColor = "bg-purple-600";
                    let subtitleText = "Agenda Sekolah";
                    let badgeStyle = "text-purple-700 bg-purple-50 border-purple-100";
                    let itemBg = "bg-slate-50";
                    let textTitleStyle = "text-slate-800";
                    let textSubtitleStyle = "text-slate-500";

                    if (isLibur) {
                      dotColor = "bg-[#ff6385]";
                      subtitleText = "Hari Libur Nasional";
                      badgeStyle = "text-rose-850 bg-white/80 border border-rose-300/40";
                      itemBg = "bg-[#F8D7DA]";
                      textTitleStyle = "text-rose-950";
                      textSubtitleStyle = "text-rose-800/80";
                    } else if (isKelas) {
                      dotColor = "bg-[#33a853]";
                      subtitleText = "Agenda Guru";
                      badgeStyle = "text-emerald-800 bg-white/80 border border-emerald-300/30";
                      itemBg = "bg-[#DFF6DD]";
                      textTitleStyle = "text-emerald-950";
                      textSubtitleStyle = "text-emerald-800/80";
                    } else if (isSekolah) {
                      dotColor = "bg-blue-600";
                      subtitleText = "Agenda Sekolah";
                      badgeStyle = "text-blue-800 bg-white/80 border border-blue-300/30";
                      itemBg = "bg-[#DCEBFF]";
                      textTitleStyle = "text-blue-950";
                      textSubtitleStyle = "text-blue-800/80";
                    }

                    const raw = item.rawData || item.raw;
                    const subtype = raw?.Subtype || (isLibur ? "Libur" : "Agenda");
                    const iconEmoji = isLibur ? "🎉" : subtype === "Kejadian" ? "🚨" : subtype === "Prestasi" ? "🏆" : "📅";

                    return (
                      <div 
                        key={idx} 
                        className={cn(
                          "p-3.5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:shadow-xs",
                          itemBg
                        )}
                      >
                        
                        {/* Left Section: Date & Category Badge (arranged horizontally on desktop) */}
                        <div className="flex items-center gap-4 min-w-[240px] shrink-0">
                          {/* Date Badge */}
                          <div className="flex flex-col items-center justify-center w-12 h-12 bg-white/65 border border-white/50 rounded-xl shadow-sm shrink-0">
                            <span className="text-base font-black text-slate-800 leading-none">{item.tanggalNum}</span>
                            <span className="text-[9px] text-slate-500 font-black uppercase mt-0.5">{currentMonthName.substring(0,3)}</span>
                          </div>
                          
                          {/* Category Badge */}
                          <div className="flex flex-col gap-1 items-start text-left">
                            <span className={cn("text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border inline-block", badgeStyle)}>
                              {iconEmoji} {subtitleText}
                            </span>
                            {raw?.Prioritas && (
                              <span className={cn(
                                "text-[8px] font-black tracking-widest uppercase rounded px-1.5 py-0.5 inline-block mt-0.5",
                                raw.Prioritas === "Utama" ? "bg-rose-100 text-[#ff6385]" : "bg-purple-100 text-purple-700"
                              )}>
                                {raw.Prioritas}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle Section: Title and Subtitle - occupies available horizontal space */}
                        <div className="grow text-left space-y-0.5">
                          <h4 className={cn("text-xs sm:text-sm font-extrabold leading-snug", textTitleStyle)}>
                            {item.title}
                          </h4>
                          {item.subtitle && (
                            <p className={cn("text-[11px] font-bold leading-normal", textSubtitleStyle)}>
                              {item.subtitle}
                            </p>
                          )}
                        </div>

                        {/* Right Section: Details (Recipient / Action items) */}
                        <div className="flex items-center gap-2 shrink-0 md:text-right md:justify-end min-w-[150px]">
                          {raw?.Nama ? (
                            <span className="text-[9px] text-slate-600 font-extrabold bg-slate-50 border border-slate-150 px-2.5 py-1 rounded-lg">
                              Penerima: {raw.Nama}
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wide">
                              Sistem Terjadwal
                            </span>
                          )}
                        </div>

                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                  <span className="text-3xl mb-3">📭</span>
                  <p className="text-xs font-bold text-slate-400 font-sans">Tidak ada agenda atau kegiatan pada kategori ini</p>
                  <p className="text-[9px] text-slate-300 mt-1 uppercase tracking-wider font-extrabold">Bulan: {currentMonthName}</p>
                </div>
              );
            })()}

          </div>

    </div>
  );
}
