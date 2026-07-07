import { useEffect, useState, useRef } from "react";
import { Bell, Search, User, School, LogOut, ChevronDown, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { apiService } from "@/src/lib/apiService";

interface NavbarProps {
  onMenuToggle?: () => void;
}

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState<any>({
    "Nama Sekolah": "SD NEGERI SEKEPEURIS 02",
    "NPSN": "20206541"
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const [userName, setUserName] = useState<string>("Administrator");
  const [userAvatar, setUserAvatar] = useState<string>("");
  const [userJabatan, setUserJabatan] = useState<string>("");

  const [pendingStudents, setPendingStudents] = useState<any[]>([]);
  const [teacherClass, setTeacherClass] = useState<string>("");
  const [showNotifDropdown, setShowNotifDropdown] = useState<boolean>(false);

  const checkNotifications = () => {
    try {
      const storedUsername = localStorage.getItem("sisd_username") || "";
      const isOperator = storedUsername.trim().toLowerCase() === "admin operator";

      if (isOperator || !storedUsername) {
        setPendingStudents([]);
        setTeacherClass("");
        return;
      }

      let foundClass = "";
      const storedGuru = localStorage.getItem("data_Guru");
      if (storedGuru) {
        const gurus = JSON.parse(storedGuru);
        const self = gurus.find(
          (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === storedUsername.trim().toLowerCase()
        );
        if (self) {
          const isGuruKelas = String(self["Jabatan"] || "").toLowerCase().includes("guru kelas");
          if (isGuruKelas) {
            let baseC = "";
            if (self["Mengajar di"]) {
              baseC = self["Mengajar di"].trim();
            }

            if (baseC) {
              const storedSettings = localStorage.getItem("school_settings");
              let availableClasses: string[] = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
              if (storedSettings) {
                try {
                  const parsed = JSON.parse(storedSettings);
                  if (parsed && parsed["Nama Kelas"]) {
                    availableClasses = parsed["Nama Kelas"]
                      .split(",")
                      .map((c: string) => c.trim())
                      .filter((c: string) => c.length > 0);
                  }
                } catch (err) {}
              }

              // Reuse the identical robust matching code from Siswa.tsx
              const getGradeFromClassName = (className: string): number => {
                const norm = (className || "").toLowerCase().trim();
                if (/\bvi\b/.test(norm) || norm.includes("kelas vi") || norm.includes("kelas 6")) return 6;
                if (/\biv\b/.test(norm) || norm.includes("kelas iv") || norm.includes("kelas 4")) return 4;
                if (/\bv\b/.test(norm) || norm.includes("kelas v") || norm.includes("kelas 5")) return 5;
                if (/\biii\b/.test(norm) || norm.includes("kelas iii") || norm.includes("kelas 3")) return 3;
                if (/\bii\b/.test(norm) || norm.includes("kelas ii") || norm.includes("kelas 2")) return 2;
                if (/\bi\b/.test(norm) || norm.includes("kelas i") || norm.includes("kelas 1")) return 1;
                const match = norm.match(/\d+/);
                return match ? parseInt(match[0], 10) : 0;
              };

              const normalize = (val: string) => {
                return val.toLowerCase()
                  .trim()
                  .replace(/\s+/g, "")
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
                  .replace(/i(?![a-z|v|x])/g, "1");
              };

              const normBase = normalize(baseC);
              const exactOrNormMatch = availableClasses.find(c => {
                const rawC = c.trim().toLowerCase();
                const normC = normalize(c);
                return rawC === baseC.toLowerCase() || normC === normBase;
              });

              if (exactOrNormMatch) {
                foundClass = exactOrNormMatch;
              } else {
                const targetGrade = getGradeFromClassName(baseC);
                if (targetGrade > 0) {
                  const sameGradeClasses = availableClasses.filter(c => getGradeFromClassName(c) === targetGrade);
                  if (sameGradeClasses.length === 1) {
                    foundClass = sameGradeClasses[0];
                  } else if (sameGradeClasses.length > 1) {
                    const getSuffix = (val: string) => {
                      return val.toLowerCase()
                        .replace(/kelas/g, "")
                        .replace(/(vi|iv|v|iii|ii|i)/g, "")
                        .replace(/[0-9]/g, "")
                        .replace(/[^a-z]/g, "")
                        .trim();
                    };
                    const baseSuffix = getSuffix(baseC);
                    const matchedSuffix = sameGradeClasses.find(c => getSuffix(c) === baseSuffix);
                    foundClass = matchedSuffix ? matchedSuffix : sameGradeClasses[0];
                  } else {
                    foundClass = baseC;
                  }
                } else {
                  foundClass = baseC;
                }
              }
            }
          }
        }
      }
      setTeacherClass(foundClass);

      if (!foundClass) {
        setPendingStudents([]);
        return;
      }

      const storedSiswa = localStorage.getItem("data_Siswa");
      let siswaList: any[] = [];
      if (storedSiswa) {
        siswaList = JSON.parse(storedSiswa);
      }

      const pending = siswaList.filter(
        (s: any) => s.PendingTransfer && s.PendingTransfer.toClass === foundClass
      );
      setPendingStudents(pending);
    } catch (e) {
      console.error("Error checking notifications in navbar:", e);
    }
  };

  const updateProfile = () => {
    let storedUsername = localStorage.getItem("sisd_username");
    if (!storedUsername) {
      storedUsername = "Admin Operator";
    }
    setUserName(storedUsername);

    let foundJabatan = "Guru Kelas";
    if (storedUsername.trim().toLowerCase() === "admin operator") {
      foundJabatan = "Operator Sekolah";
    }

    let foundAvatar = "";

    try {
      const storedGuru = localStorage.getItem("data_Guru");
      if (storedGuru) {
        const gurus = JSON.parse(storedGuru);
        const self = gurus.find(
          (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === storedUsername!.trim().toLowerCase()
        );
        if (self) {
          if (self["Photo URL"]) {
            foundAvatar = self["Photo URL"];
          }
          if (self["Jabatan"]) {
            foundJabatan = self["Jabatan"];
          }

          // Combine with class if Guru Kelas
          const isGuruKelas = foundJabatan.toLowerCase().trim() === "guru kelas" || foundJabatan.toLowerCase().trim() === "guru kelas kelas";
          const mengajar = self["Mengajar di"] || "";
          if (isGuruKelas && mengajar) {
            const cleanMengajar = mengajar.trim();
            if (cleanMengajar.toLowerCase().startsWith("kelas")) {
              foundJabatan = "Guru Kelas " + cleanMengajar.substring(5).trim();
            } else {
              foundJabatan = "Guru Kelas " + cleanMengajar;
            }
          }
        }
      }
    } catch (e) {
      console.error("Error reading updated guru portrait:", e);
    }

    // Apply propercase format helper
    const toProperCase = (str: string): string => {
      if (!str) return "";
      return str
        .toLowerCase()
        .replace(/\b[a-z]/g, (char) => char.toUpperCase())
        .replace(/\b(I|Ii|Iii|Iv|V|Vi|Vii|Viii|Ix|X)\b/g, (m) => m.toUpperCase());
    };

    setUserJabatan(toProperCase(foundJabatan));

    if (foundAvatar) {
      setUserAvatar(foundAvatar);
    } else {
      const storedAvatar = localStorage.getItem("sisd_avatar");
      if (storedAvatar) {
        setUserAvatar(storedAvatar);
      } else if (storedUsername) {
        setUserAvatar(`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(storedUsername)}`);
      }
    }
  };

  useEffect(() => {
    updateProfile();
    checkNotifications();

    window.addEventListener("siswaChanged", checkNotifications);
    window.addEventListener("schoolSettingsChanged", checkNotifications);
    return () => {
      window.removeEventListener("siswaChanged", checkNotifications);
      window.removeEventListener("schoolSettingsChanged", checkNotifications);
    };
  }, []);

  const getIndonesianDate = () => {
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const now = new Date();
    const dayName = days[now.getDay()];
    const date = now.getDate();
    const monthName = months[now.getMonth()];
    const year = now.getFullYear();
    const raw = `${dayName}, ${date} ${monthName} ${year}`;
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiService.getSettings();
        if (data) setSchoolInfo(data);
      } catch (err) {
        console.error("Gagal memuat info navbar:", err);
      }
      updateProfile();
      checkNotifications();
    };
    fetchSettings();

    window.addEventListener("schoolSettingsChanged", fetchSettings);
    return () => window.removeEventListener("schoolSettingsChanged", fetchSettings);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("sisd_token");
    window.location.href = "/login";
  };

  return (
    <header className="h-16 sm:h-20 bg-[#7E3FD3] text-white px-3 sm:px-8 flex items-center justify-between rounded-3xl shadow-lg border border-[#6B3EB0]/20">
      {/* School Name & NPSN with mobile sidebar trigger button */}
      <div className="flex items-center gap-2 sm:gap-3 overflow-hidden">
        {onMenuToggle && (
          <button 
            type="button"
            onClick={onMenuToggle}
            className="lg:hidden p-1.5 sm:p-2 text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex flex-col select-none py-1.5 overflow-hidden">
          <h2 className="text-[10px] min-[360px]:text-xs sm:text-base md:text-lg font-black tracking-wide leading-tight uppercase text-white drop-shadow-sm truncate max-w-[80px] min-[360px]:max-w-[120px] sm:max-w-[285px] md:max-w-none">
            {schoolInfo["Nama Sekolah"]}
          </h2>
          <p className="text-[7.5px] min-[360px]:text-[9px] sm:text-xs text-purple-200 font-extrabold tracking-wide uppercase mt-0.5 whitespace-nowrap">
            Tahun Ajaran {schoolInfo["Tahun Ajaran"] || "-"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-6">
        {/* Dynamic Alert Icon with Indonesian inline Date next to it */}
        <div className="hidden md:block text-right select-none">
          <p className="text-xs sm:text-sm font-semibold text-purple-100 italic tracking-wide">
            {getIndonesianDate()}
          </p>
        </div>

        <div className="relative shrink-0" ref={notifRef}>
          <button 
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="relative p-1.5 sm:p-2 text-white hover:bg-white/10 rounded-full transition-colors shrink-0 cursor-pointer active:scale-95"
            aria-label="Pemberitahuan"
          >
            <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5 drop-shadow" />
            {pendingStudents.length > 0 && (
              <span className="absolute top-1 right-1 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-pink-500 text-[8px] sm:text-[9px] font-bold text-white border border-[#7E3FD3]">
                {pendingStudents.length}
              </span>
            )}
          </button>
          
          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-150/40 py-3 z-50 text-slate-800 transition-all transform origin-top-right">
              <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Pemberitahuan</span>
                {pendingStudents.length > 0 && (
                  <span className="px-1.5 py-0.5 bg-pink-100 text-pink-600 text-[10px] font-bold rounded-lg animate-pulse">
                    {pendingStudents.length} Baru
                  </span>
                )}
              </div>
              <div className="max-h-60 overflow-y-auto px-1 py-1.5">
                {pendingStudents.length === 0 ? (
                  <div className="px-4 py-6 text-center text-slate-400 text-xs font-medium">
                    <p>Tidak ada pemberitahuan baru.</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="px-3 py-2 bg-purple-50 rounded-xl m-1 border border-purple-100">
                      <p className="text-xs font-bold text-slate-800 leading-snug">
                        Ada {pendingStudents.length} siswa baru naik kelas yang butuh konfirmasi penerimaan di {teacherClass}.
                      </p>
                      <ul className="mt-1.5 space-y-1 text-[10px] font-medium text-slate-500 max-h-24 overflow-y-auto pl-1">
                        {pendingStudents.map((s, idx) => (
                          <li key={s.ID || s.id || idx} className="list-disc list-inside truncate">
                            {s["Nama Lengkap"]} ({s.PendingTransfer?.fromClass || "Kelas Keluar"})
                          </li>
                        ))}
                      </ul>
                      <Link
                        to="/siswa"
                        onClick={() => setShowNotifDropdown(false)}
                        className="mt-2.5 inline-block text-[10px] font-black text-purple-600 hover:text-purple-800 uppercase tracking-wider transition-colors"
                      >
                        Lihat & Terima Sekarang &rarr;
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Separator line */}
        <div className="h-6 sm:h-8 w-px bg-white/20 shrink-0"></div>

        {/* Admin profile detail exactly matching layout screenshot with dynamic dropdown */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <div 
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none hover:opacity-90 active:scale-95 transition-all py-1 px-1 sm:px-2 rounded-xl hover:bg-white/5"
          >
            <div className="text-right overflow-hidden">
              <p className="text-[10px] min-[360px]:text-xs sm:text-sm font-black text-white leading-tight font-sans truncate max-w-[65px] min-[360px]:max-w-[90px] sm:max-w-[160px] md:max-w-none">
                {userName}
              </p>
              <p className="text-[8px] min-[360px]:text-[9px] sm:text-[10px] text-purple-200 mt-0.5 font-extrabold tracking-wide truncate max-w-[65px] min-[360px]:max-w-[90px] sm:max-w-[160px] md:max-w-none">
                {userJabatan || "Operator Sekolah"}
              </p>
            </div>
            <div className="w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white shadow-sm hover:scale-105 transition-transform overflow-hidden shrink-0">
              {userAvatar ? (
                <img src={userAvatar} alt={userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>
          </div>

          {/* Elegant Dropdown Card */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2.5 z-50 text-slate-800 transition-all transform origin-top-right">
              <div className="px-4 py-2 border-b border-slate-100 mb-1">
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Akses Sistem
                </p>
              </div>

              <Link
                to={userName.trim().toLowerCase() !== "admin operator" ? "/profil-guru" : "/profil-sekolah"}
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-3 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-purple-50 hover:text-[#7E3FD3] transition-colors"
              >
                {userName.trim().toLowerCase() !== "admin operator" ? (
                  <>
                    <User className="w-4 h-4 text-purple-500" />
                    <span>Profil Guru</span>
                  </>
                ) : (
                  <>
                    <School className="w-4 h-4 text-purple-500" />
                    <span>Profil Sekolah</span>
                  </>
                )}
              </Link>

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  handleLogout();
                }}
                className="w-full text-left flex items-center gap-3 px-4 py-3 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer border-t border-slate-50 mt-1"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
