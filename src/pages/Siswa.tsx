import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { apiService, EntityType } from "@/src/lib/apiService";
import DataTable from "@/src/components/DataTable";
import Swal from "sweetalert2";
import { 
  UserCircle, 
  MapPin, 
  Users, 
  User,
  Trash2, 
  GraduationCap, 
  LogIn, 
  LogOut,
  Eye,
  UserCheck,
  UserX,
  Download,
  X
} from "lucide-react";
import { cn, formatDate } from "@/src/lib/utils";
import * as XLSX from "xlsx";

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

export function classesAreEqual(c1: any, c2: any): boolean {
  let str1 = String(c1 || "").toLowerCase().replace("guru ", "").replace("kelas ", "").trim();
  let str2 = String(c2 || "").toLowerCase().replace("guru ", "").replace("kelas ", "").trim();
  const norm1 = normalizeClassName(str1);
  const norm2 = normalizeClassName(str2);
  if (!norm1 && !norm2) return true;
  if (!norm1 || !norm2) return false;
  return norm1.replace("kelas", "") === norm2.replace("kelas", "");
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

export default function Siswa() {
  const [data, setData] = useState<any[]>([]);
  const [gurus, setGurus] = useState<any[]>([]);
  const [classNames, setClassNames] = useState<string[]>([
    'Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6'
  ]);
  const [loading, setLoading] = useState(true);
  const [sortAbjadPerKelas, setSortAbjadPerKelas] = useState(false);
  const [tahunAjaran, setTahunAjaran] = useState<string>("");
  const [sortBy, setSortBy] = useState<"abjad" | "nis">("abjad");
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  // States for Kepala Sekolah's custom filter & download features
  const [showKepsekDownloadModal, setShowKepsekDownloadModal] = useState(false);
  const [kepsekSortBy, setKepsekSortBy] = useState<"abjad" | "nis">("abjad");
  const [kepsekFilterAbjad, setKepsekFilterAbjad] = useState<string>("Semua");
  const [kepsekFilterNISPrefix, setKepsekFilterNISPrefix] = useState<string>("");
  const [kepsekFilterKelas, setKepsekFilterKelas] = useState<string>("Semua");

  const loggedInUsername = localStorage.getItem("sisd_username") || "";
  const isOperator = loggedInUsername.trim().toLowerCase() === "admin operator";
  
  const self = gurus.find(
    (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
  );
  const isGuruKelas = !isOperator && loggedInUsername && self && String(self["Jabatan"] || "").toLowerCase().includes("guru kelas");
  const isKepsek = !isOperator && self && String(self["Jabatan"] || "").toLowerCase().includes("kepala sekolah");
  const isStrictKepalaSekolah = isKepsek || loggedInUsername.toLowerCase().includes("ahmad saefulloh");
  const canManage = isOperator || isGuruKelas;

  const teacherClass = isGuruKelas && self 
    ? getTeacherClassResolved(self["Jabatan"] || "", self["Mengajar di"] || "", classNames)
    : "";

  const handleKepsekDownloadExcel = () => {
    // Start with raw data, filtering only active students (not "Siswa Tidak Aktif", "Siswa Keluar", "Lulus", "Tidak Lulus", and don't have "Tgl Keluar")
    let exportList = data.filter(s => 
      s.Status !== "Lulus" && 
      s.Status !== "Tidak Lulus" && 
      s.Status !== "Siswa Tidak Aktif" && 
      s.Status !== "Siswa Keluar" &&
      !s["Tgl Keluar"]
    );

    // Filter by Kelas if selected
    if (kepsekFilterKelas !== "Semua") {
      exportList = exportList.filter(s => classesAreEqual(s.Kelas, kepsekFilterKelas));
    }

    // Filter by Alphabet (Abjad) of the student's name
    if (kepsekFilterAbjad !== "Semua") {
      if (kepsekFilterAbjad.includes("-")) {
        const parts = kepsekFilterAbjad.split("-");
        const start = parts[0].toLowerCase();
        const end = parts[1].toLowerCase();
        exportList = exportList.filter(s => {
          const firstChar = String(s["Nama Lengkap"] || "").trim().charAt(0).toLowerCase();
          return firstChar >= start && firstChar <= end;
        });
      } else {
        // Single letter initial
        const letter = kepsekFilterAbjad.toLowerCase();
        exportList = exportList.filter(s => {
          const firstChar = String(s["Nama Lengkap"] || "").trim().charAt(0).toLowerCase();
          return firstChar === letter;
        });
      }
    }

    // Filter by NIS / No Induk prefix
    if (kepsekFilterNISPrefix.trim() !== "") {
      const prefix = kepsekFilterNISPrefix.trim().toLowerCase();
      exportList = exportList.filter(s => {
        const nis = String(s["No Induk"] || s.NIS || "").trim().toLowerCase();
        return nis.startsWith(prefix);
      });
    }

    // Sort based on selection
    if (kepsekSortBy === "abjad") {
      exportList.sort((a, b) => {
        const nameA = String(a["Nama Lengkap"] || "").trim().toLowerCase();
        const nameB = String(b["Nama Lengkap"] || "").trim().toLowerCase();
        return nameA.localeCompare(nameB);
      });
    } else {
      // sort by NIS
      exportList.sort((a, b) => {
        const nisA = String(a["No Induk"] || a.NIS || "").trim().replace(/[^0-9]/g, "");
        const nisB = String(b["No Induk"] || b.NIS || "").trim().replace(/[^0-9]/g, "");
        const numA = parseInt(nisA, 10) || 0;
        const numB = parseInt(nisB, 10) || 0;
        return numA - numB;
      });
    }

    if (exportList.length === 0) {
      Swal.fire({
        title: "Data Tidak Ditemukan",
        text: "Tidak ada siswa yang sesuai dengan filter abjad dan NIS yang ditentukan.",
        icon: "warning",
        confirmButtonColor: "#3CC4C4",
        customClass: { popup: "rounded-3xl" }
      });
      return;
    }

    const headers = [
      "No Induk",
      "NISN",
      "Nama Lengkap",
      "Jenis Kelamin",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Agama",
      "Kelas",
      "Status"
    ];

    const dataRows = exportList.map(row => [
      row["No Induk"] || "",
      row["NISN"] || "",
      row["Nama Lengkap"] || "",
      row["L/P"] || row.L_P || "",
      row["Tempat Lahir"] || "",
      row["Tanggal Lahir"] || "",
      row["Agama"] || "",
      row.Kelas || "",
      row.Status || "Siswa Aktif"
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Siswa Kepsek");

    // Auto fit column widths
    const maxLens = headers.map((h, i) => {
      let maxL = h.length;
      dataRows.forEach(row => {
        const cellL = String(row[i] || "").length;
        if (cellL > maxL) maxL = cellL;
      });
      return { wch: maxL + 3 };
    });
    worksheet["!cols"] = maxLens;

    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;

    const filterTextAbjad = kepsekFilterAbjad !== "Semua" ? `_Abjad_${kepsekFilterAbjad}` : "";
    const filterTextNIS = kepsekFilterNISPrefix.trim() !== "" ? `_NIS_${kepsekFilterNISPrefix.trim()}` : "";
    const orderText = kepsekSortBy === "abjad" ? "_Urut_Abjad" : "_Urut_NIS";

    link.setAttribute("download", `Laporan_Siswa_Filter${orderText}${filterTextAbjad}${filterTextNIS}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    Swal.fire({
      title: "Sukses Mengunduh",
      text: `${exportList.length} siswa berhasil diekspor ke Excel.`,
      icon: "success",
      confirmButtonColor: "#3CC4C4",
      customClass: { popup: "rounded-3xl" }
    });

    setShowKepsekDownloadModal(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiService.getData(EntityType.SISWA);
      // Dispatch custom event to notify components like Navbar that students are loaded/updated
      window.dispatchEvent(new CustomEvent("siswaChanged"));
      const resGurus = await apiService.getData(EntityType.GURU);
      setGurus(resGurus || []);
      const settings = await apiService.getSettings();
      if (settings && settings["Tahun Ajaran"]) {
        setTahunAjaran(settings["Tahun Ajaran"]);
      }
      let list: string[] = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
      if (settings && settings["Nama Kelas"]) {
        list = settings["Nama Kelas"]
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => c.length > 0);
      }
      list.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
      setClassNames(list);

      // On-the-fly match of student classes to current settings' classNames based on Grade!
      const alignedSiswa = (res || []).map((s: any) => {
        const sClass = (s.Kelas || "").trim();
        if (!sClass) return s;

        // Try exact / normalized match first
        const normBase = normalizeClassName(sClass);
        const exactOrNormMatch = list.find(c => {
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
          const sameGradeClasses = list.filter(c => getGradeFromClassName(c) === targetGrade);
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
      setData(alignedSiswa);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Hapus Siswa?',
      text: "Data siswa akan dihapus permanen!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        await apiService.deleteData(EntityType.SISWA, id);
        Swal.fire('Terhapus', 'Data siswa telah dihapus.', 'success');
        loadData();
      } catch (err) {
        Swal.fire('Gagal', 'Sistem error', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteMultiple = async (ids: string[]) => {
    const result = await Swal.fire({
      title: 'Hapus Siswa Terpilih?',
      text: `Apakah Anda yakin ingin menghapus ${ids.length} data siswa terpilih secara permanen?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Ya, Hapus Semua',
      cancelButtonText: 'Batal',
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2"
      }
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        for (const id of ids) {
          await apiService.deleteData(EntityType.SISWA, id);
        }
        Swal.fire('Terhapus', 'Semua data siswa yang terpilih telah dihapus.', 'success');
        loadData();
      } catch (err) {
        Swal.fire('Gagal', 'Gagal menghapus beberapa data siswa.', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAdd = () => showForm();
  const handleEdit = (item: any) => showForm(item);

  const showStudentDetail = (student: any) => {
    const photoSrc = student["Photo URL"] || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(student["Nama Lengkap"] || "Siswa")}`;
    const formattedGender = student["L/P"] === "L" ? "Laki-laki" : student["L/P"] === "P" ? "Perempuan" : "-";
    const isDetailActive = student["Status"] !== "Lulus" && (!student["Tgl Keluar"] || String(student["Tgl Keluar"]).trim() === "");
    
    const showDate = (dateVal: any) => {
      if (!dateVal) return "-";
      return formatDate(dateVal);
    };

    Swal.fire({
      title: "Detail Profil Siswa",
      width: "850px",
      confirmButtonText: "Tutup",
      confirmButtonColor: "#64748b",
      customClass: {
        popup: "rounded-3xl",
      },
      html: `
        <div class="text-left p-1 overflow-y-auto max-h-[75vh] space-y-6 animate-fade-in">
          <!-- Top Card: Avatar, Name, and Quick Badges -->
          <div class="flex flex-col sm:flex-row gap-5 items-center sm:items-start bg-slate-50/80 p-5 rounded-2xl border border-slate-100 relative w-full">
            <img 
              src="${photoSrc}" 
              class="w-24 h-24 rounded-2xl object-cover border-2 border-white shadow-md shrink-0"
              alt="Avatar"
              referrerpolicy="no-referrer"
            />
            <div class="space-y-1.5 flex-1 text-center sm:text-left pr-0 sm:pr-24">
              <h3 class="text-2xl font-black text-slate-900 leading-tight">${student["Nama Lengkap"] || "-"}</h3>
              <p class="text-sm font-semibold text-slate-500">NISN: ${student["NISN"] || "-"} | No Induk: ${student["No Induk"] || "-"}</p>
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                  ${student["Kelas"] || "-"}
                </span>
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-slate-100 text-slate-700 border border-slate-200">
                  ${formattedGender}
                </span>
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                  ${student["Status"] || "Siswa Aktif"}
                </span>
              </div>
            </div>
            ${canManage && (!isGuruKelas || submenuType === "masuk" || submenuType === "keluar") ? `
            <div class="absolute top-5 right-5 block">
              <button 
                id="btn-detail-edit" 
                class="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-md shadow-indigo-600/10 transition-all select-none"
              >
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Edit Profil
              </button>
            </div>
            ` : ""}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <!-- 1. Identitas Siswa -->
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-blue-50 text-blue-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.333 0 4 .667 4 2v1H5v-1c0-1.333 2.667-2 4-2z" />
                  </svg>
                </span>
                Identitas Siswa
              </div>
              <table class="w-full text-[13.5px] text-slate-600 space-y-2">
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400 w-1/3">Tempat Lahir</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Tempat Lahir"] || "-"}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Tanggal Lahir</td>
                  <td class="py-2.5 text-slate-800 font-medium">${showDate(student["Tanggal Lahir"])}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Agama</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Agama"] || "-"}</td>
                </tr>
                <tr>
                  <td class="py-2.5 font-semibold text-slate-400">Kelas</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Kelas"] || "-"}</td>
                </tr>
              </table>
            </div>

            <!-- 2. Alamat & Wilayah -->
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-amber-50 text-amber-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </span>
                Alamat & Wilayah
              </div>
              <table class="w-full text-[13.5px] text-slate-600 space-y-2">
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400 w-1/3">Alamat Siswa</td>
                  <td class="py-2.5 text-slate-800 font-medium leading-relaxed">${student["Alamat Siswa"] || "-"}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Desa</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Desa"] || "-"}</td>
                </tr>
                <tr>
                  <td class="py-2.5 font-semibold text-slate-400">Kecamatan</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Kecamatan"] || "-"}</td>
                </tr>
              </table>
            </div>

            <!-- 3. Data Akademik / Sekolah -->
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-emerald-50 text-emerald-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 14V20" />
                  </svg>
                </span>
                Data Akademik / Sekolah
              </div>
              <table class="w-full text-[13.5px] text-slate-600 space-y-2">
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400 w-1/3">Tgl Masuk</td>
                  <td class="py-2.5 text-slate-800 font-medium">${showDate(student["Tgl Masuk"])}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Ke Kelas</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Ke Kelas"] || "-"}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Sekolah Asal</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Sekolah Sebelumnya"] || "-"}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">No Induk</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["No Induk"] || "-"}</td>
                </tr>
                <tr>
                  <td class="py-2.5 font-semibold text-slate-400">NISN</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["NISN"] || "-"}</td>
                </tr>
              </table>
            </div>

            <!-- 4. Riwayat Akademik / Data Mutasi -->
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
              ${isDetailActive ? `
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-teal-50 text-teal-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </span>
                Riwayat Akademik
              </div>
              <table class="w-full text-[13.5px] text-slate-600 space-y-2">
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400 w-1/3">Tgl Masuk</td>
                  <td class="py-2.5 text-slate-800 font-medium">${showDate(student["Tgl Masuk"])}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Ke Kelas</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Ke Kelas"] || "-"}</td>
                </tr>
                <tr>
                  <td class="py-2.5 font-semibold text-slate-400">Asal Sekolah</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Sekolah Sebelumnya"] || "-"}</td>
                </tr>
              </table>
              ` : `
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-rose-50 text-rose-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </span>
                Data Mutasi / Keluar
              </div>
              <table class="w-full text-[13.5px] text-slate-600 space-y-2">
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400 w-1/3">Tgl Keluar</td>
                  <td class="py-2.5 text-slate-800 font-medium">${showDate(student["Tgl Keluar"])}</td>
                </tr>
                <tr class="border-b border-dashed border-slate-100/50">
                  <td class="py-2.5 font-semibold text-slate-400">Dari Kelas</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Dari Kelas"] || "-"}</td>
                </tr>
                <tr>
                  <td class="py-2.5 font-semibold text-slate-400">Sekolah Tujuan</td>
                  <td class="py-2.5 text-slate-800 font-medium">${student["Sekolah Tujuan"] || "-"}</td>
                </tr>
              </table>
              `}
            </div>

            <!-- 5. Data Orang Tua -->
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4 md:col-span-2">
              <div class="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-705 border-b border-slate-100 pb-2.5">
                <span class="p-1.5 bg-purple-50 text-purple-600 rounded-md">
                  <svg class="w-4.5 h-4.5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </span>
                Data Orang Tua
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <p class="font-bold text-blue-850 text-sm">Profil Ayah</p>
                  <table class="w-full text-[13.5px] text-slate-600">
                    <tr class="border-b border-dashed border-slate-100/50">
                      <td class="py-2 font-semibold text-slate-400 w-1/3">Nama Ayah</td>
                      <td class="py-2 text-slate-800 font-medium">${student["Nama Ayah"] || "-"}</td>
                    </tr>
                    <tr>
                      <td class="py-2 font-semibold text-slate-400">Pekerjaan</td>
                      <td class="py-2 text-slate-800 font-medium">${student["Pekerjaan Ayah"] || "-"}</td>
                    </tr>
                  </table>
                </div>
                <div class="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-2">
                  <p class="font-bold text-pink-850 text-sm">Profil Ibu</p>
                  <table class="w-full text-[13.5px] text-slate-600">
                    <tr class="border-b border-dashed border-slate-100/50">
                      <td class="py-2 font-semibold text-slate-400 w-1/3">Nama Ibu</td>
                      <td class="py-2 text-slate-800 font-medium">${student["Nama Ibu"] || "-"}</td>
                    </tr>
                    <tr>
                      <td class="py-2 font-semibold text-slate-400">Pekerjaan</td>
                      <td class="py-2 text-slate-800 font-medium">${student["Pekerjaan Ibu"] || "-"}</td>
                    </tr>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      `,
      didOpen: () => {
        const editBtn = document.getElementById("btn-detail-edit");
        if (editBtn) {
          editBtn.addEventListener("click", () => {
            Swal.close();
            setTimeout(() => {
              showForm(student, (updatedStudent) => {
                setTimeout(() => {
                  showStudentDetail(updatedStudent);
                }, 600);
              });
            }, 100);
          });
        }
      }
    });
  };

  const showForm = async (existingData?: any, onSaved?: (updatedItem: any) => void) => {
    const isEdit = !!existingData;
    const entryClass = existingData?.["Ke Kelas"] || existingData?.Kelas || "";
    const hasMergedEntryHistory = isEdit && existingData && 
      existingData["Tgl Masuk"] && 
      String(existingData["Tgl Masuk"]).trim() !== "" && 
      String(existingData.Kelas || "").trim().toLowerCase() !== String(entryClass).trim().toLowerCase();
    
    const { value: formValues } = await Swal.fire({
      title: isEdit ? 'Edit Profil Siswa' : 'Pendaftaran Siswa Baru',
      width: '950px',
      html: `
        <div class="text-left p-1 overflow-y-auto max-h-[75vh] space-y-6">
          
          <!-- Photo Section -->
          <div class="space-y-2">
            <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-widest block">Photo Profil Siswa</label>
            <div class="flex flex-col sm:flex-row items-center gap-6 p-4 bg-slate-50 border-2 border-dashed border-slate-200 hover:border-indigo-350 rounded-2xl transition-colors">
               ${existingData?.["Photo URL"] ? `<img src="${existingData["Photo URL"]}" class="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-white shadow-md animate-fade-in" referrerpolicy="no-referrer">` : `<div class="w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-slate-200 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 font-extrabold text-xs animate-fade-in">No Photo</div>`}
               <div class="flex-1 w-full space-y-2">
                 <input id="swal-file" type="file" class="swal2-file !m-0 !w-full !text-base !p-2 !border-slate-200 !rounded-xl cursor-pointer" accept="image/*">
                 <p class="text-xs text-slate-400 font-medium leading-normal">* Pilih file foto Anda jika ingin mengunggah atau mengganti foto profil siswa (Maks 1MB).</p>
               </div>
            </div>
          </div>

          <!-- 1. Identitas Siswa -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-indigo-700 uppercase tracking-widest flex items-center gap-2 border-b border-indigo-100 pb-2.5">
              <span>👤 1. Identitas Siswa</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">No Induk</label>
                <input id="swal-noinduk" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["No Induk"] || ''}" placeholder="Contoh: 10234">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">NISN</label>
                <input id="swal-nisn" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["NISN"] || ''}" placeholder="Contoh: 0123456789">
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Nama Lengkap</label>
                <input id="swal-nama" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Nama Lengkap"] || ''}" placeholder="Nama Lengkap Siswa">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Jenis Kelamin</label>
                <select id="swal-lp" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                  <option value="L" ${existingData?.["L/P"] === 'L' ? 'selected' : ''}>Laki-laki</option>
                  <option value="P" ${existingData?.["L/P"] === 'P' ? 'selected' : ''}>Perempuan</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Kelas</label>
                <select id="swal-kelas" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                  ${Array.from(new Set([...classNames, ...(existingData?.Kelas ? [existingData.Kelas] : [])])).map(k => 
                    `<option value="${k}" ${existingData?.Kelas === k ? 'selected' : ''}>${k}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tempat Lahir</label>
                <input id="swal-tempat" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tempat Lahir"] || ''}" placeholder="Tempat Lahir">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tanggal Lahir</label>
                <input id="swal-tgl-lahir" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tanggal Lahir"] || ''}">
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Agama</label>
                <input id="swal-agama" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Agama"] || ''}" placeholder="Contoh: Islam, Kristen, dll.">
              </div>
            </div>
          </div>

          <!-- 2. Alamat Siswa -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-amber-700 uppercase tracking-widest flex items-center gap-2 border-b border-amber-100 pb-2.5">
              <span>📍 2. Alamat Siswa</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Alamat Siswa</label>
                <textarea id="swal-alamat" class="swal2-textarea !m-0 !w-full !text-base !p-3.5 !rounded-xl !h-[80px] resize-none" placeholder="Alamat jalan lengkap...">${existingData?.["Alamat Siswa"] || ''}</textarea>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Desa</label>
                <input id="swal-desa" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Desa"] || ''}" placeholder="Nama Desa / Kelurahan">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Kecamatan</label>
                <input id="swal-kecamatan" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Kecamatan"] || ''}" placeholder="Nama Kecamatan">
              </div>
            </div>
          </div>

          <!-- 3. Data Orang Tua / Wali -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>👨‍👩‍👦 3. Data Orang Tua / Wali</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Nama Ayah</label>
                <input id="swal-ayah" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Nama Ayah"] || ''}" placeholder="Nama Lengkap Ayah">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pekerjaan Ayah</label>
                <input id="swal-pak-ayah" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Pekerjaan Ayah"] || ''}" placeholder="Pekerjaan Ayah">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Nama Ibu</label>
                <input id="swal-ibu" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Nama Ibu"] || ''}" placeholder="Nama Lengkap Ibu">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pekerjaan Ibu</label>
                <input id="swal-pak-ibu" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Pekerjaan Ibu"] || ''}" placeholder="Pekerjaan Ibu">
              </div>
            </div>
          </div>

          <!-- Supplementary Admin Details -->
          <div class="bg-slate-50 p-6 border border-slate-200 rounded-2xl space-y-4">
            ${hasMergedEntryHistory ? `
            <div class="bg-amber-50 text-amber-800 border border-amber-200/50 p-4 rounded-xl flex items-start gap-3 mb-4 text-left">
              <span class="text-lg select-none shrink-0 mt-0.5">🔒</span>
              <div class="space-y-1">
                <h5 class="text-xs font-black uppercase tracking-wider text-amber-900">Riwayat Masuk Dikunci</h5>
                <p class="text-xs text-amber-700 font-medium leading-relaxed">
                  Siswa ini telah naik ke <strong>${existingData?.Kelas}</strong>. Informasi masuk/mutasi awal ("Tanggal Masuk", "Ke Kelas", "Sekolah Sebelumnya") kini terkunci sebagai <strong>data histori riwayat pendidikan</strong> permanen dan tidak dapat diubah lagi.
                </p>
              </div>
            </div>
            ` : ''}
            <details class="group cursor-pointer select-none" ${hasMergedEntryHistory ? 'open' : ''}>
              <summary class="text-sm font-extrabold text-slate-600 uppercase tracking-wide flex items-center justify-between">
                <span>⚙️ 4. Data Akademik & Mutasi Tambahan (Opsional)</span>
                <span class="text-sm transition-transform group-open:rotate-180">▼</span>
              </summary>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 text-left cursor-default">
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                    <span>Tanggal Masuk</span>
                    ${hasMergedEntryHistory ? '<span class="text-amber-600 font-black text-[10px] uppercase tracking-wider">(🔒 Histori)</span>' : ''}
                  </label>
                  <input id="swal-tgl-masuk" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl ${hasMergedEntryHistory ? 'opacity-70 bg-slate-100 cursor-not-allowed select-none' : ''}" value="${existingData?.["Tgl Masuk"] || ''}" ${hasMergedEntryHistory ? 'disabled' : ''}>
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                    <span>Ke Kelas</span>
                    ${hasMergedEntryHistory ? '<span class="text-amber-600 font-black text-[10px] uppercase tracking-wider">(🔒 Histori)</span>' : ''}
                  </label>
                  <select id="swal-ke-kelas" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl ${hasMergedEntryHistory ? 'opacity-70 bg-slate-100 cursor-not-allowed select-none' : ''}" ${hasMergedEntryHistory ? 'disabled' : ''}>
                    ${Array.from(new Set([...classNames, ...(existingData?.["Ke Kelas"] ? [existingData["Ke Kelas"]] : (existingData?.Kelas ? [existingData.Kelas] : []))])).map(k => 
                      `<option value="${k}" ${(existingData?.["Ke Kelas"] || existingData?.Kelas) === k ? 'selected' : ''}>${k}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="space-y-1.5 md:col-span-2">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                    <span>Sekolah Sebelumnya</span>
                    ${hasMergedEntryHistory ? '<span class="text-amber-600 font-black text-[10px] uppercase tracking-wider">(🔒 Histori)</span>' : ''}
                  </label>
                  <input id="swal-sekolah-asal" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl ${hasMergedEntryHistory ? 'opacity-70 bg-slate-100 cursor-not-allowed select-none' : ''}" value="${existingData?.["Sekolah Sebelumnya"] || ''}" placeholder="TK / SD Asal Sebelumnya" ${hasMergedEntryHistory ? 'disabled' : ''}>
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Status</label>
                  <select id="swal-status" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                    <option value="Siswa Aktif" ${existingData?.Status === 'Siswa Aktif' || !existingData?.Status ? 'selected' : ''}>Siswa Aktif</option>
                    <option value="Naik Kelas" ${existingData?.Status === 'Naik Kelas' ? 'selected' : ''}>Naik Kelas</option>
                    <option value="Tidak Naik Kelas" ${existingData?.Status === 'Tidak Naik Kelas' ? 'selected' : ''}>Tidak Naik Kelas</option>
                    ${existingData?.Kelas === 'Kelas 6' ? `<option value="Lulus" ${existingData?.Status === 'Lulus' ? 'selected' : ''}>Lulus</option>` : ''}
                    <option value="Tidak Lulus" ${existingData?.Status === 'Tidak Lulus' ? 'selected' : ''}>Tidak Lulus</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Keterangan / Tanggal Status</label>
                  <div class="grid grid-cols-2 gap-3.5">
                    <input id="swal-tgl-status" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tgl Status"] || ''}">
                    <input id="swal-ket-status" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Keterangan Status"] || ''}" placeholder="Keterangan...">
                  </div>
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tanggal Keluar</label>
                  <input id="swal-tgl-keluar" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tgl Keluar"] || ''}">
                </div>
                <div class="space-y-1.5">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Dari Kelas</label>
                  <select id="swal-dari-kelas" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                    <option value="">-- Pilih Kelas --</option>
                    ${classNames.map(k => 
                      `<option value="${k}" ${existingData?.["Dari Kelas"] === k ? 'selected' : ''}>${k}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="space-y-1.5 md:col-span-2">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Sekolah Tujuan</label>
                  <input id="swal-sekolah-tujuan" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Sekolah Tujuan"] || ''}" placeholder="Nama Sekolah Tujuan">
                </div>
              </div>
            </details>
          </div>

        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: isEdit ? 'Simpan' : 'Daftarkan',
      confirmButtonColor: '#4f46e5',
      preConfirm: async () => {
        const fileInput = document.getElementById('swal-file') as HTMLInputElement;
        let photoUrl = existingData?.["Photo URL"] || "";
        
        if (fileInput.files && fileInput.files[0]) {
          const file = fileInput.files[0];
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve) => {
            reader.onload = (e) => resolve(e.target?.result as string);
            reader.readAsDataURL(file);
          });
          const base64 = await base64Promise;
          const uploadRes = await apiService.uploadPhoto(base64, file.name);
          if (uploadRes.success) {
            photoUrl = uploadRes.url || "";
          }
        }

        return {
          "Kelas": (document.getElementById('swal-kelas') as HTMLSelectElement).value,
          "No Induk": (document.getElementById('swal-noinduk') as HTMLInputElement).value,
          "NISN": (document.getElementById('swal-nisn') as HTMLInputElement).value,
          "Nama Lengkap": (document.getElementById('swal-nama') as HTMLInputElement).value,
          "L/P": (document.getElementById('swal-lp') as HTMLSelectElement).value,
          "Tempat Lahir": (document.getElementById('swal-tempat') as HTMLInputElement).value,
          "Tanggal Lahir": (document.getElementById('swal-tgl-lahir') as HTMLInputElement).value,
          "Alamat Siswa": (document.getElementById('swal-alamat') as HTMLTextAreaElement).value,
          "Desa": (document.getElementById('swal-desa') as HTMLInputElement).value,
          "Kecamatan": (document.getElementById('swal-kecamatan') as HTMLInputElement).value,
          "Agama": (document.getElementById('swal-agama') as HTMLInputElement).value,
          "Nama Ayah": (document.getElementById('swal-ayah') as HTMLInputElement).value,
          "Pekerjaan Ayah": (document.getElementById('swal-pak-ayah') as HTMLInputElement).value,
          "Nama Ibu": (document.getElementById('swal-ibu') as HTMLInputElement).value,
          "Pekerjaan Ibu": (document.getElementById('swal-pak-ibu') as HTMLInputElement).value,
          "Tgl Masuk": (document.getElementById('swal-tgl-masuk') as HTMLInputElement).value,
          "Sekolah Sebelumnya": (document.getElementById('swal-sekolah-asal') as HTMLInputElement).value,
          "Ke Kelas": (document.getElementById('swal-ke-kelas') as HTMLSelectElement).value,
          "Tgl Keluar": (document.getElementById('swal-tgl-keluar') as HTMLInputElement).value,
          "Dari Kelas": (document.getElementById('swal-dari-kelas') as HTMLInputElement).value,
          "Sekolah Tujuan": (document.getElementById('swal-sekolah-tujuan') as HTMLInputElement).value,
          "Tgl Status": (document.getElementById('swal-tgl-status') as HTMLInputElement).value,
          "Keterangan Status": (document.getElementById('swal-ket-status') as HTMLInputElement).value,
          "Photo URL": photoUrl,
          "Status": (document.getElementById('swal-tgl-keluar') as HTMLInputElement).value 
            ? "Siswa Keluar" 
            : (document.getElementById('swal-status') as HTMLSelectElement).value,
          "Tahun Ajaran Keluar": (document.getElementById('swal-tgl-keluar') as HTMLInputElement).value 
            ? (existingData?.["Tahun Ajaran Keluar"] || tahunAjaran)
            : ""
        };
      }
    });

    if (formValues) {
      setLoading(true);
      try {
        const res = await apiService.saveData(EntityType.SISWA, formValues, existingData?.ID);
        if (res.success) {
          Swal.fire({
            title: 'Berhasil',
            text: isEdit ? 'Profil diperbarui' : 'Siswa terdaftar',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          });
          loadData();
          if (onSaved) {
            const updatedItem = { ...existingData, ...formValues, ID: existingData?.ID };
            onSaved(updatedItem);
          }
        }
      } catch (err) {
        Swal.fire('Gagal', 'Terjadi kesalahan sistem', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const normalizeDateToYYYYMMDD = (val: any) => {
    if (val === undefined || val === null) return "";
    
    // If it's already a JS Date object
    if (val instanceof Date) {
      const y = val.getFullYear();
      const m = String(val.getMonth() + 1).padStart(2, '0');
      const d = String(val.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    const cleanVal = String(val).trim();
    if (!cleanVal) return "";

    // If it's an Excel serial number (e.g., 43210 or "43210")
    const num = Number(cleanVal);
    if (!isNaN(num) && num > 1 && num < 100000) {
      const excelEpoch = new Date(1899, 11, 30);
      const convertedDate = new Date(excelEpoch.getTime() + num * 24 * 60 * 60 * 1000);
      const y = convertedDate.getFullYear();
      const m = String(convertedDate.getMonth() + 1).padStart(2, '0');
      const d = String(convertedDate.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    // Format YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanVal)) {
      return cleanVal;
    }

    // Format DD-MM-YYYY, DD/MM/YYYY, or DD.MM.YYYY (allow single digit day/month)
    const matchDashes = cleanVal.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (matchDashes) {
      const d = matchDashes[1].padStart(2, '0');
      const m = matchDashes[2].padStart(2, '0');
      const y = matchDashes[3];
      return `${y}-${m}-${d}`;
    }

    // Format DD-MM-YY, DD/MM/YY, or DD.MM.YY (allow single digit day/month & 2-digit year)
    const matchTwoDigitYear = cleanVal.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/);
    if (matchTwoDigitYear) {
      const d = matchTwoDigitYear[1].padStart(2, '0');
      const m = matchTwoDigitYear[2].padStart(2, '0');
      const y2 = parseInt(matchTwoDigitYear[3], 10);
      const y = y2 >= 50 ? `19${y2}` : `20${String(y2).padStart(2, '0')}`;
      return `${y}-${m}-${d}`;
    }

    // Try parsing as generic date string
    const d = new Date(cleanVal);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    return "";
  };

  const handleDownloadTemplate = () => {
    const headers = [
      "No Induk",
      "NISN",
      "Nama Lengkap",
      "Jenis Kelamin",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Agama",
      "Kelas",
      "Alamat Siswa",
      "Desa",
      "Kecamatan",
      "Nama Ayah",
      "Pekerjaan Ayah",
      "Nama Ibu",
      "Pekerjaan Ibu"
    ];

    const exampleRow = [
      "10234",
      "0123456789",
      "Zulfikar Ahmad",
      "L",
      "Bandung",
      "2014-08-15",
      "Islam",
      isGuruKelas && teacherClass ? teacherClass : "Kelas 4",
      "Jl. Melati No. 5",
      "Desa Sukamaju",
      "Kecamatan Coblong",
      "Ahmad Fauzi",
      "Wiraswasta",
      "Siti Rahma",
      "Ibu Rumah Tangga"
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Siswa Template");
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_data_siswa.xlsx");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadTemplate = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      if (!arrayBuffer) {
        Swal.fire("Gagal", "File kosong atau tidak terbaca", "error");
        return;
      }

      try {
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) {
          Swal.fire("Gagal", "Sheet tidak ditemukan dalam file Excel", "error");
          return;
        }

        const parsed = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (parsed.length < 2) {
          Swal.fire("Gagal", "Format template salah atau tidak ada data.", "error");
          return;
        }

        const rawHeaders = parsed[0].map((h: any) => String(h || "").trim());
        const rows = parsed.slice(1);
        const cleanedHeaders = rawHeaders.map(h => h.replace(/\s*\(.*?\)/g, "").trim());

        // Validate basic headers: Nama Lengkap is mandatory
        if (!cleanedHeaders.includes("Nama Lengkap")) {
          Swal.fire("Gagal", "Header kolom 'Nama Lengkap' wajib ada.", "error");
          return;
        }

        const duplicates: Array<{ incoming: any; existing: any }> = [];
        const nonDuplicates: any[] = [];

        for (const r of rows) {
          const nameIndex = cleanedHeaders.indexOf("Nama Lengkap");
          const nameVal = nameIndex >= 0 ? String(r[nameIndex] || "").trim() : "";
          if (r.length === 0 || !nameVal) continue;

          const record: any = {};
          cleanedHeaders.forEach((header, index) => {
            const rawVal = r[index];
            record[header] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
          });

          // Clean/Resolve Class name using available class settings robustly
          let uploadedClass = (record["Kelas"] || "").trim();
          if (uploadedClass) {
            const normUploaded = normalizeClassName(uploadedClass);
            const matchedClass = classNames.find(c => {
              const rawC = c.trim().toLowerCase();
              const normC = normalizeClassName(c);
              return rawC === uploadedClass.toLowerCase() ||
                     normC === normUploaded ||
                     normC.replace("kelas", "") === normUploaded.replace("kelas", "");
            });
            if (matchedClass) {
              uploadedClass = matchedClass;
            }
          }

          // Create standard DB student record structure mapping from template fields
          const studentData: any = {
            "Nama Lengkap": record["Nama Lengkap"] || "",
            "NISN": record["NISN"] || "",
            "No Induk": record["No Induk"] || record["NIS"] || "",
            "Tempat Lahir": record["Tempat Lahir"] || "",
            "Tanggal Lahir": record["Tanggal Lahir"] ? normalizeDateToYYYYMMDD(record["Tanggal Lahir"]) : "",
            "Agama": record["Agama"] || "",
            "Kelas": uploadedClass || (isGuruKelas && teacherClass ? teacherClass : "Kelas 1"),
            "Alamat Siswa": record["Alamat Siswa"] || "",
            "Desa": record["Desa"] || "",
            "Kecamatan": record["Kecamatan"] || "",
            "Nama Ayah": record["Nama Ayah"] || "",
            "Pekerjaan Ayah": record["Pekerjaan Ayah"] || "",
            "Nama Ibu": record["Nama Ibu"] || "",
            "Pekerjaan Ibu": record["Pekerjaan Ibu"] || "",
            "Photo URL": record["Photo URL"] || "",
            "Status": record["Status"] || "Siswa Aktif"
          };

          // Setup Gender L / P
          let lp = (record["Jenis Kelamin"] || record["L/P"] || "").trim().toUpperCase();
          if (lp === "LAKI-LAKI" || lp === "LAKI LAKI" || lp === "L" || lp.startsWith("LAK")) {
            studentData["L/P"] = "L";
          } else if (lp === "PEREMPUAN" || lp === "P" || lp.startsWith("PER")) {
            studentData["L/P"] = "P";
          } else {
            studentData["L/P"] = lp || "L";
          }

          // Check if same student already exists in database
          const existing = data.find((s: any) => {
            const incomingNis = String(studentData["No Induk"] || "").trim();
            const existingNis = String(s["No Induk"] || "").trim();
            const incomingNisn = String(studentData["NISN"] || "").trim();
            const existingNisn = String(s["NISN"] || "").trim();

            const isNisEqual = incomingNis && existingNis && incomingNis === existingNis;
            const isNisnEqual = incomingNisn && existingNisn && incomingNisn === existingNisn;

            return isNisEqual || isNisnEqual;
          });

          if (existing) {
            duplicates.push({ incoming: studentData, existing });
          } else {
            nonDuplicates.push(studentData);
          }
        }

        let importMode: "overwrite" | "skip" | "cancel" = "overwrite";

        if (duplicates.length > 0) {
          const result = await Swal.fire({
            title: "Pemberitahuan Duplikasi Data",
            html: `
              <div class="text-left space-y-3 font-sans text-sm text-slate-600 leading-relaxed">
                <p>Proses unggah mendeteksi ada data siswa yang sudah terdaftar di sistem:</p>
                <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-805 text-xs font-semibold">
                  <span>⚠️</span>
                  <span>Ditemukan sebanyak <strong>${duplicates.length} data siswa duplikat</strong> (berdasarkan No Induk / NISN).</span>
                </div>
                <p class="font-bold text-xs uppercase tracking-wider text-slate-400 pt-2">Pilih tindakan impor:</p>
                <ul class="list-disc pl-5 text-xs space-y-1 text-slate-500">
                  <li><strong>Gunakan Data Terbaru</strong>: Memperbarui data siswa lama dengan informasi terbaru dari berkas Excel.</li>
                  <li><strong>Abaikan Data yang Sama</strong>: Hanya memasukkan data siswa baru dan membiarkan data siswa lama tetap sama.</li>
                </ul>
              </div>
            `,
            icon: "warning",
            showCancelButton: true,
            showDenyButton: true,
            confirmButtonColor: "#3cc4c4", 
            denyButtonColor: "#64748b", 
            cancelButtonColor: "#ef4444", 
            confirmButtonText: "Gunakan Data Terbaru",
            denyButtonText: "Abaikan Data yang Sama",
            cancelButtonText: "Batal Impor",
            customClass: {
              popup: "rounded-3xl",
              confirmButton: "rounded-xl font-bold text-xs px-4 py-2",
              denyButton: "rounded-xl font-bold text-xs px-4 py-2",
              cancelButton: "rounded-xl font-bold text-xs px-4 py-2"
            }
          });

          if (result.isConfirmed) {
            importMode = "overwrite";
          } else if (result.isDenied) {
            importMode = "skip";
          } else {
            // Cancel
            return;
          }
        }

        Swal.fire({
          title: 'Mengimpor Data Siswa',
          text: 'Sedang memproses dan mengunggah data...',
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });

        let successCount = 0;

        // Process non-duplicates first
        for (const studentData of nonDuplicates) {
          try {
            const res = await apiService.saveData(EntityType.SISWA, studentData);
            if (res.success) {
              successCount++;
            }
          } catch (err) {
            console.error("Error saving new student row", studentData, err);
          }
        }

        // Process duplicates based on selected option
        if (importMode === "overwrite") {
          for (const item of duplicates) {
            try {
              const res = await apiService.saveData(EntityType.SISWA, item.incoming, item.existing.ID || item.existing.id);
              if (res.success) {
                successCount++;
              }
            } catch (err) {
              console.error("Error overwriting existing student row", item.incoming, err);
            }
          }
        }

        const totalProcessedMsg = importMode === "overwrite" 
          ? `Berhasil mengimpor ${successCount} data (termasuk memperbarui ${duplicates.length} data duplikat).`
          : `Berhasil mengimpor ${successCount} data baru (mengabaikan ${duplicates.length} data duplikat).`;

        Swal.fire({
          title: 'Impor Berhasil',
          text: totalProcessedMsg,
          icon: 'success',
          confirmButtonColor: '#4f46e5',
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });

        loadData();
      } catch (parserError) {
        console.error(parserError);
        Swal.fire("Gagal", "Format file Excel tidak valid.", "error");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const columns = [
    { 
      key: "Photo URL", 
      label: "Photo",
      render: (val: string) => (
        <img 
          src={val || "https://api.dicebear.com/7.x/initials/svg?seed=Siswa"} 
          className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm mx-auto animate-fade-in" 
          alt="Avatar"
        />
      )
    },
    { 
      key: "No Induk", 
      label: "No Induk" 
    },
    { 
      key: "NISN", 
      label: "NISN" 
    },
    { 
      key: "Nama Lengkap", 
      label: "Nama Lengkap",
      render: (val: string, row: any) => (
        <div className="flex flex-col">
          <span className="font-extrabold text-slate-905">{val || "-"}</span>
          {row.PendingLulus && (
            <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-150 w-fit">
              ⚠️ Pengajuan Kelulusan ({row.PendingLulus.statusProposed || "Lulus"})
            </span>
          )}
        </div>
      )
    },
    { 
      key: "L/P", 
      label: "Jenis Kelamin",
      render: (val: string) => val === "L" ? "L" : val === "P" ? "P" : val || "-"
    },
    { 
      key: "Tempat Lahir", 
      label: "Tempat Lahir" 
    },
    { 
      key: "Tanggal Lahir", 
      label: "Tanggal Lahir",
      render: (val: string) => val ? formatDate(val) : "-"
    },
    { 
      key: "Agama", 
      label: "Agama" 
    },
    { 
      key: "Kelas", 
      label: "Kelas" 
    },
    {
      key: "Status",
      label: "Status",
      render: (val: string, row: any) => {
        if (row["Tgl Keluar"]) {
          return (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wide bg-rose-50 text-rose-700 border border-rose-150">
              Siswa Tidak Aktif
            </span>
          );
        }
        const sVal = val || "Siswa Aktif";
        const isAktif = sVal === "Siswa Aktif";
        return (
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-black uppercase tracking-wide ${
            isAktif 
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' 
              : 'bg-amber-50 text-amber-700 border border-amber-150'
          }`}>
            {sVal}
          </span>
        );
      }
    },
    { 
      key: "Alamat Siswa", 
      label: "Alamat Siswa" 
    }
  ];

  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const submenuType = searchParams.get("type"); // "aktif" | "masuk" | "keluar"

  // User authorization variables are defined at the top of the component

  const sortedData = [...data];
  if (sortBy === "abjad") {
    if (sortAbjadPerKelas) {
      sortedData.sort((a, b) => {
        const classA = String(a["Kelas"] || a["Kelas_Siswa"] || "").trim();
        const classB = String(b["Kelas"] || b["Kelas_Siswa"] || "").trim();
        const classCompare = classA.localeCompare(classB, undefined, { numeric: true, sensitivity: "base" });
        if (classCompare !== 0) return classCompare;

        const nameA = String(a["Nama Lengkap"] || "").trim();
        const nameB = String(b["Nama Lengkap"] || "").trim();
        return nameA.localeCompare(nameB);
      });
    } else {
      sortedData.sort((a, b) => {
        const nameA = String(a["Nama Lengkap"] || "").trim();
        const nameB = String(b["Nama Lengkap"] || "").trim();
        return nameA.localeCompare(nameB);
      });
    }
  } else {
    // Sorting by NIS / No Induk
    if (sortAbjadPerKelas) {
      sortedData.sort((a, b) => {
        const classA = String(a["Kelas"] || a["Kelas_Siswa"] || "").trim();
        const classB = String(b["Kelas"] || b["Kelas_Siswa"] || "").trim();
        const classCompare = classA.localeCompare(classB, undefined, { numeric: true, sensitivity: "base" });
        if (classCompare !== 0) return classCompare;

        const nisA = String(a["No Induk"] || a["NISN"] || "").trim();
        const nisB = String(b["No Induk"] || b["NISN"] || "").trim();
        return nisA.localeCompare(nisB, undefined, { numeric: true, sensitivity: "base" });
      });
    } else {
      sortedData.sort((a, b) => {
        const nisA = String(a["No Induk"] || a["NISN"] || "").trim();
        const nisB = String(b["No Induk"] || b["NISN"] || "").trim();
        return nisA.localeCompare(nisB, undefined, { numeric: true, sensitivity: "base" });
      });
    }
  }

  let filteredData = sortedData;
  if (isGuruKelas && teacherClass) {
    if (!submenuType || submenuType === "aktif") {
      filteredData = sortedData.filter(s => classesAreEqual(s.Kelas, teacherClass) && !s.PendingTransfer && s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && !s["Tgl Keluar"] && s.Status !== "Siswa Tidak Aktif");
    } else if (submenuType === "masuk") {
      filteredData = sortedData.filter(s => (classesAreEqual(s.Kelas, teacherClass) || classesAreEqual(s["Ke Kelas"], teacherClass)) && s.Status !== "Lulus" && s.Status !== "Tidak Lulus");
    } else if (submenuType === "keluar") {
      filteredData = sortedData.filter(s => (classesAreEqual(s.Kelas, teacherClass) || tClassEquals(s["Dari Kelas"], teacherClass)) && s.Status === "Siswa Keluar");
    } else if (submenuType === "tidak_aktif") {
      filteredData = sortedData.filter(s => s.Status === "Siswa Tidak Aktif" && (classesAreEqual(s.Kelas, teacherClass) || tClassEquals(s["Dari Kelas"], teacherClass)));
    }
  }

  // To check matching classes safely
  function tClassEquals(v1: any, v2: any) {
    return classesAreEqual(v1, v2);
  }

  // For Kepala Sekolah, the main "Data Siswa" page displays only active students as default
  if (isKepsek && !submenuType) {
    filteredData = sortedData.filter(s => s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && !s["Tgl Keluar"] && s.Status !== "Siswa Tidak Aktif");
  }

  if (submenuType) {
    if (submenuType === "aktif") {
      filteredData = filteredData.filter(s => s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && !s["Tgl Keluar"] && s.Status !== "Siswa Tidak Aktif");
    } else if (submenuType === "masuk") {
      filteredData = filteredData.filter(s => {
        const hasTglMasuk = s["Tgl Masuk"] && String(s["Tgl Masuk"]).trim() !== "";
        if (!hasTglMasuk) return false;
        const entryClass = s["Ke Kelas"] || s.Kelas;
        if (isGuruKelas && teacherClass) {
          return classesAreEqual(entryClass, teacherClass) && s.Status !== "Lulus" && s.Status !== "Tidak Lulus";
        }
        return classesAreEqual(s.Kelas, entryClass) && s.Status !== "Lulus" && s.Status !== "Tidak Lulus";
      });
    } else if (submenuType === "keluar") {
      filteredData = filteredData.filter(s => s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "" && s.Status === "Siswa Keluar");
    } else if (submenuType === "tidak_aktif") {
      filteredData = filteredData.filter(s => s.Status === "Siswa Tidak Aktif");
    }
  }

  // Apply column filters when calculating statistics for Kepala Sekolah
  const parentFilteredData = filteredData.filter(s => {
    for (const key of Object.keys(activeFilters)) {
      const val = activeFilters[key];
      if (val) {
        let rowVal = s[key];
        if (key === "L/P" && (rowVal === undefined || rowVal === null)) {
          rowVal = s["L_P"];
        }
        if (key === "Kelas") {
          if (!classesAreEqual(rowVal, val)) {
            return false;
          }
        } else if (String(rowVal || "").trim().toLowerCase() !== val.trim().toLowerCase()) {
          return false;
        }
      }
    }
    return true;
  });

  const countedFilteredData = parentFilteredData.filter(s => {
    if (s["Tgl Keluar"]) {
      const exitTA = s["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(s["Tgl Keluar"], tahunAjaran);
      return exitTA === tahunAjaran;
    }
    return true;
  });

  const studentStats = {
    total: countedFilteredData.length,
    L: countedFilteredData.filter(s => s["L/P"] === 'L' || s.L_P === 'L').length,
    P: countedFilteredData.filter(s => s["L/P"] === 'P' || s.L_P === 'P').length,
  };

  const baseStudentsForStats = data.filter(s => {
    if (isGuruKelas && teacherClass) {
      return classesAreEqual(s.Kelas, teacherClass) && !s.PendingTransfer;
    }
    // Respect selected filters (like Class) for Kepala Sekolah
    for (const key of Object.keys(activeFilters)) {
      const val = activeFilters[key];
      if (val) {
        let rowVal = s[key];
        if (key === "L/P" && (rowVal === undefined || rowVal === null)) {
          rowVal = s["L_P"];
        }
        if (key === "Kelas") {
          if (!classesAreEqual(rowVal, val)) {
            return false;
          }
        } else if (String(rowVal || "").trim().toLowerCase() !== val.trim().toLowerCase()) {
          return false;
        }
      }
    }
    return true;
  });

  const activeSiswa = baseStudentsForStats.filter(s => {
    const hasTglKeluar = s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "";
    return s.Status !== "Lulus" && 
           s.Status !== "Tidak Lulus" && 
           s.Status !== "Siswa Tidak Aktif" && 
           s.Status !== "Siswa Keluar" && 
           !hasTglKeluar;
  });

  const masukSiswa = baseStudentsForStats.filter(s => {
    const hasTglMasuk = s["Tgl Masuk"] && String(s["Tgl Masuk"]).trim() !== "";
    return hasTglMasuk && 
           s.Status !== "Lulus" && 
           s.Status !== "Tidak Lulus" && 
           s.Status !== "Siswa Tidak Aktif";
  });

  const keluarSiswa = baseStudentsForStats.filter(s => {
    const hasTglKeluar = s["Tgl Keluar"] && String(s["Tgl Keluar"]).trim() !== "";
    if (!hasTglKeluar) return false;
    if (s.Status !== "Siswa Keluar") return false;
    const exitTA = s["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(s["Tgl Keluar"], tahunAjaran);
    return exitTA === tahunAjaran;
  });

  const tidakAktifSiswa = baseStudentsForStats.filter(s => s.Status === "Siswa Tidak Aktif");

  const getGenderCounts = (list: any[]) => {
    const L = list.filter(s => s["L/P"] === "L" || s.L_P === "L").length;
    const P = list.filter(s => s["L/P"] === "P" || s.L_P === "P").length;
    return { total: list.length, L, P };
  };

  const isSubMenuSimple = submenuType && ["masuk", "keluar", "tidak_aktif"].includes(submenuType);

  let stats;
  if (isSubMenuSimple) {
    let subMenuLabel = "Jumlah Siswa";
    let subMenuColor = "#A855F7"; 
    let subMenuIconBg = "rgba(168, 85, 247, 0.12)";
    let subMenuIcon = <Users className="w-5 h-5 text-[#9333EA]" />;
    let subMenuValueColor = "#9333EA";

    if (submenuType === "masuk") {
      subMenuLabel = "Siswa Masuk";
      subMenuColor = "#10B981"; 
      subMenuIconBg = "rgba(16, 185, 129, 0.12)";
      subMenuIcon = <LogIn className="w-5 h-5 text-[#059669]" />;
      subMenuValueColor = "#059669";
    } else if (submenuType === "keluar") {
      subMenuLabel = "Siswa Keluar";
      subMenuColor = "#EF4444"; 
      subMenuIconBg = "rgba(239, 68, 68, 0.12)";
      subMenuIcon = <LogOut className="w-5 h-5 text-[#DC2626]" />;
      subMenuValueColor = "#DC2626";
    } else if (submenuType === "tidak_aktif") {
      subMenuLabel = "Siswa Tidak Aktif";
      subMenuColor = "#64748B"; 
      subMenuIconBg = "rgba(100, 116, 139, 0.12)";
      subMenuIcon = <UserX className="w-5 h-5 text-[#475569]" />;
      subMenuValueColor = "#475569";
    }

    stats = [
      {
        label: subMenuLabel,
        value: studentStats.total,
        borderColor: subMenuColor,
        iconBgColor: subMenuIconBg,
        icon: subMenuIcon,
        hideBreakdown: true,
        useRawValue: false,
        valueColor: subMenuValueColor
      },
      {
        label: "Siswa Laki-laki",
        value: studentStats.L,
        borderColor: "#5BBEFF",
        iconBgColor: "rgba(91, 190, 255, 0.12)",
        icon: <User className="w-5 h-5 text-[#5BBEFF]" />,
        useRawValue: false
      },
      {
        label: "Siswa Perempuan",
        value: studentStats.P,
        borderColor: "#FE789E",
        iconBgColor: "rgba(254, 120, 158, 0.12)",
        icon: <User className="w-5 h-5 text-[#FE789E]" />,
        useRawValue: false
      }
    ];
  } else {
    const activeCounts = getGenderCounts(activeSiswa);
    const masukCounts = getGenderCounts(masukSiswa);
    const keluarCounts = getGenderCounts(keluarSiswa);
    const tidakAktifCounts = getGenderCounts(tidakAktifSiswa);

    stats = [
      {
        label: "Jumlah Siswa",
        value: activeCounts.total,
        borderColor: "#A855F7",
        iconBgColor: "rgba(168, 85, 247, 0.12)",
        icon: <Users className="w-5 h-5 text-[#9333EA]" />,
        lakiCount: activeCounts.L,
        perempuanCount: activeCounts.P,
        useRawValue: true,
        valueColor: "#9333EA"
      },
      {
        label: "Siswa Masuk",
        value: masukCounts.total,
        borderColor: "#10B981",
        iconBgColor: "rgba(16, 185, 129, 0.12)",
        icon: <LogIn className="w-5 h-5 text-[#059669]" />,
        lakiCount: masukCounts.L,
        perempuanCount: masukCounts.P,
        useRawValue: true,
        valueColor: "#059669"
      },
      {
        label: "Siswa Keluar",
        value: keluarCounts.total,
        borderColor: "#EF4444",
        iconBgColor: "rgba(239, 68, 68, 0.12)",
        icon: <LogOut className="w-5 h-5 text-[#DC2626]" />,
        lakiCount: keluarCounts.L,
        perempuanCount: keluarCounts.P,
        useRawValue: true,
        valueColor: "#DC2626"
      },
      {
        label: "Siswa Tidak Aktif",
        value: tidakAktifCounts.total,
        borderColor: "#64748B",
        iconBgColor: "rgba(100, 116, 139, 0.12)",
        icon: <UserX className="w-5 h-5 text-[#475569]" />,
        lakiCount: tidakAktifCounts.L,
        perempuanCount: tidakAktifCounts.P,
        useRawValue: true,
        valueColor: "#475569"
      }
    ];

    if (submenuType === "aktif") {
      stats = stats.filter(card => card.label !== "Siswa Tidak Aktif");
    }
  }

  const handleMoveToTidakAktif = async (selectedIds: string[], clearSelection: () => void) => {
    const selectedStudents = data.filter(s => selectedIds.includes(String(s.ID || s.id)));
    if (selectedStudents.length === 0) return;

    const confirmRes = await Swal.fire({
      title: 'Pindahkan ke Siswa Tidak Aktif?',
      text: `Apakah Anda yakin ingin memindahkan ${selectedStudents.length} siswa terpilih ke daftar Siswa Tidak Aktif?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Pindahkan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#E11D48',
      cancelButtonColor: '#64748B',
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirmRes.isConfirmed) {
      setLoading(true);
      try {
        for (const student of selectedStudents) {
          const updated = {
            ...student,
            "Status": "Siswa Tidak Aktif"
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }

        Swal.fire({
          title: 'Berhasil Dipindahkan',
          text: `${selectedStudents.length} siswa berhasil dipindahkan ke Siswa Tidak Aktif.`,
          icon: 'success',
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        clearSelection();
        loadData();
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Ada kesalahan saat memindahkan status siswa', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkAction = async (ids: string[], clearSelection: () => void) => {
    const selectedStudents = data.filter(s => ids.includes(String(s.ID || s.id)));
    if (selectedStudents.length === 0) return;

    const firstStudent = selectedStudents[0];
    const sClass = String(firstStudent.Kelas || "").trim();
    const classLower = sClass.toLowerCase();
    const isKelas6 = classLower.includes("6") || classLower.includes("kelas vi") || classLower.includes("kelas_vi") || /\bvi\b/.test(classLower);

    // Prompt user to choose between Class Promotion / Graduation, Siswa Keluar, or Siswa Masuk
    const { value: selectedAction } = await Swal.fire({
      title: 'Pilih Tindakan Siswa',
      html: `
        <div class="text-left w-full space-y-4">
          <p class="text-xs text-slate-500 mb-4">Pilih tindakan yang ingin dilakukan untuk <strong>${selectedStudents.length}</strong> siswa terpilih:</p>
          
          <div class="space-y-3">
            <label class="flex items-start gap-3 p-3.5 border border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer transition-all">
              <input type="radio" name="bulk-choice" value="academic" checked class="mt-1 text-purple-600 focus:ring-purple-500" />
              <div>
                <span class="font-bold text-sm text-slate-800 block">${isKelas6 ? 'Kelulusan Siswa (Kelas 6)' : 'Kenaikan Kelas'}</span>
                <span class="text-xs text-slate-400 block mt-0.5">Proses kenaikan kelas atau kelulusan siswa secara kolektif.</span>
              </div>
            </label>

            <label class="flex items-start gap-3 p-3.5 border border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer transition-all">
              <input type="radio" name="bulk-choice" value="mutasi_keluar" class="mt-1 text-purple-600 focus:ring-purple-500" />
              <div>
                <span class="font-bold text-sm text-slate-800 block">Siswa Keluar (Mutasi Keluar)</span>
                <span class="text-xs text-slate-400 block mt-0.5">Isi data keluar / mutasi ke sekolah lain bagi siswa terpilih.</span>
              </div>
            </label>

            <label class="flex items-start gap-3 p-3.5 border border-slate-200 rounded-2xl hover:bg-slate-50 cursor-pointer transition-all">
              <input type="radio" name="bulk-choice" value="mutasi_masuk" class="mt-1 text-purple-600 focus:ring-purple-500" />
              <div>
                <span class="font-bold text-sm text-slate-800 block">Siswa Masuk (Mutasi Masuk)</span>
                <span class="text-xs text-slate-400 block mt-0.5">Isi data masuk awal / pindahan masuk dari sekolah lain untuk siswa terpilih.</span>
              </div>
            </label>
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Lanjutkan',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#7E3FD3',
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      },
      preConfirm: () => {
        const radios = document.getElementsByName('bulk-choice') as NodeListOf<HTMLInputElement>;
        let selected = 'academic';
        for (let i = 0; i < radios.length; i++) {
          if (radios[i].checked) {
            selected = radios[i].value;
            break;
          }
        }
        return selected;
      }
    });

    if (!selectedAction) return;

    if (selectedAction === 'academic') {
      if (isKelas6) {
        const { value: formValues } = await Swal.fire({
          title: 'Tindakan Kelulusan Kelas 6',
          html: `
            <div class="text-left w-full space-y-4">
              <p class="text-xs text-slate-500 mb-4">Pilih tindakan kelulusan untuk <strong>${selectedStudents.length}</strong> siswa Kelas 6.</p>
              
              <div class="mb-4">
                <label class="block text-xs font-bold text-slate-700 mb-1">Status Kelulusan</label>
                <select id="swal-lulus-ket" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500">
                  <option value="Lulus">Lulus</option>
                  <option value="Tidak Lulus">Tidak Lulus</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Kelulusan</label>
                <input type="date" id="swal-lulus-tgl" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" value="${new Date().toISOString().split('T')[0]}" />
              </div>
            </div>
          `,
          focusConfirm: false,
          showCancelButton: true,
          confirmButtonText: 'Proses Kelulusan',
          cancelButtonText: 'Batal',
          confirmButtonColor: '#7E3FD3',
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
            cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
          },
          preConfirm: () => {
            const keterangan = (document.getElementById('swal-lulus-ket') as HTMLSelectElement).value;
            const tanggal = (document.getElementById('swal-lulus-tgl') as HTMLInputElement).value;
            
            if (!tanggal) {
              Swal.showValidationMessage('Tanggal harus diisi');
              return false;
            }
            return { keterangan, tanggal };
          }
        });

        if (formValues) {
          setLoading(true);
          try {
            const { keterangan, tanggal } = formValues;
            for (const student of selectedStudents) {
              const updated = {
                ...student,
                PendingLulus: {
                  statusProposed: keterangan,
                  tanggal: tanggal,
                  tahun: new Date(tanggal).getFullYear().toString(),
                  angkatan: student["Angkatan"] || new Date(tanggal).getFullYear().toString(),
                  tahunAjaranKeluar: student["Tahun Ajaran Keluar"] || tahunAjaran,
                  approvedByKepsek: false
                }
              };
              await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
            }

            Swal.fire({
              title: 'Pengajuan Berhasil',
              text: `${selectedStudents.length} siswa berhasil diajukan kelulusannya. Pengajuan harus disetujui Kepala Sekolah terlebih dahulu sebelum dapat diterima oleh Wali Kelas VI di Menu Daftar Lulusan.`,
              icon: 'success',
              customClass: {
                popup: "rounded-3xl",
                confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
              }
            });
            clearSelection();
            loadData();
          } catch (err) {
            console.error(err);
            Swal.fire('Gagal', 'Ada kesalahan saat menyimpan data', 'error');
          } finally {
            setLoading(false);
          }
        }
      } else {
        const romanToNum: Record<string, number> = {
          "I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6,
          "i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6
        };
        const numToRoman: Record<number, string> = {
          1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI"
        };

        const parseGradeAndSuffix = (clsName: string) => {
          const cleanCls = clsName.trim();
          const regex = /^(Kelas\s+)?(VI|IV|V|III|II|I|vi|iv|v|iii|ii|i|[1-6])(.*)$/i;
          const match = cleanCls.match(regex);
          if (match) {
            const prefix = match[1] || "";
            const rawNum = match[2];
            const suffix = match[3] || "";
            let level = 0;
            let isRoman = false;
            if (romanToNum[rawNum]) {
              level = romanToNum[rawNum];
              isRoman = true;
            } else {
              level = parseInt(rawNum, 10);
              isRoman = false;
            }
            return { prefix, level, suffix, isRoman };
          }
          return null;
        };

        let currentNo = parseInt(sClass.replace(/\D/g, ''));
        if (isNaN(currentNo)) {
          if (sClass.toLowerCase().includes("kelas 1") || sClass.toLowerCase().includes("kelas i") || /\bi\b/.test(sClass.toLowerCase())) {
            currentNo = 1;
          } else if (sClass.toLowerCase().includes("kelas 2") || sClass.toLowerCase().includes("kelas ii") || /\bii\b/.test(sClass.toLowerCase())) {
            currentNo = 2;
          } else if (sClass.toLowerCase().includes("kelas 3") || sClass.toLowerCase().includes("kelas iii") || /\biii\b/.test(sClass.toLowerCase())) {
            currentNo = 3;
          } else if (sClass.toLowerCase().includes("kelas 4") || sClass.toLowerCase().includes("kelas iv") || /\biv\b/.test(sClass.toLowerCase())) {
            currentNo = 4;
          } else if (sClass.toLowerCase().includes("kelas 5") || sClass.toLowerCase().includes("kelas v") || /\bv\b/.test(sClass.toLowerCase())) {
            currentNo = 5;
          }
        }
        
        const nextGradeNo = isNaN(currentNo) ? 2 : currentNo + 1;

        // Format recommended next class following the styling of the current class (Roman vs Standard, prefixes, suffixes)
        let predictedNextClass = "";
        const currentParsed = parseGradeAndSuffix(sClass);
        if (currentParsed) {
          const { prefix, level, suffix, isRoman } = currentParsed;
          const nextLevel = level < 6 ? level + 1 : 6;
          predictedNextClass = `${prefix}${isRoman ? (numToRoman[nextLevel] || nextLevel) : nextLevel}${suffix}`;
        } else {
          predictedNextClass = `Kelas ${nextGradeNo}`;
        }

        // Filter active classes in school setup that are exactly one grade level above
        const nextGradeClasses = classNames.filter(c => {
          const parsed = parseGradeAndSuffix(c);
          return parsed !== null && parsed.level === nextGradeNo;
        });

        // Combine into unique choices list with the predicted match at the front
        const uniqueOptions = Array.from(new Set([
          predictedNextClass,
          ...nextGradeClasses
        ])).filter(Boolean);

        const defaultToClass = predictedNextClass || uniqueOptions[0];

        const { value: formValues } = await Swal.fire({
          title: 'Tindakan Kenaikan Kelas',
          html: `
            <div class="text-left w-full space-y-4">
              <p class="text-xs text-slate-500 mb-4">Pilih tindakan kenaikan kelas untuk <strong>${selectedStudents.length}</strong> siswa ${sClass}.</p>
              
              <div class="mb-4">
                <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
                <select id="swal-naik-ket" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500">
                  <option value="Naik Kelas">Naik Kelas</option>
                  <option value="Tidak Naik Kelas">Tidak Naik Kelas</option>
                </select>
              </div>

              <div class="mb-4" id="swal-naik-kelas-container">
                <label class="block text-xs font-bold text-slate-700 mb-1">Ke Kelas</label>
                <select id="swal-naik-ke" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500">
                  ${uniqueOptions.map(c => `<option value="${c}" ${c === defaultToClass ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Tindakan</label>
                <input type="date" id="swal-naik-tgl" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" value="${new Date().toISOString().split('T')[0]}" />
              </div>
            </div>
          `,
          didOpen: () => {
            const selectKet = document.getElementById('swal-naik-ket') as HTMLSelectElement;
            const containerKeKelas = document.getElementById('swal-naik-kelas-container');
            if (selectKet && containerKeKelas) {
              selectKet.addEventListener('change', () => {
                containerKeKelas.style.display = selectKet.value === 'Naik Kelas' ? 'block' : 'none';
              });
            }
          },
          focusConfirm: false,
          showCancelButton: true,
          confirmButtonText: 'Pindahkan Siswa',
          cancelButtonText: 'Batal',
          confirmButtonColor: '#7E3FD3',
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
            cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
          },
          preConfirm: () => {
            const keterangan = (document.getElementById('swal-naik-ket') as HTMLSelectElement).value;
            const keKelas = (document.getElementById('swal-naik-ke') as HTMLSelectElement).value;
            const tanggal = (document.getElementById('swal-naik-tgl') as HTMLInputElement).value;
            
            if (!tanggal) {
              Swal.showValidationMessage('Tanggal harus diisi');
              return false;
            }
            return { keterangan, keKelas, tanggal };
          }
        });

        if (formValues) {
          setLoading(true);
          try {
            const { keterangan, keKelas, tanggal } = formValues;
            for (const student of selectedStudents) {
              if (keterangan === "Naik Kelas") {
                const updated = {
                  ...student,
                  PendingTransfer: {
                    toClass: keKelas,
                    status: "Naik Kelas",
                    date: tanggal,
                    fromClass: sClass,
                    approvedByKepsek: false
                  }
                };
                await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
              } else {
                const updated = {
                  ...student,
                  "Keterangan Status": "Tidak Naik Kelas",
                  PendingTransfer: null
                };
                await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
              }
            }

            Swal.fire({
              title: 'Berhasil Dipindahkan',
              text: `Data siswa berhasil dipindahkan ke proses konfirmasi ${keKelas}. Harap tunggu persetujuan Kepala Sekolah terlebih dahulu sebelum dapat diterima oleh wali kelas tujuan.`,
              icon: 'success',
              timer: 4000,
              showConfirmButton: true,
            });
            clearSelection();
            loadData();
          } catch (err) {
            console.error(err);
            Swal.fire('Gagal', 'Ada kesalahan saat memindahkan data', 'error');
          } finally {
            setLoading(false);
          }
        }
      }
    } else if (selectedAction === 'mutasi_keluar') {
      const { value: keluarValues } = await Swal.fire({
        title: 'Isi Data Siswa Keluar',
        html: `
          <div class="text-left w-full space-y-4">
            <p class="text-xs text-slate-500 mb-4">Mengisi data mutasi keluar bersama untuk <strong>${selectedStudents.length}</strong> siswa terpilih.</p>
            
            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Keluar</label>
              <input type="date" id="swal-bulk-keluar-tgl" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" value="${new Date().toISOString().split('T')[0]}" />
            </div>

            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Dari Kelas</label>
              <select id="swal-bulk-keluar-dari-kelas" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500">
                <option value="">-- Pilih Kelas --</option>
                ${classNames.map(c => `<option value="${c}" ${c === sClass ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>

            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Sekolah Tujuan</label>
              <input type="text" id="swal-bulk-keluar-tujuan" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" placeholder="Contoh: SDN Cibaduyut 2" />
            </div>

            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan / Alasan Keluar</label>
              <input type="text" id="swal-bulk-keluar-ket" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" placeholder="Contoh: Pindah mengikuti domisili orang tua" />
            </div>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan Data Keluar',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#7E3FD3',
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
          cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
        },
        preConfirm: () => {
          const tanggal = (document.getElementById('swal-bulk-keluar-tgl') as HTMLInputElement).value;
          const dariKelas = (document.getElementById('swal-bulk-keluar-dari-kelas') as HTMLSelectElement).value;
          const sekolahTujuan = (document.getElementById('swal-bulk-keluar-tujuan') as HTMLInputElement).value;
          const keterangan = (document.getElementById('swal-bulk-keluar-ket') as HTMLInputElement).value;

          if (!tanggal) {
            Swal.showValidationMessage('Tanggal keluar harus diisi');
            return false;
          }
          return { tanggal, dariKelas, sekolahTujuan, keterangan };
        }
      });

      if (keluarValues) {
        setLoading(true);
        try {
          const { tanggal, dariKelas, sekolahTujuan, keterangan } = keluarValues;
          for (const student of selectedStudents) {
            const updated = {
              ...student,
              "Tgl Keluar": tanggal,
              "Dari Kelas": dariKelas,
              "Sekolah Tujuan": sekolahTujuan,
              "Keterangan Status": keterangan || "Mutasi Keluar",
              "Tgl Status": tanggal,
              "Status": "Siswa Keluar",
              "Tahun Ajaran Keluar": student["Tahun Ajaran Keluar"] || tahunAjaran,
            };
            await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          }

          Swal.fire({
            title: 'Mutasi Berhasil',
            text: `${selectedStudents.length} siswa berhasil dimutasi keluar pada tanggal ${formatDate(tanggal)}.`,
            icon: 'success',
            customClass: {
              popup: "rounded-3xl",
              confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
            }
          });
          clearSelection();
          loadData();
        } catch (err) {
          console.error(err);
          Swal.fire('Gagal', 'Ada kesalahan saat melakukan mutasi keluar', 'error');
        } finally {
          setLoading(false);
        }
      }
    } else if (selectedAction === 'mutasi_masuk') {
      const { value: masukValues } = await Swal.fire({
        title: 'Isi Data Siswa Masuk',
        html: `
          <div class="text-left w-full space-y-4">
            <p class="text-xs text-slate-500 mb-4 font-normal text-slate-500">Mengisi data masuk / mutasi masuk bersama untuk <strong>${selectedStudents.length}</strong> siswa terpilih.</p>
            
            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Tanggal Masuk</label>
              <input type="date" id="swal-bulk-masuk-tgl" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" value="${new Date().toISOString().split('T')[0]}" />
            </div>

            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Ke Kelas</label>
              <select id="swal-bulk-masuk-ke-kelas" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500">
                <option value="">-- Pilih Kelas --</option>
                ${classNames.map(c => `<option value="${c}" ${c === sClass ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>

            <div class="mb-3">
              <label class="block text-xs font-bold text-slate-700 mb-1">Sekolah Sebelumnya / Asal</label>
              <input type="text" id="swal-bulk-masuk-asal" class="w-full text-sm bg-white border border-slate-200 rounded-lg p-2.5 outline-none focus:border-purple-500" placeholder="Contoh: SDN Merdeka 5" />
            </div>
          </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan Data Masuk',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#7E3FD3',
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
          cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
        },
        preConfirm: () => {
          const tanggal = (document.getElementById('swal-bulk-masuk-tgl') as HTMLInputElement).value;
          const keKelas = (document.getElementById('swal-bulk-masuk-ke-kelas') as HTMLSelectElement).value;
          const sekolahAsal = (document.getElementById('swal-bulk-masuk-asal') as HTMLInputElement).value;

          if (!tanggal) {
            Swal.showValidationMessage('Tanggal masuk harus diisi');
            return false;
          }
          return { tanggal, keKelas, sekolahAsal };
        }
      });

      if (masukValues) {
        setLoading(true);
        try {
          const { tanggal, keKelas, sekolahAsal } = masukValues;
          for (const student of selectedStudents) {
            const updated = {
              ...student,
              "Tgl Masuk": tanggal,
              "Ke Kelas": keKelas,
              "Sekolah Sebelumnya": sekolahAsal,
              "Keterangan Status": "Pindahan Masuk",
              "Tgl Status": tanggal,
              "Kelas": keKelas || student.Kelas
            };
            await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          }

          Swal.fire({
            title: 'Mutasi Berhasil',
            text: `${selectedStudents.length} siswa berhasil diset data mutasi masuk pada tanggal ${formatDate(tanggal)}.`,
            icon: 'success',
            customClass: {
              popup: "rounded-3xl",
              confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
            }
          });
          clearSelection();
          loadData();
        } catch (err) {
          console.error(err);
          Swal.fire('Gagal', 'Ada kesalahan saat mengisi data masuk', 'error');
        } finally {
          setLoading(false);
        }
      }
    }
  };

  const handleConfirmTransfers = async () => {
    const pendingTransfers = data.filter(s => s.PendingTransfer && s.PendingTransfer.toClass === teacherClass);
    if (pendingTransfers.length === 0) {
      Swal.fire('Informasi', 'Tidak ada data siswa baru yang perlu dikonfirmasi.', 'info');
      return;
    }

    const studentRows = pendingTransfers.map((s, idx) => {
      const isApproved = s.PendingTransfer && s.PendingTransfer.approvedByKepsek === true;
      const statusKepsek = isApproved
        ? `<span class="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-150 rounded-full text-[10px] uppercase font-black">Disetujui Kepsek</span>`
        : `<span class="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-150 rounded-full text-[10px] uppercase font-black">Menunggu Kepsek</span>`;
      return `
        <tr class="border-b border-slate-100 text-xs">
          <td class="p-2.5 font-semibold text-slate-800 text-left">${idx + 1}. ${s["Nama Lengkap"]}</td>
          <td class="p-2.5 text-slate-600">${s.PendingTransfer.fromClass}</td>
          <td class="p-2.5 text-slate-600">${statusKepsek}</td>
        </tr>
      `;
    }).join('');

    const { isConfirmed, isDenied } = await Swal.fire({
      title: 'Konfirmasi Data Siswa Naik Kelas',
      html: `
        <div class="text-left w-full space-y-4">
          <p class="text-xs text-slate-500 mb-4">Berikut adalah data siswa dari kelas sebelumnya yang naik ke kelas Anda (<strong>${teacherClass}</strong>). Konfirmasi untuk menerima atau menolak data siswa ini. Hanya data siswa yang telah <strong>disetujui Kepala Sekolah</strong> yang akan terproses ke dalam kelas.</p>
          
          <div class="max-h-[250px] overflow-auto border border-slate-150 rounded-xl">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  <th class="p-2.5">Nama Siswa</th>
                  <th class="p-2.5">Asal Kelas</th>
                  <th class="p-2.5">Status Kepsek</th>
                </tr>
              </thead>
              <tbody>
                ${studentRows}
              </tbody>
            </table>
          </div>
        </div>
      `,
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: 'Terima Data Siswa Naik Kelas',
      denyButtonText: 'Tolak Data Siswa',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#7E3FD3',
      denyButtonColor: '#EF4444',
      cancelButtonColor: '#64748B',
      customClass: {
        popup: "rounded-3xl w-[500px]",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5 m-1",
        denyButton: "rounded-xl font-bold text-xs px-4 py-2.5 m-1",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5 m-1"
      }
    });

    if (isConfirmed) {
      const approvedTransfers = pendingTransfers.filter(s => s.PendingTransfer && s.PendingTransfer.approvedByKepsek === true);
      if (approvedTransfers.length === 0) {
        Swal.fire({
          title: "Belum Disetujui Kepala Sekolah",
          text: "Tidak ada siswa yang dapat diterima karena pengajuan kenaikan kelas belum disetujui Kepala Sekolah.",
          icon: "warning",
          confirmButtonColor: "#7E3FD3",
          customClass: { popup: "rounded-3xl" }
        });
        return;
      }

      setLoading(true);
      try {
        for (const student of approvedTransfers) {
          const originalEntryClass = student["Ke Kelas"] || (student["Tgl Masuk"] ? student.Kelas : "");
          const updated = {
            ...student,
            Kelas: teacherClass,
            "Ke Kelas": originalEntryClass,
            Status: "Siswa Aktif",
            "Keterangan Status": "Naik Kelas",
            PendingTransfer: null
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }

        const unapprovedCount = pendingTransfers.length - approvedTransfers.length;
        const msgText = unapprovedCount > 0
          ? `Selamat! Berhasil memasukkan ${approvedTransfers.length} siswa ke ${teacherClass}. Sisa ${unapprovedCount} siswa lainnya belum dimasukkan karena masih menunggu persetujuan Kepala Sekolah.`
          : `Selamat! ${approvedTransfers.length} siswa resmi dimasukkan ke ${teacherClass}.`;

        Swal.fire({
          title: 'Berhasil Diterima',
          text: msgText,
          icon: 'success',
          confirmButtonColor: '#7E3FD3',
          customClass: { popup: "rounded-3xl" }
        });

        loadData();
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Ada kesalahan saat memproses penerimaan siswa', 'error');
      } finally {
        setLoading(false);
      }
    } else if (isDenied) {
      const confirmReject = await Swal.fire({
        title: 'Tolak Data Siswa?',
        text: `Apakah Anda yakin ingin menolak data ${pendingTransfers.length} siswa ini? Data akan dikembalikan ke wali kelas asal.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, Tolak',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#EF4444',
        cancelButtonColor: '#64748B',
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
          cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
        }
      });

      if (confirmReject.isConfirmed) {
        setLoading(true);
        try {
          for (const student of pendingTransfers) {
            const updated = {
              ...student,
              PendingTransfer: null
            };
            await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          }

          Swal.fire({
            title: 'Berhasil Ditolak',
            text: `${pendingTransfers.length} siswa telah ditolak dan dikembalikan ke kelas asal.`,
            icon: 'success',
            timer: 2000,
            showConfirmButton: false,
          });

          loadData();
        } catch (err) {
          console.error(err);
          Swal.fire('Gagal', 'Ada kesalahan saat menolak data siswa', 'error');
        } finally {
          setLoading(false);
        }
      }
    }
  };

  const handleCancelTransferMultiple = async (students: any[]) => {
    if (!students || students.length === 0) return;

    const isSingle = students.length === 1;
    const descText = isSingle
      ? `Apakah Anda yakin ingin membatalkan pemindahan data siswa "${students[0]["Nama Lengkap"]}"? Data siswa akan dikembalikan ke daftar siswa aktif di ${students[0].Kelas || "-"}.`
      : `Apakah Anda yakin ingin membatalkan pemindahan data ${students.length} siswa terpilih? Data siswa akan dikembalikan ke kelas asal masing-masing.`;

    const result = await Swal.fire({
      title: 'Batalkan Pemindahan?',
      text: descText,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Ya, Batalkan',
      cancelButtonText: 'Batal',
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        let successCount = 0;
        for (const student of students) {
          const updated = {
            ...student,
            PendingTransfer: null
          };
          const res = await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          if (res.success) {
            successCount++;
          }
        }
        
        if (successCount > 0) {
          Swal.fire({
            title: 'Berhasil Dibatalkan',
            text: isSingle
              ? `Pemindahan data ${students[0]["Nama Lengkap"]} telah berhasil dibatalkan.`
              : `Pemindahan data ${successCount} siswa telah berhasil dibatalkan.`,
            icon: 'success',
            timer: 2000,
            showConfirmButton: false
          });
          loadData();
        }
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Ada kesalahan saat membatalkan pemindahan', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const renderHeaderLeft = (filters: Record<string, string>) => {
    const selectedClass = filters["Kelas"];

    const findTeacherForClass = (selectedClass: string) => {
      const cleanClass = selectedClass.trim().toLowerCase();
      
      // 1. Try exact match in "Jabatan" (highest priority)
      let match = gurus.find(g => {
        const jabatan = String(g["Jabatan"] || "").trim().toLowerCase();
        return jabatan === cleanClass;
      });
      
      // 2. Try exact match in "Mengajar di"
      if (!match) {
        match = gurus.find(g => {
          const mengajar = String(g["Mengajar di"] || g["Mengajar"] || "").trim().toLowerCase();
          return mengajar === cleanClass;
        });
      }
      
      // 3. Try included match in "Jabatan" or "Mengajar"
      if (!match) {
        match = gurus.find(g => {
          const jabatan = String(g["Jabatan"] || "").trim().toLowerCase();
          const mengajar = String(g["Mengajar di"] || g["Mengajar"] || "").trim().toLowerCase();
          return jabatan.includes(cleanClass) || cleanClass.includes(jabatan) ||
                 mengajar.includes(cleanClass) || cleanClass.includes(mengajar);
        });
      }
      
      return match ? match["Nama Lengkap"] : null;
    };

    const teacherName = selectedClass ? findTeacherForClass(selectedClass) : null;

    return (
      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
        {selectedClass && (
          <div className="flex items-start gap-2.5 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100/80 px-4 py-2.5 rounded-xl animate-in fade-in slide-in-from-left-2 duration-200">
            <div className="p-1.5 bg-purple-100/80 text-purple-600 rounded-lg shrink-0 mt-0.5">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="font-bold text-slate-800 text-sm sm:text-base leading-tight">
                {teacherName || "Belum ditentukan"}
              </span>
              <span className="text-xs text-purple-700 font-medium mt-0.5">
                Wali Kelas {selectedClass}
              </span>
            </div>
          </div>
        )}

        {/* Custom premium sorting dropdown */}
        <div className="flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl transition duration-200 shadow-xs cursor-pointer">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">Urutan</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "abjad" | "nis")}
            className="text-xs font-bold text-slate-700 bg-transparent border-none outline-none focus:ring-0 cursor-pointer p-0 pr-1 hover:text-[#3CC4C4] transition-colors"
          >
            <option value="abjad">Nama Lengkap (Abjad)</option>
            <option value="nis">No Induk / NIS</option>
          </select>
        </div>

        {isKepsek && (
          <button
            type="button"
            onClick={() => setSortAbjadPerKelas(!sortAbjadPerKelas)}
            className={cn(
              "flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border font-bold text-xs transition-all duration-200 shadow-sm cursor-pointer select-none",
              sortAbjadPerKelas 
                ? "bg-[#3cc4c4] border-[#32a2a2] text-white hover:bg-[#32a2a2]" 
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <div className={cn(
              "w-2.5 h-2.5 rounded-full border border-current",
              sortAbjadPerKelas ? "bg-white animate-pulse" : "bg-transparent"
            )} />
            <span>Urutkan Abjad Per Kelas: {sortAbjadPerKelas ? "AKTIF" : "NONAKTIF"}</span>
          </button>
        )}

        {isStrictKepalaSekolah && (
          <button
            type="button"
            onClick={() => setShowKepsekDownloadModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-550 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs transition-all duration-200 shadow-md cursor-pointer select-none active:scale-95"
            id="btn-kepsek-download-excel"
          >
            <Download className="w-3.5 h-3.5 text-white" />
            <span>Unduh Excel (Filter Abjad & NIS)</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {isStrictKepalaSekolah && (!submenuType || submenuType === "aktif") && (() => {
        const pendingPromotions = data.filter(s => s.PendingTransfer && s.PendingTransfer.status === "Naik Kelas" && !s.PendingTransfer.approvedByKepsek);
        if (pendingPromotions.length === 0) return null;

        // Group by fromClass -> toClass
        const groups: Record<string, { fromClass: string; toClass: string; studentCount: number }> = {};
        pendingPromotions.forEach(s => {
          const fromClass = s.PendingTransfer?.fromClass || s.Kelas || "Tidak Diketahui";
          const toClass = s.PendingTransfer?.toClass || "Tidak Diketahui";
          const key = `${fromClass} ➔ ${toClass}`;
          if (!groups[key]) {
            groups[key] = { fromClass, toClass, studentCount: 0 };
          }
          groups[key].studentCount++;
        });

        const handleViewPromotionDetail = (fromClass: string, toClass: string) => {
          const groupStudents = pendingPromotions.filter(s => {
            const fCls = s.PendingTransfer?.fromClass || s.Kelas || "Tidak Diketahui";
            const tCls = s.PendingTransfer?.toClass || "Tidak Diketahui";
            return fCls === fromClass && tCls === toClass;
          }).sort((a, b) => {
            return String(a["Nama Lengkap"] || "").localeCompare(String(b["Nama Lengkap"] || ""));
          });

          const tableRows = groupStudents.map((s, idx) => `
            <tr style="border-bottom: 1px solid #F3F4F6;">
              <td style="padding: 10px 12px; font-family: monospace; color: #6B7280; text-align: center;">${idx + 1}</td>
              <td style="padding: 10px 12px; font-weight: 700; color: #1F2937; text-align: left;">${s["Nama Lengkap"]}</td>
              <td style="padding: 10px 12px; color: #4B5563; text-align: left; font-weight: 650;">${s.PendingTransfer?.fromClass || s.Kelas}</td>
              <td style="padding: 10px 12px; font-weight: 700; color: #4F46E5; text-align: left;">${s.PendingTransfer?.toClass}</td>
            </tr>
          `).join("");

          Swal.fire({
            title: `Detail Siswa Kenaikan Kelas (${fromClass} ➔ ${toClass})`,
            html: `
              <div style="max-height: 400px; overflow-y: auto; text-align: left; font-family: sans-serif; border: 1px solid #E5E7EB; border-radius: 12px;">
                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                  <thead>
                    <tr style="background-color: #F9FAFB; border-bottom: 2px solid #E5E7EB; position: sticky; top: 0; z-index: 10;">
                      <th style="padding: 10px 12px; text-align: center; color: #374151; font-weight: 600; width: 50px; background-color: #F9FAFB;">No</th>
                      <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Nama Lengkap</th>
                      <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Asal Kelas</th>
                      <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Target Kelas</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${tableRows}
                  </tbody>
                </table>
              </div>
            `,
            width: '650px',
            confirmButtonText: 'Tutup',
            confirmButtonColor: '#4F46E5',
            customClass: { popup: "rounded-3xl" }
          });
        };

        const handleApproveGroup = async (fromClass: string, toClass: string, studentCount: number) => {
          const resConfirm = await Swal.fire({
            title: `Setujui Kenaikan Kelas ${fromClass} ➔ ${toClass}?`,
            text: `Apakah Anda yakin ingin menyetujui pengajuan kenaikan kelas untuk ${studentCount} siswa dari ${fromClass} ke ${toClass}?`,
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#10B981",
            cancelButtonText: "Batal",
            confirmButtonText: "Ya, Setujui",
            customClass: { popup: "rounded-3xl" }
          });
          if (resConfirm.isConfirmed) {
            setLoading(true);
            try {
              const groupStudents = pendingPromotions.filter(s => {
                const fCls = s.PendingTransfer?.fromClass || s.Kelas || "Tidak Diketahui";
                const tCls = s.PendingTransfer?.toClass || "Tidak Diketahui";
                return fCls === fromClass && tCls === toClass;
              });

              for (const s of groupStudents) {
                const updated = {
                  ...s,
                  PendingTransfer: {
                    ...s.PendingTransfer,
                    approvedByKepsek: true
                  }
                };
                await apiService.saveData(EntityType.SISWA, updated, s.ID || s.id);
              }
              Swal.fire({
                title: "Berhasil",
                text: `Kenaikan kelas dari ${fromClass} ke ${toClass} telah disetujui Kepala Sekolah.`,
                icon: "success",
                customClass: { popup: "rounded-3xl" }
              });
              loadData();
            } catch (err) {
              console.error(err);
            } finally {
              setLoading(false);
            }
          }
        };

        const handleRejectGroup = async (fromClass: string, toClass: string, studentCount: number) => {
          const resConfirm = await Swal.fire({
            title: `Tolak Kenaikan Kelas ${fromClass} ➔ ${toClass}?`,
            text: `Apakah Anda yakin ingin menolak pengajuan kenaikan kelas untuk ${studentCount} siswa dari ${fromClass} ke ${toClass}?`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#EF4444",
            cancelButtonText: "Batal",
            confirmButtonText: "Ya, Tolak",
            customClass: { popup: "rounded-3xl" }
          });
          if (resConfirm.isConfirmed) {
            setLoading(true);
            try {
              const groupStudents = pendingPromotions.filter(s => {
                const fCls = s.PendingTransfer?.fromClass || s.Kelas || "Tidak Diketahui";
                const tCls = s.PendingTransfer?.toClass || "Tidak Diketahui";
                return fCls === fromClass && tCls === toClass;
              });

              for (const s of groupStudents) {
                const updated = {
                  ...s,
                  PendingTransfer: null
                };
                await apiService.saveData(EntityType.SISWA, updated, s.ID || s.id);
              }
              Swal.fire({
                title: "Tolak Pengajuan Selesai",
                text: `Kenaikan kelas dari ${fromClass} ke ${toClass} telah ditolak.`,
                icon: "success",
                customClass: { popup: "rounded-3xl" }
              });
              loadData();
            } catch (err) {
              console.error(err);
            } finally {
              setLoading(false);
            }
          }
        };

        return (
          <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 shadow-sm animate-in fade-in duration-300 text-left">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500 text-white rounded-2xl shrink-0">
                <UserCheck className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <h4 className="text-sm font-black text-amber-800 uppercase tracking-wide">
                    Persetujuan Kenaikan Kelas Siswa ({pendingPromotions.length})
                  </h4>
                  <p className="text-xs text-amber-700 font-bold mt-1">
                    Ada {pendingPromotions.length} siswa yang diajukan dalam proses pemindahan/kenaikan kelas. Harap berikan persetujuan Kepala Sekolah per kelas di bawah ini:
                  </p>
                </div>

                <div className="space-y-3 mt-4">
                  {Object.entries(groups).map(([label, info]) => (
                    <div key={label} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-amber-200/50 shadow-xs hover:border-amber-300/60 transition-all">
                      <div className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-amber-900 font-extrabold">{info.fromClass}</span>
                            <span className="text-amber-500 font-mono text-xs">➔</span>
                            <span className="text-sm text-indigo-700 font-extrabold">{info.toClass}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-bold">
                            Total Pengajuan: <span className="text-amber-700 font-extrabold">{info.studentCount} Siswa</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                        <button
                          onClick={() => handleViewPromotionDetail(info.fromClass, info.toClass)}
                          className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-amber-200/60 shadow-2xs flex items-center gap-1.5 active:scale-95"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Siswa</span>
                        </button>
                        <button
                          onClick={() => handleApproveGroup(info.fromClass, info.toClass, info.studentCount)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-emerald-500 shadow-sm flex items-center gap-1.5 active:scale-95"
                        >
                          <span>Setujui</span>
                        </button>
                        <button
                          onClick={() => handleRejectGroup(info.fromClass, info.toClass, info.studentCount)}
                          className="px-3.5 py-2 bg-rose-605 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-rose-500 shadow-sm flex items-center gap-1.5 active:scale-95"
                        >
                          <span>Tolak</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {isGuruKelas && (!submenuType || submenuType === "aktif") && (() => {
        const pendingTransfers = data.filter(s => s.PendingTransfer && s.PendingTransfer.toClass === teacherClass);
        if (pendingTransfers.length === 0) return null;
        return (
          <div className="bg-purple-50 text-purple-900 border border-purple-200/60 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-in fade-in duration-200 shadow-sm">
            <div className="flex items-center gap-3 text-left">
              <div className="p-2 bg-purple-100 rounded-xl text-purple-700 shrink-0">
                <UserCheck className="w-5 h-5 text-purple-600 animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Terima Data Siswa Baru Naik Kelas</h4>
                <p className="text-xs text-purple-700 mt-0.5">
                  Ada <strong>{pendingTransfers.length}</strong> siswa baru hasil kenaikan kelas dari kelas sebelumnya yang dikirim ke <strong>{teacherClass}</strong>.
                </p>
              </div>
            </div>
            <button 
              onClick={handleConfirmTransfers}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer self-start sm:self-center"
            >
              Terima Data Siswa Naik Kelas
            </button>
          </div>
        );
      })()}

      {(!submenuType || submenuType === "aktif") && (() => {
        const outgoingTransfers = data.filter(s => {
          if (!s.PendingTransfer) return false;
          if (isGuruKelas) {
            const isSender = s.Kelas === teacherClass || s.PendingTransfer.fromClass === teacherClass;
            const isReceiver = s.PendingTransfer.toClass === teacherClass;
            return isSender && !isReceiver;
          }
          if (isOperator) {
            return true;
          }
          return false;
        });

        if (outgoingTransfers.length === 0) return null;

        return (
          <div className="bg-amber-50 text-amber-900 border border-amber-200/60 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-in fade-in duration-200 shadow-sm w-full">
            <div className="flex items-center gap-3 text-left">
              <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
                <LogOut className="w-5 h-5 text-amber-600 animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Pemindahan Siswa Sedang Berlangsung (Menunggu Konfirmasi)</h4>
                <p className="text-xs text-amber-700 mt-0.5">
                  Ada <strong>{outgoingTransfers.length}</strong> siswa dari {isGuruKelas ? teacherClass : "sekolah"} yang sedang dalam proses pemindahan ke kelas lain.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                Swal.fire({
                  title: 'Daftar Pemindahan Siswa Tertunda',
                  width: '650px',
                  html: `
                    <div class="text-left w-full space-y-4">
                      <p class="text-xs text-slate-500 mb-4">Berikut adalah siswa yang sedang dipindahkan ke kelas lain tetapi belum diterima oleh wali kelas tujuan. Anda dapat memilih beberapa siswa sekaligus untuk membatalkan proses pemindahannya.</p>
                      <div class="max-h-[300px] overflow-auto border border-slate-150 rounded-xl">
                        <table class="w-full text-left border-collapse">
                          <thead>
                            <tr class="bg-slate-50 border-b border-slate-150 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                              <th class="p-2.5 text-center" style="width: 40px;">
                                <input type="checkbox" id="select-all-transfers" class="rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer" style="width: 15px; height: 15px;" />
                              </th>
                              <th class="p-2.5">Nama Siswa</th>
                              <th class="p-2.5">Dari Kelas</th>
                              <th class="p-2.5">Ke Kelas (Tujuan)</th>
                              <th class="p-2.5 text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            ` + outgoingTransfers.map((s) => {
                              const stdId = s.ID || s.id;
                              const currentFromClass = s.PendingTransfer?.fromClass || s.Kelas || "-";
                              const currentToClass = s.PendingTransfer?.toClass || "-";
                              return (
                                '<tr class="border-b border-slate-100 text-xs hover:bg-slate-50 transition-colors">' +
                                  '<td class="p-2.5 text-center">' +
                                    '<input type="checkbox" class="transfer-checkbox rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer" style="width: 14px; height: 14px;" data-id="' + stdId + '" />' +
                                  '</td>' +
                                  '<td class="p-2.5 font-semibold text-slate-800">' + s["Nama Lengkap"] + '</td>' +
                                  '<td class="p-2.5 text-slate-600">' + currentFromClass + '</td>' +
                                  '<td class="p-2.5 text-indigo-700 font-semibold">' + currentToClass + '</td>' +
                                  '<td class="p-2.5 text-center truncate">' +
                                    '<button ' +
                                      'id="btn-cancel-' + stdId + '" ' +
                                      'class="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md text-[11px] font-bold border border-rose-100 cursor-pointer active:scale-95 transition-all"' +
                                    '>' +
                                      'Batalkan' +
                                    '</button>' +
                                  '</td>' +
                                '</tr>'
                              );
                            }).join('') + `
                          </tbody>
                        </table>
                      </div>
                    </div>
                  `,
                  showConfirmButton: true,
                  confirmButtonText: 'Batalkan Terpilih (0)',
                  confirmButtonColor: '#ef4444',
                  showCancelButton: true,
                  cancelButtonText: 'Tutup',
                  cancelButtonColor: '#64748B',
                  customClass: {
                    popup: "rounded-3xl",
                    confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
                    cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
                  },
                  didOpen: () => {
                    const confirmBtn = Swal.getConfirmButton();
                    if (confirmBtn) {
                      confirmBtn.disabled = true;
                      confirmBtn.style.opacity = '0.5';
                    }

                    const childCheckboxes = document.querySelectorAll('.transfer-checkbox');
                    const selectAllCheckbox = document.getElementById('select-all-transfers') as HTMLInputElement;

                    const updateButtonState = () => {
                      const checkedCheckboxes = document.querySelectorAll('.transfer-checkbox:checked');
                      const checkedCount = checkedCheckboxes.length;
                      const confirmBtnElement = Swal.getConfirmButton();
                      
                      if (confirmBtnElement) {
                        if (checkedCount > 0) {
                          confirmBtnElement.disabled = false;
                          confirmBtnElement.style.opacity = '1';
                          confirmBtnElement.innerText = `Batalkan Terpilih (${checkedCount})`;
                        } else {
                          confirmBtnElement.disabled = true;
                          confirmBtnElement.style.opacity = '0.5';
                          confirmBtnElement.innerText = 'Batalkan Terpilih (0)';
                        }
                      }
                    };

                    if (selectAllCheckbox) {
                      selectAllCheckbox.addEventListener('change', () => {
                        const checked = selectAllCheckbox.checked;
                        childCheckboxes.forEach((cb) => {
                          (cb as HTMLInputElement).checked = checked;
                        });
                        updateButtonState();
                      });
                    }

                    childCheckboxes.forEach((cb) => {
                      cb.addEventListener('change', () => {
                        if (selectAllCheckbox) {
                          const allChecked = Array.from(childCheckboxes).every((item) => (item as HTMLInputElement).checked);
                          const someChecked = Array.from(childCheckboxes).some((item) => (item as HTMLInputElement).checked);
                          selectAllCheckbox.checked = allChecked;
                          selectAllCheckbox.indeterminate = someChecked && !allChecked;
                        }
                        updateButtonState();
                      });
                    });

                    outgoingTransfers.forEach(s => {
                      const stdId = s.ID || s.id;
                      const cancelBtn = document.getElementById(`btn-cancel-${stdId}`);
                      if (cancelBtn) {
                        cancelBtn.addEventListener('click', () => {
                          Swal.close();
                          handleCancelTransferMultiple([s]);
                        });
                      }
                    });
                  }
                }).then((result) => {
                  if (result.isConfirmed) {
                    const checkedCheckboxes = document.querySelectorAll('.transfer-checkbox:checked');
                    const checkedIds = Array.from(checkedCheckboxes).map(cb => (cb as HTMLElement).getAttribute('data-id'));
                    const selectedStudentsToCancel = outgoingTransfers.filter(s => {
                      const stdId = s.ID || s.id;
                      return checkedIds.includes(String(stdId));
                    });
                    
                    if (selectedStudentsToCancel.length > 0) {
                      handleCancelTransferMultiple(selectedStudentsToCancel);
                    }
                  }
                });
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer self-start sm:self-center"
            >
              Lihat & Batalkan Pemindahan
            </button>
          </div>
        );
      })()}

      <DataTable 
        title={
          (submenuType === "aktif" || (isKepsek && !submenuType))
            ? `Database Siswa Aktif (TA ${tahunAjaran || "2025/2026"})` 
            : submenuType === "masuk" 
              ? "Database Siswa Masuk" 
              : submenuType === "keluar" 
                ? "Database Siswa Keluar" 
                : submenuType === "tidak_aktif"
                  ? "Database Siswa Tidak Aktif"
                  : "Database Siswa"
        }
        description={
          (submenuType === "aktif" || (isKepsek && !submenuType))
            ? `Daftar siswa yang berstatus aktif di lingkungan sekolah pada tahun ajaran berjalan (${tahunAjaran || "2025/2026"}).`
            : submenuType === "tidak_aktif"
              ? "Daftar siswa mandiri/mutasi yang berstatus tidak aktif atau telah dikeluarkan."
              : "Kelola profil siswa, data mutasi, kenaikan kelas, dan kelulusan."
        }
        columns={columns}
        data={filteredData}
        onAdd={handleAdd}
        onEdit={isGuruKelas ? (submenuType === "masuk" || submenuType === "keluar" ? handleEdit : undefined) : handleEdit}
        onDelete={(id) => handleDelete(id)}
        onDeleteMultiple={isKepsek ? undefined : handleDeleteMultiple}
        onDownloadTemplate={handleDownloadTemplate}
        onUploadTemplate={handleUploadTemplate}
        renderHeaderLeft={renderHeaderLeft}
        renderBulkActions={(selectedIds, clearSelection) => {
          if (isKepsek) return null;
          
          if (submenuType === "keluar") {
            return (
              <button
                onClick={() => handleMoveToTidakAktif(selectedIds, clearSelection)}
                className="flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-200 hover:border-rose-300 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Pindahkan siswa yang keluar ke Siswa Tidak Aktif"
              >
                <UserX className="w-3.5 h-3.5 text-rose-600" />
                <span>Pindahkan ke Siswa Tidak Aktif ({selectedIds.length})</span>
              </button>
            );
          }

          if (submenuType !== "aktif") return null;

          return (
            <button
              onClick={() => handleBulkAction(selectedIds, clearSelection)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-50 border border-purple-200 hover:border-purple-300 rounded-xl text-xs font-bold text-purple-700 hover:bg-purple-100 cursor-pointer shadow-xs transition-all active:scale-95"
              title="Lakukan tindakan untuk siswa terpilih"
            >
              <UserCheck className="w-3.5 h-3.5 text-purple-600" />
              <span>Tindakan Kelas ({selectedIds.length})</span>
            </button>
          );
        }}
        headerBgColor="#3dc4c4"
        headerTextColor="#ffffff"
        hideAdd={!canManage || (isGuruKelas && !!submenuType) || submenuType === "tidak_aktif"}
        hideDownloadTemplate={!canManage || (isGuruKelas && !!submenuType) || submenuType === "tidak_aktif"}
        hideUploadTemplate={!canManage || (isGuruKelas && !!submenuType) || submenuType === "tidak_aktif"}
        hideExport={!canManage || (isGuruKelas && !!submenuType) || submenuType === "tidak_aktif"}
        hideActions={isKepsek || !canManage}
        hideSelection={isKepsek || (submenuType !== "aktif" && submenuType !== "keluar")}
        rowClassName={(row) => {
          if (row && row["Tgl Keluar"]) {
            const exitTA = row["Tahun Ajaran Keluar"] || getTahunAjaranFromDate(row["Tgl Keluar"], tahunAjaran);
            if (exitTA && exitTA !== tahunAjaran) {
              return "bg-[#F3F4F6] text-[#9CA3AF] border-slate-200 group-hover:bg-[#E5E7EB] transition-colors [&_img]:opacity-50";
            }
          }
          return "";
        }}
        filterFields={
          isGuruKelas
            ? [{ key: "L/P", label: "Jenis Kelamin" }]
            : [
                { 
                  key: "Kelas", 
                  label: "Kelas",
                  options: classNames
                },
                { key: "L/P", label: "Jenis Kelamin" }
              ]
        }
        stats={stats}
        onFiltersChange={setActiveFilters}
        renderExtraActions={(row) => (
          <button 
            onClick={() => showStudentDetail(row)}
            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Detail"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
      />

      {/* Modal Unduh Data Siswa untuk Kepala Sekolah */}
      {showKepsekDownloadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-slate-100 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <Download className="w-5 h-5 text-purple-100" />
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider text-purple-50">Filter & Unduh Excel</h3>
                  <p className="text-[10px] text-purple-200 font-bold">Unduh laporan siswa terfilter dan terurut berkualitas</p>
                </div>
              </div>
              <button
                onClick={() => setShowKepsekDownloadModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-xl transition duration-200 cursor-pointer text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-left">
              {/* Field: Urutan Utama */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Urutkan Berdasarkan</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setKepsekSortBy("abjad")}
                    className={cn(
                      "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                      kepsekSortBy === "abjad"
                        ? "bg-purple-50 border-purple-200 text-purple-700 font-extrabold"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    Nama Lengkap (Abjad A-Z)
                  </button>
                  <button
                    type="button"
                    onClick={() => setKepsekSortBy("nis")}
                    className={cn(
                      "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                      kepsekSortBy === "nis"
                        ? "bg-purple-50 border-purple-200 text-purple-700 font-extrabold"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    Nomor Induk / NIS
                  </button>
                </div>
              </div>

              {/* Field: Filter Kelas */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Filter Berdasarkan Kelas</label>
                <select
                  value={kepsekFilterKelas}
                  onChange={(e) => setKepsekFilterKelas(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700 bg-white"
                >
                  {(() => {
                    const activeSiswaCount = data.filter(s => 
                      s.Status !== "Lulus" && 
                      s.Status !== "Tidak Lulus" && 
                      s.Status !== "Siswa Tidak Aktif" && 
                      s.Status !== "Siswa Keluar" &&
                      !s["Tgl Keluar"]
                    ).length;
                    return (
                      <option value="Semua">Semua Kelas ({activeSiswaCount} siswa aktif)</option>
                    );
                  })()}
                  {classNames.map((cls) => {
                    const cnt = data.filter(s => 
                      classesAreEqual(s.Kelas, cls) &&
                      s.Status !== "Lulus" && 
                      s.Status !== "Tidak Lulus" && 
                      s.Status !== "Siswa Tidak Aktif" && 
                      s.Status !== "Siswa Keluar" &&
                      !s["Tgl Keluar"]
                    ).length;
                    return (
                      <option key={cls} value={cls}>
                        {cls} ({cnt} siswa aktif)
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Field: Filter Huruf Abjad Nama */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Filter Abjad Nama (Huruf Awal)</label>
                <select
                  value={kepsekFilterAbjad}
                  onChange={(e) => setKepsekFilterAbjad(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700 bg-white"
                >
                  <option value="Semua">Semua Huruf (A - Z)</option>
                  <option value="a-e">A ke E</option>
                  <option value="f-j">F ke J</option>
                  <option value="k-o">K ke O</option>
                  <option value="p-t">P ke T</option>
                  <option value="u-z">U ke Z</option>
                  {"abcdefghijklmnopqrstuvwxyz".toUpperCase().split("").map(l => (
                    <option key={l} value={l}>Hanya huruf: {l}</option>
                  ))}
                </select>
              </div>

              {/* Field: Filter No Induk / NIS Prefix */}
              <div className="space-y-1.5 flex flex-col">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Filter Awalan NIS / No Induk</label>
                <input
                  type="text"
                  value={kepsekFilterNISPrefix}
                  onChange={(e) => setKepsekFilterNISPrefix(e.target.value)}
                  className="w-full text-xs font-bold px-3 py-2.5 border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700"
                  placeholder="Contoh: 21, 22 (Kosongkan untuk semua NIS)"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="bg-slate-50 px-6 py-4 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowKepsekDownloadModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleKepsekDownloadExcel}
                className="flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-extrabold hover:shadow-md transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Laporan Excel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
