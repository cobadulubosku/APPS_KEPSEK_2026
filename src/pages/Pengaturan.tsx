import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiService, EntityType } from "@/src/lib/apiService";
import { 
  Save, 
  School, 
  Mail, 
  MapPin, 
  Shield, 
  CheckCircle, 
  Upload, 
  Trash2, 
  Settings 
} from "lucide-react";
import Swal from "sweetalert2";

export default function Pengaturan() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<any>({
    "Nama Sekolah": "",
    "Tahun Ajaran": "",
    "NPSN": "",
    "NSS": "",
    "Alamat": "",
    "Desa": "",
    "Kecamatan": "",
    "Kabupaten": "",
    "Provinsi": "",
    "Email": "",
    "Logo": "",
    "Jumlah Rombel": "",
    "Nama Kelas": ""
  });

  const [isKepsek, setIsKepsek] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jabOptions, setJabOptions] = useState<string[]>([]);
  const [newPosition, setNewPosition] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const loggedInUsername = localStorage.getItem("sisd_username") || "";
      let userIsKepsek = false;
      if (loggedInUsername.trim().toLowerCase() === "drs. h. ahmad saefulloh") {
        userIsKepsek = true;
      }

      const gurusData = await apiService.getData(EntityType.GURU);
      const match = (gurusData || []).find(
        (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
      );
      if (match) {
        const jab = String(match["Jabatan"] || "").toLowerCase();
        if (jab.includes("kepala sekolah")) {
          userIsKepsek = true;
        }
      }

      if (!userIsKepsek) {
        Swal.fire({
          icon: "error",
          title: "Akses Ditolak",
          text: "Halaman Pengaturan Profil Sekolah hanya dapat diakses oleh Kepala Sekolah.",
          confirmButtonColor: "#7E3FD3",
          customClass: {
            popup: "rounded-3xl"
          }
        });
        navigate("/");
        return;
      }

      setIsKepsek(true);

      const storedJabs = localStorage.getItem("jabatan_options");
      let optionsList = ["Kepala Sekolah", "Operator", "Guru Kelas", "Guru PAI", "Guru PJOK"];
      if (storedJabs) {
        try {
          optionsList = JSON.parse(storedJabs);
        } catch (e) {
          // ignore
        }
      } else {
        localStorage.setItem("jabatan_options", JSON.stringify(optionsList));
      }
      setJabOptions(optionsList);

      const data = await apiService.getSettings();
      if (data) {
        setSettings({
          "Nama Sekolah": data["Nama Sekolah"] || "",
          "Tahun Ajaran": data["Tahun Ajaran"] || "",
          "NPSN": data["NPSN"] || "",
          "NSS": data["NSS"] || "",
          "Alamat": data["Alamat"] || "",
          "Desa": data["Desa"] || "",
          "Kecamatan": data["Kecamatan"] || "",
          "Kabupaten": data["Kabupaten"] || "",
          "Provinsi": data["Provinsi"] || "",
          "Email": data["Email"] || "",
          "Logo": data["Logo"] || "",
          "Jumlah Rombel": data["Jumlah Rombel"] || "6",
          "Nama Kelas": data["Nama Kelas"] || "Kelas 1, Kelas 2, Kelas 3, Kelas 4, Kelas 5, Kelas 6"
        });
      }
    } catch (err) {
      console.error("Gagal memuat pengaturan sekolah:", err);
    } finally {
      setLoading(false);
    }
  };

  const dispatchNavbarSync = () => {
    window.dispatchEvent(new CustomEvent("schoolSettingsChanged"));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "Ukuran Terlalu Besar",
        text: "Logo harus di bawah 1MB agar dapat disimpan dengan baik.",
        confirmButtonColor: "#7E3FD3",
        customClass: {
          popup: "rounded-3xl"
        }
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSettings((prev: any) => ({ ...prev, Logo: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem("jabatan_options", JSON.stringify(jabOptions));
      const res = await apiService.updateSettings(settings);
      if (res.success) {
        dispatchNavbarSync();
        Swal.fire({
          icon: "success",
          title: "Berhasil Disimpan",
          text: "Pengaturan Profil Sekolah dan Logo berhasil diperbarui!",
          confirmButtonColor: "#7E3FD3",
          background: "#fff",
          customClass: {
            popup: "rounded-3xl"
          }
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: "Terjadi kesalahan saat menyimpan data.",
        confirmButtonColor: "#7E3FD3",
        customClass: {
          popup: "rounded-3xl"
        }
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-slate-500 font-bold animate-pulse text-sm uppercase tracking-widest">
          Memuat Pengaturan...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      <div className="flex items-center justify-between border-b border-purple-100 pb-5">
        <div>
          <h2 className="text-3xl font-black text-slate-950 tracking-tight">Pengaturan Sekolah</h2>
          <p className="text-slate-500 mt-1.5 text-sm">
            Kelola data administrasi inti, legalitas, lokasi, kontak, serta logo sekolah.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-100 shadow-sm text-emerald-700">
          <CheckCircle className="w-4 h-4" />
          <span className="text-[10px] font-black uppercase tracking-widest">Terverifikasi</span>
        </div>
      </div>

      <form onSubmit={handleSaveSchool} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Logo & Core Identitas */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 flex flex-col items-center">
            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest text-center self-start flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-purple-650" /> Logo Sekolah
            </h3>

            <div className="relative group">
              <div className="w-44 h-44 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center overflow-hidden transition-all group-hover:border-purple-300">
                {settings.Logo ? (
                  <img src={settings.Logo} alt="Logo Sekolah" className="w-full h-full object-contain p-2" referrerPolicy="no-referrer" />
                ) : (
                  <div className="flex flex-col items-center text-center p-4">
                    <School className="w-12 h-12 text-slate-300 mb-2" />
                    <span className="text-xs font-bold text-slate-400">Belum Ada Logo</span>
                  </div>
                )}
              </div>
              <label className="absolute inset-0 bg-slate-950/60 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white gap-2">
                <Upload className="w-6 h-6" />
                <span className="text-xs font-bold">Pilih Logo</span>
                <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
              </label>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-normal max-w-[200px]">
              Upload logo dengan format PNG/JPG maksimal 1MB. Logo otomatis muncul di Sidebar kiri atas.
            </p>

            {settings.Logo && (
              <button
                type="button"
                onClick={() => setSettings((prev: any) => ({ ...prev, Logo: "" }))}
                className="flex items-center gap-2 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 rounded-xl transition-all font-bold"
              >
                <Trash2 className="w-4 h-4" /> Hapus Logo
              </button>
            )}
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest flex items-center gap-2 border-b border-slate-50 pb-2">
              <Shield className="w-4 h-4 text-purple-650" /> Legalitas & TA
            </h3>
            
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">NPSN</label>
              <input
                type="text"
                required
                value={settings.NPSN}
                onChange={(e) => setSettings({ ...settings, NPSN: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-none text-sm font-semibold text-slate-800 transition-all font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">NSS (Nomor Statistik)</label>
              <input
                type="text"
                value={settings.NSS}
                onChange={(e) => setSettings({ ...settings, NSS: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-none text-sm font-semibold text-slate-800 transition-all font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tahun Ajaran Aktif</label>
              <input
                type="text"
                required
                placeholder="2025/2026"
                value={settings["Tahun Ajaran"]}
                onChange={(e) => setSettings({ ...settings, "Tahun Ajaran": e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-none text-sm font-black text-purple-700 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Center/Right columns: Identitas Sekolah & Alamat Detail */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest flex items-center gap-2 border-b border-slate-50 pb-3">
              <School className="w-5 h-5 text-purple-500" /> Identitas Utama & Kontak
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nama Sekolah Resmi</label>
                <input
                  type="text"
                  required
                  value={settings["Nama Sekolah"]}
                  onChange={(e) => setSettings({ ...settings, "Nama Sekolah": e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-none text-base font-black text-slate-950 transition-all"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Resmi Sekolah</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={settings.Email}
                    onChange={(e) => setSettings({ ...settings, Email: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600 outline-none text-sm font-semibold text-slate-800 transition-all"
                  />
                </div>
              </div>
            </div>

            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest flex items-center gap-2 border-b border-slate-50 pt-4 pb-3">
              <MapPin className="w-5 h-5 text-purple-500" /> Alamat & Lokasi Geografis
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Alamat Jalan</label>
                <textarea
                  required
                  rows={2}
                  value={settings.Alamat}
                  onChange={(e) => setSettings({ ...settings, Alamat: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-650 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-800 transition-all resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Desa / Kelurahan</label>
                <input
                  type="text"
                  required
                  value={settings.Desa}
                  onChange={(e) => setSettings({ ...settings, Desa: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-800 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kecamatan</label>
                <input
                  type="text"
                  required
                  value={settings.Kecamatan}
                  onChange={(e) => setSettings({ ...settings, Kecamatan: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-800 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kabupaten / Kota</label>
                <input
                  type="text"
                  required
                  value={settings.Kabupaten}
                  onChange={(e) => setSettings({ ...settings, Kabupaten: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-800 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Provinsi</label>
                <input
                  type="text"
                  required
                  value={settings.Provinsi}
                  onChange={(e) => setSettings({ ...settings, Provinsi: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-800 transition-all"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest flex items-center gap-2 border-b border-slate-50 pb-3">
              <School className="w-5 h-5 text-purple-500" /> Rombel & Nama Kelas
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              <div className="space-y-1 md:col-span-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Jumlah Rombel</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="6"
                  value={settings["Jumlah Rombel"]}
                  onChange={(e) => setSettings({ ...settings, "Jumlah Rombel": e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-655 focus:ring-1 focus:ring-purple-655 outline-none text-sm font-semibold text-slate-800 transition-all font-mono"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Daftar Pilihan Nama Kelas</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Contoh: Kelas 1, Kelas 2, Kelas 3..."
                  value={settings["Nama Kelas"]}
                  onChange={(e) => setSettings({ ...settings, "Nama Kelas": e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-655 focus:ring-1 focus:ring-purple-655 outline-none text-sm font-semibold text-slate-800 transition-all resize-none font-sans"
                />
              </div>
            </div>
            
            <p className="text-[9px] text-slate-400 leading-normal font-sans">
              Gunakan tanda koma (,) sebagai pemisah nama-nama rombel/kelas (misal: "Kelas I AB, Kelas I CD, Kelas II"). Ini akan menjadi acuan data siswa.
            </p>
          </div>

          {/* Card Pengaturan Jabatan Guru */}
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="text-xs font-black text-purple-600 uppercase tracking-widest flex items-center gap-2 border-b border-slate-50 pb-3">
              <Settings className="w-5 h-5 text-purple-500" /> Pengaturan Pilihan Jabatan Guru
            </h3>
            
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-sans">Daftar Pilihan Jabatan Guru</label>
              
              <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 border border-slate-200 rounded-2xl min-h-[80px]">
                {jabOptions.map((jab, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-3.5 py-1.5 bg-white border border-slate-200 rounded-xl shadow-xs text-slate-705 font-bold text-xs animate-in fade-in zoom-in-95 duration-150">
                    <span>{jab}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = jabOptions.filter((_, i) => i !== idx);
                        setJabOptions(updated);
                        localStorage.setItem("jabatan_options", JSON.stringify(updated));
                      }}
                      className="text-red-500 hover:text-red-700 font-extrabold ml-1 outline-none text-sm transition-colors cursor-pointer"
                      title="Hapus jabatan"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Tambah jabatan kustom, misal: Guru PJOK..."
                  value={newPosition}
                  onChange={(e) => setNewPosition(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-650 outline-none text-sm font-semibold text-slate-850 transition-all font-sans"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newPosition.trim();
                    if (!clean) return;
                    if (clean && !jabOptions.includes(clean)) {
                      const updated = [...jabOptions, clean];
                      setJabOptions(updated);
                      localStorage.setItem("jabatan_options", JSON.stringify(updated));
                      setNewPosition("");
                    }
                  }}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
                >
                  Tambah Jabatan
                </button>
              </div>
            </div>
            
            <p className="text-[9px] text-slate-400 leading-normal font-sans">
              Daftar pilihan jabatan di atas akan dapat langsung digunakan saat mendaftarkan atau menyunting data profil guru.
            </p>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-750 hover:to-indigo-750 text-white font-black text-sm rounded-2xl shadow-lg shadow-purple-600/20 hover:scale-[1.02] active:scale-95 transition-all outline-none cursor-pointer"
              >
                <Save className="w-4 h-4" /> Simpan Semua Pengaturan
              </button>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
