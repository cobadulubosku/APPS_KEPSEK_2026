import { useState, useEffect } from "react";
import { ArrowRight, Lock, User, School, Users, Eye, EyeOff } from "lucide-react";
import { apiService, EntityType } from "@/src/lib/apiService";
import Swal from "sweetalert2";

const DEFAULT_USERS = [
  { role: "Kepala Sekolah - Drs. H. Ahmad Saefulloh", username: "Drs. H. Ahmad Saefulloh", password: "admin123", rawJabatan: "Kepala Sekolah", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ahmad" },
  { role: "Operator - Admin Operator", username: "Admin Operator", password: "admin123", rawJabatan: "Operator", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Guru" },
  { role: "Guru Kelas 1 - Siti Aminah, S.Pd.", username: "Siti Aminah, S.Pd.", password: "admin123", rawJabatan: "Guru Kelas 1", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Siti" },
  { role: "Guru Kelas 2 - Eko Prasetyo, S.Pd.", username: "Eko Prasetyo, S.Pd.", password: "admin123", rawJabatan: "Guru Kelas 2", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Eko" },
  { role: "Guru Kelas 3 - Rina Hartati, S.Pd.", username: "Rina Hartati, S.Pd.", password: "admin123", rawJabatan: "Guru Kelas 3", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Rina" },
  { role: "Guru Kelas 4 - Dedi Kurniawan, S.Pd.", username: "Dedi Kurniawan, S.Pd.", password: "admin123", rawJabatan: "Guru Kelas 4", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Dedi" },
  { role: "Guru Kelas 5 - Maya Fitriani, S.Pd.", username: "Maya Fitriani, S.Pd.", password: "admin123", rawJabatan: "Guru Kelas 5", photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Maya" }
];

const sortUsers = (list: any[]) => {
  return [...list].sort((a, b) => {
    const getOrder = (jab: string) => {
      const j = (jab || "").toLowerCase().trim();
      if (j === "kepala sekolah") return 1;
      if (j.includes("operator")) return 2;
      if (j.includes("guru kelas")) {
        let grade = 0;
        
        // Match roman numerals with word boundaries
        if (/\bvi\b/.test(j)) {
          grade = 6;
        } else if (/\biv\b/.test(j)) {
          grade = 4;
        } else if (/\bv\b/.test(j)) {
          grade = 5;
        } else if (/\biii\b/.test(j)) {
          grade = 3;
        } else if (/\bii\b/.test(j)) {
          grade = 2;
        } else if (/\bi\b/.test(j)) {
          grade = 1;
        } else {
          // Fallback to numeric digits
          const numMatch = j.match(/\d+/);
          if (numMatch) {
            grade = parseInt(numMatch[0], 10);
          }
        }

        // Get subclass letter suffixes like "A", "B", "C", "D", "AB" or "CD"
        let cleanNoPrefix = j.replace("guru kelas", "").trim();
        let letters = cleanNoPrefix
          .replace(/\b(vi|iv|v|iii|ii|i)\b/g, "")
          .replace(/[0-9]/g, "")
          .replace(/[^a-z]/g, "")
          .trim();

        let suffixWeight = 0;
        if (letters) {
          suffixWeight = letters.charCodeAt(0) - 96;
        }

        return 10 + (grade * 1000) + suffixWeight;
      }
      return 100000;
    };
    return getOrder(a.rawJabatan) - getOrder(b.rawJabatan);
  });
};

export default function Login() {
  const toProperCase = (str: string): string => {
    if (!str) return "";
    return str
      .toLowerCase()
      .replace(/\b[a-z]/g, (char) => char.toUpperCase())
      .replace(/\b(I|Ii|Iii|Iv|V|Vi|Vii|Viii|Ix|X)\b/g, (m) => m.toUpperCase());
  };

  const formattedDefaults = DEFAULT_USERS.map(u => ({
    ...u,
    rawJabatan: toProperCase(u.rawJabatan),
    role: `${toProperCase(u.rawJabatan)} - ${u.username}`
  }));

  const sortedDefault = sortUsers(formattedDefaults);
  const [users, setUsers] = useState<any[]>(sortedDefault);
  const [role, setRole] = useState(sortedDefault[0].rawJabatan);
  const [username, setUsername] = useState(sortedDefault[0].username);
  const [password, setPassword] = useState(sortedDefault[0].password);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState<any>({
    "Nama Sekolah": "SD NEGERI SEKEPEURIS 02",
    "Logo": ""
  });

  useEffect(() => {
    const loadLoginInfo = async () => {
      try {
        const settings = await apiService.getSettings();
        if (settings) setSchoolInfo(settings);

        const GURUS = await apiService.getData(EntityType.GURU);
        if (GURUS && GURUS.length > 0) {
          // Map all teachers from data Guru (no filters to allow all job positions)
          const mapped = GURUS.map((t: any) => {
            let userJab = (t.Jabatan || "Guru").trim();
            const mengajar = (t["Mengajar di"] || t["Mengajar"] || "").trim();

            const isGuruKelasVal = userJab.toLowerCase() === "guru kelas" || userJab.toLowerCase() === "guru kelas kelas";
            if (isGuruKelasVal && mengajar) {
              if (mengajar.toLowerCase().startsWith("kelas")) {
                userJab = "Guru Kelas " + mengajar.substring(5).trim();
              } else {
                userJab = "Guru Kelas " + mengajar;
              }
            } else if (userJab.toLowerCase().startsWith("guru kelas ") && mengajar) {
              const classPart = userJab.substring(11).trim();
              userJab = "Guru Kelas " + classPart;
            }

            const formattedJab = toProperCase(userJab);

            return {
              role: `${formattedJab} - ${t["Nama Lengkap"]}`,
              username: t["Nama Lengkap"] || "",
              password: "admin123",
              rawJabatan: formattedJab,
              photoUrl: t["Photo URL"] || t.Photo_URL || t.Photo || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(t["Nama Lengkap"] || "Guru")}`
            };
          });

          // Ensure an Operator exists in choices
          const hasOperator = mapped.some(u => u.rawJabatan.toLowerCase().includes("operator"));
          if (!hasOperator) {
            mapped.push({
              role: "Operator - Admin Operator",
              username: "Admin Operator",
              password: "admin123",
              rawJabatan: "Operator",
              photoUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Guru"
            });
          }

          const sortedMapped = sortUsers(mapped);
          setUsers(sortedMapped);
          if (sortedMapped.length > 0) {
            setRole(sortedMapped[0].rawJabatan);
            setUsername(sortedMapped[0].username);
            let initPassword = sortedMapped[0].password;
            try {
              const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
              if (customPasswords[sortedMapped[0].username]) {
                initPassword = "";
              }
            } catch {}
            setPassword(initPassword);
          }
        }
      } catch (err) {
        console.error("Gagal memuat data login:", err);
      }
    };
    loadLoginInfo();
  }, []);

  const handleLogin = async (e: any) => {
    e.preventDefault();
    setLoading(true);

    // Fetch custom passwords from localStorage
    let expectedPassword = "admin123";
    try {
      const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
      if (customPasswords[username]) {
        expectedPassword = customPasswords[username];
      }
    } catch {}

    const match = users.find((u) => {
      let uExpected = "admin123";
      try {
        const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
        if (customPasswords[u.username]) {
          uExpected = customPasswords[u.username];
        }
      } catch {}
      return u.username.trim().toLowerCase() === username.trim().toLowerCase() && password === uExpected;
    });

    if (!match) {
      Swal.fire({
        title: "Akses Ditolak",
        text: "Username atau Password salah! Silakan masukkan sesuai dengan peran yang dipilih.",
        icon: "error",
        confirmButtonColor: "#8F45C7"
      });
      setLoading(false);
      return;
    }

    try {
      const res = await apiService.login(username, password);
      if (res.success) {
        localStorage.setItem("sisd_token", (res as any).token || "demo");
        localStorage.setItem("sisd_username", match.username);
        localStorage.setItem("sisd_avatar", match.photoUrl || "");
        localStorage.setItem("sisd_jabatan", match.rawJabatan || "");
        
        Swal.fire({
          title: "Berhasil!",
          text: "Selamat Datang di Portal Admin.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });

        setTimeout(() => {
          window.location.href = "/";
        }, 1200);
      } else {
        Swal.fire({
          title: "Gagal",
          text: (res as any).error || "Gagal masuk ke sistem",
          icon: "error",
          confirmButtonColor: "#8F45C7"
        });
      }
    } catch (err) {
      Swal.fire({
        title: "Error",
        text: "Gagal terhubung ke server",
        icon: "error",
        confirmButtonColor: "#8F45C7"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = () => {
    // Generate options for the select element from our list of loaded users
    // Filter out 'Admin Operator' since they are the ones resetting!
    const filteredUsers = users.filter((u: any) => !u.rawJabatan.toLowerCase().includes("operator"));
    
    const optionsHtml = filteredUsers.map((u: any) => 
      `<option value="${u.username}">${u.username} (${u.rawJabatan})</option>`
    ).join("");

    Swal.fire({
      title: "Minta Reset Password",
      html: `
        <div class="space-y-4 text-left p-1">
          <p class="text-xs md:text-sm text-slate-600 leading-relaxed font-semibold">
            Pilih nama Anda dari daftar di bawah ini untuk mengirimkan permintaan reset password ke Admin Operator.
          </p>
          <div class="space-y-1.5 mt-3">
            <label class="text-xs font-black text-slate-500 uppercase tracking-wide">Pilih Nama Guru / Staff</label>
            <select id="swal-reset-user" class="swal2-select !m-0 !w-full !text-base !p-3 !h-[50px] !rounded-xl !border-slate-300">
              <option value="">- Pilih Nama Anda -</option>
              ${optionsHtml}
            </select>
          </div>
          <p class="text-[11px] text-rose-500 font-bold leading-relaxed mt-2">
            *Catatan: Setelah Admin menyetujui, password Anda akan dikembalikan ke default: <b>admin123</b>.
          </p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Kirim Permintaan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#8F45C7",
      cancelButtonColor: "#EF4444",
      focusConfirm: false,
      preConfirm: () => {
        const selectedUser = (document.getElementById("swal-reset-user") as HTMLSelectElement)?.value;
        if (!selectedUser) {
          Swal.showValidationMessage("Silakan pilih nama Anda!");
          return false;
        }
        return selectedUser;
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const usernameToReset = result.value;
        try {
          // Store reset request in localStorage
          const existingRequests = JSON.parse(localStorage.getItem("teacher_reset_requests") || "[]");
          
          // Check if already requested and pending
          const isPending = existingRequests.some((req: any) => req.username === usernameToReset && req.status === "pending");
          if (isPending) {
            Swal.fire({
              title: "Permintaan Sudah Ada",
              text: "Permintaan reset password Anda sudah dikirim sebelumnya dan sedang menunggu persetujuan Admin Operator.",
              icon: "info",
              confirmButtonColor: "#8F45C7"
            });
            return;
          }

          const newRequest = {
            id: "req_" + Date.now(),
            username: usernameToReset,
            timestamp: new Date().toISOString(),
            status: "pending"
          };

          existingRequests.push(newRequest);
          localStorage.setItem("teacher_reset_requests", JSON.stringify(existingRequests));

          Swal.fire({
            title: "Permintaan Dikirim!",
            text: `Permintaan reset password untuk ${usernameToReset} telah berhasil dikirim ke Admin Operator. Silakan hubungi operator untuk memproses.`,
            icon: "success",
            confirmButtonColor: "#8F45C7"
          });
        } catch (err) {
          Swal.fire({
            title: "Gagal",
            text: "Terjadi kesalahan saat mengirimkan permintaan.",
            icon: "error",
            confirmButtonColor: "#8F45C7"
          });
        }
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4A2475] via-[#3F1D64] to-[#1E0D33] flex items-center justify-center p-4 relative overflow-hidden select-none">
      
      {/* Dynamic blurred color circles for luxury premium look */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-pink-500/5 blur-[120px] pointer-events-none"></div>

      <div className="bg-[#8F45C7] p-8 sm:p-12 rounded-[2rem] shadow-[0_25px_60px_rgba(0,0,0,0.45)] border border-white/10 w-full max-w-md space-y-8 relative z-10 transition-all duration-300">
        <div className="text-center space-y-4">
          
          {/* Logo container as requested: slightly larger, borderless, just the logo alone */}
          <div className="mx-auto flex items-center justify-center">
            {schoolInfo.Logo ? (
              <img 
                src={schoolInfo.Logo} 
                alt="Logo Sekolah" 
                className="w-28 h-28 object-contain transition-transform duration-300 hover:scale-105" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-white/10 flex items-center justify-center text-white">
                <School className="w-12 h-12" />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight uppercase tracking-wide">
              {schoolInfo["Nama Sekolah"]}
            </h1>
            <p className="text-purple-200 text-xs sm:text-xs font-bold tracking-wider uppercase leading-snug">
              Sistem Informasi Sekolah Dasar Modern
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-4">
            
            {/* Masuk Sebagai Display Field (Disabled/Unclickable) */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-purple-200 uppercase tracking-widest ml-1">
                Masuk Sebagai
              </label>
              <div className="relative group/disabled select-none">
                <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  disabled
                  readOnly
                  value={role}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-100/50 border border-white/10 rounded-2xl outline-none text-sm font-bold text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            {/* Username Selection Field (Dropdown) */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-purple-100 uppercase tracking-widest ml-1">
                Username (Nama Guru)
              </label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-[#3CC4C4] transition-colors" />
                <select
                  value={username}
                  onChange={(e) => {
                    const selectedUsername = e.target.value;
                    setUsername(selectedUsername);
                    const matchedUser = users.find(u => u.username === selectedUsername);
                    if (matchedUser) {
                      setRole(matchedUser.rawJabatan);
                      let uExpected = matchedUser.password;
                      try {
                        const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
                        if (customPasswords[matchedUser.username]) {
                          uExpected = "";
                        }
                      } catch {}
                      setPassword(uExpected);
                    }
                  }}
                  className="w-full pl-11 pr-10 py-3.5 bg-white border border-white/20 rounded-2xl focus:border-[#3CC4C4] focus:ring-2 focus:ring-[#3CC4C4]/20 outline-none transition-all text-sm font-semibold text-slate-800 appearance-none cursor-pointer"
                >
                  {users.map((item) => (
                    <option key={item.username} value={item.username} className="bg-white text-slate-800">
                      {item.username}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Password Input Field */}
            <div className="space-y-1">
              <label className="text-[10px] font-extrabold text-[#FCD34D] uppercase tracking-widest ml-1">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-[#3CC4C4] transition-colors" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-12 py-3.5 bg-white border border-white/20 rounded-2xl focus:border-[#3CC4C4] focus:ring-2 focus:ring-[#3CC4C4]/20 outline-none transition-all text-sm font-semibold text-slate-800 placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 text-slate-400" />
                  ) : (
                    <Eye className="w-5 h-5 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full py-4 bg-[#3CC4C4] text-[#144241] rounded-2xl font-bold shadow-lg shadow-[#3CC4C4]/20 hover:bg-[#2fb2b2] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer duration-150"
          >
            {loading ? "Menghubungkan..." : "Masuk ke Dashboard"}
            {!loading && <ArrowRight className="w-4 h-4 text-[#144241]" />}
          </button>
        </form>

        <div className="text-center pt-2 flex flex-col items-center justify-center gap-1">
          <p className="text-[10px] text-purple-200 font-bold uppercase tracking-wider">
            Lupa password?
          </p>
          <button
            type="button"
            onClick={handleRequestReset}
            className="text-xs text-[#FCD34D] hover:text-amber-300 font-extrabold underline cursor-pointer hover:scale-105 transition-all focus:outline-none"
          >
            Minta Reset Password ke Admin Operator
          </button>
        </div>
      </div>
    </div>
  );
}
