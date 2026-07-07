import { useEffect, useState } from "react";
import { apiService, EntityType } from "@/src/lib/apiService";
import DataTable from "@/src/components/DataTable";
import Swal from "sweetalert2";
import { Trash2, Edit3, UserCircle, Briefcase, GraduationCap, MapPin, Calendar, Users, User, FileText, Download, ChevronDown, FileSpreadsheet, Image, Printer, FileDown, Eye, MoreVertical } from "lucide-react";
import { cn, formatDate } from "@/src/lib/utils";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

// Helper functions for jabatan options
const getJabatanOptions = (): string[] => {
  const stored = localStorage.getItem("jabatan_options");
  let optionsList: string[] = ["Kepala Sekolah", "Operator", "Guru Kelas", "Guru PAI", "Guru PJOK"];
  if (stored) {
    try {
      optionsList = JSON.parse(stored);
    } catch (e) {
      // ignore
    }
  } else {
    localStorage.setItem("jabatan_options", JSON.stringify(optionsList));
  }
  return optionsList;
};

const saveJabatanOptions = (options: string[]) => {
  localStorage.setItem("jabatan_options", JSON.stringify(options));
};

export default function Guru() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [previewGuru, setPreviewGuru] = useState<any | null>(null);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [profileScale, setProfileScale] = useState(0.68);

  useEffect(() => {
    const updateScale = () => {
      const w = window.innerWidth;
      if (w < 360) {
        setProfileScale(0.32);
      } else if (w < 400) {
        setProfileScale(0.36);
      } else if (w < 480) {
        setProfileScale(0.42);
      } else if (w < 640) {
        setProfileScale(0.48);
      } else if (w < 768) {
        setProfileScale(0.55);
      } else if (w < 1024) {
        setProfileScale(0.62);
      } else {
        setProfileScale(0.68);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [previewGuru]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".actions-dropdown-container")) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiService.getData(EntityType.GURU);
      setData(res);
      
      const schoolSettings = await apiService.getSettings();
      if (schoolSettings) {
        setSettings(schoolSettings);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatIndoDate = (dateStr: string) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) {
      return dateStr;
    }
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const getSchoolAddress = () => {
    if (!settings) return "Jl. Katapang - Andir Km 5 Ds Sukamukti Kec. Katapang Kab. Bandung 40971";
    const parts = [
      settings["Alamat"],
      settings["Desa"] ? `Ds. ${settings["Desa"]}` : "",
      settings["Kecamatan"] ? `Kec. ${settings["Kecamatan"]}` : "",
      settings["Kabupaten"] ? settings["Kabupaten"] : "",
      settings["Provinsi"] ? settings["Provinsi"] : ""
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "Jl. Katapang - Andir Km 5 Ds Sukamukti Kec. Katapang Kab. Bandung 40971";
  };

  const logoSvg = `<svg viewBox="0 0 100 100" style="width: 85px; height: 85px; filter: drop-shadow(0px 2px 4px rgba(0,0,0,0.15));">
    <circle cx="50" cy="50" r="46" fill="#1b5e20" stroke="#f8fafc" stroke-width="2" />
    <circle cx="50" cy="50" r="39" fill="none" stroke="#fec844" stroke-width="1.5" stroke-dasharray="2 1" />
    <circle cx="50" cy="50" r="24" fill="#2e7d32" stroke="#fec844" stroke-width="1" />
    <path d="M 50,32 C 40,32 35,40 35,58 C 35,66 45,68 50,68 C 55,68 65,66 65,58 C 65,40 60,32 50,32 Z" fill="#1b5e20" stroke="#ffffff" stroke-width="1.5" />
    <path d="M 40,58 Q 45,56 50,58 Q 55,54 60,58 L 60,46 Q 55,42 50,46 Q 45,42 40,46 Z" fill="#ffffff" />
    <path d="M 50,46 L 50,58" stroke="#1b5e20" stroke-width="1" />
    <path d="M 50,36 L 52,40 L 56,41 L 53,44 L 54,48 L 50,46 L 46,48 L 47,44 L 44,41 L 48,40 Z" fill="#fec844" />
    <path id="upperPath" d="M 17,50 A 33,33 0 0,1 83,50" fill="none" />
    <path id="lowerPath" d="M 83,50 A 33,33 0 0,1 17,50" fill="none" />
    <text font-family="sans-serif" font-weight="950" font-size="7" fill="#ffffff">
      <textPath href="#upperPath" startOffset="50%" text-anchor="middle">SDN SEKEPEURIS 02</textPath>
    </text>
    <text font-family="sans-serif" font-weight="900" font-size="4.8" fill="#ffffff">
      <textPath href="#lowerPath" startOffset="50%" text-anchor="middle">CERDAS SEHAT DAN TERAMPIL</textPath>
    </text>
  </svg>`;

  // Helper to generate fallback Initials SVG Data URL (Base64) - fully compatible with canvas print engine
  const getInitialsSvgDataUrl = (name: string) => {
    const initials = name ? name.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase() : "G";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      <rect width="100" height="100" fill="#E6D0FC" />
      <text x="50" y="55" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="34" font-weight="bold" fill="#35134F" dominant-baseline="middle" text-anchor="middle">${initials}</text>
    </svg>`;
    return `data:image/svg+xml;base64,${window.btoa(unescape(encodeURIComponent(svg)))}`;
  };

  // Helper to generate fallback School Logo SVG Data URL (Base64) - safe for html2canvas
  const getSchoolLogoSvgDataUrl = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      <circle cx="50" cy="50" r="45" fill="#1b5e20" stroke="#fec844" stroke-width="3" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="#ffffff" stroke-dasharray="3 3" />
      <path d="M 50,28 L 72,36 L 50,44 L 28,36 Z" fill="#ffffff" />
      <path d="M 39,40 L 39,52 C 39,58 61,58 61,52 L 61,40" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />
      <path d="M 72,36 L 72,50" fill="none" stroke="#fec844" stroke-width="2" />
      <circle cx="72" cy="50" r="2.5" fill="#fec844" />
    </svg>`;
    return `data:image/svg+xml;base64,${window.btoa(unescape(encodeURIComponent(svg)))}`;
  };

  const downloadProfileAsPDF = async (guru: any) => {
    if (!guru) return;

    Swal.fire({
      title: "Menyiapkan Dokumen",
      text: "Mohon tunggu sebentar...",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    // Helper to convert images to base64 securely
    const convertImgToBase64 = async (url: string): Promise<string> => {
      if (!url) return "";
      if (url.startsWith("data:")) return url;
      try {
        const response = await fetch(url, { mode: "cors" });
        if (!response.ok) return "";
        const blob = await response.blob();
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = () => {
            resolve("");
          };
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.warn("Gagal konversi gambar ke Base64 via CORS:", e);
        return "";
      }
    };

    let originalLogoSrc = "";
    let originalPhotoSrc = "";
    let schoolLogoImg: HTMLImageElement | null = null;
    let teacherPhotoImg: HTMLImageElement | null = null;

    try {
      const element = document.getElementById("hidden-printable-profile-card");
      if (!element) {
        throw new Error("Elemen profil tidak ditemukan.");
      }

      // Convert school logo
      schoolLogoImg = element.querySelector(".school-logo-pdf") as HTMLImageElement | null;
      if (schoolLogoImg && schoolLogoImg.src) {
        // Keep real original src
        originalLogoSrc = schoolLogoImg.getAttribute("src") || schoolLogoImg.src;
        if (!originalLogoSrc.startsWith("data:")) {
          const base64Logo = await convertImgToBase64(originalLogoSrc);
          if (base64Logo) {
            schoolLogoImg.src = base64Logo;
          } else {
            schoolLogoImg.src = getSchoolLogoSvgDataUrl();
          }
        }
      }

      // Convert teacher photo
      teacherPhotoImg = element.querySelector(".teacher-photo-pdf") as HTMLImageElement | null;
      if (teacherPhotoImg && teacherPhotoImg.src) {
        originalPhotoSrc = teacherPhotoImg.getAttribute("src") || teacherPhotoImg.src;
        if (!originalPhotoSrc.startsWith("data:")) {
          const base64Photo = await convertImgToBase64(originalPhotoSrc);
          if (base64Photo) {
            teacherPhotoImg.src = base64Photo;
          } else {
            teacherPhotoImg.src = getInitialsSvgDataUrl(guru["Nama Lengkap"]);
          }
        }
      }

      // Pause briefly to let browser process DOM changes
      await new Promise((resolve) => setTimeout(resolve, 300));

      const imgs = element.querySelectorAll("img");
      const imgPromises = Array.from(imgs).map((img) => {
        return new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
          } else {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          }
        });
      });
      await Promise.all(imgPromises);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 793,
        windowHeight: 1122,
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Profil_Guru_${guru["Nama Lengkap"] || "Dokumen"}.pdf`);

      Swal.close();
      
      Swal.fire({
        icon: "success",
        title: "Selesai",
        text: "Dokumen berhasil diunduh!",
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      console.error("Gagal mengunduh PDF:", err);
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "Gagal Mengunduh",
        text: "Terjadi kesalahan saat memproses dokumen PDF. Silakan coba kembali."
      });
    } finally {
      // Revert src settings to leave preview screen pristine and loadable
      if (schoolLogoImg && originalLogoSrc) {
        schoolLogoImg.src = originalLogoSrc;
      }
      if (teacherPhotoImg && originalPhotoSrc) {
        teacherPhotoImg.src = originalPhotoSrc;
      }
    }
  };

  const printProfileAsPDF = (guru: any) => {
    if (!guru) return;
    window.print();
  };

  const exportProfileAsImage = async (guru: any) => {
    if (!guru) return;

    Swal.fire({
      title: "Menyiapkan Gambar",
      text: "Mohon tunggu sebentar...",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    const convertImgToBase64 = async (url: string): Promise<string> => {
      if (!url) return "";
      if (url.startsWith("data:")) return url;
      try {
        const response = await fetch(url, { mode: "cors" });
        if (!response.ok) return "";
        const blob = await response.blob();
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => resolve("");
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.warn("Gagal konversi gambar ke Base64 via CORS:", e);
        return "";
      }
    };

    let originalLogoSrc = "";
    let originalPhotoSrc = "";
    let schoolLogoImg: HTMLImageElement | null = null;
    let teacherPhotoImg: HTMLImageElement | null = null;

    try {
      const element = document.getElementById("hidden-printable-profile-card");
      if (!element) {
        throw new Error("Elemen profil tidak ditemukan.");
      }

      // Convert school logo
      schoolLogoImg = element.querySelector(".school-logo-pdf") as HTMLImageElement | null;
      if (schoolLogoImg && schoolLogoImg.src) {
        originalLogoSrc = schoolLogoImg.getAttribute("src") || schoolLogoImg.src;
        if (!originalLogoSrc.startsWith("data:")) {
          const base64Logo = await convertImgToBase64(originalLogoSrc);
          if (base64Logo) {
            schoolLogoImg.src = base64Logo;
          } else {
            schoolLogoImg.src = getSchoolLogoSvgDataUrl();
          }
        }
      }

      // Convert teacher photo
      teacherPhotoImg = element.querySelector(".teacher-photo-pdf") as HTMLImageElement | null;
      if (teacherPhotoImg && teacherPhotoImg.src) {
        originalPhotoSrc = teacherPhotoImg.getAttribute("src") || teacherPhotoImg.src;
        if (!originalPhotoSrc.startsWith("data:")) {
          const base64Photo = await convertImgToBase64(originalPhotoSrc);
          if (base64Photo) {
            teacherPhotoImg.src = base64Photo;
          } else {
            teacherPhotoImg.src = getInitialsSvgDataUrl(guru["Nama Lengkap"]);
          }
        }
      }

      // Pause briefly to let browser process DOM changes
      await new Promise((resolve) => setTimeout(resolve, 300));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 793,
        windowHeight: 1122,
      });

      const imgData = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = imgData;
      link.download = `Profil_Guru_${guru["Nama Lengkap"] || "Dokumen"}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      Swal.close();
      Swal.fire({
        icon: "success",
        title: "Selesai",
        text: "Gambar berhasil disimpan!",
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      console.error("Gagal mengekspor Gambar:", err);
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "Gagal Ekspor",
        text: "Terjadi kesalahan saat memproses gambar. Silakan coba kembali."
      });
    } finally {
      // Revert src settings to leave preview screen pristine and loadable
      if (schoolLogoImg && originalLogoSrc) {
        schoolLogoImg.src = originalLogoSrc;
      }
      if (teacherPhotoImg && originalPhotoSrc) {
        teacherPhotoImg.src = originalPhotoSrc;
      }
    }
  };

  const exportProfileAsWord = (guru: any) => {
    if (!guru) return;
    try {
      const filename = `Profil_Guru_${guru["Nama Lengkap"].replace(/\s+/g, "_")}.doc`;
      const content = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <title>Profil Guru - ${guru["Nama Lengkap"]}</title>
          <style>
            body { font-family: 'Arial', sans-serif; color: #333; line-height: 1.6; }
            .header { background-color: #331558; color: white; padding: 20px; text-align: center; border-bottom: 4px solid #fec844; }
            .section { background-color: #E6D0FC; padding: 8px 15px; margin-top: 20px; margin-bottom: 10px; font-weight: bold; color: #35134F; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            td { padding: 8px; vertical-align: top; border-bottom: 1px solid #eee; }
            .label { font-weight: bold; color: #35134F; width: 180px; }
            .colon { width: 15px; }
            .footer { margin-top: 30px; text-align: center; font-size: 10px; color: #666; border-top: 1px solid #ccc; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0; text-transform:uppercase;">PROFIL GURU</h2>
            <h3 style="margin:5px 0 0 0;">${(settings?.["Nama Sekolah"] || "SD NEGERI SEKEPEURIS 02").toUpperCase()}</h3>
          </div>
          
          <div class="section">INFORMASI PRIBADI</div>
          <table>
            <tr>
              <td class="label">Nama Lengkap</td>
              <td class="colon">:</td>
              <td><b>${guru["Nama Lengkap"] || "-"}</b></td>
            </tr>
            <tr>
              <td class="label">Jenis Kelamin</td>
              <td class="colon">:</td>
              <td>${(guru["L/P"] === "L" || guru.L_P === "L") ? "Laki-laki" : "Perempuan"}</td>
            </tr>
            <tr>
              <td class="label">Tempat Lahir</td>
              <td class="colon">:</td>
              <td>${guru["Tempat Lahir"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Tanggal Lahir</td>
              <td class="colon">:</td>
              <td>${formatIndoDate(guru["Tanggal Lahir"])}</td>
            </tr>
            <tr>
              <td class="label">Alamat</td>
              <td class="colon">:</td>
              <td>${guru["Alamat"] || "-"}</td>
            </tr>
          </table>

          <div class="section">INFORMASI KEPEGAWAIAN</div>
          <table>
            <tr>
              <td class="label">Jabatan</td>
              <td class="colon">:</td>
              <td>${guru["Jabatan"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Mengajar</td>
              <td class="colon">:</td>
              <td>${guru["Mengajar di"] || guru["Mengajar"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">NIP</td>
              <td class="colon">:</td>
              <td>${guru["NIP"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">NUPTK</td>
              <td class="colon">:</td>
              <td>${guru["NUPTK"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Karpeg</td>
              <td class="colon">:</td>
              <td>${guru["Karpeg"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Status</td>
              <td class="colon">:</td>
              <td>${guru["Status Guru"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Golongan</td>
              <td class="colon">:</td>
              <td>${guru["Pangkat Golongan"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Mulai Bekerja</td>
              <td class="colon">:</td>
              <td>${formatIndoDate(guru["Mulai Bekerja"])}</td>
            </tr>
            <tr>
              <td class="label">TMT CPNS</td>
              <td class="colon">:</td>
              <td>${formatIndoDate(guru["TMT CPNS"])}</td>
            </tr>
            <tr>
              <td class="label">TMT Pangkat Akhir</td>
              <td class="colon">:</td>
              <td>${formatIndoDate(guru["TMT Pangkat Akhir"])}</td>
            </tr>
            <tr>
              <td class="label">SK Pangkat Akhir</td>
              <td class="colon">:</td>
              <td>${guru["SK Pangkat Akhir"] || "-"}</td>
            </tr>
          </table>

          <div class="section">PENDIDIKAN TERAKHIR</div>
          <table>
            <tr>
              <td class="label">Pendidikan</td>
              <td class="colon">:</td>
              <td>${guru["Pendidikan"] || "-"}</td>
            </tr>
            <tr>
              <td class="label">Tahun Lulus</td>
              <td class="colon">:</td>
              <td>${guru["Tahun Lulus"] || "-"}</td>
            </tr>
          </table>

          <div class="footer">
            <p>${getSchoolAddress()}</p>
          </div>
        </body>
        </html>
      `;

      const blob = new Blob(['\ufeff' + content], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      Swal.fire({
        icon: "success",
        title: "Selesai",
        text: "Berhasil diekspor ke Word!",
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Gagal Ekspor",
        text: "Terjadi kesalahan saat mengekspor ke Word."
      });
    }
  };

  const exportProfileAsExcel = (guru: any) => {
    if (!guru) return;
    try {
      const formattedData = {
        "Nama Lengkap": guru["Nama Lengkap"] || "-",
        "Jenis Kelamin": (guru["L/P"] === "L" || guru.L_P === "L") ? "Laki-laki" : "Perempuan",
        "Tempat Lahir": guru["Tempat Lahir"] || "-",
        "Tanggal Lahir": formatIndoDate(guru["Tanggal Lahir"]),
        "Alamat": guru["Alamat"] || "-",
        "Jabatan": guru["Jabatan"] || "-",
        "Mengajar": guru["Mengajar di"] || guru["Mengajar"] || "-",
        "NIP": guru["NIP"] || "-",
        "NUPTK": guru["NUPTK"] || "-",
        "Karpeg": guru["Karpeg"] || "-",
        "Status": guru["Status Guru"] || "-",
        "Golongan": guru["Pangkat Golongan"] || "-",
        "Mulai Kerja": formatIndoDate(guru["Mulai Bekerja"]),
        "TMT CPNS": formatIndoDate(guru["TMT CPNS"]),
        "TMT Pangkat Akhir": formatIndoDate(guru["TMT Pangkat Akhir"]),
        "SK Pangkat Akhir": guru["SK Pangkat Akhir"] || "-",
        "Pendidikan": guru["Pendidikan"] || "-",
        "Tahun Lulus": guru["Tahun Lulus"] || "-",
      };

      const ws = XLSX.utils.json_to_sheet([formattedData]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Profil Guru");
      XLSX.writeFile(wb, `Profil_Guru_${guru["Nama Lengkap"].replace(/\s+/g, "_")}.xlsx`);

      Swal.fire({
        icon: "success",
        title: "Selesai",
        text: "Berhasil diekspor ke Excel!",
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Gagal Ekspor",
        text: "Terjadi kesalahan saat mengekspor ke Excel."
      });
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Hapus Data?',
      text: "Data yang dihapus tidak dapat dikembalikan!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        const res = await apiService.deleteData(EntityType.GURU, id);
        if (res.success) {
          Swal.fire('Terhapus!', 'Data guru telah dihapus.', 'success');
          loadData();
        }
      } catch (err) {
        Swal.fire('Gagal', 'Gagal menghapus data', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteMultiple = async (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const result = await Swal.fire({
      title: `Hapus ${ids.length} Data Terpilih?`,
      text: "Data yang dihapus tidak dapat dikembalikan!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus Semua!',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      setLoading(true);
      try {
        let successCount = 0;
        for (const id of ids) {
          const res = await apiService.deleteData(EntityType.GURU, id);
          if (res.success) {
            successCount++;
          }
        }
        Swal.fire('Terhapus!', `${successCount} data guru berhasil dihapus.`, 'success');
        loadData();
      } catch (err) {
        Swal.fire('Gagal', 'Terjadi kesalahan saat menghapus data terpilih', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const showForm = async (existingData?: any) => {
    const isEdit = !!existingData;
    
    const { value: formValues } = await Swal.fire({
      title: isEdit ? 'Edit Data Guru' : 'Tambah Data Guru',
      width: '950px',
      html: `
        <div class="text-left p-1 overflow-y-auto max-h-[75vh] space-y-6">
          
          <!-- Photo Section -->
          <div class="space-y-2">
            <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-widest block font-sans">Pas Foto Terbaru (Photo)</label>
            <div class="flex flex-col sm:flex-row items-center gap-6 p-4 bg-slate-50 border-2 border-dashed border-slate-200 hover:border-purple-300 rounded-2xl transition-colors">
               <img id="swal-img-preview" src="${existingData?.["Photo URL"] || 'https://api.dicebear.com/7.x/initials/svg?seed=Guru'}" class="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-white shadow-md">
               <div class="flex-1 w-full space-y-2">
                 <input id="swal-file" type="file" class="swal2-file !m-0 !w-full !text-base !p-2 !border-slate-200 !rounded-xl cursor-pointer" accept="image/*">
                 <p class="text-xs text-slate-400 font-medium leading-normal">* Pilih berkas foto baru jika ingin mengganti atau mengunggah foto profil guru (Maks 1MB).</p>
               </div>
            </div>
          </div>

          <!-- Section 1: Identitas Guru -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>👤 1. Identitas Guru</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Nama Lengkap</label>
                <input id="swal-nama" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Nama Lengkap"] || ''}" placeholder="Nama Lengkap & Gelar">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">L/P</label>
                <select id="swal-lp" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                  <option value="L" ${existingData?.["L/P"] === 'L' || existingData?.L_P === 'L' ? 'selected' : ''}>Laki-laki (L)</option>
                  <option value="P" ${existingData?.["L/P"] === 'P' || existingData?.L_P === 'P' ? 'selected' : ''}>Perempuan (P)</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tempat Lahir</label>
                <input id="swal-tempat" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tempat Lahir"] || ''}" placeholder="Kota Lahir">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tanggal Lahir (DD-MM-YYYY)</label>
                <input id="swal-tgl-lahir" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tanggal Lahir"] || ''}">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Agama</label>
                <select id="swal-agama" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                  <option value="" ${!existingData?.["Agama"] ? 'selected' : ''}>- Pilih Agama -</option>
                  <option value="Islam" ${existingData?.["Agama"] === 'Islam' ? 'selected' : ''}>Islam</option>
                  <option value="Kristen" ${existingData?.["Agama"] === 'Kristen' ? 'selected' : ''}>Kristen (Protestan)</option>
                  <option value="Katolik" ${existingData?.["Agama"] === 'Katolik' ? 'selected' : ''}>Katolik</option>
                  <option value="Hindu" ${existingData?.["Agama"] === 'Hindu' ? 'selected' : ''}>Hindu</option>
                  <option value="Buddha" ${existingData?.["Agama"] === 'Buddha' ? 'selected' : ''}>Buddha</option>
                  <option value="Konghucu" ${existingData?.["Agama"] === 'Konghucu' ? 'selected' : ''}>Konghucu</option>
                </select>
              </div>
              <div class="space-y-1.5 md:col-span-2">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Alamat</label>
                <textarea id="swal-alamat" class="swal2-textarea !m-0 !w-full !text-base !p-3.5 !rounded-xl !h-[80px] resize-none" placeholder="Alamat Lengkap">${existingData?.["Alamat"] || ''}</textarea>
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Email Aktif</label>
                <input id="swal-email-aktif" type="email" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Email Aktif"] || ''}" placeholder="nama@email.com">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">No WhatsApp (WA)</label>
                <input id="swal-no-wa" type="text" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["No WA"] || ''}" placeholder="Contoh: 08123456789">
              </div>
            </div>
          </div>

          <!-- Section 2: Data Kepegawaian -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>💼 2. Data Kepegawaian</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5 md:col-span-2">
                <div class="flex justify-between items-center mb-1">
                  <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Jabatan</label>
                  <button type="button" id="btn-manage-jabatan" class="text-xs font-black text-purple-600 hover:text-purple-800 transition-colors cursor-pointer flex items-center gap-1 bg-transparent border-none">
                    ⚙️ Kelola Pilihan
                  </button>
                </div>
                <div class="relative">
                  <select id="swal-jabatan-select" class="swal2-select !m-0 !w-full !text-base !h-[50px] !p-3 !border-slate-200 !rounded-xl animate-fade-in">
                    <!-- Handled dynamically -->
                  </select>
                </div>

                <!-- Manage options panel (hidden by default) -->
                <div id="panel-manage-jabatan" class="hidden p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 mt-2">
                  <p class="text-xs font-bold text-slate-500 uppercase text-left">Kelola Pilihan Jabatan:</p>
                  <div class="flex gap-2">
                    <input id="input-new-jabatan" class="swal2-input !m-0 !text-xs !p-2 !h-10 flex-1" placeholder="Pilihan baru">
                    <button type="button" id="btn-add-jabatan" class="bg-purple-600 hover:bg-purple-700 text-white rounded-xl px-4 text-xs font-bold transition">Tambah</button>
                  </div>
                  <div class="space-y-1.5 max-h-[120px] overflow-y-auto" id="list-jabatan-options">
                    <!-- Handled dynamically -->
                  </div>
                </div>
              </div>

              <div class="space-y-2 md:col-span-2">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide block">Mengajar di Kelas (Pilih Satu atau Lebih)</label>
                <div id="swal-class-list-container" class="flex flex-wrap gap-2.5 p-4 bg-slate-50 border border-slate-200 rounded-2xl max-h-[160px] overflow-y-auto w-full">
                  <!-- Handled dynamically -->
                </div>
                <input type="hidden" id="swal-mengajar" value="${existingData?.["Mengajar di"] || ''}">
                <p class="text-xs text-slate-400 font-bold font-sans mt-1">
                  Terpilih: <span id="swal-mengajar-preview" class="text-purple-600 font-black">${existingData?.["Mengajar di"] || '-'}</span>
                </p>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Status Guru</label>
                <select id="swal-status" class="swal2-select !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl">
                  <option value="PNS" ${existingData?.["Status Guru"] === 'PNS' ? 'selected' : ''}>PNS</option>
                  <option value="PPPK" ${existingData?.["Status Guru"] === 'PPPK' ? 'selected' : ''}>PPPK</option>
                  <option value="Honorer" ${existingData?.["Status Guru"] === 'Honorer' ? 'selected' : ''}>Honorer</option>
                </select>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Mulai Bekerja (DD-MM-YYYY)</label>
                <input id="swal-mulai" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Mulai Bekerja"] || ''}">
              </div>
            </div>
          </div>

          <!-- Section 3: Nomor Identitas Guru -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>💳 3. Nomor Identitas Guru</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">NIP</label>
                <input id="swal-nip" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["NIP"] || ''}" placeholder="NIP">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">NUPTK</label>
                <input id="swal-nuptk" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["NUPTK"] || ''}" placeholder="NUPTK">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Karpeg</label>
                <input id="swal-karpeg" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Karpeg"] || ''}" placeholder="Karpeg">
              </div>
            </div>
          </div>

          <!-- Section 4: Data Pangkat dan Golongan -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>🎖️ 4. Data Pangkat dan Golongan</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pangkat Golongan</label>
                <input id="swal-golongan" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Pangkat Golongan"] || ''}" placeholder="Contoh: III/b">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">TMT CPNS (DD-MM-YYYY)</label>
                <input id="swal-tmt-cpns" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["TMT CPNS"] || ''}">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">TMT Pangkat Akhir (DD-MM-YYYY)</label>
                <input id="swal-tmt-pangkat" type="date" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["TMT Pangkat Akhir"] || ''}">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">SK Pangkat Akhir</label>
                <input id="swal-sk" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["SK Pangkat Akhir"] || ''}" placeholder="SK Pangkat Akhir">
              </div>
            </div>
          </div>

          <!-- Section 5: Data Pendidikan -->
          <div class="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-6">
            <h4 class="text-sm md:text-base font-extrabold text-purple-700 uppercase tracking-widest flex items-center gap-2 border-b border-purple-100 pb-2.5">
              <span>🎓 5. Data Pendidikan</span>
            </h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Pendidikan</label>
                <input id="swal-pendidikan" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Pendidikan"] || ''}" placeholder="Contoh: S1 PGSD">
              </div>
              <div class="space-y-1.5">
                <label class="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-wide">Tahun Lulus</label>
                <input id="swal-lulus" class="swal2-input !m-0 !w-full !text-base !p-3.5 !h-[50px] !rounded-xl" value="${existingData?.["Tahun Lulus"] || ''}" placeholder="Contoh: 2015">
              </div>
            </div>
          </div>

          <!-- Section 6: Keamanan Akun (Hanya saat Edit) -->
          ${isEdit ? `
          <div class="p-6 bg-rose-50 border border-rose-100 rounded-2xl shadow-sm space-y-4">
            <h4 class="text-sm md:text-base font-extrabold text-rose-700 uppercase tracking-widest flex items-center gap-2 border-b border-rose-100 pb-2.5">
              <span>🔒 6. Kredensial Login & Akses Akun</span>
            </h4>
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-left">
              <div class="space-y-1">
                <p class="text-[13.5px] font-bold text-slate-800">Reset Password Guru</p>
                <p class="text-xs text-slate-400">Mengembalikan password akun <b>${existingData?.["Nama Lengkap"] || ''}</b> kembali ke default (<b>admin123</b>).</p>
              </div>
              <button type="button" id="btn-reset-password" class="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-md shadow-rose-650/10 shrink-0 select-none">
                Reset Password Akun
              </button>
            </div>
          </div>
          ` : ''}
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: isEdit ? 'Simpan Perubahan' : 'Tambah Guru',
      confirmButtonColor: '#7E3FD3',
      cancelButtonColor: '#94a3b8',
      didOpen: () => {
        const fileInput = document.getElementById('swal-file') as HTMLInputElement;
        const imgPreview = document.getElementById('swal-img-preview') as HTMLImageElement;
        if (fileInput && imgPreview) {
          fileInput.addEventListener('change', () => {
            if (fileInput.files && fileInput.files[0]) {
              const reader = new FileReader();
              reader.onload = (e) => {
                if (imgPreview && e.target) {
                  imgPreview.src = e.target.result as string;
                }
              };
              reader.readAsDataURL(fileInput.files[0]);
            }
          });
        }

        // Render multiple Class select matching ProfilSekolah
        const classContainer = document.getElementById('swal-class-list-container');
        const hiddenMengajarInput = document.getElementById('swal-mengajar') as HTMLInputElement;
        const mengajarPreview = document.getElementById('swal-mengajar-preview') as HTMLElement;

        if (classContainer && hiddenMengajarInput) {
          const classList = settings?.["Nama Kelas"]
            ? settings["Nama Kelas"].split(",").map((s: string) => s.trim()).filter(Boolean)
            : ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];

          let selectedClasses = hiddenMengajarInput.value
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean);

          const renderClassButtons = () => {
            classContainer.innerHTML = classList.map((cls: string) => {
              const isSelected = selectedClasses.includes(cls);
              return `
                <button
                  type="button"
                  data-class="${cls}"
                  class="swal-class-btn px-3 py-1.5 rounded-xl text-xs font-black transition-all border outline-none duration-150 cursor-pointer select-none
                    ${isSelected 
                      ? "bg-purple-650 text-white border-purple-650 shadow-md shadow-purple-650/10 scale-[1.03]" 
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }
                  "
                >
                  ${isSelected ? "✓ " : ""}${cls}
                </button>
              `;
            }).join('');

            // Bind click event to each button
            classContainer.querySelectorAll('.swal-class-btn').forEach(btn => {
              btn.addEventListener('click', (e) => {
                const target = e.currentTarget as HTMLButtonElement;
                const clsName = target.getAttribute('data-class') || '';
                if (!clsName) return;

                if (selectedClasses.includes(clsName)) {
                  selectedClasses = selectedClasses.filter(c => c !== clsName);
                } else {
                  selectedClasses = [...selectedClasses, clsName];
                }

                hiddenMengajarInput.value = selectedClasses.join(", ");
                if (mengajarPreview) {
                  mengajarPreview.textContent = selectedClasses.join(", ") || "-";
                }
                renderClassButtons();
              });
            });
          };

          renderClassButtons();
        }

        // Handle jabatan option dropdown logic
        let options = getJabatanOptions();
        const existingValue = existingData?.["Jabatan"] || "";
        if (existingValue && !options.includes(existingValue)) {
          options.push(existingValue);
          saveJabatanOptions(options);
        }

        const selectEl = document.getElementById('swal-jabatan-select') as HTMLSelectElement;
        const renderDropdown = () => {
          if (!selectEl) return;
          const currentSel = selectEl.value || existingValue;
          selectEl.innerHTML = options.map(opt => 
             `<option value="${opt}" ${opt === currentSel ? 'selected' : ''}>${opt}</option>`
          ).join('');
        };
        renderDropdown();

        const listEl = document.getElementById('list-jabatan-options');
        let editingIdx = -1;
        const renderManageList = () => {
          if (!listEl) return;
          listEl.innerHTML = options.map((opt, idx) => {
            if (editingIdx === idx) {
              return `
                <div class="flex items-center justify-between gap-1.5 p-1 bg-white rounded border border-slate-300 text-xs text-left">
                  <input id="rename-input-${idx}" type="text" class="swal2-input !m-0 !text-xs !p-1.5 !h-7 flex-1 !border-purple-300" value="${opt}">
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" class="btn-save-rename px-2 py-0.5 bg-green-600 text-white rounded text-[10px] font-semibold hover:bg-green-700 cursor-pointer" data-index="${idx}">OK</button>
                    <button type="button" class="btn-cancel-rename px-2 py-0.5 bg-slate-400 text-white rounded text-[10px] font-semibold hover:bg-slate-500 cursor-pointer">Batal</button>
                  </div>
                </div>
              `;
            } else {
              return `
                <div class="flex items-center justify-between gap-2 p-1.5 bg-white rounded border border-slate-150 text-xs text-left">
                  <span class="font-medium text-slate-700 truncate flex-1 text-left">${opt}</span>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" class="btn-rename-option px-2 py-0.5 bg-amber-500 text-white rounded text-[10px] font-semibold hover:bg-amber-600 cursor-pointer" data-index="${idx}">Ubah</button>
                    <button type="button" class="btn-delete-option px-2 py-0.5 bg-red-500 text-white rounded text-[10px] font-semibold hover:bg-red-600 cursor-pointer" data-index="${idx}">Hapus</button>
                  </div>
                </div>
              `;
            }
          }).join('');

          // Bind listeners
          listEl.querySelectorAll('.btn-rename-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
              const target = e.currentTarget as HTMLButtonElement;
              editingIdx = parseInt(target.getAttribute('data-index') || '0', 10);
              renderManageList();
            });
          });

          listEl.querySelectorAll('.btn-cancel-rename').forEach(btn => {
            btn.addEventListener('click', () => {
              editingIdx = -1;
               renderManageList();
            });
          });

          listEl.querySelectorAll('.btn-save-rename').forEach(btn => {
            btn.addEventListener('click', (e) => {
              const target = e.currentTarget as HTMLButtonElement;
              const index = parseInt(target.getAttribute('data-index') || '0', 10);
              const inputVal = (document.getElementById(`rename-input-${index}`) as HTMLInputElement).value.trim();
              if (inputVal) {
                options[index] = inputVal;
                saveJabatanOptions(options);
                 editingIdx = -1;
                renderDropdown();
                renderManageList();
              }
            });
          });

          listEl.querySelectorAll('.btn-delete-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
              const target = e.currentTarget as HTMLButtonElement;
              const index = parseInt(target.getAttribute('data-index') || '0', 10);
              options.splice(index, 1);
              saveJabatanOptions(options);
               editingIdx = -1;
              renderDropdown();
              renderManageList();
            });
          });
        };

        const btnAdd = document.getElementById('btn-add-jabatan');
        if (btnAdd) {
          btnAdd.addEventListener('click', () => {
            const inputEl = document.getElementById('input-new-jabatan') as HTMLInputElement;
            const newVal = inputEl ? inputEl.value.trim() : '';
            if (newVal) {
              if (!options.includes(newVal)) {
                options.push(newVal);
                saveJabatanOptions(options);
              }
              if (inputEl) inputEl.value = '';
              options = getJabatanOptions();
              if (selectEl) {
                selectEl.innerHTML = options.map(opt => 
                   `<option value="${opt}" ${opt === newVal ? 'selected' : ''}>${opt}</option>`
                ).join('');
              }
              renderManageList();
            }
          });
        }

        const btnToggle = document.getElementById('btn-manage-jabatan');
        const panelEl = document.getElementById('panel-manage-jabatan');
        if (btnToggle && panelEl) {
          btnToggle.addEventListener('click', () => {
            panelEl.classList.toggle('hidden');
            editingIdx = -1;
            renderManageList();
          });
        }

        // Handle reset password logic
        const resetPwdBtn = document.getElementById('btn-reset-password');
        if (resetPwdBtn) {
          resetPwdBtn.addEventListener('click', () => {
            const username = (document.getElementById('swal-nama') as HTMLInputElement)?.value || existingData?.["Nama Lengkap"];
            if (!username) return;
            
            try {
              const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
              delete customPasswords[username];
              localStorage.setItem("teacher_passwords", JSON.stringify(customPasswords));
              
              resetPwdBtn.innerHTML = "✓ Berhasil di-Reset!";
              resetPwdBtn.className = "px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-black transition-all cursor-default shadow-md shadow-emerald-650/10 shrink-0 select-none pointer-events-none";
              
              const descEl = resetPwdBtn.parentElement?.querySelector('.text-slate-400');
              if (descEl) {
                descEl.innerHTML = `Password untuk <b>${username}</b> telah berhasil dikembalikan menjadi default: <b>admin123</b>.`;
                descEl.className = "text-xs text-rose-600 font-bold text-left";
              }
            } catch (err) {
              resetPwdBtn.innerHTML = "Gagal Reset";
              resetPwdBtn.className = "px-5 py-2.5 bg-red-600 text-white rounded-xl text-xs font-black transition-all shrink-0 select-none";
            }
          });
        }
      },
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
          "Nama Lengkap": (document.getElementById('swal-nama') as HTMLInputElement).value,
          "L/P": (document.getElementById('swal-lp') as HTMLSelectElement).value,
          "Agama": (document.getElementById('swal-agama') as HTMLInputElement)?.value || "",
          "Tempat Lahir": (document.getElementById('swal-tempat') as HTMLInputElement).value,
          "Tanggal Lahir": (document.getElementById('swal-tgl-lahir') as HTMLInputElement).value,
          "Email Aktif": (document.getElementById('swal-email-aktif') as HTMLInputElement).value,
          "No WA": (document.getElementById('swal-no-wa') as HTMLInputElement)?.value || "",
          "Alamat": (document.getElementById('swal-alamat') as HTMLTextAreaElement).value,
          "Jabatan": (document.getElementById('swal-jabatan-select') as HTMLSelectElement).value,
          "Mengajar di": (document.getElementById('swal-mengajar') as HTMLInputElement).value,
          "NIP": (document.getElementById('swal-nip') as HTMLInputElement).value,
          "Karpeg": (document.getElementById('swal-karpeg') as HTMLInputElement).value,
          "NUPTK": (document.getElementById('swal-nuptk') as HTMLInputElement).value,
          "Mulai Bekerja": (document.getElementById('swal-mulai') as HTMLInputElement).value,
          "Status Guru": (document.getElementById('swal-status') as HTMLSelectElement).value,
          "Pangkat Golongan": (document.getElementById('swal-golongan') as HTMLInputElement).value,
          "Pendidikan": (document.getElementById('swal-pendidikan') as HTMLInputElement).value,
          "Tahun Lulus": (document.getElementById('swal-lulus') as HTMLInputElement).value,
          "TMT CPNS": (document.getElementById('swal-tmt-cpns') as HTMLInputElement).value,
          "TMT Pangkat Akhir": (document.getElementById('swal-tmt-pangkat') as HTMLInputElement).value,
          "SK Pangkat Akhir": (document.getElementById('swal-sk') as HTMLInputElement).value,
          "Photo URL": photoUrl
        };
      }
    });

    if (formValues) {
      setLoading(true);
      try {
        const res = await apiService.saveData(EntityType.GURU, formValues, existingData?.ID);
        if (res.success) {
          Swal.fire('Berhasil', isEdit ? 'Data diperbarui' : 'Data ditambahkan', 'success');
          loadData();
        }
      } catch (err) {
        Swal.fire('Gagal', 'Terjadi kesalahan sistem', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDownloadTemplate = () => {
    const classList = settings?.["Nama Kelas"]
      ? settings["Nama Kelas"].split(",").map((s: string) => s.trim()).filter(Boolean)
      : ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];

    const defaultClass = classList.length > 0 ? classList[0] : "Kelas 4A";

    const headers = [
      "Nama Lengkap",
      "L/P",
      "Tempat Lahir",
      "Tanggal Lahir (DD-MM-YYYY)",
      "Alamat",
      "Jabatan",
      "Mengajar di",
      "NIP",
      "NUPTK",
      "Karpeg",
      "Status Guru",
      "Pangkat Golongan",
      "Mulai Bekerja (DD-MM-YYYY)",
      "Pendidikan",
      "Tahun Lulus",
      "TMT CPNS (DD-MM-YYYY)",
      "TMT Pangkat Akhir (DD-MM-YYYY)",
      "SK Pangkat Akhir"
    ];
    
    const exampleRow = [
      "Budi Santoso, S.Pd.",
      "L",
      "Bandung",
      "12-05-1988",
      "Jl. Merdeka No. 10",
      "Guru Kelas 4",
      defaultClass,
      "198805122015041001",
      "1234567890123456",
      "B123456",
      "PNS",
      "III/b",
      "01-04-2015",
      "S1 Pendidikan Guru",
      "2010",
      "01-04-2015",
      "01-10-2019",
      "SK/882/2019"
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);

    // Apply native Excel data validation (dropdown list) to column G (Mengajar di)
    worksheet["!dataValidation"] = [
      {
        sqref: "G2:G500",
        type: "list",
        allowBlank: true,
        showInputMessage: true,
        showErrorMessage: true,
        errorTitle: "Kelas Tidak Valid",
        error: `Silakan masukkan nama kelas yang terdaftar: ${classList.slice(0, 10).join(", ")}${classList.length > 10 ? "..." : ""}`,
        promptTitle: "Pilih Kelas",
        prompt: "Silakan ketik atau pilih dari daftar kelas yang aktif.",
        formula1: `"${classList.join(",")}"`
      }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Guru");

    // Add a helper sheet containing references to the active classes from setup
    const classRefHeaders = [["Daftar Nama Kelas Sesuai Pengaturan Sekolah"]];
    const classRows = classList.map(cls => [cls]);
    const refWorksheet = XLSX.utils.aoa_to_sheet([...classRefHeaders, ...classRows]);
    XLSX.utils.book_append_sheet(workbook, refWorksheet, "Daftar Kelas");

    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_data_guru.xlsx");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportData = (filteredTeachers: any[]) => {
    const headers = [
      "Nama Lengkap",
      "L/P",
      "Tempat Lahir",
      "Tanggal Lahir (DD-MM-YYYY)",
      "Alamat",
      "Jabatan",
      "Mengajar di",
      "NIP",
      "NUPTK",
      "Karpeg",
      "Status Guru",
      "Pangkat Golongan",
      "Mulai Bekerja (DD-MM-YYYY)",
      "Pendidikan",
      "Tahun Lulus",
      "TMT CPNS (DD-MM-YYYY)",
      "TMT Pangkat Akhir (DD-MM-YYYY)",
      "SK Pangkat Akhir"
    ];

    const formatExcelDate = (val: any) => {
      if (!val || val === "-") return "";
      const fd = formatDate(val);
      return fd === "-" ? "" : fd;
    };

    const dataRows = filteredTeachers.map(row => [
      row["Nama Lengkap"] || "",
      row["L/P"] || row["L_P"] || "",
      row["Tempat Lahir"] || "",
      formatExcelDate(row["Tanggal Lahir"]),
      row["Alamat"] || "",
      row["Jabatan"] || "",
      row["Mengajar di"] || "",
      row["NIP"] || "",
      row["NUPTK"] || "",
      row["Karpeg"] || "",
      row["Status Guru"] || "",
      row["Pangkat Golongan"] || "",
      formatExcelDate(row["Mulai Bekerja"]),
      row["Pendidikan"] || "",
      row["Tahun Lulus"] || "",
      formatExcelDate(row["TMT CPNS"]),
      formatExcelDate(row["TMT Pangkat Akhir"]),
      row["SK Pangkat Akhir"] || ""
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Guru");
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "data_guru_export.xlsx");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
      // Excel epoch begins at Dec 30, 1899 due to 1900 leap year bug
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
    const parsed = new Date(cleanVal);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    return cleanVal;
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

        Swal.fire({
          title: 'Mengimpor Data Guru',
          text: 'Sedang memproses dan mengunggah data...',
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });

        let successCount = 0;
        for (const r of rows) {
          if (r.length === 0 || !r[0]) continue;

          const record: any = {};
          cleanedHeaders.forEach((header, index) => {
            const rawVal = r[index];
            record[header] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
          });

          if (!record["Photo URL"]) {
            record["Photo URL"] = "";
          }

          // Normalize Date fields:
          const dateKeys = ["Tanggal Lahir", "Mulai Bekerja", "TMT CPNS", "TMT Pangkat Akhir"];
          dateKeys.forEach(dk => {
            if (record[dk]) {
              record[dk] = normalizeDateToYYYYMMDD(record[dk]);
            }
          });

          try {
            const res = await apiService.saveData(EntityType.GURU, record);
            if (res.success) {
              successCount++;
            }
          } catch (err) {
            console.error("Error saving row", record, err);
          }
        }

        Swal.fire({
          title: 'Impor Berhasil',
          text: `Berhasil mengimpor ${successCount} data guru!`,
          icon: 'success',
          confirmButtonColor: '#3CC4C4'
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
          src={val || "https://api.dicebear.com/7.x/initials/svg?seed=Guru"} 
          className="w-12 h-12 rounded-xl object-cover border-2 border-white shadow-md transition-transform hover:scale-105" 
          alt="Avatar"
        />
      )
    },
    { key: "Nama Lengkap", label: "Nama Lengkap" },
    { 
      key: "L/P", 
      label: "L/P",
      render: (val: string, row: any) => <span className="text-xs font-bold text-slate-400">{val || row.L_P || "-"}</span>
    },
    { key: "Tempat Lahir", label: "Tempat Lahir" },
    { key: "Tanggal Lahir", label: "Tanggal Lahir", render: (val: string) => formatDate(val) },
    { 
      key: "Jabatan", 
      label: "Jabatan",
      render: (val: string) => <span className="font-medium text-slate-900">{val || "-"}</span>
    },
    { 
      key: "Mengajar di", 
      label: "Mengajar di",
      render: (val: string) => val ? <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-bold">{val}</span> : <span className="text-slate-400">-</span>
    }
  ];

  const guruStats = {
    total: data.length,
    L: data.filter(g => g["L/P"] === 'L' || g.L_P === 'L').length,
    P: data.filter(g => g["L/P"] === 'P' || g.L_P === 'P').length,
    pns: data.filter(g => g["Status Guru"] === 'PNS').length,
    pppk: data.filter(g => g["Status Guru"] === 'PPPK').length,
    honorer: data.filter(g => g["Status Guru"] === 'Honorer').length,
  };

  const loggedInUsername = localStorage.getItem("sisd_username") || "";
  const isOperator = loggedInUsername.trim().toLowerCase() === "admin operator";
  
  const self = data.find(
    (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
  );
  const isRegularGuruOrStaff = !isOperator && loggedInUsername !== "";
  const isGuruKelas = !isOperator && loggedInUsername && self && String(self["Jabatan"] || "").toLowerCase().includes("guru kelas");
  const isKepalaSekolah = isOperator || (self && String(self["Jabatan"] || "").toLowerCase().includes("kepala sekolah")) || loggedInUsername.toLowerCase().includes("ahmad saefulloh");

  const stats = [
    { 
      label: "Total Guru & Staff", 
      value: guruStats.total, 
      borderColor: "#FEC844",
      iconBgColor: "rgba(254, 200, 68, 0.15)",
      icon: <Users className="w-6 h-6 text-[#FEC844]" />,
      hideBreakdown: true
    },
    { 
      label: "Laki-laki", 
      value: guruStats.L, 
      borderColor: "#5BBEFF",
      iconBgColor: "rgba(91, 190, 255, 0.15)",
      icon: <User className="w-6 h-6 text-[#5BBEFF]" />
    },
    { 
      label: "Perempuan", 
      value: guruStats.P, 
      borderColor: "#FE789E",
      iconBgColor: "rgba(254, 120, 158, 0.15)",
      icon: <User className="w-6 h-6 text-[#FE789E]" />
    }
  ];

  // Password Reset Request state for Operator
  const [resetRequests, setResetRequests] = useState<any[]>([]);

  useEffect(() => {
    if (isOperator) {
      try {
        const stored = JSON.parse(localStorage.getItem("teacher_reset_requests") || "[]");
        setResetRequests(stored.filter((r: any) => r.status === "pending"));
      } catch (err) {
        console.error("Gagal membaca permintaan reset:", err);
      }
    }
  }, [isOperator]);

  const handleApproveReset = (reqId: string, username: string) => {
    Swal.fire({
      title: "Setujui Reset Password?",
      text: `Apakah Anda yakin ingin menyetujui permintaan reset password untuk ${username}? Password akan dikembalikan ke default: admin123`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#14B8A6",
      cancelButtonColor: "#EF4444",
      confirmButtonText: "Ya, Setujui",
      cancelButtonText: "Batal"
    }).then((result) => {
      if (result.isConfirmed) {
        try {
          // Reset password in teacher_passwords
          const passwords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
          
          // Deleting is sufficient to revert to default 'admin123'
          if (passwords[username]) {
            delete passwords[username];
            localStorage.setItem("teacher_passwords", JSON.stringify(passwords));
          }

          // Update requests status in localStorage
          const reqs = JSON.parse(localStorage.getItem("teacher_reset_requests") || "[]");
          const updatedReqs = reqs.map((r: any) => {
            if (r.id === reqId) {
              return { ...r, status: "resolved" };
            }
            return r;
          });
          localStorage.setItem("teacher_reset_requests", JSON.stringify(updatedReqs));

          // Clear state
          setResetRequests(updatedReqs.filter((r: any) => r.status === "pending"));

          Swal.fire({
            title: "Password Direset!",
            text: `Password untuk ${username} telah berhasil direset ke "admin123".`,
            icon: "success",
            confirmButtonColor: "#3dc4c4"
          });
        } catch (err) {
          Swal.fire({
            title: "Error",
            text: "Gagal memproses permintaan reset.",
            icon: "error"
          });
        }
      }
    });
  };

  const handleRejectReset = (reqId: string, username: string) => {
    Swal.fire({
      title: "Tolak Reset Password?",
      text: `Apakah Anda yakin ingin menolak permintaan reset password dari ${username}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Ya, Tolak",
      cancelButtonText: "Batal"
    }).then((result) => {
      if (result.isConfirmed) {
        try {
          // Update requests status to 'rejected'
          const reqs = JSON.parse(localStorage.getItem("teacher_reset_requests") || "[]");
          const updatedReqs = reqs.map((r: any) => {
            if (r.id === reqId) {
              return { ...r, status: "rejected" };
            }
            return r;
          });
          localStorage.setItem("teacher_reset_requests", JSON.stringify(updatedReqs));

          // Clear state
          setResetRequests(updatedReqs.filter((r: any) => r.status === "pending"));

          Swal.fire({
            title: "Ditolak",
            text: `Permintaan reset password dari ${username} telah ditolak.`,
            icon: "info",
            confirmButtonColor: "#3dc4c4"
          });
        } catch (err) {
          Swal.fire({
            title: "Error",
            text: "Gagal memproses penolakan.",
            icon: "error"
          });
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      {isOperator && resetRequests.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-[1.5rem] p-5 md:p-6 shadow-sm space-y-4 animate-in fade-in duration-300">
          <div className="flex items-start gap-3">
            <span className="text-2xl mt-0.5">🔔</span>
            <div className="space-y-1">
              <h3 className="text-sm md:text-base font-black text-amber-805 uppercase tracking-wider">
                Permintaan Reset Password Dari Guru
              </h3>
              <p className="text-xs md:text-sm text-amber-700 font-medium leading-relaxed">
                Ada {resetRequests.length} guru/staff yang meminta reset password akun mereka. Setujui permintaan di bawah untuk mengembalikan password mereka kembali ke default (<span className="font-bold">admin123</span>).
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {resetRequests.map((req) => (
              <div key={req.id} className="bg-white border border-amber-100 rounded-xl p-3.5 flex flex-col justify-between gap-3 shadow-sm hover:shadow-md transition-all">
                <div className="space-y-1 text-left">
                  <p className="text-xs font-extrabold text-[#4A2475] uppercase tracking-wide truncate">
                    {req.username}
                  </p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Diminta pada: {new Date(req.timestamp).toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApproveReset(req.id, req.username)}
                    className="flex-1 py-1.5 px-3 bg-[#3cc4c4] hover:bg-[#2fb2b2] text-[#144241] rounded-lg text-xs font-black transition-colors cursor-pointer select-none text-center"
                  >
                    Setujui & Reset
                  </button>
                  <button
                    onClick={() => handleRejectReset(req.id, req.username)}
                    className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold transition-colors cursor-pointer select-none text-center"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable 
        title="Daftar Guru & Staff"
        description={isRegularGuruOrStaff ? "Daftar guru & staff (Mode Lihat Selanjutnya)." : "Pusat pengelolaan data tenaga pendidik dan kependidikan."}
        columns={columns}
        data={data}
        onAdd={isOperator ? () => showForm() : undefined}
        onDeleteMultiple={isKepalaSekolah ? (ids) => handleDeleteMultiple(ids) : undefined}
        searchPlaceholder="Cari Guru dengan Nama, NIP, dll…"
        headerBgColor="#3dc4c4"
        headerTextColor="#ffffff"
        addLabel="Tambah"
        filterFields={[
          { key: "L/P", label: "Jenis Kelamin" },
          { key: "Jabatan", label: "Jabatan" },
          { key: "Status Guru", label: "Status Guru" }
        ]}
        stats={stats}
        onDownloadTemplate={handleDownloadTemplate}
        onUploadTemplate={handleUploadTemplate}
        exportLabel="Ekspor Excel"
        onExport={handleExportData}
        hideAdd={!isOperator}
        hideFilters={!isKepalaSekolah}
        hideDownloadTemplate={!isKepalaSekolah && data.length > 0}
        hideUploadTemplate={!isKepalaSekolah && data.length > 0}
        hideExport={!isKepalaSekolah && data.length > 0}
        hideActions={false}
        hideSelection={!isKepalaSekolah}
        actionPosition="front"
        alignSearchWithFilters={isKepalaSekolah}
        renderExtraActions={(row) => {
          const rowId = row.ID || row.id;
          const isDropdownOpen = openDropdownId === rowId;
          return (
            <div className="relative inline-block text-left actions-dropdown-container">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdownId(isDropdownOpen ? null : rowId);
                }}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                title="Pilihan Aksi"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {isDropdownOpen && (
                <div className="absolute left-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-in fade-in slide-in-from-top-2 duration-150 text-left">
                  <button 
                    onClick={() => {
                      setPreviewGuru(row);
                      setOpenDropdownId(null);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs md:text-sm font-semibold text-purple-700 hover:bg-purple-50 flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <Eye className="w-4 h-4 text-purple-600" />
                    <span>Detail</span>
                  </button>
                  {isOperator && (
                    <button 
                      onClick={() => {
                        showForm(row);
                        setOpenDropdownId(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs md:text-sm font-semibold text-teal-700 hover:bg-teal-50 flex items-center gap-2 cursor-pointer transition-colors border-t border-slate-100"
                    >
                      <Edit3 className="w-4 h-4 text-teal-600" />
                      <span>Ubah Profil</span>
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      exportProfileAsWord(row);
                      setOpenDropdownId(null);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs md:text-sm font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <FileDown className="w-4 h-4 text-blue-500" />
                    <span>Unduh file doc</span>
                  </button>
                  {isKepalaSekolah && (
                    <button 
                      onClick={() => {
                        handleDelete(rowId);
                        setOpenDropdownId(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs md:text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer transition-colors border-t border-slate-100 mt-1 pt-2"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        }}
      />

      {previewGuru && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">Pratinjau Profil Guru</h3>
                <p className="text-xs text-slate-500">Detail data profil guru dan staf administrasi sekolah.</p>
              </div>
              <div className="flex items-center gap-2 relative">
                {/* Export Dropdown Group */}
                <div className="relative">
                  <button 
                    onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all cursor-pointer focus:outline-none"
                  >
                    <Download className="w-4 h-4" />
                    <span>Ekspor Dokumen</span>
                    <ChevronDown className={cn("w-4 h-4 transition-transform", exportDropdownOpen && "rotate-180")} />
                  </button>

                  {exportDropdownOpen && (
                    <>
                      {/* Invisible backdrop to dismiss dropdown */}
                      <div 
                        className="fixed inset-0 z-10" 
                        onClick={() => setExportDropdownOpen(false)}
                      />
                      
                      <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-150 py-2.5 z-20 animate-in fade-in slide-in-from-top-2 duration-150 text-left">
                        <div className="px-4 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          Format Dokumen
                        </div>
                        
                        {/* PDF format standard */}
                        <button 
                          onClick={() => {
                            setExportDropdownOpen(false);
                            downloadProfileAsPDF(previewGuru);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-purple-600 flex-shrink-0" />
                          <div>
                            <span className="font-semibold block text-slate-800">Unduh PDF (Standard)</span>
                            <span className="text-[10px] text-slate-400 block">Ekspor via html2canvas & jspdf</span>
                          </div>
                        </button>

                        {/* PDF format Native Cetak */}
                        <button 
                          onClick={() => {
                            setExportDropdownOpen(false);
                            printProfileAsPDF(previewGuru);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-blue-600 flex-shrink-0" />
                          <div>
                            <span className="font-semibold block text-slate-800 text-left">Cetak / Simpan PDF (Rapi)</span>
                            <span className="text-[10px] text-slate-400 block">Sangat direkomendasikan & lancar</span>
                          </div>
                        </button>

                        <div className="h-px bg-slate-100 my-1.5" />
                        
                        <div className="px-4 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          Format Alternatif
                        </div>

                        {/* PNG format */}
                        <button 
                          onClick={() => {
                            setExportDropdownOpen(false);
                            exportProfileAsImage(previewGuru);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left cursor-pointer"
                        >
                          <Image className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <div>
                            <span className="font-semibold block text-slate-800">Simpan Gambar (PNG)</span>
                            <span className="text-[10px] text-slate-400 block">Format gambar High-Resolution</span>
                          </div>
                        </button>

                        {/* Word format */}
                        <button 
                          onClick={() => {
                            setExportDropdownOpen(false);
                            exportProfileAsWord(previewGuru);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left cursor-pointer"
                        >
                          <FileDown className="w-4 h-4 text-sky-600 flex-shrink-0" />
                          <div>
                            <span className="font-semibold block text-slate-800">Ekspor ke MS Word (.doc)</span>
                            <span className="text-[10px] text-slate-400 block">Cocok dibuka di MS Word / WPS</span>
                          </div>
                        </button>

                        {/* Excel format */}
                        <button 
                          onClick={() => {
                            setExportDropdownOpen(false);
                            exportProfileAsExcel(previewGuru);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors text-left cursor-pointer"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <div>
                            <span className="font-semibold block text-slate-800">Ekspor ke Excel (.xlsx)</span>
                            <span className="text-[10px] text-slate-400 block">Ekspor data detail ke tabel MS Excel</span>
                          </div>
                        </button>


                      </div>
                    </>
                  )}
                </div>

                <button 
                  onClick={() => {
                    setPreviewGuru(null);
                    setExportDropdownOpen(false);
                  }}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl text-sm font-semibold transition-all cursor-pointer border border-slate-200"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Scrollable Preview Area */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50 p-4 sm:p-6 md:p-8">
              <div className="max-w-3xl mx-auto space-y-6">
                
                {/* Top Card: Avatar, Name, and Quick Badges */}
                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative w-full">
                  <img 
                    src={previewGuru["Photo URL"] || getInitialsSvgDataUrl(previewGuru["Nama Lengkap"])} 
                    className="w-24 h-24 rounded-2xl object-cover border-2 border-white shadow-md shrink-0 animate-fade-in"
                    alt="Avatar"
                    referrerPolicy="no-referrer"
                  />
                  <div className="space-y-2 flex-grow text-center sm:text-left pr-0 sm:pr-24">
                    <h3 className="text-2xl font-black text-slate-900 leading-tight">{previewGuru["Nama Lengkap"] || "-"}</h3>
                    <p className="text-sm font-semibold text-slate-500">
                      NIP: {previewGuru["NIP"] || "-"} | NUPTK: {previewGuru["NUPTK"] || "-"}
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {previewGuru["Jabatan"] || "-"}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-slate-100 text-slate-705 border border-slate-200">
                        {(previewGuru["L/P"] === "L" || previewGuru.L_P === "L") ? "Laki-laki" : "Perempuan"}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {previewGuru["Status Guru"] || "-"}
                      </span>
                    </div>
                  </div>
                  {isOperator && (
                    <div className="absolute top-6 right-6 block">
                      <button 
                        onClick={() => {
                          const currentGuru = previewGuru;
                          setPreviewGuru(null);
                          showForm(currentGuru);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-md shadow-indigo-600/10 transition-all select-none"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Profil
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  {/* 1. Identitas Guru */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4 text-left">
                    <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
                      <span className="p-1.5 bg-blue-50 text-blue-600 rounded-md">
                        <User className="w-4.5 h-4.5 text-blue-600" />
                      </span>
                      Identitas Guru
                    </div>
                    <table className="w-full text-[13.5px] text-slate-600 border-collapse">
                      <tbody>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 w-[140px] text-left">Tempat Lahir</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Tempat Lahir"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Tanggal Lahir</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{formatIndoDate(previewGuru["Tanggal Lahir"])}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Agama</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Agama"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Email Aktif</td>
                          <td className="py-2.5 text-slate-800 font-medium break-all text-left">{previewGuru["Email Aktif"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">No WhatsApp</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["No WA"] || "-"}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold text-slate-400 pt-3 align-top text-left">Alamat</td>
                          <td className="py-2.5 text-slate-800 font-medium pt-3 leading-relaxed text-left">{previewGuru["Alamat"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 2. Informasi Kepegawaian */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4 text-left">
                    <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
                      <span className="p-1.5 bg-purple-50 text-purple-600 rounded-md">
                        <Briefcase className="w-4.5 h-4.5 text-purple-600" />
                      </span>
                      Kepegawaian
                    </div>
                    <table className="w-full text-[13.5px] text-slate-600 border-collapse">
                      <tbody>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 w-[140px] text-left">Jabatan</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Jabatan"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Mengajar</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Mengajar di"] || previewGuru["Mengajar"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Status Guru</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Status Guru"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Pangkat Golongan</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Pangkat Golongan"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">NIP</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["NIP"] || "-"}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">NUPTK</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["NUPTK"] || "-"}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Karpeg</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Karpeg"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 3. TMT & SK Kepegawaian */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4 text-left">
                    <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
                      <span className="p-1.5 bg-amber-50 text-amber-600 rounded-md">
                        <Calendar className="w-4.5 h-4.5 text-amber-600" />
                      </span>
                      Riwayat & SK Kerja
                    </div>
                    <table className="w-full text-[13.5px] text-slate-600 border-collapse">
                      <tbody>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 w-[140px] text-left">Mulai Bekerja</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{formatIndoDate(previewGuru["Mulai Bekerja"])}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">TMT CPNS</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{formatIndoDate(previewGuru["TMT CPNS"])}</td>
                        </tr>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 text-left">TMT Pangkat Akhir</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{formatIndoDate(previewGuru["TMT Pangkat Akhir"])}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold text-slate-400 text-left">SK Pangkat Akhir</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["SK Pangkat Akhir"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* 4. Pendidikan Terakhir */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4 text-left">
                    <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
                      <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-md">
                        <GraduationCap className="w-4.5 h-4.5 text-emerald-600" />
                      </span>
                      Pendidikan Terakhir
                    </div>
                    <table className="w-full text-[13.5px] text-slate-600 border-collapse">
                      <tbody>
                        <tr className="border-b border-dashed border-slate-100/80">
                          <td className="py-2.5 font-semibold text-slate-400 w-[140px] text-left">Pendidikan</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Pendidikan"] || "-"}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold text-slate-400 text-left">Tahun Lulus</td>
                          <td className="py-2.5 text-slate-800 font-medium text-left">{previewGuru["Tahun Lulus"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                </div>

              </div>
            </div>

              {/* Hidden, actual 1:1 scale card used for rendering PDF download without scale issues & native printing */}
              <div id="hidden-printable-profile-card-wrapper" style={{ position: "absolute", left: "-9999px", top: "-9999px" }}>
                {/* Embedded Print Styling Rules */}
                <style dangerouslySetInnerHTML={{ __html: `
                  @media print {
                    @page {
                      size: A4 portrait;
                      margin: 0mm !important;
                    }
                    html, body {
                      background-color: #ffffff !important;
                      -webkit-print-color-adjust: exact !important;
                      print-color-adjust: exact !important;
                      margin: 0 !important;
                      padding: 0 !important;
                      width: 210mm !important;
                      height: 297mm !important;
                    }
                    /* Forcefully hide all elements on screen first */
                    body * {
                      visibility: hidden !important;
                    }
                    /* Turn on visibility specifically for the hidden printable card container and all descendants */
                    #hidden-printable-profile-card-wrapper,
                    #hidden-printable-profile-card-wrapper *,
                    #hidden-printable-profile-card,
                    #hidden-printable-profile-card * {
                      visibility: visible !important;
                    }
                    /* Position and size the print card perfectly to cover the page */
                    #hidden-printable-profile-card-wrapper {
                      position: fixed !important;
                      left: 0 !important;
                      top: 0 !important;
                      width: 210mm !important;
                      height: 297mm !important;
                      z-index: 2147483647 !important;
                      background: #ffffff !important;
                      display: block !important;
                    }
                    #hidden-printable-profile-card {
                      display: flex !important;
                      position: absolute !important;
                      left: 0 !important;
                      top: 0 !important;
                      width: 210mm !important;
                      height: 297mm !important;
                      box-shadow: none !important;
                      border: none !important;
                      background: #ffffff !important;
                    }
                  }
                ` }} />

                <div id="hidden-printable-profile-card" className="bg-white w-[210mm] h-[297mm] min-w-[210mm] min-h-[297mm] flex flex-col justify-between overflow-hidden relative" style={{ background: "white" }}>
                  
                  {/* Header block */}
                  <div className="relative w-full h-[160px] overflow-hidden bg-white">
                    <div className="absolute left-0 top-0 w-[78%] h-full bg-[#331558] flex flex-col justify-center pl-[55px] box-border" style={{ borderBottomRightRadius: "120px 160px" }}>
                      <h1 className="m-0 text-[26px] font-extrabold tracking-wider text-white uppercase">PROFIL GURU</h1>
                      <h2 className="m-0 mt-1 text-[19px] font-bold text-white tracking-wide uppercase">{settings?.["Nama Sekolah"] || "SD NEGERI SEKEPEURIS 02"}</h2>
                    </div>
                    <div className="absolute right-[55px] top-1/2 -translate-y-1/2 z-10">
                      {settings?.Logo ? (
                        <img src={settings.Logo} className="w-[85px] h-[85px] rounded-full border-3 border-[#fec844] object-cover shadow-md school-logo-pdf" referrerPolicy="no-referrer" />
                      ) : (
                        <img src={getSchoolLogoSvgDataUrl()} className="w-[85px] h-[85px] rounded-full border-3 border-[#fec844] object-cover shadow-md school-logo-pdf" />
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="flex-grow px-[55px] py-[30px] flex flex-col justify-start box-border">
                    
                    {/* INFORMASI PRIBADI */}
                    <div className="bg-[#E6D0FC] rounded-[10px] px-6 py-2.5 mb-[22px] w-full box-border">
                      <span className="text-[14px] font-extrabold text-[#35134F] tracking-widest uppercase">INFORMASI PRIBADI</span>
                    </div>

                    <div className="flex flex-row items-start gap-10 mb-3 w-full box-border font-sans">
                      {/* Photo Container */}
                      <div className="flex-shrink-0 flex flex-col items-center justify-center">
                        <div className="w-[175px] h-[175px] rounded-full border-5 border-[#35134F] overflow-hidden shadow-lg bg-slate-100">
                          <img 
                            src={previewGuru["Photo URL"] || getInitialsSvgDataUrl(previewGuru["Nama Lengkap"])} 
                            className="w-full h-full object-cover object-center teacher-photo-pdf" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      </div>

                      {/* Personal Info details */}
                      <table className="flex-grow border-collapse text-[14px] font-sans">
                        <tbody>
                          <tr className="h-[32px]">
                            <td className="w-[140px] font-extrabold text-[#35134F]">Nama Lengkap</td>
                            <td className="w-5 font-extrabold text-[#35134F]">:</td>
                            <td className="font-semibold text-[#1e152a] text-[15px]">{previewGuru["Nama Lengkap"] || "-"}</td>
                          </tr>
                          <tr className="h-[32px]">
                            <td className="font-extrabold text-[#35134F]">Jenis Kelamin</td>
                            <td className="font-extrabold text-[#35134F]">:</td>
                            <td className="font-semibold text-[#1e152a]">{(previewGuru["L/P"] === "L" || previewGuru.L_P === "L") ? "Laki-laki" : "Perempuan"}</td>
                          </tr>
                          <tr className="h-[32px]">
                            <td className="font-extrabold text-[#35134F]">Agama</td>
                            <td className="font-extrabold text-[#35134F]">:</td>
                            <td className="font-medium text-[#1e152a]">{previewGuru["Agama"] || "-"}</td>
                          </tr>
                          <tr className="h-[32px]">
                            <td className="font-extrabold text-[#35134F]">Tempat Lahir</td>
                            <td className="font-extrabold text-[#35134F]">:</td>
                            <td className="font-medium text-[#1e152a]">{previewGuru["Tempat Lahir"] || "-"}</td>
                          </tr>
                          <tr className="h-[32px]">
                            <td className="font-extrabold text-[#35134F]">Tanggal Lahir</td>
                            <td className="font-extrabold text-[#35134F]">:</td>
                            <td className="font-medium text-[#1e152a]">{formatIndoDate(previewGuru["Tanggal Lahir"])}</td>
                          </tr>
                          <tr className="h-[32px]">
                            <td className="font-extrabold text-[#35134F]">Email Aktif</td>
                            <td className="font-extrabold text-[#35134F]">:</td>
                            <td className="font-medium text-[#1e152a]">{previewGuru["Email Aktif"] || "-"}</td>
                          </tr>
                          <tr className="h-[32px] items-start">
                            <td className="font-extrabold text-[#35134F] pt-1">Alamat</td>
                            <td className="font-extrabold text-[#35134F] pt-1">:</td>
                            <td className="font-medium text-[#1e152a] leading-relaxed pt-1">{previewGuru["Alamat"] || "-"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* INFORMASI KEPEGAWAIAN */}
                    <div className="bg-[#E6D0FC] rounded-[10px] px-6 py-2.5 mb-4 mt-[15px] w-full box-border">
                      <span className="text-[14px] font-extrabold text-[#35134F] tracking-widest uppercase">INFORMASI KEPEGAWAIAN</span>
                    </div>

                    <table className="w-full border-collapse text-[14px] mb-2.5 font-sans">
                      <tbody>
                        <tr className="h-[28px]">
                          <td className="w-[180px] font-extrabold text-[#35134F]">Jabatan</td>
                          <td className="w-5 font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Jabatan"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">Mengajar</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Mengajar di"] || previewGuru["Mengajar"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">NIP</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["NIP"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">NUPTK</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["NUPTK"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">Karpeg</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Karpeg"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">Status</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Status Guru"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">Golongan</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Pangkat Golongan"] || "-"}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">Mulai Kerja</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{formatIndoDate(previewGuru["Mulai Bekerja"])}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">TMT CPNS</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{formatIndoDate(previewGuru["TMT CPNS"])}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">TMT Pangkat Akhir</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{formatIndoDate(previewGuru["TMT Pangkat Akhir"])}</td>
                        </tr>
                        <tr className="h-[28px]">
                          <td className="font-extrabold text-[#35134F]">SK Pangkat Akhir</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["SK Pangkat Akhir"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* PENDIDIKAN TERAKHIR */}
                    <div className="bg-[#E6D0FC] rounded-[10px] px-6 py-2.5 mb-4 mt-[15px] w-full box-border">
                      <span className="text-[14px] font-extrabold text-[#35134F] tracking-widest uppercase">PENDIDIKAN TERAKHIR</span>
                    </div>

                    <table className="w-full border-collapse text-[14px] font-sans">
                      <tbody>
                        <tr className="h-[30px]">
                          <td className="w-[180px] font-extrabold text-[#35134F]">Pendidikan</td>
                          <td className="w-5 font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Pendidikan"] || "-"}</td>
                        </tr>
                        <tr className="h-[30px]">
                          <td className="font-extrabold text-[#35134F]">Tahun Lulus</td>
                          <td className="font-extrabold text-[#35134F]">:</td>
                          <td className="font-medium text-[#1e152a]">{previewGuru["Tahun Lulus"] || "-"}</td>
                        </tr>
                      </tbody>
                    </table>

                  </div>

                  {/* Footer block */}
                  <div className="w-full h-11 bg-[#331558] flex items-center justify-center box-border">
                    <span className="text-[10.5px] font-semibold text-white tracking-wide">{getSchoolAddress()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
