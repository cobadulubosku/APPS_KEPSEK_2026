import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiService, EntityType } from "@/src/lib/apiService";
import * as XLSX from "xlsx";
import { 
  Save, 
  School, 
  Mail, 
  MapPin, 
  Shield, 
  CheckCircle, 
  Upload, 
  Trash2, 
  User, 
  Briefcase, 
  Fingerprint, 
  BookOpen, 
  Calendar,
  Award,
  FileSpreadsheet,
  FileDown,
  Lock,
  Eye,
  EyeOff,
  Key
} from "lucide-react";
import Swal from "sweetalert2";

export default function ProfilSekolah({ forceTeacher = false, forceSchool = false }: { forceTeacher?: boolean; forceSchool?: boolean }) {
  const navigate = useNavigate();

  // School Settings State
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

  // Teacher Profile State (for login guru)
  const [isTeacher, setIsTeacher] = useState(false);

  // Password Change State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      Swal.fire({
        title: "Perhatian",
        text: "Password baru tidak boleh kosong!",
        icon: "warning",
        confirmButtonColor: "#8F45C7"
      });
      return;
    }
    if (newPassword.length < 4) {
      Swal.fire({
        title: "Perhatian",
        text: "Password minimal terdiri dari 4 karakter!",
        icon: "warning",
        confirmButtonColor: "#8F45C7"
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      Swal.fire({
        title: "Perhatian",
        text: "Konfirmasi password tidak cocok!",
        icon: "warning",
        confirmButtonColor: "#8F45C7"
      });
      return;
    }

    try {
      const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
      const loggedInUsername = localStorage.getItem("sisd_username") || "";
      if (!loggedInUsername) {
        Swal.fire({
          title: "Gagal",
          text: "Silakan login kembali sebelum mengganti password.",
          icon: "error",
          confirmButtonColor: "#8F45C7"
        });
        return;
      }
      customPasswords[loggedInUsername] = newPassword;
      localStorage.setItem("teacher_passwords", JSON.stringify(customPasswords));
      
      Swal.fire({
        title: "Berhasil!",
        text: "Password Anda berhasil diperbarui atau dibuat.",
        icon: "success",
        confirmButtonColor: "#8F45C7"
      });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Gagal",
        text: "Terjadi kesalahan saat menyimpan password.",
        icon: "error",
        confirmButtonColor: "#8F45C7"
      });
    }
  };

  const [teacherData, setTeacherData] = useState<any>({
    id: "",
    ID: "",
    "Nama Lengkap": "",
    "L/P": "L",
    "Tempat Lahir": "",
    "Tanggal Lahir": "",
    "Alamat": "",
    "Agama": "",
    "Email Aktif": "",
    "Status Guru": "Honorer",
    "Jabatan": "",
    "Mengajar di": "",
    "Mulai Bekerja": "",
    "TMT CPNS": "",
    "NIP": "",
    "Karpeg": "",
    "NUPTK": "",
    "Pangkat Golongan": "",
    "TMT Pangkat Akhir": "",
    "SK Pangkat Akhir": "",
    "Pendidikan": "",
    "Tahun Lulus": "",
    "Photo URL": ""
  });

  const [isKepsek, setIsKepsek] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettingsAndProfile();
  }, [forceTeacher, forceSchool]);

  const loadSettingsAndProfile = async () => {
    try {
      setLoading(true);
      // 1. Fetch school settings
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

      // 2. Identify currently logged-in user
      const loggedInUsername = localStorage.getItem("sisd_username") || "";
      const isOp = loggedInUsername.trim().toLowerCase() === "admin operator";
      if (forceTeacher) {
        setIsTeacher(true);
      } else if (forceSchool) {
        setIsTeacher(false);
      } else {
        setIsTeacher(!isOp);
      }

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
      setIsKepsek(userIsKepsek);

      if (!isOp) {
        if (match) {
          setTeacherData({
            id: match.id || match.ID || "",
            ID: match.ID || match.id || "",
            "Nama Lengkap": match["Nama Lengkap"] || loggedInUsername,
            "L/P": match["L/P"] || "L",
            "Tempat Lahir": match["Tempat Lahir"] || "",
            "Tanggal Lahir": match["Tanggal Lahir"] || "",
            "Alamat": match["Alamat"] || "",
            "Agama": match["Agama"] || "",
            "Email Aktif": match["Email Aktif"] || "",
            "Status Guru": match["Status Guru"] || "Honorer",
            "Jabatan": match["Jabatan"] || "",
            "Mengajar di": match["Mengajar di"] || "",
            "Mulai Bekerja": match["Mulai Bekerja"] || "",
            "TMT CPNS": match["TMT CPNS"] || "",
            "NIP": match["NIP"] || "",
            "Karpeg": match["Karpeg"] || "",
            "NUPTK": match["NUPTK"] || "",
            "Pangkat Golongan": match["Pangkat Golongan"] || "",
            "TMT Pangkat Akhir": match["TMT Pangkat Akhir"] || "",
            "SK Pangkat Akhir": match["SK Pangkat Akhir"] || "",
            "Pendidikan": match["Pendidikan"] || "",
            "Tahun Lulus": match["Tahun Lulus"] || "",
            "Photo URL": match["Photo URL"] || localStorage.getItem("sisd_avatar") || ""
          });
        } else {
          // Default fallback teacher model
          setTeacherData({
            id: "",
            ID: "",
            "Nama Lengkap": loggedInUsername,
            "L/P": "L",
            "Tempat Lahir": "",
            "Tanggal Lahir": "",
            "Alamat": "",
            "Agama": "",
            "Email Aktif": "",
            "Status Guru": "Honorer",
            "Jabatan": "Guru Kelas",
            "Mengajar di": "",
            "Mulai Bekerja": "",
            "TMT CPNS": "",
            "NIP": "",
            "Karpeg": "",
            "NUPTK": "",
            "Pangkat Golongan": "",
            "TMT Pangkat Akhir": "",
            "SK Pangkat Akhir": "",
            "Pendidikan": "",
            "Tahun Lulus": "",
            "Photo URL": localStorage.getItem("sisd_avatar") || ""
          });
        }
      }
    } catch (err) {
      console.error("Gagal memuat profil:", err);
    } finally {
      setLoading(false);
    }
  };

  // Switcher helper to trigger re-renders
  const dispatchNavbarSync = () => {
    window.dispatchEvent(new CustomEvent("schoolSettingsChanged"));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      Swal.fire("Ukuran Terlalu Besar", "Logo harus di bawah 1MB agar dapat disimpan dengan baik.", "warning");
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
      const res = await apiService.updateSettings(settings);
      if (res.success) {
        dispatchNavbarSync();
        Swal.fire({
          icon: "success",
          title: "Berhasil Disimpan",
          text: "Profil Sekolah dan Logo berhasil diperbarui!",
          confirmButtonColor: "#7E3FD3",
          background: "#fff",
          customClass: {
            popup: "rounded-3xl"
          }
        });
      }
    } catch (err) {
      Swal.fire("Gagal", "Terjadi kesalahan saat menyimpan data.", "error");
    }
  };

  const handleRegenerateSiswa = () => {
    Swal.fire({
      title: "Regenerasi Data Siswa?",
      text: "Seluruh data siswa akan dihapus dan disisakan masing-masing kelas tepat 5 siswa dummy baru sesuai rombel saat ini.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#7E3FD3",
      cancelButtonColor: "#cbd4e1",
      confirmButtonText: "Ya, Regenerasi!",
      cancelButtonText: "Batal",
      customClass: {
        popup: "rounded-3xl"
      }
    }).then((result) => {
      if (result.isConfirmed) {
        apiService.ensureDummySiswaInitialized(true);
        loadSettingsAndProfile();
        window.dispatchEvent(new CustomEvent("schoolSettingsChanged"));
        Swal.fire({
          icon: "success",
          title: "Berhasil",
          text: "Data siswa dummy berhasil diatur ulang menjadi masing-masing rombel tepat 5 siswa!",
          confirmButtonColor: "#7E3FD3",
          customClass: {
            popup: "rounded-3xl"
          }
        });
      }
    });
  };

  const handleTeacherPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      Swal.fire("Ukuran Terlalu Besar", "Foto profil harus di bawah 1MB.", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const uploadRes = await apiService.uploadPhoto(base64, file.name);
        if (uploadRes.success && uploadRes.url) {
          setTeacherData((prev: any) => ({ ...prev, "Photo URL": uploadRes.url }));
        } else {
          setTeacherData((prev: any) => ({ ...prev, "Photo URL": base64 }));
        }
      } catch (err) {
        setTeacherData((prev: any) => ({ ...prev, "Photo URL": base64 }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Find latest list of gurus to save properly or update localized item
      const list = await apiService.getData(EntityType.GURU);
      let match = list.find((g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === teacherData["Nama Lengkap"].trim().toLowerCase());
      
      const recordID = match?.ID || match?.id || teacherData.ID || teacherData.id || `G_${Date.now()}`;
      
      const payload = {
        ...teacherData,
        id: recordID,
        ID: recordID
      };

      const res = await apiService.saveData(EntityType.GURU, payload, match ? recordID : undefined);
      if (res.success) {
        // Sync credentials in local storage
        localStorage.setItem("sisd_username", payload["Nama Lengkap"]);
        if (payload["Photo URL"]) {
          localStorage.setItem("sisd_avatar", payload["Photo URL"]);
        }
        dispatchNavbarSync();

        Swal.fire({
          icon: "success",
          title: "Profil Diperbarui",
          text: "Data Profil Guru Anda berhasil disimpan!",
          confirmButtonColor: "#7E3FD3",
          background: "#fff",
          customClass: {
            popup: "rounded-3xl"
          }
        });
      }
    } catch (err) {
      Swal.fire("Gagal", "Terjadi kesalahan saat mendata Profil Guru.", "error");
    }
  };

  const handleDownloadExcel = () => {
    try {
      const dataToExport: Record<string, string | number>[] = [];
      let fileName = "profile_export";

      if (isTeacher) {
        fileName = `Profil_Guru_${(teacherData["Nama Lengkap"] || "Guru").replace(/\s+/g, "_")}`;
        dataToExport.push(
          { "Data Profil": "Nama Lengkap", "Detil / Nilai": teacherData["Nama Lengkap"] || "-" },
          { "Data Profil": "Jenis Kelamin", "Detil / Nilai": teacherData["L/P"] || "-" },
          { "Data Profil": "Tempat Lahir", "Detil / Nilai": teacherData["Tempat Lahir"] || "-" },
          { "Data Profil": "Tanggal Lahir", "Detil / Nilai": teacherData["Tanggal Lahir"] || "-" },
          { "Data Profil": "Agama", "Detil / Nilai": teacherData["Agama"] || "-" },
          { "Data Profil": "Email Aktif", "Detil / Nilai": teacherData["Email Aktif"] || "-" },
          { "Data Profil": "Alamat", "Detil / Nilai": teacherData["Alamat"] || "-" },
          { "Data Profil": "Status Kepegawaian", "Detil / Nilai": teacherData["Status Guru"] || "-" },
          { "Data Profil": "Jabatan", "Detil / Nilai": teacherData["Jabatan"] || "-" },
          { "Data Profil": "Mengajar di Kelas", "Detil / Nilai": teacherData["Mengajar di"] || "-" },
          { "Data Profil": "Mulai Bekerja", "Detil / Nilai": teacherData["Mulai Bekerja"] || "-" },
          { "Data Profil": "TMT CPNS", "Detil / Nilai": teacherData["TMT CPNS"] || "-" },
          { "Data Profil": "NIP", "Detil / Nilai": teacherData["NIP"] || "-" },
          { "Data Profil": "Karpeg", "Detil / Nilai": teacherData["Karpeg"] || "-" },
          { "Data Profil": "NUPTK", "Detil / Nilai": teacherData["NUPTK"] || "-" },
          { "Data Profil": "Pangkat Golongan", "Detil / Nilai": teacherData["Pangkat Golongan"] || "-" },
          { "Data Profil": "TMT Pangkat Akhir", "Detil / Nilai": teacherData["TMT Pangkat Akhir"] || "-" },
          { "Data Profil": "SK Pangkat Akhir", "Detil / Nilai": teacherData["SK Pangkat Akhir"] || "-" },
          { "Data Profil": "Pendidikan Terakhir", "Detil / Nilai": teacherData["Pendidikan"] || "-" },
          { "Data Profil": "Tahun Lulus", "Detil / Nilai": teacherData["Tahun Lulus"] || "-" }
        );
      } else {
        fileName = `Profil_Sekolah_${(settings["Nama Sekolah"] || "Sekolah").replace(/\s+/g, "_")}`;
        dataToExport.push(
          { "Data Profil": "Nama Sekolah Resmi", "Detil / Nilai": settings["Nama Sekolah"] || "-" },
          { "Data Profil": "Tahun Ajaran Aktif", "Detil / Nilai": settings["Tahun Ajaran"] || "-" },
          { "Data Profil": "NPSN", "Detil / Nilai": settings.NPSN || "-" },
          { "Data Profil": "NSS", "Detil / Nilai": settings.NSS || "-" },
          { "Data Profil": "Alamat Jalan", "Detil / Nilai": settings.Alamat || "-" },
          { "Data Profil": "Desa / Kelurahan", "Detil / Nilai": settings.Desa || "-" },
          { "Data Profil": "Kecamatan", "Detil / Nilai": settings.Kecamatan || "-" },
          { "Data Profil": "Kabupaten / Kota", "Detil / Nilai": settings.Kabupaten || "-" },
          { "Data Profil": "Provinsi", "Detil / Nilai": settings.Provinsi || "-" },
          { "Data Profil": "Email Resmi", "Detil / Nilai": settings.Email || "-" },
          { "Data Profil": "Jumlah Rombel", "Detil / Nilai": settings["Jumlah Rombel"] || "-" },
          { "Data Profil": "Daftar Pilihan Nama Kelas", "Detil / Nilai": settings["Nama Kelas"] || "-" }
        );
      }

      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Profile");
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${fileName}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Gagal mengekspor Excel:", err);
      Swal.fire("Gagal", "Terjadi kesalahan saat mengunduh Excel.", "error");
    }
  };

  const handleDownloadDoc = () => {
    try {
      let fileName = "profile_export";
      let htmlContent = "";

      if (isTeacher) {
        fileName = `Profil_Guru_${(teacherData["Nama Lengkap"] || "Guru").replace(/\s+/g, "_")}`;
        htmlContent = `
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; }
                h2 { text-align: center; color: #4A2475; border-bottom: 2px solid #4A2475; padding-bottom: 5px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                th { background-color: #f2f2f2; font-weight: bold; }
                .title { font-weight: bold; width: 30%; background-color: #f9f9f9; }
              </style>
            </head>
            <body>
              <h2>PROFIL GURU</h2>
              <table>
                <tr><td class="title">Nama Lengkap & Gelar</td><td>${teacherData["Nama Lengkap"] || "-"}</td></tr>
                <tr><td class="title">Jenis Kelamin</td><td>${teacherData["L/P"] === "L" ? "Laki-Laki" : "Perempuan"}</td></tr>
                <tr><td class="title">Tempat Lahir</td><td>${teacherData["Tempat Lahir"] || "-"}</td></tr>
                <tr><td class="title">Tanggal Lahir</td><td>${teacherData["Tanggal Lahir"] || "-"}</td></tr>
                <tr><td class="title">Agama</td><td>${teacherData["Agama"] || "-"}</td></tr>
                <tr><td class="title">Email Aktif</td><td>${teacherData["Email Aktif"] || "-"}</td></tr>
                <tr><td class="title">Alamat</td><td>${teacherData["Alamat"] || "-"}</td></tr>
                <tr><td class="title">Status Kepegawaian</td><td>${teacherData["Status Guru"] || "-"}</td></tr>
                <tr><td class="title">Jabatan</td><td>${teacherData["Jabatan"] || "-"}</td></tr>
                <tr><td class="title">Mengajar di Kelas</td><td>${teacherData["Mengajar di"] || "-"}</td></tr>
                <tr><td class="title">Mulai Bekerja</td><td>${teacherData["Mulai Bekerja"] || "-"}</td></tr>
                <tr><td class="title">TMT CPNS</td><td>${teacherData["TMT CPNS"] || "-"}</td></tr>
                <tr><td class="title">NIP</td><td>${teacherData["NIP"] || "-"}</td></tr>
                <tr><td class="title">Karpeg</td><td>${teacherData["Karpeg"] || "-"}</td></tr>
                <tr><td class="title">NUPTK</td><td>${teacherData["NUPTK"] || "-"}</td></tr>
                <tr><td class="title">Pangkat Golongan</td><td>${teacherData["Pangkat Golongan"] || "-"}</td></tr>
                <tr><td class="title">TMT Pangkat Akhir</td><td>${teacherData["TMT Pangkat Akhir"] || "-"}</td></tr>
                <tr><td class="title">SK Pangkat Akhir</td><td>${teacherData["SK Pangkat Akhir"] || "-"}</td></tr>
                <tr><td class="title">Pendidikan Terakhir</td><td>${teacherData["Pendidikan"] || "-"}</td></tr>
                <tr><td class="title">Tahun Lulus</td><td>${teacherData["Tahun Lulus"] || "-"}</td></tr>
              </table>
            </body>
          </html>
        `;
      } else {
        fileName = `Profil_Sekolah_${(settings["Nama Sekolah"] || "Sekolah").replace(/\s+/g, "_")}`;
        htmlContent = `
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; }
                h2 { text-align: center; color: #4A2475; border-bottom: 2px solid #4A2475; padding-bottom: 5px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                th { background-color: #f2f2f2; font-weight: bold; }
                .title { font-weight: bold; width: 30%; background-color: #f9f9f9; }
              </style>
            </head>
            <body>
              <h2>PROFIL SEKOLAH</h2>
              <table>
                <tr><td class="title">Nama Sekolah Resmi</td><td>${settings["Nama Sekolah"] || "-"}</td></tr>
                <tr><td class="title">Tahun Ajaran Aktif</td><td>${settings["Tahun Ajaran"] || "-"}</td></tr>
                <tr><td class="title">NPSN</td><td>${settings.NPSN || "-"}</td></tr>
                <tr><td class="title">NSS</td><td>${settings.NSS || "-"}</td></tr>
                <tr><td class="title">Alamat Jalan</td><td>${settings.Alamat || "-"}</td></tr>
                <tr><td class="title">Desa / Kelurahan</td><td>${settings.Desa || "-"}</td></tr>
                <tr><td class="title">Kecamatan</td><td>${settings.Kecamatan || "-"}</td></tr>
                <tr><td class="title">Kabupaten / Kota</td><td>${settings.Kabupaten || "-"}</td></tr>
                <tr><td class="title">Provinsi</td><td>${settings.Provinsi || "-"}</td></tr>
                <tr><td class="title">Email Resmi</td><td>${settings.Email || "-"}</td></tr>
                <tr><td class="title">Jumlah Rombel</td><td>${settings["Jumlah Rombel"] || "-"}</td></tr>
                <tr><td class="title">Daftar Pilihan Nama Kelas</td><td>${settings["Nama Kelas"] || "-"}</td></tr>
              </table>
            </body>
          </html>
        `;
      }

      const blob = new Blob(['\ufeff' + htmlContent], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${fileName}.doc`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Gagal mengekspor Doc:", err);
      Swal.fire("Gagal", "Terjadi kesalahan saat mengunduh file Doc.", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-slate-500 font-bold animate-pulse text-sm">MEMUAT PROFIL...</div>
      </div>
    );
  }

  const classList = settings["Nama Kelas"]
    ? settings["Nama Kelas"].split(",").map((s: string) => s.trim()).filter(Boolean)
    : ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];

  const toggleClassSelection = (cls: string) => {
    const currentVal = teacherData["Mengajar di"] || "";
    let selected = currentVal.split(",").map((s: string) => s.trim()).filter(Boolean);
    if (selected.includes(cls)) {
      selected = selected.filter((item: string) => item !== cls);
    } else {
      selected = [...selected, cls];
    }
    setTeacherData((prev: any) => ({
      ...prev,
      "Mengajar di": selected.join(", ")
    }));
  };

  const standardJabatanOptions = ["Guru Kelas", "Guru PAI", "Guru PJOK", "Operator"];

  // ==========================================
  // RENDER INTERFACE 1: PROFIL GURU (TEACHER)
  // ==========================================
  if (isTeacher) {
    return (
      <div className="space-y-8 max-w-5xl mx-auto pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-purple-100 pb-5">
          <div>
            <h2 className="text-3xl font-black text-slate-950 tracking-tight">Profil Guru</h2>
            <p className="text-slate-500 mt-1.5 text-sm">
              Lengkapi dan kelola identitas, nomor kepegawaian, jabatan, pangkat, serta data pendidikan Anda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadExcel}
              type="button"
              className="flex items-center gap-2 px-4 py-2 bg-[#1d6f42] hover:bg-[#155230] text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer shadow-[#1d6f42]/10 select-none border-none"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Unduh Excel</span>
            </button>
            <button
              onClick={handleDownloadDoc}
              type="button"
              className="flex items-center gap-2 px-4 py-2 bg-[#1f5fbf] hover:bg-[#154690] text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer shadow-[#1f5fbf]/10 select-none border-none"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Doc</span>
            </button>
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-2xl border border-emerald-100 shadow-sm text-emerald-750">
              <CheckCircle className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Terverifikasi Aktif</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveTeacher} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN: Photo Upload & Summary Card */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 flex flex-col items-center">
              <h3 className="text-sm font-black text-purple-650 uppercase tracking-widest text-center self-start flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-purple-500" /> Foto Profil Guru
              </h3>

              <div className="relative group">
                <div className="w-60 h-60 rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center overflow-hidden transition-all group-hover:border-purple-300">
                  {teacherData["Photo URL"] ? (
                    <img 
                      src={teacherData["Photo URL"]} 
                      alt="Foto Guru" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer" 
                    />
                  ) : (
                    <div className="flex flex-col items-center text-center p-4">
                      <User className="w-14 h-14 text-slate-300 mb-2" />
                      <span className="text-sm font-bold text-slate-400">Belum Ada Foto</span>
                    </div>
                  )}
                </div>
                <label className="absolute inset-0 bg-slate-950/60 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white gap-2">
                  <Upload className="w-8 h-8" />
                  <span className="text-sm font-bold">Pilih Foto</span>
                  <input type="file" accept="image/*" onChange={handleTeacherPhotoChange} className="hidden" />
                </label>
              </div>

              <p className="text-[10px] text-slate-400 text-center leading-normal max-w-[200px]">
                Upload foto Anda dengan format PNG/JPG maksimal 1MB. Foto ini akan mewakili identitas Anda di dalam sistem.
              </p>

              {teacherData["Photo URL"] && (
                <button
                  type="button"
                  onClick={() => setTeacherData((prev: any) => ({ ...prev, "Photo URL": "" }))}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 rounded-xl transition-all font-bold"
                >
                  <Trash2 className="w-4 h-4" /> Hapus Foto
                </button>
              )}
            </div>

            {/* QUICK STATS WRAP */}
            <div className="bg-slate-55 border border-slate-100 p-6 rounded-3xl shadow-sm text-left space-y-4">
              <p className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Informasi Singkat</p>
              <div className="space-y-2">
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Nama Lengkap</p>
                  <p className="text-sm font-bold text-slate-800">{teacherData["Nama Lengkap"] || "-"}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Jabatan</p>
                  <p className="text-xs font-bold text-purple-700 bg-purple-50 rounded-lg py-1 px-2.5 inline-block mt-0.5">
                    {teacherData["Jabatan"] || "Guru Staf"}
                  </p>
                </div>
                {teacherData["NIP"] && (
                  <div>
                    <p className="text-[9px] uppercase font-bold text-slate-400">NIP Kepegawaian</p>
                    <p className="text-xs font-semibold text-slate-600 font-mono">{teacherData["NIP"]}</p>
                  </div>
                )}
              </div>
            </div>

            {/* CARD: BUAT ATAU GANTI PASSWORD */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm space-y-4 text-left">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-50">
                <div className="p-2 bg-purple-50 text-purple-650 rounded-xl">
                  <Lock className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">Keamanan Akun</h4>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">Buat & Ganti Password</p>
                </div>
              </div>

              <div className="space-y-3">
                {/* New Password input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-0.5">
                    Password Baru
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <Key className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 4 karakter"
                      className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none rounded-xl text-xs font-semibold placeholder:text-slate-400 transition-all text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-0.5">
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <Key className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang password"
                      className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none rounded-xl text-xs font-semibold placeholder:text-slate-400 transition-all text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="button"
                  onClick={handleUpdatePassword}
                  className="w-full mt-2 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-750 hover:to-indigo-750 text-white font-black text-xs rounded-xl tracking-wider uppercase transition-all shadow-md shadow-purple-600/10 active:scale-95 cursor-pointer text-center"
                >
                  Simpan Password
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Five categories of form segments */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* 1. Identitas Guru */}
            <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <h3 className="text-base md:text-lg font-black text-purple-750 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-4">
                <User className="w-5 h-5 text-purple-600" /> 1. Identitas Guru
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    required
                    value={teacherData["Nama Lengkap"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Nama Lengkap": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-sans"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Jenis Kelamin</label>
                  <select
                    value={teacherData["L/P"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "L/P": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all"
                  >
                    <option value="L">Laki-Laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tempat Lahir</label>
                  <input
                    type="text"
                    required
                    value={teacherData["Tempat Lahir"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Tempat Lahir": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tanggal Lahir</label>
                  <input
                    type="date"
                    required
                    value={teacherData["Tanggal Lahir"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Tanggal Lahir": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-mono"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Alamat Lengkap</label>
                  <textarea
                    rows={2}
                    required
                    value={teacherData["Alamat"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Alamat": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all resize-none"
                    placeholder="Alamat Jalan, RT/RW, Dusun..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Email Aktif</label>
                  <input
                    type="email"
                    required
                    value={teacherData["Email Aktif"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Email Aktif": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all"
                    placeholder="nama@email.com"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">No WhatsApp (WA)</label>
                  <input
                    type="text"
                    required
                    value={teacherData["No WA"] || ""}
                    onChange={(e) => setTeacherData({ ...teacherData, "No WA": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all"
                    placeholder="Contoh: 08123456789"
                  />
                </div>
              </div>
            </div>

            {/* 2. Data Kepegawaian */}
            <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <h3 className="text-base md:text-lg font-black text-purple-750 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-4">
                <Briefcase className="w-5 h-5 text-purple-600" /> 2. Data Kepegawaian
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Status Kepegawaian</label>
                  <select
                    value={teacherData["Status Guru"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Status Guru": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-sans"
                  >
                    <option value="PNS">PNS/ASN</option>
                    <option value="PPPK">PPPK</option>
                    <option value="Honorer">Honorer</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Jabatan</label>
                  <select
                    value={standardJabatanOptions.includes(teacherData["Jabatan"]) ? teacherData["Jabatan"] : (teacherData["Jabatan"] ? "Lainnya" : "")}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "Lainnya") {
                        setTeacherData((prev: any) => ({ ...prev, "Jabatan": "Custom" }));
                      } else {
                        setTeacherData((prev: any) => ({ ...prev, "Jabatan": val }));
                      }
                    }}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-sans"
                  >
                    <option value="">-- Pilih Jabatan --</option>
                    <option value="Guru Kelas">Guru Kelas</option>
                    <option value="Guru PAI">Guru PAI</option>
                    <option value="Guru PJOK">Guru PJOK</option>
                    <option value="Operator">Operator</option>
                    <option value="Lainnya">Lainnya (Custom)</option>
                  </select>
                  
                  {(!standardJabatanOptions.includes(teacherData["Jabatan"]) && teacherData["Jabatan"] !== "") && (
                    <input
                      type="text"
                      required
                      placeholder="Masukkan Jabatan Kustom..."
                      value={teacherData["Jabatan"] === "Lainnya" || teacherData["Jabatan"] === "Custom" ? "" : teacherData["Jabatan"]}
                      onChange={(e) => setTeacherData((prev: any) => ({ ...prev, "Jabatan": e.target.value }))}
                      className="mt-2 w-full px-5 py-3 bg-purple-50 border border-purple-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all placeholder-purple-300 font-sans"
                    />
                  )}
                </div>

                <div className="space-y-3">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase block tracking-wide">Mengajar di Kelas (Pilih Satu atau Lebih)</label>
                  <div className="flex flex-wrap gap-2.5 p-4 bg-slate-50 border border-slate-200 rounded-2xl max-h-[160px] overflow-y-auto w-full font-semibold">
                    {classList.length === 0 ? (
                      <span className="text-xs text-slate-400 italic font-sans">Belum ada kelas yang disetting</span>
                    ) : (
                      classList.map((cls: string) => {
                        const isSelected = (teacherData["Mengajar di"] || "")
                          .split(",")
                          .map((s: string) => s.trim())
                          .includes(cls);
                        return (
                          <button
                            key={cls}
                            type="button"
                            onClick={() => toggleClassSelection(cls)}
                            className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-black transition-all border outline-none duration-150 cursor-pointer select-none
                              ${isSelected 
                                ? "bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/10 scale-[1.03]" 
                                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                              }
                            `}
                          >
                            {isSelected && "✓ "}{cls}
                          </button>
                        );
                      })
                    )}
                  </div>
                  {teacherData["Mengajar di"] && (
                    <p className="text-xs text-slate-400 font-bold font-sans">
                      Terpilih: <span className="text-purple-600 font-black">{teacherData["Mengajar di"]}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Mulai Bekerja di Sini</label>
                  <input
                    type="date"
                    value={teacherData["Mulai Bekerja"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Mulai Bekerja": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-mono"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">TMT CPNS / PPPK / PW</label>
                  <input
                    type="date"
                    value={teacherData["TMT CPNS"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "TMT CPNS": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 3. Nomor Identitas Kepegawaian */}
            <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <h3 className="text-base md:text-lg font-black text-purple-750 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-4">
                <Fingerprint className="w-5 h-5 text-purple-600" /> 3. Nomor Identitas Kepegawaian
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">NIP</label>
                  <input
                    type="text"
                    value={teacherData["NIP"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "NIP": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-mono transition-all"
                    placeholder="18 Digit NIP"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Karpeg (Nomor Kartu Pegawai)</label>
                  <input
                    type="text"
                    value={teacherData["Karpeg"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Karpeg": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-mono transition-all"
                    placeholder="Contoh: K12345"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">NUPTK</label>
                  <input
                    type="text"
                    value={teacherData["NUPTK"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "NUPTK": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-mono transition-all"
                    placeholder="16 Digit NUPTK"
                  />
                </div>
              </div>
            </div>

            {/* 4. Data Pangkat dan Golongan */}
            <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <h3 className="text-base md:text-lg font-black text-purple-750 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-4">
                <Award className="w-5 h-5 text-purple-600" /> 4. Data Pangkat dan Golongan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pangkat Golongan</label>
                  <input
                    type="text"
                    value={teacherData["Pangkat Golongan"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Pangkat Golongan": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-sans transition-all"
                    placeholder="Contoh: Pembina - IV/a"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">TMT Pangkat Akhir</label>
                  <input
                    type="date"
                    value={teacherData["TMT Pangkat Akhir"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "TMT Pangkat Akhir": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-mono transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">SK Pangkat Akhir</label>
                  <input
                    type="text"
                    value={teacherData["SK Pangkat Akhir"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "SK Pangkat Akhir": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-sans"
                    placeholder="Nomor SK Pangkat Akhir"
                  />
                </div>
              </div>
            </div>

            {/* 5. Data Pendidikan */}
            <div className="bg-white p-8 md:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
              <h3 className="text-base md:text-lg font-black text-purple-750 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-4">
                <BookOpen className="w-5 h-5 text-purple-600" /> 5. Data Pendidikan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pendidikan Terakhir</label>
                  <input
                    type="text"
                    required
                    value={teacherData["Pendidikan"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Pendidikan": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 transition-all font-sans"
                    placeholder="Contoh: S1 Pendidikan Guru Sekolah Dasar"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tahun Lulus</label>
                  <input
                    type="text"
                    required
                    value={teacherData["Tahun Lulus"]}
                    onChange={(e) => setTeacherData({ ...teacherData, "Tahun Lulus": e.target.value })}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-purple-600 outline-none text-base font-semibold text-slate-800 font-mono transition-all"
                    placeholder="Contoh: 2012"
                  />
                </div>
              </div>
            </div>

            {/* Form Save Button */}
            <div className="pt-4 flex items-center justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-750 hover:to-indigo-750 text-white font-black text-sm rounded-2xl shadow-lg shadow-purple-600/20 hover:scale-[1.02] active:scale-95 transition-all outline-none cursor-pointer"
              >
                <Save className="w-4 h-4" /> Simpan Perubahan Profil Guru
              </button>
            </div>

          </div>
        </form>
      </div>
    );
  }

  // ==========================================
  // RENDER INTERFACE 2: PROFIL SEKOLAH (OPERATOR)
  // ==========================================
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* 1. Header & Title Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-purple-100 pb-5">
        <div>
          <h2 className="text-3xl font-black text-slate-950 tracking-tight">Profil Sekolah</h2>
          <p className="text-slate-500 mt-1.5 text-sm">
            Informasi administrasi resmi, legalitas, lokasi, serta konfigurasi rombel belajar sekolah Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadExcel}
            type="button"
            className="flex items-center gap-2 px-4 py-2 bg-[#1d6f42] hover:bg-[#155230] text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer shadow-[#1d6f42]/10 select-none border-none"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Unduh Excel</span>
          </button>
          <button
            onClick={handleDownloadDoc}
            type="button"
            className="flex items-center gap-2 px-4 py-2 bg-[#1f5fbf] hover:bg-[#154690] text-white font-bold text-xs rounded-xl transition-all shadow cursor-pointer shadow-[#1f5fbf]/10 select-none border-none"
          >
            <FileDown className="w-4 h-4" />
            <span>Unduh Doc</span>
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-2xl border border-purple-100 shadow-sm text-purple-700">
            <CheckCircle className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-600">Sinkron</span>
          </div>
        </div>
      </div>

      {/* 2. Hero Card (School Logo + Name + Crucial Identifiers) */}
      <div className="bg-gradient-to-br from-slate-905 to-indigo-950 text-white rounded-3xl p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 -translate-y-6 translate-x-6 opacity-10">
          <School className="w-64 h-64" />
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
          <div className="w-32 h-32 bg-white/10 backdrop-blur border border-white/20 rounded-3xl flex items-center justify-center overflow-hidden flex-shrink-0 p-3 shadow-inner">
            {settings.Logo ? (
              <img 
                src={settings.Logo} 
                alt="Logo Sekolah" 
                className="w-full h-full object-contain" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <School className="w-16 h-16 text-slate-300" />
            )}
          </div>

          <div className="text-center md:text-left space-y-3">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {settings["Nama Sekolah"] || "Nama Sekolah Belum Diatur"}
            </h1>
            <p className="text-indigo-200 text-sm font-medium">
              Situs administrasi profil sekolah, diolah terpusat dari halaman Pengaturan.
            </p>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1.5">
              <span className="px-3.5 py-1.5 bg-white/10 border border-white/15 text-indigo-100 text-[11px] font-black uppercase tracking-wider rounded-xl">
                NPSN: <span className="text-white font-mono">{settings.NPSN || "-"}</span>
              </span>
              <span className="px-3.5 py-1.5 bg-white/10 border border-white/15 text-indigo-100 text-[11px] font-black uppercase tracking-wider rounded-xl">
                NSS: <span className="text-white font-mono">{settings.NSS || "-"}</span>
              </span>
              <span className="px-3.5 py-1.5 bg-amber-500/20 border border-amber-500/30 text-amber-200 text-[11px] font-black uppercase tracking-wider rounded-xl">
                TA: <span className="text-amber-100">{settings["Tahun Ajaran"] || "-"}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bento Grid Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Card Left: Alamat & Kontak */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="bg-purple-50 p-2.5 rounded-2xl text-purple-600">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Lokasi & Kontak</h3>
              <p className="text-xs text-slate-400">Informasi alamat geografis resmi sekolah</p>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2">
              <span className="text-slate-400 font-bold">Alamat Jalan</span>
              <span className="col-span-2 text-slate-800 font-semibold">{settings.Alamat || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3.5">
              <span className="text-slate-400 font-bold">Desa / Kel.</span>
              <span className="col-span-2 text-slate-800 font-semibold">{settings.Desa || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3.5">
              <span className="text-slate-400 font-bold">Kecamatan</span>
              <span className="col-span-2 text-slate-800 font-semibold">{settings.Kecamatan || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3.5">
              <span className="text-slate-400 font-bold">Kabupaten</span>
              <span className="col-span-2 text-slate-800 font-semibold">{settings.Kabupaten || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3.5">
              <span className="text-slate-400 font-bold">Provinsi</span>
              <span className="col-span-2 text-slate-800 font-semibold">{settings.Provinsi || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3.5">
              <span className="text-slate-400 font-bold">Email Sekolah</span>
              <span className="col-span-2 text-purple-700 font-mono font-bold hover:underline select-all">
                {settings.Email ? (
                  <a href={`mailto:${settings.Email}`} className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    {settings.Email}
                  </a>
                ) : "-"}
              </span>
            </div>
          </div>
        </div>

        {/* Card Right: Rombel & Kelas */}
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="bg-purple-50 p-2.5 rounded-2xl text-purple-650">
              <School className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Rombongan Belajar (Rombel)</h3>
              <p className="text-xs text-slate-400">Daftar kelas aktif yang didaftarkan</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Jumlah Rombel</span>
              <span className="px-3.5 py-1.5 bg-purple-600 text-white text-sm font-black font-mono rounded-xl shadow-md shadow-purple-600/10">
                {settings["Jumlah Rombel"] || "0"} Kelas
              </span>
            </div>

            <div className="space-y-2.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block font-sans">Daftar Rombel / Pilihan Kelas</label>
              <div className="flex flex-wrap gap-2.5 max-h-[190px] overflow-y-auto pr-1">
                {classList.length === 0 ? (
                  <span className="text-xs text-slate-400 italic">Belum ada rombel yang dikonfigurasi.</span>
                ) : (
                  classList.map((clsName: string, idx: number) => (
                    <div 
                      key={idx} 
                      className="flex items-center gap-2.5 px-3.5 py-2 bg-purple-50/50 hover:bg-purple-50 border border-purple-100/50 rounded-xl transition-all duration-150 shadow-sm font-sans"
                    >
                      <span className="text-xs font-extrabold text-slate-800">{clsName}</span>
                      <span className="px-2 py-0.5 bg-purple-200/60 text-purple-800 text-[9px] font-black uppercase tracking-wider rounded-md">
                        5 Siswa Dummy
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <p className="text-[10px] text-slate-400 font-medium leading-normal italic font-sans">
              * Masing-masing kelas di atas secara otomatis didedikasikan tepat 5 data siswa dummy (Aktif) guna mempermudah simulasi dan visualisasi laporan berkala.
            </p>
          </div>
        </div>

      </div>

      {/* 4. Settings Callout & Action Bar */}
      {isKepsek && (
        <div className="bg-purple-50/50 border border-purple-100/80 rounded-3xl p-7 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 md:max-w-xl text-center md:text-left">
            <h4 className="text-sm font-extrabold text-purple-950 flex items-center justify-center md:justify-start gap-2">
              <Shield className="w-4 h-4 text-purple-600" />
              Integrasi Sinkronis Data Siswa
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Perubahan nama-nama Kelas / Rombel hanya dapat diatur melalui halaman **Pengaturan Sekolah**. Menekan regenerasi di bawah akan menyesuaikan nama-nama kelas seluruh siswa dummy secara instan.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate("/pengaturan")}
              className="flex items-center gap-2 px-5 py-3 w-full sm:w-auto text-center justify-center bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl transition-all shadow shadow-purple-600/10 active:scale-95 select-none cursor-pointer"
            >
              <span>Ubah Profil di Pengaturan</span>
              <span className="text-purple-200 font-black">➔</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
