import React, { useEffect, useState } from "react";
import { apiService, EntityType } from "@/src/lib/apiService";
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2, 
  Award, AlertTriangle, Bell, Info, ShieldAlert, Sparkles, Filter, 
  MapPin, CheckCircle, FileText, UserPlus, X, CalendarCheck2, Edit
} from "lucide-react";
import Swal from "sweetalert2";
import { cn, formatDate } from "@/src/lib/utils";

// Monthly Calendar utility functions
const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOffset = (year: number, month: number) => {
  const day = new Date(year, month, 1).getDay();
  // Align to Monday as start index 0 (0: Mon, 1: Tue, ... 6: Sun)
  return (day + 6) % 7;
};

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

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
    { tanggal: 15, hari: "Rabu", agenda: "Masa Pengenalan Lingkungan Sekolah (MPLS) Hari Ke-3" },
    { tanggal: 16, hari: "Kamis", agenda: "Rapat Koordinasi Pembimbing Akademik" }
  ],
  "Agustus": [
    { tanggal: 17, hari: "Senin", agenda: "Hari Kemerdekaan RI ke-81 (Upacara Pengibaran Bendera)" }
  ],
  "September": [
    { tanggal: 5, hari: "Sabtu", agenda: "Hari Olahraga Nasional (Kegiatan Pembiasaan)" },
    { tanggal: 19, hari: "Sabtu", agenda: "Maulid Nabi Muhammad SAW (Kegiatan Kerohanian)" }
  ],
  "Oktober": [
    { tanggal: 2, hari: "Jumat", agenda: "Hari Batik Nasional (Pakaian Bebas Batik)" },
    { tanggal: 28, hari: "Rabu", agenda: "Hari Sumpah Pemuda (Upacara Sekolah)" }
  ],
  "November": [
    { tanggal: 10, hari: "Selasa", agenda: "Hari Pahlawan (Upacara/Kegiatan Literasi)" },
    { tanggal: 25, hari: "Rabu", agenda: "Hari Guru Nasional / HUT PGRI" }
  ],
  "Desember": [
    { tanggal: 11, hari: "Jumat", agenda: "Penilaian Akhir Semester (PAS) Ganjil" },
    { tanggal: 18, hari: "Jumat", agenda: "Pembagian Rapor Semester Ganjil" },
    { tanggal: 21, hari: "Senin", agenda: "Libur Akhir Semester Ganjil" },
    { tanggal: 25, hari: "Jumat", agenda: "Hari Raya Natal" }
  ]
};

const isHolidayDay = (year: number, month: number, day: number) => {
  const monthName = MONTH_NAMES[month];
  const list = HARI_LIBUR_BULANAN[monthName] || [];
  return list.some(h => h.tanggal === day && (
    /libur|tahun baru|hari raya|wafat|isra|masehi|imlek|nyepi|idul fitri|idul adha|natal|kemerdekaan|pancasila|waisak|cuti/i.test(h.agenda)
  ));
};

export default function Agenda() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Calendar states
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDayStr, setSelectedDayStr] = useState<string | null>(null);

  // Filter/Tabs state
  const [activeTab, setActiveTab] = useState<"semua" | "agenda" | "kejadian" | "prestasi">("semua");

  // Modal states for inputs
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"Agenda" | "Kejadian" | "Prestasi">("Agenda");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields representation
  const [judul, setJudul] = useState("");
  const [isi, setIsi] = useState("");
  const [kategori, setKategori] = useState("Sekolah");
  const [prioritas, setPrioritas] = useState("Utama");
  const [datesList, setDatesList] = useState<string[]>([]);
  const [tempDateInput, setTempDateInput] = useState("");
  const [singleDate, setSingleDate] = useState("");
  const [prestasiNama, setPrestasiNama] = useState("");
  const [prestasiJenis, setPrestasiJenis] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiService.getData(EntityType.PENGUMUMAN);
      setData(res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
    setSelectedDayStr(null);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
    setSelectedDayStr(null);
  };

  const handleGoToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    const tStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    setSelectedDayStr(tStr);
  };

  // Helper: check if item date occupies a target YYYY-MM-DD
  const matchesDate = (item: any, dateStr: string) => {
    if (!item.Tanggal) return false;
    const itemDates = String(item.Tanggal).split(",").map(d => d.trim());
    return itemDates.includes(dateStr);
  };

  // Process agenda data items
  const processedData = data.map(item => {
    // If Subtype isn't specified, backward fallback is 'Agenda'
    let subtype = item.Subtype || "Agenda";
    // Check keyword fallbacks if needed
    if (!item.Subtype && (item.Judul || "").toLowerCase().includes("kejadian")) {
      subtype = "Kejadian";
    } else if (!item.Subtype && (item.Judul || "").toLowerCase().includes("prestasi")) {
      subtype = "Prestasi";
    }
    return {
      ...item,
      Subtype: subtype,
      Kategori: item.Kategori || "Sekolah",
      Prioritas: item.Prioritas || "Utama"
    };
  });

  // Filter schedules based on selected Month/Year
  const getMonthlyItems = () => {
    return processedData.filter(item => {
      if (!item.Tanggal) return false;
      const itemDates = String(item.Tanggal).split(",").map(d => d.trim());
      return itemDates.some(dStr => {
        try {
          const parts = dStr.split("-");
          if (parts.length >= 2) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            return y === currentYear && m === currentMonth;
          }
        } catch {
          return false;
        }
        return false;
      });
    });
  };

  // Filter items for displaying in list based on active tab, month view, or selectedDayStr
  const getFilteredItemsForList = () => {
    let list = processedData;

    // Filter by selected day if active
    if (selectedDayStr) {
      list = list.filter(item => matchesDate(item, selectedDayStr));
    } else {
      // Filter by current active month
      list = getMonthlyItems();
    }

    // Filter by tab subtype
    if (activeTab === "agenda") {
      list = list.filter(item => item.Subtype === "Agenda");
    } else if (activeTab === "kejadian") {
      list = list.filter(item => item.Subtype === "Kejadian");
    } else if (activeTab === "prestasi") {
      list = list.filter(item => item.Subtype === "Prestasi");
    }

    // Sort by Date descending (first date matches)
    return list.sort((a, b) => {
      const aFirst = String(a.Tanggal || "").split(",")[0] || "";
      const bFirst = String(b.Tanggal || "").split(",")[0] || "";
      return bFirst.localeCompare(aFirst);
    });
  };

  // Find all critical reminders (Utama priority occurring today or upcoming in the next 7 days)
  const getCriticalReminders = () => {
    const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    
    return processedData.filter(item => {
      if (item.Subtype !== "Agenda") return false;
      if (item.Prioritas !== "Utama") return false;
      
      const itemDates = String(item.Tanggal || "").split(",").map(d => d.trim());
      // Return true if any date is today or inline with high priority
      return itemDates.some(dStr => {
        const itemTime = new Date(dStr).getTime();
        const todayTime = new Date(todayYmd).getTime();
        const diffDays = (itemTime - todayTime) / (1000 * 3600 * 24);
        return diffDays >= -1 && diffDays <= 7; // within next 7 days or yesterday/today
      });
    });
  };

  const reminders = getCriticalReminders();

  // Handle saving new / existing items
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (modalType === "Agenda" && (!judul || !isi || datesList.length === 0)) {
      Swal.fire("Lengkapi Data", "Nama agenda, keterangan, dan minimal 1 tanggal harus diisi!", "warning");
      return;
    }
    if (modalType === "Kejadian" && (!isi || !singleDate)) {
      Swal.fire("Lengkapi Data", "Keterangan kejadian dan tanggal harus diisi!", "warning");
      return;
    }
    if (modalType === "Prestasi" && (!prestasiNama || !prestasiJenis || !isi || !singleDate)) {
      Swal.fire("Lengkapi Data", "Nama penerima, jenis prestasi, keterangan, dan tanggal harus diisi!", "warning");
      return;
    }

    try {
      Swal.fire({
        title: "Menyimpan Data...",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      const payload: any = {
        Subtype: modalType,
        Tanggal: modalType === "Agenda" ? datesList.join(", ") : singleDate,
        Isi: isi,
        ID: editingId || undefined,
        id: editingId || undefined
      };

      if (modalType === "Agenda") {
        payload.Judul = judul;
        payload.Kategori = kategori;
        payload.Prioritas = prioritas;
      } else if (modalType === "Kejadian") {
        payload.Judul = "Kejadian / Insiden";
      } else if (modalType === "Prestasi") {
        payload.Judul = prestasiJenis;
        payload.Nama = prestasiNama;
        payload.Jenis = prestasiJenis;
      }

      const res = await apiService.saveData(EntityType.PENGUMUMAN, payload, editingId || undefined);
      
      // Also trigger a dashboard update
      window.dispatchEvent(new CustomEvent("agendaChanged"));

      if (res.success) {
        Swal.fire({
          title: "Berhasil!",
          text: "Agenda agenda berhasil disimpan ke database.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
          customClass: { popup: "rounded-3xl" }
        });
        setIsModalOpen(false);
        resetForm();
        loadData();
      } else {
        Swal.fire("Gagal", "Gagal menyimpan agenda ke Google Sheets.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Terjadi kegagalan koneksi.", "error");
    }
  };

  // Trigger Edit Item
  const handleEditTrigger = (item: any) => {
    resetForm();
    setEditingId(item.id || item.ID);
    setModalType(item.Subtype || "Agenda");
    
    if (item.Subtype === "Agenda") {
      setJudul(item.Judul || "");
      setIsi(item.Isi || "");
      setKategori(item.Kategori || "Sekolah");
      setPrioritas(item.Prioritas || "Utama");
      setDatesList(String(item.Tanggal || "").split(",").map((d: string) => d.trim()).filter(Boolean));
    } else if (item.Subtype === "Kejadian") {
      setIsi(item.Isi || "");
      setSingleDate(item.Tanggal || "");
    } else if (item.Subtype === "Prestasi") {
      setIsi(item.Isi || "");
      setSingleDate(item.Tanggal || "");
      setPrestasiNama(item.Nama || "");
      setPrestasiJenis(item.Jenis || item.Judul || "");
    }
    
    setIsModalOpen(true);
  };

  // Handle Delete
  const handleDeleteItem = async (id: string) => {
    const confirm = await Swal.fire({
      title: "Hapus Agenda Kegiatan?",
      text: "Data yang dihapus dari agenda sekolah tidak dapat dipulihkan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
      customClass: { popup: "rounded-3xl" }
    });

    if (confirm.isConfirmed) {
      try {
        Swal.fire({
          title: "Menghapus...",
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading()
        });

        await apiService.deleteData(EntityType.PENGUMUMAN, id);
        window.dispatchEvent(new CustomEvent("agendaChanged"));
        
        Swal.fire({
          title: "Terhapus",
          text: "Item berhasil dihapus.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
          customClass: { popup: "rounded-3xl" }
        });
        loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal menghubungi database.", "error");
      }
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setJudul("");
    setIsi("");
    setKategori("Sekolah");
    setPrioritas("Utama");
    setDatesList([]);
    setTempDateInput("");
    setSingleDate("");
    setPrestasiNama("");
    setPrestasiJenis("");
  };

  const handleOpenAddModal = (type: "Agenda" | "Kejadian" | "Prestasi") => {
    resetForm();
    setModalType(type);
    
    // Auto populate date if user has a day selected
    if (selectedDayStr) {
      if (type === "Agenda") {
        setDatesList([selectedDayStr]);
      } else {
        setSingleDate(selectedDayStr);
      }
    } else {
      const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      if (type === "Agenda") {
        setDatesList([todayYmd]);
      } else {
        setSingleDate(todayYmd);
      }
    }
    
    setIsModalOpen(true);
  };

  // Add a date to dynamic list for Agenda
  const handleAddDateTag = () => {
    if (!tempDateInput) return;
    if (datesList.includes(tempDateInput)) {
      setTempDateInput("");
      return;
    }
    setDatesList(prev => [...prev, tempDateInput].sort());
    setTempDateInput("");
  };

  const handleRemoveDateTag = (dateToRemove: string) => {
    setDatesList(prev => prev.filter(d => d !== dateToRemove));
  };

  // Calendar render math helper
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOffset = getFirstDayOffset(currentYear, currentMonth);
  const totalGridCells = Math.ceil((daysInMonth + firstDayOffset) / 7) * 7;

  return (
    <div className="space-y-6">
      {/* Reminder Notification Box if any high focus items exist */}
      {reminders.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-4 md:p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse duration-1000 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-amber-500 text-white rounded-xl shrink-0">
              <Bell className="w-5 h-5 text-white animate-bounce" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-800">
                Pemberitahuan Dan Pengingat Agenda Utama ({reminders.length})
              </h4>
              <p className="text-xs font-bold text-amber-600 mt-1">
                Terdapat kegiatan mendesak dalam waktu dekat yang perlu dipersiapkan:
              </p>
              <div className="mt-2 space-y-1">
                {reminders.slice(0, 3).map((rem, rIdx) => (
                  <div key={rIdx} className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5 bg-white/60 px-2 py-1 rounded-lg border border-amber-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block"></span>
                    <span>{rem.Judul}</span> — 
                    <span className="text-amber-700">Tanggal: {String(rem.Tanggal).split(", ").slice(0,2).join(", ")}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button 
            onClick={() => {
              // Select the first reminder day to view
              const remDate = String(reminders[0].Tanggal).split(",")[0].trim();
              setSelectedDayStr(remDate);
              const d = new Date(remDate);
              setCurrentYear(d.getFullYear());
              setCurrentMonth(d.getMonth());
            }}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap align-middle self-start md:self-center"
          >
            Tampilkan Agenda Utama
          </button>
        </div>
      )}      <div className="space-y-6">
        {/* Grid container: Calendar on the left (smaller in size on desktop), Add New actions on the right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column: Monthly Calendar (occupies 9 columns, smaller than before) */}
        <div className="lg:col-span-9 bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2.5 text-left w-full sm:w-auto">
                <div className="p-2.5 bg-purple-50 text-[#7E3FD3] rounded-2xl">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm uppercase text-slate-900 tracking-wider">
                    Kalender Perbulan
                  </h3>
                  <p className="text-[10px] text-slate-400 font-extrabold mt-0.5">
                    Navigasi Jadwal & Kejadian Sekolah
                  </p>
                </div>
              </div>

              {/* Calendar Controls */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button 
                  onClick={handlePrevMonth}
                  className="p-2 hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl transition-all cursor-pointer text-slate-600 active:scale-95"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-black min-w-[120px] text-center text-slate-800 bg-slate-50 border border-slate-100 px-3 py-2 rounded-xl">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </span>
                <button 
                  onClick={handleNextMonth}
                  className="p-2 hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl transition-all cursor-pointer text-slate-600 active:scale-95"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button 
                  onClick={handleGoToToday}
                  className="px-3 py-2 bg-purple-50 border border-purple-200 text-[#7E3FD3] font-extrabold text-xs rounded-xl hover:bg-purple-100 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  Hari Ini
                </button>
              </div>
            </div>

            {/* Calendar Grid rendering */}
            <div className="mt-4">
              {/* Headers Day Name */}
              <div className="grid grid-cols-7 gap-1.5 text-center mb-3 bg-[#3dc4c4] p-1.5 rounded-2xl">
                {DAY_NAMES.map((name, idx) => (
                  <div 
                    key={idx} 
                    className="text-xs sm:text-xs font-black uppercase tracking-wider py-1.5 text-white"
                  >
                    {name}
                  </div>
                ))}
              </div>

              {/* Month Day Cells */}
              <div className="grid grid-cols-7 gap-1.5 aspect-square sm:aspect-auto">
                {Array.from({ length: totalGridCells }).map((_, idx) => {
                  const dayNumber = idx - firstDayOffset + 1;
                  const isCurrentMonthDay = dayNumber > 0 && dayNumber <= daysInMonth;
                  
                  if (!isCurrentMonthDay) {
                    return (
                      <div 
                        key={idx} 
                        className="aspect-square bg-slate-50/40 border border-dashed border-slate-100 rounded-xl"
                      />
                    );
                  }

                  const checkYmd = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
                  const isSelected = selectedDayStr === checkYmd;
                  const isTodayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}` === checkYmd;

                  // Sunday or Holiday identification
                  const isSunday = new Date(currentYear, currentMonth, dayNumber).getDay() === 0;
                  const isHoliday = isHolidayDay(currentYear, currentMonth, dayNumber);
                  const isRedDate = isSunday || isHoliday;

                  // Grab items falling on this date
                  const dayItems = processedData.filter(item => matchesDate(item, checkYmd));
                  const agendas = dayItems.filter(item => item.Subtype === "Agenda");
                  const kejadian = dayItems.filter(item => item.Subtype === "Kejadian");
                  const prestasi = dayItems.filter(item => item.Subtype === "Prestasi");

                  let cellBgClass = "bg-white border-slate-100 text-slate-700 hover:bg-slate-50/80";
                  if (isSelected) {
                    cellBgClass = isRedDate
                      ? "bg-[#ff6385] border-[#ff6385] text-white ring-2 ring-[#ff6385]/20 shadow-md shadow-rose-500/10"
                      : "bg-purple-600 border-purple-700 text-white ring-2 ring-purple-100";
                  } else if (isTodayStr) {
                    cellBgClass = isRedDate
                      ? "bg-[#F8D7DA] border-[#ff6385]/55 text-rose-800"
                      : "bg-purple-50/50 border-purple-200 text-purple-700 hover:bg-purple-100/50";
                  } else if (isRedDate) {
                    cellBgClass = "bg-[#F8D7DA] border-rose-200/60 text-[#a23b49] hover:bg-[#F3BEC2]";
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedDayStr(isSelected ? null : checkYmd)}
                      className={cn(
                        "aspect-square p-1.5 flex flex-col justify-between text-left border rounded-xl transition-all cursor-pointer group hover:shadow-sm focus:outline-none relative",
                        cellBgClass
                      )}
                    >
                      <span className={cn(
                        "text-xs font-extrabold",
                        isTodayStr && !isSelected && "text-purple-700 underline underline-offset-4 ring-1 ring-purple-200 text-center inline-block min-w-5 px-1 py-0.5 rounded-md bg-purple-100/60",
                        isRedDate && !isSelected && !isTodayStr && "text-[#ff6385]"
                      )}>
                        {dayNumber}
                      </span>

                      {/* Small color dots representing events */}
                      {dayItems.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-0.5 max-h-5 overflow-hidden">
                          {agendas.map((agActive, iidx) => {
                            let dotColor = "bg-blue-400";
                            if (agActive.Kategori === "Kelas") dotColor = "bg-emerald-400";
                            if (agActive.Kategori === "Pribadi") dotColor = "bg-indigo-400";
                            return (
                              <span 
                                key={`ag-${iidx}`} 
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full shrink-0", 
                                  isSelected ? "bg-white" : dotColor
                                )} 
                                title={`Agenda: ${agActive.Judul}`}
                              />
                            );
                          })}
                          {kejadian.map((kjActive, iidx) => (
                            <span 
                              key={`kj-${iidx}`} 
                              className={cn(
                                "w-1.5 h-1.5 rounded-full shrink-0", 
                                isSelected ? "bg-orange-300" : "bg-amber-500"
                              )} 
                              title={`Kejadian: ${kjActive.Isi}`}
                            />
                          ))}
                          {prestasi.map((prActive, iidx) => (
                            <span 
                              key={`pr-${iidx}`} 
                              className={cn(
                                "w-1.5 h-1.5 rounded-full shrink-0", 
                                isSelected ? "bg-yellow-300" : "bg-yellow-500 animate-pulse"
                              )} 
                              title={`Prestasi: ${prActive.Nama} - ${prActive.Jenis}`}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Tambah Agenda & Data Baru (stacked vertically nicely next to the calendar) */}
        <div className="lg:col-span-3 bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between text-left h-full">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase text-[#3dc4c4] tracking-widest pl-0.5 block">
                Kelola Kalender
              </span>
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide mt-1.5">
                Agenda & Data Baru
              </h4>
              <p className="text-[10px] text-slate-400 font-bold leading-relaxed mt-1.5">
                Kembangkan kegiatan sekolah, pantau insiden/kejadian atau simpan riwayat prestasi siswa secara teratur bersusun ke bawah.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {/* Agenda button */}
              <button
                onClick={() => handleOpenAddModal("Agenda")}
                className="w-full flex items-center gap-3 p-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black rounded-2xl shadow-md shadow-purple-600/10 transition-all hover:shadow-lg active:scale-95 cursor-pointer text-left border border-purple-500/10 group"
              >
                <div className="p-2 bg-white/10 rounded-xl shrink-0 group-hover:bg-white/20 transition-all">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-xs font-black uppercase tracking-wider text-white">Agenda Sekolah</span>
                  <span className="text-[9px] text-purple-100 font-bold truncate">Acara, Ujian & Agenda</span>
                </div>
              </button>

              {/* Kejadian button */}
              <button
                onClick={() => handleOpenAddModal("Kejadian")}
                className="w-full flex items-center gap-3 p-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black rounded-2xl shadow-md shadow-amber-505/10 transition-all hover:shadow-lg active:scale-95 cursor-pointer text-left border border-amber-500/10 group"
              >
                <div className="p-2 bg-white/10 rounded-xl shrink-0 group-hover:bg-white/20 transition-all">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-xs font-black uppercase tracking-wider text-white">Tambah Kejadian</span>
                  <span className="text-[9px] text-amber-50 font-bold truncate">Catatan Insiden & Berita</span>
                </div>
              </button>

              {/* Prestasi button */}
              <button
                onClick={() => handleOpenAddModal("Prestasi")}
                className="w-full flex items-center gap-3 p-3.5 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white font-black rounded-2xl shadow-md shadow-yellow-505/10 transition-all hover:shadow-lg active:scale-95 cursor-pointer text-left border border-yellow-500/10 group"
              >
                <div className="p-2 bg-white/10 rounded-xl shrink-0 group-hover:bg-white/20 transition-all">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-xs font-black uppercase tracking-wider text-white font-black">Input Prestasi</span>
                  <span className="text-[9px] text-yellow-50 font-bold truncate">Piagam Lomba & Penghargaan</span>
                </div>
              </button>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-50 mt-4 hidden lg:block">
            <p className="text-[9px] text-slate-400 leading-normal font-sans font-medium">
              Data akan otomatis disinkronkan ke server secara real-time.
            </p>
          </div>
        </div>

      </div>

        {/* Bottom Card: Dynamic Agenda Lists based on filters (full width) */}
        <div className="w-full bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-5 flex flex-col min-h-[400px]">
          <div className="border-b border-slate-50 pb-4">
            <h3 className="font-extrabold text-sm uppercase text-slate-900 tracking-wider text-left">
              {selectedDayStr ? `Kegiatan Tanggal: ${formatDate(selectedDayStr)}` : "Semua Jadwal & Catatan"}
            </h3>
            {selectedDayStr ? (
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-purple-600 font-extrabold uppercase">
                  Penyaringan Aktif Berdasarkan Tanggal
                </span>
                <button 
                  onClick={() => setSelectedDayStr(null)} 
                  className="text-[10px] font-black text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" /> Bersihkan Filter
                </button>
              </div>
            ) : (
              <p className="text-[10px] text-slate-400 font-extrabold mt-0.5 text-left">
                Menampilkan seluruh agenda di bulan {MONTH_NAMES[currentMonth]} {currentYear}
              </p>
            )}
          </div>

          {/* Subtype Tabs Filter */}
          <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-xl">
            {(["semua", "agenda", "kejadian", "prestasi"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex-1 px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                  activeTab === tab 
                    ? "bg-white text-slate-800 shadow-xs border border-slate-200/50" 
                    : "text-slate-400 hover:text-slate-600"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto space-y-3 max-h-[460px] pr-1">
            {loading ? (
              <div className="py-20 text-center space-y-2">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-400 font-extrabold">Menghubungi Server...</p>
              </div>
            ) : getFilteredItemsForList().length > 0 ? (
              getFilteredItemsForList().map((item, idx) => {
                const isAgenda = item.Subtype === "Agenda";
                const isKejadian = item.Subtype === "Kejadian";
                const isPrestasi = item.Subtype === "Prestasi";

                let headerBg = "bg-purple-50/50 border-purple-100";
                let badgeText = "Agenda";
                let badgeStyle = "bg-purple-100 text-purple-750";

                if (isAgenda) {
                  if (item.Kategori === "Sekolah") {
                    headerBg = "bg-[#DCEBFF] border-blue-200/40 text-blue-900";
                    badgeStyle = "bg-blue-150/80 text-blue-800";
                  } else if (item.Kategori === "Kelas") {
                    headerBg = "bg-[#DFF6DD] border-emerald-250/30 text-emerald-900";
                    badgeStyle = "bg-emerald-150 text-emerald-800";
                  } else if (item.Kategori === "Pribadi") {
                    headerBg = "bg-slate-50 border-slate-200 text-slate-800";
                    badgeStyle = "bg-slate-250 text-slate-700";
                  }
                } else if (isKejadian) {
                  headerBg = "bg-amber-50/50 border-amber-100";
                  badgeText = "Kejadian";
                  badgeStyle = "bg-amber-100 text-amber-800";
                } else if (isPrestasi) {
                  headerBg = "bg-yellow-50/50 border-yellow-100";
                  badgeText = "Prestasi";
                  badgeStyle = "bg-yellow-100 text-yellow-800";
                }

                return (
                  <div 
                    key={idx} 
                    className={cn(
                      "p-4 rounded-2xl border text-left flex flex-col justify-between gap-3 shadow-xs transition-shadow hover:shadow-sm bg-white relative overflow-hidden group",
                      headerBg
                    )}
                  >
                    {/* Top row */}
                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md", badgeStyle)}>
                          {badgeText}
                        </span>
                        
                        {isAgenda && (
                          <>
                            <span className={cn(
                              "text-[9px] font-black uppercase px-2 py-0.5 rounded-md",
                              item.Kategori === "Sekolah" && "bg-[#DCEBFF] text-blue-850 border border-blue-200/60",
                              item.Kategori === "Kelas" && "bg-[#DFF6DD] text-emerald-850 border border-emerald-200/60",
                              item.Kategori === "Pribadi" && "bg-slate-100 text-slate-700 border border-slate-200"
                            )}>
                              {item.Kategori === "Sekolah" ? "Agenda Sekolah" : item.Kategori === "Kelas" ? "Agenda Guru" : item.Kategori}
                            </span>
                            <span className={cn(
                              "text-[9px] font-black uppercase px-2 py-0.5 rounded-md",
                              item.Prioritas === "Utama" && "bg-rose-50 text-rose-700 border border-rose-100",
                              item.Prioritas === "Tenang" && "bg-slate-50 text-slate-700 border border-slate-100",
                              item.Prioritas === "Santai" && "bg-purple-50 text-purple-500 border border-purple-100"
                            )}>
                              {item.Prioritas}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEditTrigger(item)}
                          className="p-1 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-lg cursor-pointer transition-colors"
                          title="Ubah Agenda"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id || item.ID)}
                          className="p-1 hover:bg-rose-50 text-rose-400 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Middle details */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      {isPrestasi && (
                        <div className="flex items-center gap-2 text-slate-800">
                          <Award className="w-4 h-4 text-yellow-600 shrink-0" />
                          <span className="text-xs font-black text-slate-800">{item.Nama}</span>
                        </div>
                      )}

                      <h4 className="text-xs font-black text-slate-900 leading-snug">
                        {isAgenda ? item.Judul : isKejadian ? "Kejadian / Insiden" : item.Jenis || item.Judul}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed break-words whitespace-pre-wrap">
                        {item.Isi}
                      </p>
                    </div>

                    {/* Footer / Dates indicator */}
                    <div className="border-t border-slate-100/55 pt-2 flex flex-wrap gap-1.5 items-center justify-between shrink-0">
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase">
                        Tanggal Terkait
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {String(item.Tanggal || "").split(",").map((tStamp, tsIdx) => (
                          <span 
                            key={tsIdx} 
                            onClick={() => {
                              setSelectedDayStr(tStamp.trim());
                              const d = new Date(tStamp.trim());
                              setCurrentYear(d.getFullYear());
                              setCurrentMonth(d.getMonth());
                            }}
                            className="bg-slate-50 hover:bg-purple-50 text-slate-600 hover:text-purple-700 border border-slate-150 rounded-md px-1.5 py-0.5 text-[9px] font-extrabold uppercase cursor-pointer transition-colors"
                          >
                            {tStamp.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-20 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                <Info className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400">Tidak ada jadwal atau catatan</p>
                <p className="text-[9px] text-slate-300 uppercase tracking-wider font-extrabold mt-1">
                  {selectedDayStr ? "Pada tanggal terpilih" : "Pada bulan aktif"}
                </p>
              </div>
            )}
          </div>
        </div>

      </div>      {/* Main Adding & Modifying Input Overlay Dialog (Modal) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className={cn(
              "px-8 py-5 flex items-center justify-between text-white shrink-0",
              modalType === "Agenda" && "bg-purple-600",
              modalType === "Kejadian" && "bg-amber-500",
              modalType === "Prestasi" && "bg-yellow-500"
            )}>
              <div className="flex items-center gap-3">
                <span className="p-2 bg-white/10 rounded-xl text-white">
                  {modalType === "Agenda" ? <CalendarIcon className="w-5 h-5 text-white" /> : modalType === "Kejadian" ? <AlertTriangle className="w-5 h-5 text-white" /> : <Award className="w-5 h-5 text-white" />}
                </span>
                <h3 className="font-extrabold text-sm sm:text-base uppercase tracking-wider">
                  {editingId ? "Ubah" : "Tambah"} {modalType === "Agenda" ? "Agenda & Kegiatan Sekolah" : modalType === "Kejadian" ? "Kejadian / Insiden" : "Prestasi Baru"}
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-full transition-all text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveItem} className="overflow-y-auto p-8 space-y-6 text-left flex-1">
              
              {/* Conditional rendering based on Modal Type */}
              {modalType === "Agenda" && (
                <>
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                      Nama Agenda / Kegiatan Sekolah
                    </label>
                    <input 
                      type="text"
                      value={judul}
                      onChange={(e) => setJudul(e.target.value)}
                      className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-purple-500 hover:border-slate-300 rounded-xl outline-none transition-all text-slate-700 bg-white"
                      placeholder="Contoh: Rapat Komite Sekolah, Ujian Akhir Semester..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                        Kategori Agenda
                      </label>
                      <select 
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                        className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-purple-500 bg-white rounded-xl outline-none transition-all text-slate-700"
                      >
                        <option value="Sekolah">Agenda Sekolah</option>
                        <option value="Kelas">Agenda Guru</option>
                        <option value="Pribadi">Internal / Pribadi</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                        Skala Prioritas (Warna & Alarm)
                      </label>
                      <select 
                        value={prioritas}
                        onChange={(e) => setPrioritas(e.target.value)}
                        className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-purple-500 bg-white rounded-xl outline-none transition-all text-slate-700"
                      >
                        <option value="Utama">Utama (Merah / Muncul Dashboard)</option>
                        <option value="Tenang">Tenang (Biru)</option>
                        <option value="Santai">Santai (Ungu)</option>
                      </select>
                    </div>
                  </div>

                  {/* Multi-Date Selection block */}
                  <div className="space-y-2.5 p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                    <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                      Pilihan Tanggal (Bisa Pilih Lebih Dari Satu!)
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="date"
                        value={tempDateInput}
                        onChange={(e) => setTempDateInput(e.target.value)}
                        className="flex-1 text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 rounded-xl bg-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddDateTag}
                        className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white font-black text-sm rounded-xl transition-all active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                      >
                        Tambah Tanggal
                      </button>
                    </div>

                    {/* Render picked date badges */}
                    {datesList.length > 0 ? (
                      <div className="flex flex-wrap gap-2 mt-3_5">
                        {datesList.map((dItem, dIdx) => (
                          <span 
                            key={dIdx} 
                            className="bg-purple-100/80 hover:bg-purple-200/80 text-[#7E3FD3] border border-purple-200 rounded-xl pl-3 pr-2 py-2 text-xs font-black uppercase flex items-center gap-2 transition-all"
                          >
                            <span>{dItem}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveDateTag(dItem)}
                              className="text-purple-600 hover:text-red-500 p-0.5 rounded cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 font-bold italic mt-1.5">
                        * Belum ada tanggal terpilih. Wajib pilih minimal 1 tanggal.
                      </p>
                    )}
                  </div>
                </>
              )}

              {modalType === "Kejadian" && (
                <>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                        Tanggal Kejadian / Insiden
                      </label>
                      <input 
                        type="date"
                        value={singleDate}
                        onChange={(e) => setSingleDate(e.target.value)}
                        className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-amber-500 bg-white rounded-xl outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {modalType === "Prestasi" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                        Tanggal Penghargaan
                      </label>
                      <input 
                        type="date"
                        value={singleDate}
                        onChange={(e) => setSingleDate(e.target.value)}
                        className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-yellow-550 bg-white rounded-xl outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                        Nama Penerima Prestasi (Siswa/Guru/Staff)
                      </label>
                      <input 
                        type="text"
                        value={prestasiNama}
                        onChange={(e) => setPrestasiNama(e.target.value)}
                        className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-yellow-550 bg-white rounded-xl outline-none"
                        placeholder="Contoh: Andi Wijaya, S.Pd..."
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                      Jenis Prestasi / Kategori Juara (Judul)
                    </label>
                    <input 
                      type="text"
                      value={prestasiJenis}
                      onChange={(e) => setPrestasiJenis(e.target.value)}
                      className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-yellow-550 bg-white rounded-xl outline-none"
                      placeholder="Contoh: Juara 1 Lomba OSN Matematika, Guru Teladan..."
                    />
                  </div>
                </>
              )}

              {/* Description fields parsed by all */}
              <div className="space-y-2">
                <label className="text-xs sm:text-sm font-black uppercase text-slate-500 tracking-wider block">
                  {modalType === "Kejadian" ? "Deskripsi Kejadian Secara Terperinci" : "Keterangan Detail & Catatan Tambahan"}
                </label>
                <textarea 
                  value={isi}
                  onChange={(e) => setIsi(e.target.value)}
                  className="w-full text-sm sm:text-base font-bold px-4 py-3 border border-slate-200 focus:border-slate-550 bg-white rounded-xl outline-none h-32 transition-all"
                  placeholder="Ketik keterangan selengkap-lengkapnya di sini..."
                />
              </div>

              {/* Submit triggers footer */}
              <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-sm rounded-xl transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={cn(
                    "px-6 py-3 text-white font-black text-sm rounded-xl shadow-md transition-all active:scale-95 cursor-pointer",
                    modalType === "Agenda" && "bg-purple-600 hover:bg-purple-700",
                    modalType === "Kejadian" && "bg-amber-500 hover:bg-amber-600",
                    modalType === "Prestasi" && "bg-yellow-500 hover:bg-yellow-600"
                  )}
                >
                  Simpan Agenda
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
