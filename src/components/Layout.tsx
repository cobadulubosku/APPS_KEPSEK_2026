import { ReactNode, useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { motion } from "motion/react";
import { apiService } from "@/src/lib/apiService";
import { cn } from "@/src/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState<any>({
    "Nama Sekolah": "SD NEGERI SEKEPEURIS 02"
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await apiService.getSettings();
        if (data) setSchoolInfo(data);
      } catch (err) {
        console.error("Gagal memuat info Layout:", err);
      }
    };
    fetchSettings();

    window.addEventListener("schoolSettingsChanged", fetchSettings);
    return () => window.removeEventListener("schoolSettingsChanged", fetchSettings);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row min-h-screen w-full max-w-full bg-[#F3EBF9] font-sans text-slate-900 p-2 sm:p-4 gap-2 sm:gap-4 overflow-x-hidden overflow-y-auto select-none relative">
      
      {/* Sidebar background overlay on mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Stationary sidebar on desktop, sliding drawer on mobile */}
      <div className={cn(
        "fixed inset-y-2 left-2 sm:inset-y-4 sm:left-4 z-50 h-[calc(100vh-1rem)] sm:h-[calc(100vh-2rem)] transition-transform duration-300 ease-out shrink-0 flex lg:static lg:inset-auto lg:h-auto lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-[320px] lg:translate-x-0"
      )}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Right panel consisting of header and page content, slightly separated */}
      <div className="flex-1 flex flex-col gap-2 sm:gap-4 min-w-0">
        {/* Floating rounded Header with toggle bar */}
        <div className="shrink-0">
          <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        </div>

        {/* Scrollable rounded bento frame for actual page content */}
        <main className="flex-1 bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-sm relative animate-fade-in">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </main>

        {/* Stationary footer slightly separated and matching header/sidebar styling exactly */}
        <footer className="shrink-0 bg-[#7E3FD3] text-white rounded-3xl py-3 px-4 sm:py-4 sm:px-8 flex items-center justify-center text-[9px] sm:text-[11px] font-black uppercase tracking-wider shadow-lg border border-[#6B3EB0]/20 select-none text-center">
          Copyright © 2026 - {schoolInfo["Nama Sekolah"]} - All Rights Reserved
        </footer>
      </div>
    </div>
  );
}
