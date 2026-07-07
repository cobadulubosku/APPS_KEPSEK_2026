import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  UserSquare, 
  Users, 
  GraduationCap, 
  Calendar, 
  FileText,
  School,
  LogOut,
  UserCheck,
  UserPlus,
  UserMinus,
  UserX
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import { apiService, EntityType } from "@/src/lib/apiService";

const menuItems = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Profil Sekolah", path: "/profil-sekolah", icon: School },
  { label: "Data Guru", path: "/guru", icon: UserSquare },
  { label: "Data Siswa", path: "/siswa", icon: Users },
  { label: "Daftar Lulusan", path: "/lulusan", icon: GraduationCap },
  { label: "Agenda", path: "/agenda", icon: Calendar },
  { label: "Laporan", path: "/laporan", icon: FileText },
];

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const location = useLocation();
  const [schoolInfo, setSchoolInfo] = useState<any>({ 
    "Nama Sekolah": "SD NEGERI SEKEPEURIS 02", 
    "Tahun Ajaran": "2025/2026",
    "Logo": "" 
  });
  const [isGuruKelas, setIsGuruKelas] = useState(false);
  const [teacherClass, setTeacherClass] = useState<string>("");
  const [isKepsek, setIsKepsek] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiService.getSettings();
        if (data) setSchoolInfo(data);
      } catch (err) {
        console.error("Failed to fetch settings", err);
      }
    };
    fetchSettings();

    const checkUserRole = async () => {
      try {
        const loggedInUsername = localStorage.getItem("sisd_username") || "";
        const isOperator = loggedInUsername.trim().toLowerCase() === "admin operator";
        
        if (!isOperator && loggedInUsername) {
          const guruList = await apiService.getData(EntityType.GURU);
          const self = (guruList || []).find(
            (g: any) => (g["Nama Lengkap"] || "").trim().toLowerCase() === loggedInUsername.trim().toLowerCase()
          );
          if (self) {
            const rawJabatan = String(self["Jabatan"] || "").toLowerCase();
            const isHeadmaster = rawJabatan.includes("kepala sekolah");
            if (isHeadmaster) {
              setIsKepsek(true);
            }
            const isClassTeacher = rawJabatan.includes("guru kelas");
            if (isClassTeacher) {
              setIsGuruKelas(true);
              let foundClass = "";
              if (self["Mengajar di"]) {
                foundClass = self["Mengajar di"].trim();
              }
              setTeacherClass(foundClass);
            }
          }
        }
      } catch (err) {
        console.error("Failed to check user role in sidebar", err);
      }
    };
    checkUserRole();

    window.addEventListener("schoolSettingsChanged", fetchSettings);
    return () => window.removeEventListener("schoolSettingsChanged", fetchSettings);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("sisd_token");
    window.location.href = "/login";
  };

  return (
    <div className="flex flex-col h-full w-72 bg-[#4A2475] text-purple-100 rounded-3xl shadow-lg border border-[#6B3EB0]/20 overflow-hidden select-none">
      {/* Dynamic Logo only (Slightly larger, visible border, no text below) */}
      <div className="p-8 pb-5 flex flex-col items-center justify-center mb-3 select-none">
        <div className="w-28 h-28 flex items-center justify-center overflow-hidden">
          {schoolInfo.Logo ? (
            <img src={schoolInfo.Logo} alt="Logo Sekolah" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-28 h-28 rounded-3xl bg-white/10 flex items-center justify-center text-white font-extrabold text-lg tracking-widest">
              LOGO
            </div>
          )}
        </div>
        <div className="w-4/5 border-b border-purple-400/40 mt-5 shrink-0 animate-fade-in" />
      </div>

      {/* Simplified Navigation list featuring crisp matching icons instead of checkboxes */}
      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path === "/" && location.pathname === "");
          const IconComponent = item.icon;
          const isSiswaMenu = item.label === "Data Siswa";
          
          return (
            <div key={item.path} className="space-y-1">
              <Link
                to={item.path}
                onClick={() => {
                  if (onClose) onClose();
                }}
                className={cn(
                  "flex items-center px-4 py-3 rounded-xl transition-all duration-150 text-sm font-bold tracking-wide group",
                  isActive 
                    ? "bg-[#7E3FD3] text-white shadow-md" 
                    : "text-purple-200 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <IconComponent className={cn(
                   "w-5 h-5 mr-3 transition-colors",
                  isActive ? "text-purple-200" : "text-purple-300 group-hover:text-white"
                )} />
                <span>{item.label}</span>
              </Link>
              
              {/* Conditional Nested Submenu under Data Siswa (rata-kiri, thin design, same font size/icon style as main menu, accessible to all users) */}
              {isSiswaMenu && (
                <div className="pl-3 pr-1 py-1 space-y-1 bg-white/[0.02] border border-white/[0.03] mt-1 select-none flex flex-col items-stretch rounded-xl">
                  {[
                    { label: "Siswa Aktif", type: "aktif", icon: UserCheck },
                    { label: "Siswa Masuk", type: "masuk", icon: UserPlus },
                    { label: "Siswa Keluar", type: "keluar", icon: UserMinus },
                    { label: "Siswa Tidak Aktif", type: "tidak_aktif", icon: UserX }
                  ]
                  .filter((subItem) => !(isKepsek && subItem.type === "aktif"))
                  .map((subItem) => {
                    const subPath = `/siswa?type=${subItem.type}`;
                    const isSubActive = location.pathname === "/siswa" && location.search === `?type=${subItem.type}`;
                    const SubIcon = subItem.icon;
                    return (
                      <Link
                        key={subItem.type}
                        to={subPath}
                        onClick={() => {
                          if (onClose) onClose();
                        }}
                        className={cn(
                          "flex items-center py-2 px-3 text-sm font-normal rounded-lg transition-all duration-150",
                          isSubActive
                            ? "text-white bg-[#7E3FD3]/50 border-l border-white pl-2"
                            : "text-purple-200 hover:text-white hover:bg-white/[0.05]"
                        )}
                      >
                        <SubIcon className={cn(
                          "w-5 h-5 mr-3 transition-colors duration-150 shrink-0",
                          isSubActive ? "text-white" : "text-purple-300 group-hover:text-white"
                        )} strokeWidth={1.4} />
                        <span>{subItem.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom section of sidebar with Logout Button with visible top border */}
      <div className="flex flex-col items-center w-full shrink-0">
        <div className="w-4/5 border-t border-purple-400/40" />
        <button 
          onClick={handleLogout}
          className="h-16 w-full bg-[#4A2475] hover:bg-white/[0.05] text-purple-100 hover:text-white px-6 flex items-center justify-center gap-3 text-sm font-bold tracking-wide shrink-0 cursor-pointer transition-all duration-150"
        >
          <LogOut className="w-5 h-5 text-purple-300 group-hover:text-white" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
