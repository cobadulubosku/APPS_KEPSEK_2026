import { useEffect, useState } from "react";
import { apiService, EntityType } from "@/src/lib/apiService";
import DataTable from "@/src/components/DataTable";
import { GraduationCap, Eye, Download, X, Edit3, Save, FileSpreadsheet, FileText, ChevronDown, User, Users, Upload } from "lucide-react";
import { cn, formatDate } from "@/src/lib/utils";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";

export default function Lulusan() {
  const [data, setData] = useState<any[]>([]);
  const [gurus, setGurus] = useState<any[]>([]);
  const [selectedYear, setSelectedYear] = useState("Semua Tahun");
  const [loading, setLoading] = useState(true);
  const [previewGrad, setPreviewGrad] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [pendingGrads, setPendingGrads] = useState<any[]>([]);

  const loggedInUsername = localStorage.getItem("sisd_username") || "";
  const isOperator = loggedInUsername.trim().toLowerCase() === "admin operator";
  const self = gurus.find(
    (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
  );
  const isGuruKelas = !isOperator && loggedInUsername && self && String(self["Jabatan"] || "").toLowerCase().includes("guru kelas");
  
  // Guru Kelas VI (Class 6 Teacher) check
  const isGuruKelas6 = isGuruKelas && self && (
    /6|vi/i.test(String(self["Mengajar di"] || "")) ||
    /6|vi/i.test(String(self["Jabatan"] || ""))
  );
  
  const isKepalaSekolah = isOperator || (self && String(self["Jabatan"] || "").toLowerCase().includes("kepala sekolah")) || loggedInUsername.toLowerCase().includes("ahmad saefulloh");
  const isAuthorizedPageAccess = isOperator || isKepalaSekolah || isGuruKelas6;
  
  // Feature to select students (checkboxes) is restricted to Operator and Guru Kelas VI only (hidden for Kepala Sekolah)
  const isStrictKepalaSekolah = !!((self && String(self["Jabatan"] || "").toLowerCase().includes("kepala sekolah")) || loggedInUsername.toLowerCase().includes("ahmad saefulloh"));
  const isAuthorizedToSelect = (isOperator || isGuruKelas6) && !isStrictKepalaSekolah;
  const canManage = isOperator || isGuruKelas6;

  useEffect(() => {
    loadData();
  }, []);

  if (!loading && !isAuthorizedPageAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] w-full text-center p-6 bg-[#F3EBF9]/25 rounded-3xl">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-150/40 shadow-xl flex flex-col items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 animate-bounce">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-wide">Akses Terbatas</h3>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              Daftar Lulusan hanya dapat diakses oleh Kepala Sekolah, Operator Sekolah, dan Guru Kelas VI (6) saja. Silakan hubungi administrator jika ini adalah kesalahan.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiService.getData(EntityType.SISWA);
      const resGurus = await apiService.getData(EntityType.GURU);
      setGurus(resGurus || []);
      
      // Load both "Lulus" and "Tidak Lulus" students from the list (excluding any pending ones that are not approved yet)
      const graduates = res.filter((s: any) => 
        ((s.Status === "Lulus" || 
        s.Status === "Tidak Lulus" || 
        s["Keterangan Status"] === "Lulus" || 
        s["Keterangan Status"] === "Tidak Lulus") && !s.PendingLulus)
      );
      setData(graduates);

      // Load proposed/pending graduates
      const proposedGraduates = res.filter((s: any) => s.PendingLulus);
      setPendingGrads(proposedGraduates);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptGraduation = async (student: any) => {
    if (isStrictKepalaSekolah) {
      const confirm = await Swal.fire({
        title: "Setujui Pengajuan Kelulusan?",
        text: `Apakah Anda yakin ingin menyetujui pengajuan kelulusan untuk ${student["Nama Lengkap"]}?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Setujui",
        cancelButtonText: "Batal",
        confirmButtonColor: "#10B981",
        customClass: { popup: "rounded-3xl" }
      });
      if (confirm.isConfirmed) {
        setLoading(true);
        try {
          const updated = {
            ...student,
            PendingLulus: {
              ...student.PendingLulus,
              approvedByKepsek: true
            }
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          Swal.fire({
            title: "Persetujuan Berhasil",
            text: `Pengajuan kelulusan untuk ${student["Nama Lengkap"]} telah disetujui Kepala Sekolah.`,
            icon: "success",
            customClass: { popup: "rounded-3xl" }
          });
          await loadData();
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      }
      return;
    }

    if (!student.PendingLulus?.approvedByKepsek) {
      Swal.fire({
        title: "Belum Disetujui Kepala Sekolah",
        text: `Pengajuan kelulusan untuk ${student["Nama Lengkap"]} belum dapat diterima karena masih menunggu persetujuan Kepala Sekolah.`,
        icon: "warning",
        confirmButtonColor: "#7E3FD3",
        customClass: { popup: "rounded-3xl" }
      });
      return;
    }

    const confirm = await Swal.fire({
      title: "Terima Pengajuan?",
      text: `Apakah Anda yakin ingin menyetujui status kelulusan untuk ${student["Nama Lengkap"]}? Jika diterima, siswa tidak terhitung lagi di daftar siswa Kelas VI.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Setujui",
      cancelButtonText: "Batal",
      confirmButtonColor: "#7E3FD3",
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        const prop = student.PendingLulus;
        const updated = {
          ...student,
          Status: prop.statusProposed,
          "Keterangan Status": prop.statusProposed,
          "Tgl Keluar": prop.tanggal,
          "Tanggal Kelulusan": prop.tanggal,
          "Tahun Lulus": prop.tahun,
          "Angkatan": student["Angkatan"] || prop.angkatan || prop.tahun,
          "Tahun Ajaran Keluar": prop.tahunAjaranKeluar,
          PendingLulus: null // Clear proposed state successfully
        };
        await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        
        Swal.fire({
          title: "Berhasil",
          text: `Persetujuan kelulusan ${student["Nama Lengkap"]} berhasil. Siswa telah masuk ke Daftar Lulusan.`,
          icon: "success",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        await loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal menyetujui kelulusan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRejectGraduation = async (student: any) => {
    const confirm = await Swal.fire({
      title: "Tolak Pengajuan?",
      text: `Apakah Anda yakin ingin menolak pengajuan kelulusan untuk ${student["Nama Lengkap"]}? Siswa akan dikembalikan seutuhnya ke data Kelas VI aktif.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, Tolak",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ea580c",
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        const updated = {
          ...student,
          PendingLulus: null // Clear proposed state to revert to Grade VI active
        };
        await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);

        Swal.fire({
          title: "Berhasil",
          text: `Pengajuan kelulusan ${student["Nama Lengkap"]} ditolak dan siswa telah dikembalikan ke data aktif kelas VI.`,
          icon: "success",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        await loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal menolak pengajuan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAcceptAllGraduation = async () => {
    if (pendingGrads.length === 0) return;

    if (isStrictKepalaSekolah) {
      const unapprovedGrads = pendingGrads.filter(s => !s.PendingLulus?.approvedByKepsek);
      if (unapprovedGrads.length === 0) {
        Swal.fire({
          title: "Sudah Disetujui",
          text: "Semua pengajuan kelulusan sudah disetujui Kepala Sekolah sebelumnya.",
          icon: "info",
          customClass: { popup: "rounded-3xl" }
        });
        return;
      }

      const confirm = await Swal.fire({
        title: "Setujui Semua Pengajuan?",
        text: `Apakah Anda yakin ingin menyetujui pengajuan kelulusan untuk semua (${unapprovedGrads.length}) siswa Kelas VI yang diajukan?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Setujui Semua",
        cancelButtonText: "Batal",
        confirmButtonColor: "#10B981",
        customClass: { popup: "rounded-3xl" }
      });

      if (confirm.isConfirmed) {
        setLoading(true);
        try {
          for (const student of unapprovedGrads) {
            const updated = {
              ...student,
              PendingLulus: {
                ...student.PendingLulus,
                approvedByKepsek: true
              }
            };
            await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
          }
          
          Swal.fire({
            title: "Berhasil",
            text: `Berhasil menyetujui semua (${unapprovedGrads.length}) pengajuan kelulusan siswa.`,
            icon: "success",
            customClass: { popup: "rounded-3xl" }
          });
          await loadData();
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      }
      return;
    }

    const approvedGrads = pendingGrads.filter(s => s.PendingLulus?.approvedByKepsek === true);
    if (approvedGrads.length === 0) {
      Swal.fire({
        title: "Belum Disetujui Kepala Sekolah",
        text: "Tidak ada siswa yang dapat diterima kelulusannya karena belum ada pengajuan yang disetujui oleh Kepala Sekolah.",
        icon: "warning",
        confirmButtonColor: "#7E3FD3",
        customClass: { popup: "rounded-3xl" }
      });
      return;
    }

    const confirm = await Swal.fire({
      title: "Terima Semua Pengajuan Kelulusan?",
      text: `Apakah Anda yakin ingin menerima semua (${approvedGrads.length}) siswa Kelas VI yang kelulusannya telah disetujui Kepala Sekolah ke Daftar Lulusan?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Terima Semua",
      cancelButtonText: "Batal",
      confirmButtonColor: "#7E3FD3",
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        for (const student of approvedGrads) {
          const prop = student.PendingLulus;
          const updated = {
            ...student,
            Status: prop.statusProposed,
            "Keterangan Status": prop.statusProposed,
            "Tgl Keluar": prop.tanggal,
            "Tanggal Kelulusan": prop.tanggal,
            "Tahun Lulus": prop.tahun,
            "Angkatan": student["Angkatan"] || prop.angkatan || prop.tahun,
            "Tahun Ajaran Keluar": prop.tahunAjaranKeluar,
            PendingLulus: null
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }
        
        const unapprovedCount = pendingGrads.length - approvedGrads.length;
        const msgText = unapprovedCount > 0
          ? `Selamat! Berhasil memproses kelulusan ${approvedGrads.length} siswa ke Daftar Lulusan. Sisa ${unapprovedCount} siswa lainnya belum diproses karena masih menunggu persetujuan Kepala Sekolah.`
          : `Selamat! Semua (${approvedGrads.length}) siswa resmi diproses kelulusannya ke Daftar Lulusan.`;

        Swal.fire({
          title: "Berhasil",
          text: msgText,
          icon: "success",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        await loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal menyetujui beberapa atau semua kelulusan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRejectAllGraduation = async () => {
    if (pendingGrads.length === 0) return;
    const confirm = await Swal.fire({
      title: "Tolak Semua Pengajuan?",
      text: `Apakah Anda yakin ingin menolak pengajuan kelulusan untuk SEMUA (${pendingGrads.length}) siswa Kelas VI yang diajukan? Seluruh siswa tersebut akan dikembalikan ke data Kelas VI aktif.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, Tolak Semua",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ea580c",
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        for (const student of pendingGrads) {
          const updated = {
            ...student,
            PendingLulus: null
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }

        Swal.fire({
          title: "Berhasil",
          text: `Seluruh (${pendingGrads.length}) pengajuan kelulusan siswa telah ditolak dan dikembalikan ke data aktif kelas VI.`,
          icon: "success",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        await loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal membatalkan pengajuan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleViewGraduationDetail = () => {
    const sortedGrads = [...pendingGrads].sort((a, b) => {
      const classA = String(a.Kelas || "");
      const classB = String(b.Kelas || "");
      if (classA !== classB) return classA.localeCompare(classB);
      return String(a["Nama Lengkap"] || "").localeCompare(String(b["Nama Lengkap"] || ""));
    });

    const tableRows = sortedGrads.map((s, idx) => `
      <tr style="border-bottom: 1px solid #F3F4F6;">
        <td style="padding: 10px 12px; font-family: monospace; color: #6B7280; text-align: center;">${idx + 1}</td>
        <td style="padding: 10px 12px; font-weight: 700; color: #1F2937; text-align: left;">${s["Nama Lengkap"]}</td>
        <td style="padding: 10px 12px; font-family: monospace; color: #4B5563; text-align: left;">${s.NISN || "-"}</td>
        <td style="padding: 10px 12px; color: #4B5563; text-align: left; font-weight: 650;">${s.Kelas || "Kelas VI"}</td>
        <td style="padding: 10px 12px; text-align: left;">
          <span style="background-color: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">
            ${s.PendingLulus?.statusProposed || "Lulus"}
          </span>
        </td>
      </tr>
    `).join("");

    Swal.fire({
      title: 'Detail Siswa yang Diajukan Kelulusan',
      html: `
        <div style="max-height: 400px; overflow-y: auto; text-align: left; font-family: sans-serif; border: 1px solid #E5E7EB; border-radius: 12px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="background-color: #F9FAFB; border-bottom: 2px solid #E5E7EB; position: sticky; top: 0; z-index: 10;">
                <th style="padding: 10px 12px; text-align: center; color: #374151; font-weight: 600; width: 50px; background-color: #F9FAFB;">No</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Nama Lengkap</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">NISN</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Kelas</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Status Diajukan</th>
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

  const handleViewGraduationDetailForClass = (className: string) => {
    const groupStudents = pendingGrads.filter(s => {
      const cls = s.Kelas || "Kelas VI";
      return cls === className;
    }).sort((a, b) => String(a["Nama Lengkap"] || "").localeCompare(String(b["Nama Lengkap"] || "")));

    const tableRows = groupStudents.map((s, idx) => `
      <tr style="border-bottom: 1px solid #F3F4F6;">
        <td style="padding: 10px 12px; font-family: monospace; color: #6B7280; text-align: center;">${idx + 1}</td>
        <td style="padding: 10px 12px; font-weight: 700; color: #1F2937; text-align: left;">${s["Nama Lengkap"]}</td>
        <td style="padding: 10px 12px; font-family: monospace; color: #4B5563; text-align: left;">${s.NISN || "-"}</td>
        <td style="padding: 10px 12px; color: #4B5563; text-align: left; font-weight: 650;">${s.Kelas || "Kelas VI"}</td>
        <td style="padding: 10px 12px; text-align: left;">
          <span style="background-color: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">
            ${s.PendingLulus?.statusProposed || "Lulus"}
          </span>
        </td>
      </tr>
    `).join("");

    Swal.fire({
      title: `Detail Siswa Kelulusan (${className})`,
      html: `
        <div style="max-height: 400px; overflow-y: auto; text-align: left; font-family: sans-serif; border: 1px solid #E5E7EB; border-radius: 12px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="background-color: #F9FAFB; border-bottom: 2px solid #E5E7EB; position: sticky; top: 0; z-index: 10;">
                <th style="padding: 10px 12px; text-align: center; color: #374151; font-weight: 600; width: 50px; background-color: #F9FAFB;">No</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Nama Lengkap</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">NISN</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Kelas</th>
                <th style="padding: 10px 12px; text-align: left; color: #374151; font-weight: 600; background-color: #F9FAFB;">Status Diajukan</th>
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

  const handleApproveGraduationForClass = async (className: string, studentCount: number) => {
    const unapprovedGrads = pendingGrads.filter(s => {
      const cls = s.Kelas || "Kelas VI";
      return cls === className && !s.PendingLulus?.approvedByKepsek;
    });

    if (unapprovedGrads.length === 0) {
      Swal.fire({
        title: "Sudah Disetujui",
        text: `Semua pengajuan kelulusan untuk ${className} sudah disetujui Kepala Sekolah sebelumnya.`,
        icon: "info",
        customClass: { popup: "rounded-3xl" }
      });
      return;
    }

    const confirm = await Swal.fire({
      title: `Setujui Kelulusan ${className}?`,
      text: `Apakah Anda yakin ingin menyetujui pengajuan kelulusan untuk semua (${unapprovedGrads.length}) siswa dari ${className}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Setujui",
      cancelButtonText: "Batal",
      confirmButtonColor: "#10B981",
      customClass: { popup: "rounded-3xl" }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        for (const student of unapprovedGrads) {
          const updated = {
            ...student,
            PendingLulus: {
              ...student.PendingLulus,
              approvedByKepsek: true
            }
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }
        
        Swal.fire({
          title: "Berhasil",
          text: `Berhasil menyetujui pengajuan kelulusan siswa ${className}.`,
          icon: "success",
          customClass: { popup: "rounded-3xl" }
        });
        await loadData();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRejectGraduationForClass = async (className: string, studentCount: number) => {
    const confirm = await Swal.fire({
      title: `Tolak Pengajuan Kelulusan ${className}?`,
      text: `Apakah Anda yakin ingin menolak pengajuan kelulusan untuk semua (${studentCount}) siswa dari ${className}? Seluruh siswa tersebut akan dikembalikan ke data Kelas VI aktif.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, Tolak",
      cancelButtonText: "Batal",
      confirmButtonColor: "#ea580c",
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl font-bold text-xs px-4 py-2.5",
        cancelButton: "rounded-xl font-bold text-xs px-4 py-2.5"
      }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        const groupStudents = pendingGrads.filter(s => {
          const cls = s.Kelas || "Kelas VI";
          return cls === className;
        });

        for (const student of groupStudents) {
          const updated = {
            ...student,
            PendingLulus: null
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }

        Swal.fire({
          title: "Berhasil",
          text: `Pengajuan kelulusan siswa ${className} telah ditolak.`,
          icon: "success",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl font-bold text-xs px-4 py-2"
          }
        });
        await loadData();
      } catch (err) {
        console.error(err);
        Swal.fire("Gagal", "Gagal membatalkan pengajuan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAcceptGraduationForClassTeacher = async (className: string, studentCount: number) => {
    const approvedGrads = pendingGrads.filter(s => {
      const cls = s.Kelas || "Kelas VI";
      return cls === className && s.PendingLulus?.approvedByKepsek === true;
    });

    if (approvedGrads.length === 0) {
      Swal.fire({
        title: "Belum Disetujui Kepala Sekolah",
        text: `Tidak ada siswa di ${className} yang dapat diterima kelulusannya karena belum ada pengajuan yang disetujui oleh Kepala Sekolah.`,
        icon: "warning",
        confirmButtonColor: "#7E3FD3",
        customClass: { popup: "rounded-3xl" }
      });
      return;
    }

    const confirm = await Swal.fire({
      title: `Terima Kelulusan ${className}?`,
      text: `Apakah Anda yakin ingin menerima semua (${approvedGrads.length}) siswa dari ${className} yang kelulusannya telah disetujui Kepala Sekolah ke Daftar Lulusan?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, Terima",
      cancelButtonText: "Batal",
      confirmButtonColor: "#7E3FD3",
      customClass: { popup: "rounded-3xl" }
    });

    if (confirm.isConfirmed) {
      setLoading(true);
      try {
        for (const student of approvedGrads) {
          const prop = student.PendingLulus;
          const updated = {
            ...student,
            Status: prop.statusProposed,
            "Keterangan Status": prop.statusProposed,
            "Tgl Keluar": prop.tanggal,
            "Tanggal Kelulusan": prop.tanggal,
            "Tahun Lulus": prop.tahun,
            "Angkatan": student["Angkatan"] || prop.angkatan || prop.tahun,
            "Tahun Ajaran Keluar": prop.tahunAjaranKeluar,
            PendingLulus: null
          };
          await apiService.saveData(EntityType.SISWA, updated, student.ID || student.id);
        }
        
        Swal.fire({
          title: "Berhasil",
          text: `Berhasil menerima ${approvedGrads.length} siswa ${className} ke Daftar Lulusan.`,
          icon: "success",
          customClass: { popup: "rounded-3xl" }
        });
        await loadData();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const years = Array.from(new Set(data.map(s => {
    if (s["Tahun Lulus"]) return String(s["Tahun Lulus"]).trim();
    if (!s["Tgl Keluar"]) return "N/A";
    try {
      return new Date(s["Tgl Keluar"]).getFullYear().toString();
    } catch {
      return "N/A";
    }
  }))).filter(y => y !== "N/A" && y !== "" && y !== "Semua Tahun").sort((a: any, b: any) => String(b).localeCompare(String(a)));

  const filteredData = selectedYear === "Semua Tahun" 
    ? data 
    : data.filter(s => {
        const y = s["Tahun Lulus"] || (() => {
          try {
            return s["Tgl Keluar"] ? new Date(s["Tgl Keluar"]).getFullYear().toString() : "";
          } catch {
            return "";
          }
        })();
        return y === selectedYear;
      });

  const stats = [
    {
      label: "Jumlah Siswa",
      value: filteredData.length,
      borderColor: "#8F45C7",
      iconBgColor: "rgba(143, 69, 199, 0.1)",
      icon: <GraduationCap className="w-5 h-5 text-purple-600" />,
      hideBreakdown: true,
      useRawValue: true
    },
    {
      label: "Siswa Laki-laki",
      value: filteredData.filter(s => {
        const lp = (s["L/P"] || s.L_P || s["Jenis Kelamin"] || "").toString().toUpperCase();
        return lp === "L" || lp === "LAKI-LAKI" || lp === "LAKI - LAKI";
      }).length,
      borderColor: "#0284C7",
      iconBgColor: "rgba(2, 132, 199, 0.1)",
      icon: <User className="w-5 h-5 text-sky-600" />,
      hideBreakdown: true,
      useRawValue: true
    },
    {
      label: "Siswa Perempuan",
      value: filteredData.filter(s => {
        const lp = (s["L/P"] || s.L_P || s["Jenis Kelamin"] || "").toString().toUpperCase();
        return lp === "P" || lp === "PEREMPUAN";
      }).length,
      borderColor: "#EC4899",
      iconBgColor: "rgba(236, 72, 153, 0.1)",
      icon: <User className="w-5 h-5 text-pink-600" />,
      hideBreakdown: true,
      useRawValue: true
    }
  ];

  const handleDownloadTemplate = () => {
    const headers = [
      "No Induk",
      "NISN",
      "Nama Lengkap",
      "Jenis Kelamin",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Agama",
      "Alamat Siswa",
      "Desa",
      "Kecamatan",
      "Status Kelulusan",
      "Tahun Lulus",
      "Angkatan",
      "Nomor Ijazah",
      "Tanggal Kelulusan",
      "File Ijazah",
      "Melanjutkan Ke",
      "Status Sekolah Tujuan",
      "Nama Sekolah Tujuan",
      "Alamat Sekolah Tujuan",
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
      "Jl. Melati No. 5",
      "Desa Sukamaju",
      "Kecamatan Coblong",
      "Lulus",
      "2026",
      "2026",
      "DN-01/123/045612",
      "2026-06-15",
      "https://example.com/ijazah.pdf",
      "SMP Negeri 1 Bandung",
      "Negeri",
      "SMPN 1 Bandung",
      "Jl. Merdeka No. 10 Bandung",
      "Ahmad Fauzi",
      "Wiraswasta",
      "Siti Rahma",
      "Ibu Rumah Tangga"
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Lulusan Template");
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "template_data_alumni.xlsx");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleUploadTemplate = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      try {
        const dataBuffer = new Uint8Array(arrayBuffer);
        const workbook = XLSX.read(dataBuffer, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          Swal.fire("Gagal", "Tidak ada sheet dalam file Excel.", "error");
          return;
        }
        
        const worksheet = workbook.Sheets[firstSheetName];
        const rawRows = XLSX.utils.sheet_to_json<any>(worksheet);
        
        if (rawRows.length === 0) {
          Swal.fire("Info", "Berhasil dibaca tetapi tidak ada baris data.", "info");
          return;
        }

        const studentsToSave: any[] = [];
        const duplicates: any[] = [];

        for (const record of rawRows) {
          const namaLengkap = record["Nama Lengkap"] || record["NAMA LENGKAP"] || "";
          if (!namaLengkap) continue;

          const studentData: any = {
            "Nama Lengkap": namaLengkap,
            "No Induk": String(record["No Induk"] || record["NO INDUK"] || record["NISN"] || ""),
            "NISN": String(record["NISN"] || record["nisn"] || ""),
            "Tempat Lahir": record["Tempat Lahir"] || record["TEMPAT LAHIR"] || "",
            "Tanggal Lahir": record["Tanggal Lahir"] || record["TANGGAL LAHIR"] || "",
            "Agama": record["Agama"] || record["AGAMA"] || "",
            "Alamat Siswa": record["Alamat Siswa"] || record["ALAMAT SISWA"] || "",
            "Desa": record["Desa"] || record["DESA"] || "",
            "Kecamatan": record["Kecamatan"] || record["KECAMATAN"] || "",
            "Status": record["Status Kelulusan"] || record["Status"] || record["STATUS"] || "Lulus",
            "Tahun Lulus": String(record["Tahun Lulus"] || record["TAHUN LULUS"] || new Date().getFullYear()),
            "Angkatan": String(record["Angkatan"] || record["ANGKATAN"] || record["Tahun Lulus"] || new Date().getFullYear()),
            "Nomor Ijazah": record["Nomor Ijazah"] || record["NOMOR IJAZAH"] || "",
            "Tanggal Kelulusan": record["Tanggal Kelulusan"] || record["TANGGAL KELULUSAN"] || "",
            "File Ijazah": record["File Ijazah"] || record["FILE IJAZAH"] || "",
            "Melanjutkan Ke": record["Melanjutkan Ke"] || record["MELANJUTKAN KE"] || "",
            "Status Sekolah Tujuan": record["Status Sekolah Tujuan"] || record["STATUS SEKOLAH TUJUAN"] || "",
            "Nama Sekolah Tujuan": record["Nama Sekolah Tujuan"] || record["NAMA SEKOLAH TUJUAN"] || "",
            "Alamat Sekolah Tujuan": record["Alamat Sekolah Tujuan"] || record["ALAMAT SEKOLAH TUJUAN"] || "",
            "Nama Ayah": record["Nama Ayah"] || record["NAMA AYAH"] || "",
            "Pekerjaan Ayah": record["Pekerjaan Ayah"] || record["PEKERJAAN AYAH"] || "",
            "Nama Ibu": record["Nama Ibu"] || record["NAMA IBU"] || "",
            "Pekerjaan Ibu": record["Pekerjaan Ibu"] || record["PEKERJAAN IBU"] || "",
            "Keterangan Status": record["Status Kelulusan"] || record["Status"] || record["STATUS"] || "Lulus",
            "Photo URL": ""
          };

          let lp = "";
          let rawLp = (record["Jenis Kelamin"] || record["JENIS KELAMIN"] || record["L/P"] || record["l/p"] || "").toString().trim().toUpperCase();
          if (rawLp === "L" || rawLp.startsWith("LAK") || rawLp === "LAKI-LAKI" || rawLp === "LAKI_LAKI") {
            lp = "L";
          } else if (rawLp === "P" || rawLp.startsWith("PER") || rawLp === "PEREMPUAN") {
            lp = "P";
          } else {
            lp = rawLp || "L";
          }
          studentData["L/P"] = lp;

          const existing = data.find((e: any) => {
            const incomingNis = String(studentData["No Induk"] || "").trim();
            const existingNis = String(e["No Induk"] || "").trim();
            const incomingNisn = String(studentData["NISN"] || "").trim();
            const existingNisn = String(e["NISN"] || "").trim();

            const isNisEqual = incomingNis && existingNis && incomingNis === existingNis;
            const isNisnEqual = incomingNisn && existingNisn && incomingNisn === existingNisn;

            return isNisEqual || isNisnEqual;
          });

          if (existing) {
            duplicates.push({ incoming: studentData, existing });
          } else {
            studentsToSave.push(studentData);
          }
        }

        let importMode: "overwrite" | "skip" | "cancel" = "overwrite";

        if (duplicates.length > 0) {
          const result = await Swal.fire({
            title: "Pemberitahuan Duplikasi Data Alumni",
            html: `
              <div class="text-left space-y-3 font-sans text-sm text-slate-600 leading-relaxed">
                <p>Proses unggah mendeteksi ada data alumni yang sudah terdaftar di sistem:</p>
                <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-805 text-xs font-semibold">
                  <span>⚠️</span>
                  <span>Ditemukan sebanyak <strong>${duplicates.length} data alumni duplikat</strong> (berdasarkan No Induk / NISN).</span>
                </div>
                <p class="font-bold text-xs uppercase tracking-wider text-slate-400 pt-2">Pilih tindakan impor:</p>
                <ul class="list-disc pl-5 text-xs space-y-1 text-slate-500">
                  <li><strong>Gunakan Data Terbaru</strong>: Memperbarui data alumni lama dengan informasi terbaru dari berkas Excel.</li>
                  <li><strong>Abaikan Data yang Sama</strong>: Hanya memasukkan data alumni baru dan membiarkan data alumni lama tetap sama.</li>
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
            return;
          }
        }

        Swal.fire({
          title: 'Mengimpor Data Alumni',
          text: 'Sedang memproses dan mengunggah data...',
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });

        let successCount = 0;

        for (const recordToSave of studentsToSave) {
          try {
            const res = await apiService.saveData(EntityType.SISWA, recordToSave);
            if (res.success) successCount++;
          } catch (err) {
            console.error(err);
          }
        }

        if (importMode === "overwrite") {
          for (const item of duplicates) {
            try {
              const res = await apiService.saveData(EntityType.SISWA, item.incoming, item.existing.ID || item.existing.id);
              if (res.success) successCount++;
            } catch (err) {
              console.error(err);
            }
          }
        }

        const totalProcessedMsg = importMode === "overwrite" 
          ? `Berhasil mengimpor ${successCount} data (termasuk memperbarui ${duplicates.length} data duplikat).`
          : `Berhasil mengimpor ${successCount} data baru (mengabaikan ${duplicates.length} data duplikat).`;

        Swal.fire({
          title: 'Impor Selesai',
          text: totalProcessedMsg,
          icon: 'success',
          confirmButtonColor: '#7E3FD3',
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

  const handleExportAllExcel = (rowsToExport: any[]) => {
    try {
      const headers = [
        "No Induk",
        "NISN",
        "Nama Lengkap",
        "Jenis Kelamin",
        "Tempat Lahir",
        "Tanggal Lahir",
        "Agama",
        "Alamat Siswa",
        "Desa",
        "Kecamatan",
        "Status Kelulusan",
        "Tahun Lulus",
        "Angkatan",
        "Nomor Ijazah",
        "Tanggal Kelulusan",
        "File Ijazah",
        "Melanjutkan Ke",
        "Status Sekolah Tujuan",
        "Nama Sekolah Tujuan",
        "Alamat Sekolah Tujuan",
        "Nama Ayah",
        "Pekerjaan Ayah",
        "Nama Ibu",
        "Pekerjaan Ibu"
      ];

      const dataRows = rowsToExport.map(row => {
        const lp = row["L/P"] || row["L_P"] || row["Jenis Kelamin"] || "";
        const genderText = lp === "L" || lp === "Laki-laki" || lp === "LAKI-LAKI" ? "L" : (lp === "P" || lp === "Perempuan" || lp === "PEREMPUAN" ? "P" : lp);
        return [
          row["No Induk"] || "",
          row["NISN"] || "",
          row["Nama Lengkap"] || "",
          genderText,
          row["Tempat Lahir"] || "",
          row["Tanggal Lahir"] || row["Tgl Lahir"] || "",
          row["Agama"] || "",
          row["Alamat Siswa"] || "",
          row["Desa"] || "",
          row["Kecamatan"] || "",
          row["Status"] || row["Keterangan Status"] || row["Keterangan"] || "Lulus",
          row["Tahun Lulus"] || "",
          row["Angkatan"] || "",
          row["Nomor Ijazah"] || "",
          row["Tanggal Kelulusan"] || row["Tgl Keluar"] || "",
          row["File Ijazah"] || "",
          row["Melanjutkan Ke"] || "",
          row["Status Sekolah Tujuan"] || "",
          row["Nama Sekolah Tujuan"] || "",
          row["Alamat Sekolah Tujuan"] || "",
          row["Nama Ayah"] || "",
          row["Pekerjaan Ayah"] || "",
          row["Nama Ibu"] || "",
          row["Pekerjaan Ibu"] || ""
        ];
      });

      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Alumni");
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Data_Alumni_Export_${selectedYear.replace(/\s+/g, "_")}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Terjadi kesalahan saat memproses export excel list alumni.", "error");
    }
  };

  const handleExportExcelDetail = (row: any) => {
    try {
      const heading = [["DETAIL DATA SISWA LULUSAN / ALUMNI"]];
      const blank = [[]];
      const dataRows = [
        ["PHOTO URL", row["Photo URL"] || "-"],
        ["NO INDUK", row["No Induk"] || "-"],
        ["NISN", row["NISN"] || "-"],
        ["NAMA LENGKAP", row["Nama Lengkap"] || "-"],
        ["JENIS KELAMIN", row["L/P"] === "L" || row.L_P === "L" || row["Jenis Kelamin"] === "L" ? "Laki-laki" : "Perempuan"],
        ["TEMPAT LAHIR", row["Tempat Lahir"] || "-"],
        ["TANGGAL LAHIR", row["Tanggal Lahir"] || row["Tgl Lahir"] || "-"],
        ["AGAMA", row["Agama"] || "-"],
        ["KETERANGAN", row.Status || row["Keterangan"] || "-"],
        ["TAHUN LULUS", row["Tahun Lulus"] || "-"],
        ["ANGKATAN", row["Angkatan"] || "-"],
        ["NOMOR IJAZAH", row["Nomor Ijazah"] || "-"],
        ["TANGGAL KELULUSAN", row["Tanggal Kelulusan"] || row["Tgl Keluar"] || "-"],
        ["FILE IJAZAH", row["File Ijazah"] || "-"],
        ["MELANJUTKAN KE", row["Melanjutkan Ke"] || "-"],
        ["STATUS SEKOLAH TUJUAN", row["Status Sekolah Tujuan"] || "-"],
        ["NAMA SEKOLAH TUJUAN", row["Nama Sekolah Tujuan"] || "-"],
        ["ALAMAT SEKOLAH TUJUAN", row["Alamat Sekolah Tujuan"] || "-"],
        ["ALAMAT SISWA", row["Alamat Siswa"] || "-"],
        ["DESA", row["Desa"] || "-"],
        ["KECAMATAN", row["Kecamatan"] || "-"],
        ["NAMA AYAH", row["Nama Ayah"] || "-"],
        ["PEKERJAAN AYAH", row["Pekerjaan Ayah"] || "-"],
        ["NAMA IBU", row["Nama Ibu"] || "-"],
        ["PEKERJAAN IBU", row["Pekerjaan Ibu"] || "-"],
      ];

      const worksheet = XLSX.utils.aoa_to_sheet([...heading, ...blank, ...dataRows]);
      worksheet["!cols"] = [{ wch: 25 }, { wch: 50 }];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Alumni_Detail");
      
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Detail_Lulusan_${String(row["Nama Lengkap"] || "alumni").replace(/\s+/g, "_")}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Sesuatu error terjadi saat export Excel", "error");
    }
  };

  const handleExportWordDetail = (row: any) => {
    try {
      const genderText = row["L/P"] === "L" || row.L_P === "L" || row["Jenis Kelamin"] === "L" ? "Laki-laki" : "Perempuan";
      const statusText = row.Status || row["Keterangan Status"] || row["Keterangan"] || "-";
      const content = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <style>
    body { font-family: 'Arial', sans-serif; margin: 20px; line-height: 1.6; }
    h2 { text-align: center; color: #1e3a8a; border-bottom: 2px solid #1e3a8a; padding-bottom: 8px; margin-bottom: 24px; text-transform: uppercase; font-size: 18pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th { border: 1px solid #cbd5e1; padding: 10px; text-align: left; background-color: #f8fafc; font-weight: bold; width: 35%; font-size: 10pt; color: #334155; }
    td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 10pt; color: #0f172a; }
    .footer { text-align: right; margin-top: 40px; font-size: 10pt; }
  </style>
</head>
<body>
  <h2>Detail Data Lulusan / Alumni</h2>
  <table>
    <tr><th>NAMA LENGKAP</th><td>${row["Nama Lengkap"] || "-"}</td></tr>
    <tr><th>NO INDUK</th><td>${row["No Induk"] || "-"}</td></tr>
    <tr><th>NISN</th><td>${row["NISN"] || "-"}</td></tr>
    <tr><th>JENIS KELAMIN</th><td>${genderText}</td></tr>
    <tr><th>TEMPAT LAHIR</th><td>${row["Tempat Lahir"] || "-"}</td></tr>
    <tr><th>TANGGAL LAHIR</th><td>${row["Tanggal Lahir"] || row["Tgl Lahir"] || "-"}</td></tr>
    <tr><th>AGAMA</th><td>${row["Agama"] || "-"}</td></tr>
    <tr><th>KETERANGAN (LULUS/TIDAK LULUS)</th><td>${statusText}</td></tr>
    <tr><th>TAHUN LULUS</th><td>${row["Tahun Lulus"] || "-"}</td></tr>
    <tr><th>ANGKATAN</th><td>${row["Angkatan"] || "-"}</td></tr>
    <tr><th>NOMOR IJAZAH</th><td>${row["Nomor Ijazah"] || "-"}</td></tr>
    <tr><th>TANGGAL KELULUSAN</th><td>${row["Tanggal Kelulusan"] || row["Tgl Keluar"] || "-"}</td></tr>
    <tr><th>FILE IJAZAH</th><td>${row["File Ijazah"] || "-"}</td></tr>
    <tr><th>MELANJUTKAN KE</th><td>${row["Melanjutkan Ke"] || "-"}</td></tr>
    <tr><th>STATUS SEKOLAH TUJUAN</th><td>${row["Status Sekolah Tujuan"] || "-"}</td></tr>
    <tr><th>NAMA SEKOLAH TUJUAN</th><td>${row["Nama Sekolah Tujuan"] || "-"}</td></tr>
    <tr><th>ALAMAT SEKOLAH TUJUAN</th><td>${row["Alamat Sekolah Tujuan"] || "-"}</td></tr>
    <tr><th>ALAMAT SISWA</th><td>${row["Alamat Siswa"] || "-"}</td></tr>
    <tr><th>DESA</th><td>${row["Desa"] || "-"}</td></tr>
    <tr><th>KECAMATAN</th><td>${row["Kecamatan"] || "-"}</td></tr>
    <tr><th>NAMA AYAH</th><td>${row["Nama Ayah"] || "-"}</td></tr>
    <tr><th>PEKERJAAN AYAH</th><td>${row["Pekerjaan Ayah"] || "-"}</td></tr>
    <tr><th>NAMA IBU</th><td>${row["Nama Ibu"] || "-"}</td></tr>
    <tr><th>PEKERJAAN IBU</th><td>${row["Pekerjaan Ibu"] || "-"}</td></tr>
  </table>
  <div class="footer">
    <p>Dicetak Pada: ${new Date().toLocaleDateString("id-ID")}</p>
  </div>
</body>
</html>
      `;
      const blob = new Blob(["\ufeff" + content], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Detail_Lulusan_${String(row["Nama Lengkap"] || "alumni").replace(/\s+/g, "_")}.doc`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Sesuatu error terjadi saat export Microsoft Word Document", "error");
    }
  };

  const handleSaveChanges = async () => {
    setLoading(true);
    try {
      await apiService.saveData(EntityType.SISWA, editForm, editForm.ID || editForm.id);
      Swal.fire({
        title: "Berhasil",
        text: "Perubahan data lulusan berhasil disimpan",
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      setIsEditing(false);
      setPreviewGrad(editForm);
      loadData();
    } catch (err) {
      console.error(err);
      Swal.fire("Gagal", "Gagal menyimpan perubahan data", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMultiple = async (ids: string[]) => {
    const result = await Swal.fire({
      title: "Hapus Lulusan Terpilih?",
      text: `Apakah Anda yakin ingin menghapus ${ids.length} data alumni terpilih secara permanen?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, Hapus Semua",
      cancelButtonText: "Batal",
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
        Swal.fire("Terhapus", "Semua data lulusan terpilih telah dihapus.", "success");
        loadData();
      } catch (err) {
        Swal.fire("Gagal", "Gagal menghapus beberapa data lulusan.", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const renderField = (label: string, name: string, type: "text" | "select" | "date" = "text", options: string[] = []) => {
    if (isEditing) {
      if (name === "File Ijazah") {
        return (
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">{label} (JPEG / PDF)</span>
            <div className="flex gap-2">
              <input
                type="text"
                value={editForm[name] || ""}
                onChange={(e) => setEditForm({ ...editForm, [name]: e.target.value })}
                className="flex-1 text-xs font-bold px-3 py-2 border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700"
                placeholder="Link URL atau Unggah di kanan"
              />
              <label className="shrink-0 flex items-center justify-center px-3 py-2 bg-purple-50 border border-purple-200 text-purple-700 rounded-xl text-xs font-black cursor-pointer hover:bg-purple-100 transition-all whitespace-nowrap active:scale-95">
                <span>Pilih File</span>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) {
                      Swal.fire("Gagal", "Ukuran file maksimal 5MB", "error");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = async () => {
                      const base64 = reader.result as string;
                      try {
                        Swal.fire({
                          title: "Mengunggah...",
                          text: "Mohon tunggu sejenak",
                          allowOutsideClick: false,
                          didOpen: () => {
                            Swal.showLoading();
                          }
                        });
                        const uploadRes = await apiService.uploadPhoto(base64, file.name);
                        if (uploadRes.success) {
                          setEditForm((prev: any) => ({ ...prev, [name]: uploadRes.url || "" }));
                          Swal.fire({
                            title: "Berhasil",
                            text: "File ijazah berhasil diunggah",
                            icon: "success",
                            timer: 1500,
                            showConfirmButton: false,
                            customClass: { popup: "rounded-3xl" }
                          });
                        } else {
                          Swal.fire("Gagal", "Gagal mengunggah file", "error");
                        }
                      } catch (err) {
                        console.error(err);
                        Swal.fire("Gagal", "Error upload file", "error");
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>
          </div>
        );
      }
      if (type === "select") {
        return (
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">{label}</span>
            <select
              value={editForm[name] || ""}
              onChange={(e) => setEditForm({ ...editForm, [name]: e.target.value })}
              className="w-full text-xs font-bold px-3 py-2 border border-slate-200 hover:border-slate-300 bg-white rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700"
            >
              <option value="">Pilih {label}</option>
              {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
        );
      }
      return (
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">{label}</span>
          <input
            type={type}
            value={editForm[name] || ""}
            onChange={(e) => setEditForm({ ...editForm, [name]: e.target.value })}
            className="w-full text-xs font-bold px-3 py-2 border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-purple-500 transition-all text-slate-700"
          />
        </div>
      );
    }

    if (name === "File Ijazah") {
      const val = previewGrad ? previewGrad[name] : "";
      const isBase64 = String(val).startsWith("data:");
      const isUrl = String(val).startsWith("http") || isBase64;
      return (
        <div className="bg-slate-50/50 p-3 text-left rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">{label}</span>
          {isUrl ? (
            <a
              href={val}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:text-blue-800 bg-blue-50/50 hover:bg-blue-100/50 px-3 py-1.5 rounded-lg border border-blue-200 mt-2 hover:underline transition-all cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-blue-500" />
              <span>Lihat / Unduh Dokumen</span>
            </a>
          ) : (
            <span className="text-xs font-extrabold text-slate-500 block mt-1">{val || "-"}</span>
          )}
        </div>
      );
    }

    const value = previewGrad ? (previewGrad[name] || "-") : "-";
    return (
      <div className="bg-slate-50/50 p-3 text-left rounded-xl border border-slate-100">
        <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">{label}</span>
        <span className="text-xs font-extrabold text-slate-700 block mt-1">{value}</span>
      </div>
    );
  };

  const columns = [
    { 
      key: "Photo URL", 
      label: "Foto",
      render: (val: string, row: any) => (
        <img 
          src={val || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(row["Nama Lengkap"] || "User")}`} 
          className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" 
          alt="Avatar"
          referrerPolicy="no-referrer"
        />
      )
    },
    { key: "NISN", label: "NISN" },
    { key: "Nama Lengkap", label: "Nama Lengkap" },
    { 
      key: "L/P", 
      label: "Jenis Kelamin",
      render: (val: string, row: any) => {
        const lp = val || row["L_P"] || row["Jenis Kelamin"] || "-";
        return lp === "L" ? "Laki-laki" : (lp === "P" ? "Perempuan" : lp);
      }
    },
    { 
      key: "Status", 
      label: "Keterangan (Lulus/Tidak Lulus)",
      render: (val: string, row: any) => {
        const ket = val || row["Keterangan Status"] || row["Keterangan"] || "Lulus";
        const isLulus = ket.toLowerCase().includes("tidak") ? false : true;
        return (
          <span className={cn(
            "px-2.5 py-1 rounded-full text-xs font-bold leading-none inline-block",
            isLulus 
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px]" 
              : "bg-rose-50 text-rose-700 border border-rose-200 text-[11px]"
          )}>
            {isLulus ? "Lulus" : "Tidak Lulus"}
          </span>
        );
      }
    }
  ];

  const showNotification = isGuruKelas6 || isOperator || isStrictKepalaSekolah;

  return (
    <div className="space-y-6">
      {/* Pending Graduations Notification Banner */}
      {showNotification && pendingGrads.length > 0 && (() => {
        // Group by current class (e.g. s.Kelas)
        const gradGroups: Record<string, { class: string; studentCount: number }> = {};
        pendingGrads.forEach(s => {
          const cls = s.Kelas || "Kelas VI";
          if (!gradGroups[cls]) {
            gradGroups[cls] = { class: cls, studentCount: 0 };
          }
          gradGroups[cls].studentCount++;
        });

        return (
          <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 shadow-sm animate-in fade-in duration-300">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500 text-white rounded-2xl shrink-0">
                <GraduationCap className="w-6 h-6 animate-pulse" />
              </div>
              <div className="flex-1 space-y-4 text-left">
                <div>
                  <h4 className="text-sm font-black text-amber-800 uppercase tracking-wide">
                    Notifikasi Pengajuan Kelulusan Siswa Kelas VI ({pendingGrads.length})
                  </h4>
                  <p className="text-xs text-amber-700 font-bold mt-1">
                    {isStrictKepalaSekolah 
                      ? "Harap berikan persetujuan Kepala Sekolah untuk tiap kelas yang mengajukan kelulusan di bawah ini:"
                      : "Berikut adalah daftar kelas yang diajukan untuk kelulusan. Kepala Sekolah harus menyetujui pengajuan terlebih dahulu sebelum Wali Kelas dapat menerima."
                    }
                  </p>
                </div>

                {/* Showing class breakdown with actions for each class */}
                <div className="space-y-3 mt-4">
                  {Object.entries(gradGroups).map(([label, info]) => {
                    const approvedCountForClass = pendingGrads.filter(s => {
                      const cls = s.Kelas || "Kelas VI";
                      return cls === info.class && s.PendingLulus?.approvedByKepsek === true;
                    }).length;

                    return (
                      <div key={label} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-amber-200/50 shadow-xs hover:border-amber-300/60 transition-all">
                        <div className="flex items-center gap-3">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-slate-800 font-extrabold">{info.class}</span>
                              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-emerald-55 bg-emerald-50 text-emerald-700 border border-emerald-150"> Pengajuan Lulus </span>
                            </div>
                            <div className="text-[11px] text-slate-500 font-bold">
                              Total Pengajuan: <span className="text-amber-700 font-extrabold">{info.studentCount} Siswa</span>
                              {!isStrictKepalaSekolah && (
                                <span className="ml-2 pl-2 border-l border-slate-200 text-emerald-600 font-extrabold">
                                  {approvedCountForClass} Disetujui Kepala Sekolah
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                          <button
                            onClick={() => handleViewGraduationDetailForClass(info.class)}
                            className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-amber-200/60 shadow-2xs flex items-center gap-1.5 active:scale-95"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat Siswa</span>
                          </button>

                          {isStrictKepalaSekolah ? (
                            <>
                              <button
                                onClick={() => handleApproveGraduationForClass(info.class, info.studentCount)}
                                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-emerald-500 shadow-sm flex items-center gap-1.5 active:scale-95"
                              >
                                <span>Setujui</span>
                              </button>
                              <button
                                onClick={() => handleRejectGraduationForClass(info.class, info.studentCount)}
                                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-rose-500 shadow-sm flex items-center gap-1.5 active:scale-95"
                              >
                                <span>Tolak</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleAcceptGraduationForClassTeacher(info.class, info.studentCount)}
                                className={cn(
                                  "px-3.5 py-2 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all border shadow-sm flex items-center gap-1.5 active:scale-95",
                                  approvedCountForClass > 0
                                    ? "bg-purple-600 hover:bg-purple-700 border-purple-500 cursor-pointer"
                                    : "bg-slate-400 border-slate-300 cursor-not-allowed opacity-75"
                                )}
                                disabled={approvedCountForClass === 0}
                              >
                                <span>Terima ({approvedCountForClass})</span>
                              </button>
                              <button
                                onClick={() => handleRejectGraduationForClass(info.class, info.studentCount)}
                                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-rose-500 shadow-sm flex items-center gap-1.5 active:scale-95"
                              >
                                <span>Tolak</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Minimal Responsive Table for Approval (only for class teachers / operators, and collapsed details) */}
                {!isStrictKepalaSekolah && (
                  <div className="mt-4 pt-4 border-t border-amber-200/40">
                    <div className="text-[11px] font-black text-amber-800 uppercase tracking-wide mb-2">Tabel Detail Status Siswa Individual:</div>
                    <div className="bg-white border border-amber-150 rounded-2xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-amber-100/40 text-amber-800 font-black border-b border-amber-150">
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">No</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">Nama Lengkap</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">NISN</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">Status Diusulkan</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">Kepala Sekolah</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider">Tgl Kelulusan</th>
                              <th className="px-4 py-3 text-[10px] uppercase tracking-wider text-right">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-amber-100 text-slate-700 font-bold">
                            {pendingGrads.map((student, idx) => (
                              <tr key={student.ID || student.id} className="hover:bg-amber-50/20 transition-colors">
                                <td className="px-4 py-3.5 text-slate-500 font-mono">{idx + 1}</td>
                                <td className="px-4 py-3.5 font-extrabold text-slate-900">{student["Nama Lengkap"]}</td>
                                <td className="px-4 py-3.5 font-mono text-slate-650">{student.NISN || "-"}</td>
                                <td className="px-4 py-3.5">
                                  <span className={cn(
                                    "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border",
                                    student.PendingLulus?.statusProposed === "Lulus"
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-150"
                                      : "bg-rose-50 text-rose-700 border-rose-150"
                                  )}>
                                    {student.PendingLulus?.statusProposed || "Lulus"}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5">
                                  {student.PendingLulus?.approvedByKepsek === true ? (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border bg-emerald-50 text-emerald-700 border-emerald-150">
                                      Disetujui
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border bg-amber-50 text-amber-700 border-amber-150">
                                      Menunggu
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-slate-600">{student.PendingLulus?.tanggal || "-"}</td>
                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                  <div className="inline-flex gap-2">
                                    <button
                                      onClick={() => handleAcceptGraduation(student)}
                                      className={cn(
                                        "px-3.5 py-1.5 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer active:scale-95 border",
                                        student.PendingLulus?.approvedByKepsek === true
                                          ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-500"
                                          : "bg-slate-400 border-slate-300 cursor-not-allowed opacity-75"
                                      )}
                                      disabled={student.PendingLulus?.approvedByKepsek !== true}
                                    >
                                      Terima
                                    </button>
                                    <button
                                      onClick={() => handleRejectGraduation(student)}
                                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer active:scale-95 border border-rose-500"
                                    >
                                      Tolak
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Page Title & Description placed above any cards */}
      <div className="flex flex-col justify-between items-start gap-1 pb-1 text-left">
        <h2 className="text-2xl font-black tracking-tight text-slate-800">Daftar Lulusan</h2>
        <p className="text-slate-500 text-sm font-medium leading-relaxed">Data alumni dan riwayat lulusan bersumber dari status kelulusan Kelas 6.</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 leading-none">Filter Alumni</h3>
            <p className="text-[10px] text-slate-400 uppercase mt-1">Saring alumni berdasarkan tahun kelulusan</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <label htmlFor="select-tahun-lulus" className="text-xs font-black text-slate-500 uppercase tracking-wider">Tahun Lulus:</label>
          <div className="relative min-w-[150px]">
            <select
              id="select-tahun-lulus"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-white border border-slate-200 hover:border-slate-300 pl-4 pr-10 py-2.5 rounded-xl text-xs font-black text-slate-700 shadow-xs focus:border-[#7E3FD3] focus:ring-1 focus:ring-[#7E3FD3]/10 outline-none transition-all cursor-pointer appearance-none"
            >
              <option value="Semua Tahun" className="font-sans font-bold text-slate-700">Semua Tahun</option>
              {years.map(y => (
                <option key={y} value={y} className="font-sans font-bold text-slate-700">{y}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400">
              <ChevronDown className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      <DataTable 
        title=""
        description=""
        columns={columns}
        data={filteredData}
        hideAdd={true}
        hideActions={false}
        hideSelection={!isAuthorizedToSelect}
        onDeleteMultiple={handleDeleteMultiple}
        headerBgColor="#3dc4c4"
        actionPosition="end"
        stats={stats}
        onDownloadTemplate={handleDownloadTemplate}
        onUploadTemplate={handleUploadTemplate}
        onExport={handleExportAllExcel}
        hideDownloadTemplate={!canManage}
        hideUploadTemplate={!canManage}
        hideExport={false}
        renderExtraActions={(row: any) => (
          <button 
            onClick={() => {
              setPreviewGrad(row);
              setEditForm({ ...row });
              setIsEditing(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-55 hover:bg-purple-100 text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg text-xs font-bold border border-purple-150 transition-all cursor-pointer active:scale-95"
            id={`btn-detail-${row.ID || row.id}`}
          >
            <Eye className="w-3.5 h-3.5 text-purple-600" />
            <span>Detail</span>
          </button>
        )}
      />

      {/* Details View / Edit Overlay Modal */}
      {previewGrad && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="bg-purple-600 px-6 py-4 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-white" />
                <h3 className="font-extrabold text-sm uppercase tracking-wider">
                  {isEditing ? "Edit Data Alumni / Lulusan" : "Detail Data Alumni / Lulusan"}
                </h3>
              </div>
              <button 
                onClick={() => {
                  setPreviewGrad(null);
                  setIsEditing(false);
                }}
                className="p-1 hover:bg-white/10 rounded-full transition-all text-white cursor-pointer"
                id="btn-close-modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-6 md:p-8 space-y-6 flex-1">
              {/* Profile Card Summary Panel */}
              <div className="bg-slate-50 p-4 md:p-6 rounded-2xl border border-slate-100 flex flex-col md:flex-row items-center gap-6">
                <img 
                  src={previewGrad["Photo URL"] || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(previewGrad["Nama Lengkap"] || "User")}`} 
                  className="w-20 h-20 md:w-24 md:h-24 rounded-full object-cover border-2 border-purple-100 shadow-md bg-white shrink-0"
                  alt="Student Photo"
                  referrerPolicy="no-referrer"
                />
                <div className="text-center md:text-left space-y-1.5 grow">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 justify-center md:justify-start">
                    <h4 className="text-lg font-black text-slate-800 leading-tight">
                      {previewGrad["Nama Lengkap"]}
                    </h4>
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-black tracking-wide leading-none uppercase inline-flex self-center",
                      (previewGrad.Status || "").toLowerCase().includes("tidak")
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    )}>
                      {(previewGrad.Status || "Lulus")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-bold">
                    NISN: <span className="text-slate-700">{previewGrad["NISN"] || "-"}</span> | No Induk: <span className="text-slate-700">{previewGrad["No Induk"] || "-"}</span>
                  </p>
                  <p className="text-xs text-purple-700 font-extrabold">
                    Tahun Lulus: {(previewGrad["Tahun Lulus"] || new Date(previewGrad["Tgl Keluar"] || Date.now()).getFullYear())} | Angkatan: {previewGrad["Angkatan"] || "-"}
                  </p>
                </div>

                {/* Single Record Export Action Area */}
                {!isEditing && (
                  <div className="flex flex-row md:flex-col gap-2 shrink-0 w-full md:w-auto">
                    <button
                      onClick={() => handleExportExcelDetail(previewGrad)}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 border border-emerald-150 hover:border-emerald-250 rounded-xl text-xs font-extrabold text-emerald-700 cursor-pointer shadow-xs transition-all active:scale-95"
                      id="btn-export-excel-detail"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Export Excel</span>
                    </button>
                    <button
                      onClick={() => handleExportWordDetail(previewGrad)}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 border border-blue-150 hover:border-blue-250 rounded-xl text-xs font-extrabold text-blue-700 cursor-pointer shadow-xs transition-all active:scale-95"
                      id="btn-export-word-detail"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      <span>Export Word (Doc)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Grid content */}
              <div className="space-y-6">
                {/* Section: Identitas & Biodata */}
                <div className="space-y-2 text-left">
                  <h5 className="text-xs font-black uppercase text-purple-600 tracking-wider border-b border-purple-100 pb-1">
                    Identitas Diri & Biodata
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {renderField("Nama Lengkap", "Nama Lengkap")}
                    {renderField("No Induk", "No Induk")}
                    {renderField("NISN", "NISN")}
                    {renderField("Jenis Kelamin", "L/P", "select", ["L", "P"])}
                    {renderField("Tempat Lahir", "Tempat Lahir")}
                    {renderField("Tanggal Lahir", "Tanggal Lahir", "date")}
                    {renderField("Agama", "Agama", "select", ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Khonghucu"])}
                    {renderField("Alamat Siswa", "Alamat Siswa")}
                    {renderField("Desa", "Desa")}
                    {renderField("Kecamatan", "Kecamatan")}
                  </div>
                </div>

                {/* Section: Informasi Kelulusan */}
                <div className="space-y-2 text-left">
                  <h5 className="text-xs font-black uppercase text-purple-600 tracking-wider border-b border-purple-100 pb-1">
                    Detail Kelulusan / Ijazah
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {renderField("Status Kelulusan", "Status", "select", ["Lulus", "Tidak Lulus"])}
                    {renderField("Tahun Lulus", "Tahun Lulus")}
                    {renderField("Angkatan", "Angkatan")}
                    {renderField("Nomor Ijazah", "Nomor Ijazah")}
                    {renderField("Tanggal Kelulusan", "Tanggal Kelulusan", "date")}
                    {renderField("File Ijazah (URL / Link)", "File Ijazah")}
                  </div>
                </div>

                {/* Section: Pratinjau Dokumen Ijazah */}
                {!isEditing && previewGrad && previewGrad["File Ijazah"] && (() => {
                  const val = previewGrad["File Ijazah"];
                  const isBase64 = String(val).startsWith("data:");
                  const isUrl = String(val).startsWith("http") || isBase64;
                  if (!isUrl) return null;
                  
                  const isPdf = String(val).toLowerCase().includes(".pdf") || String(val).startsWith("data:application/pdf");

                  return (
                    <div className="space-y-3 text-left bg-purple-50/40 p-5 rounded-2xl border border-purple-100/60 mt-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h5 className="text-xs font-black uppercase text-purple-700 tracking-wider flex items-center gap-1.5 font-sans">
                          <FileText className="w-4 h-4 text-purple-600 animate-pulse" />
                          <span>Pratinjau File Ijazah</span>
                        </h5>
                        <a
                          href={val}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-white hover:bg-purple-100 hover:text-purple-700 text-[11px] font-black uppercase tracking-wider rounded-lg transition-all border border-purple-200/50 cursor-pointer shadow-3xs flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Penuh / Tab Baru</span>
                        </a>
                      </div>
                      
                      <div className="border border-purple-100/50 rounded-xl overflow-hidden bg-white shadow-3xs max-h-[500px] flex items-center justify-center p-2">
                        {isPdf ? (
                          <iframe
                            src={val}
                            className="w-full h-[400px] rounded-lg"
                            title="Pratinjau File Ijazah"
                          />
                        ) : (
                          <img
                            src={val}
                            className="max-w-full max-h-[400px] object-contain rounded-lg shadow-sm"
                            alt="Pratinjau File Ijazah"
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Section: Pendidikan Lanjutan */}
                <div className="space-y-2 text-left">
                  <h5 className="text-xs font-black uppercase text-purple-600 tracking-wider border-b border-purple-100 pb-1">
                    Rencana Pendidikan Lanjutan
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {renderField("Melanjutkan Ke", "Melanjutkan Ke")}
                    {renderField("Status Sekolah Tujuan", "Status Sekolah Tujuan", "select", ["Negeri", "Swasta"])}
                    {renderField("Nama Sekolah Tujuan", "Nama Sekolah Tujuan")}
                    {renderField("Alamat Sekolah Tujuan", "Alamat Sekolah Tujuan")}
                  </div>
                </div>

                {/* Section: Keluarga */}
                <div className="space-y-2 text-left">
                  <h5 className="text-xs font-black uppercase text-purple-600 tracking-wider border-b border-purple-100 pb-1">
                    Keluarga Wali Siswa
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {renderField("Nama Ayah", "Nama Ayah")}
                    {renderField("Pekerjaan Ayah", "Pekerjaan Ayah")}
                    {renderField("Nama Ibu", "Nama Ibu")}
                    {renderField("Pekerjaan Ibu", "Pekerjaan Ibu")}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons Row */}
            <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-t border-slate-100 shrink-0">
              {canManage ? (
                <>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={handleSaveChanges}
                        className="flex items-center gap-1.5 px-4.5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md"
                        id="btn-save-alumni"
                      >
                        <Save className="w-4 h-4" />
                        <span>Simpan Perubahan</span>
                      </button>
                      <button 
                        onClick={() => {
                          setIsEditing(false);
                          setEditForm({ ...previewGrad });
                        }}
                        className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        id="btn-cancel-edit-alumni"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => {
                        setIsEditing(true);
                        setEditForm({ ...previewGrad });
                      }}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-md"
                      id="btn-edit-alumni"
                    >
                      <Edit3 className="w-4 h-4 text-slate-300" />
                      <span>Edit Data Alumni</span>
                    </button>
                  )}
                </>
              ) : (
                <div />
              )}
              
              <button 
                onClick={() => {
                  setPreviewGrad(null);
                  setIsEditing(false);
                }}
                className="px-4.5 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-extrabold border border-slate-200 rounded-xl text-xs transition-all cursor-pointer"
                id="btn-close-details"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
