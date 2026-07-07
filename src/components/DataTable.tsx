import React, { ReactNode, useState, useRef, useEffect } from "react";
import { Search, Plus, Filter, Download, Upload, Edit3, Trash2 } from "lucide-react";
import { cn } from "@/src/lib/utils";
import * as XLSX from "xlsx";
import Swal from "sweetalert2";
import { motion, AnimatePresence } from "motion/react";

interface FilterField {
  key: string;
  label: string;
  options?: string[];
}

interface StatCard {
  label: string;
  value: ReactNode | string | number;
  className?: string;
  borderColor?: string;
  iconBgColor?: string;
  icon?: ReactNode;
  hideBreakdown?: boolean;
  useRawValue?: boolean;
  lakiCount?: number;
  perempuanCount?: number;
  valueColor?: string;
}

function normalizeClassName(val: string): string {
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

function classesAreEqual(c1: any, c2: any): boolean {
  let str1 = String(c1 || "").toLowerCase().replace("guru ", "").replace("kelas ", "").trim();
  let str2 = String(c2 || "").toLowerCase().replace("guru ", "").replace("kelas ", "").trim();
  const norm1 = normalizeClassName(str1);
  const norm2 = normalizeClassName(str2);
  if (!norm1 && !norm2) return true;
  if (!norm1 || !norm2) return false;
  return norm1.replace("kelas", "") === norm2.replace("kelas", "");
}

interface DataTableProps {
  title: string;
  description?: string;
  columns: { key: string; label: string; render?: (val: any, row: any) => any }[];
  data: any[];
  onAdd?: () => void;
  onEdit?: (item: any) => void;
  onDelete?: (id: string) => void;
  onDeleteMultiple?: (ids: string[]) => void;
  onSearch?: (term: string) => void;
  renderExtraActions?: (row: any) => ReactNode;
  headerBgColor?: string;
  headerTextColor?: string;
  filterFields?: FilterField[];
  stats?: StatCard[];
  onDownloadTemplate?: () => void;
  onUploadTemplate?: (file: File) => void;
  renderHeaderLeft?: (filters: Record<string, string>) => ReactNode;
  renderBulkActions?: (selectedIds: string[], clearSelection: () => void) => ReactNode;
  
  // Custom role-based visibility flags
  hideAdd?: boolean;
  hideFilters?: boolean;
  hideDownloadTemplate?: boolean;
  hideUploadTemplate?: boolean;
  hideExport?: boolean;
  hideActions?: boolean;
  rowClassName?: (row: any) => string;
  searchPlaceholder?: string;
  onFiltersChange?: (filters: Record<string, string>) => void;
  hideSelection?: boolean;
  addLabel?: string;
  exportLabel?: string;
  onExport?: (filteredData: any[]) => void;
  canEditRow?: (row: any) => boolean;
  canDeleteRow?: (row: any) => boolean;
  actionPosition?: "front" | "end";
  alignSearchWithFilters?: boolean;
}

export default function DataTable({ 
  title, 
  description, 
  columns, 
  data, 
  onAdd, 
  onEdit, 
  onDelete,
  onDeleteMultiple,
  onSearch,
  renderExtraActions,
  headerBgColor,
  headerTextColor,
  filterFields,
  stats,
  onDownloadTemplate,
  onUploadTemplate,
  renderHeaderLeft,
  renderBulkActions,
  hideAdd = false,
  hideFilters = false,
  hideDownloadTemplate = false,
  hideUploadTemplate = false,
  hideExport = false,
  hideActions = false,
  hideSelection = false,
  rowClassName,
  searchPlaceholder,
  onFiltersChange,
  addLabel,
  exportLabel,
  onExport,
  canEditRow,
  canDeleteRow,
  actionPosition = "end",
  alignSearchWithFilters = false
}: DataTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lastFiltersRef = useRef<Record<string, string>>({});
  useEffect(() => {
    const stringifiedSelected = JSON.stringify(selectedFilters);
    const stringifiedLast = JSON.stringify(lastFiltersRef.current);
    if (stringifiedSelected !== stringifiedLast) {
      lastFiltersRef.current = selectedFilters;
      onFiltersChange?.(selectedFilters);
    }
  }, [selectedFilters, onFiltersChange]);

  useEffect(() => {
    setSelectedIds(new Set());
    setSearchTerm("");
    setSelectedFilters({});
  }, [title]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadTemplate?.(e.target.files[0]);
      e.target.value = ""; // Let same file be selected again later
    }
  };

  const filterOptions = filterFields ? filterFields.reduce((acc, field) => {
    if (field.options) {
      acc[field.key] = field.options;
      return acc;
    }
    const values = data
      .map(row => {
        let val = row[field.key];
        if (field.key === "L/P" && (val === undefined || val === null)) {
          val = row["L_P"];
        }
        return val;
      })
      .filter((val): val is string => typeof val === "string" && val.trim() !== "");
    const uniqueValues = Array.from(new Set(values)).sort();
    acc[field.key] = uniqueValues;
    return acc;
  }, {} as Record<string, string[]>) : {};

  const filteredData = data.filter((row) => {
    // Search filter
    const matchesSearch = (() => {
      if (!searchTerm) return true;
      const s = searchTerm.toLowerCase();
      return Object.keys(row).some(key => {
        const val = row[key];
        if (val === null || val === undefined) return false;
        // Skip object or function fields inside raw row values
        if (typeof val === "object" || typeof val === "function") return false;
        return String(val).toLowerCase().includes(s);
      });
    })();

    if (!matchesSearch) return false;

    // Additional dynamic filters
    for (const key of Object.keys(selectedFilters)) {
      const selectedVal = selectedFilters[key];
      if (selectedVal) {
        let rowVal = row[key];
        if (key === "L/P" && (rowVal === undefined || rowVal === null)) {
          rowVal = row["L_P"];
        }
        if (!rowVal) return false;
        
        let isMatch = String(rowVal).toLowerCase() === selectedVal.toLowerCase();
        if (key === "Kelas") {
          isMatch = classesAreEqual(rowVal, selectedVal);
        }

        if (!isMatch) {
          return false;
        }
      }
    }

    return true;
  });

  const handleExport = () => {
    if (onExport) {
      onExport(filteredData || []);
      return;
    }

    if (!filteredData || filteredData.length === 0) {
      // Header labels based on columns
      const headers = columns.map(col => col.label);
      const worksheet = XLSX.utils.aoa_to_sheet([headers]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Data Export");
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${title.toLowerCase().replace(/\s+/g, "_")}_export.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return;
    }
    
    // Header labels based on columns
    const headers = columns.map(col => col.label);
    const dataRows = filteredData.map(row => {
      return columns.map(col => {
        const val = row[col.key];
        return val === null || val === undefined ? "" : String(val);
      });
    });
    
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Export");
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${title.toLowerCase().replace(/\s+/g, "_")}_export.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Title and Description Row - Always on top */}
      {title && (
        <div className="flex flex-col justify-between items-start gap-1 pb-1 text-left">
          <h2 className="text-2xl font-black tracking-tight text-slate-800">{title}</h2>
          {description && <p className="text-slate-500 text-sm font-medium">{description}</p>}
        </div>
      )}

      {/* Beautiful responsive Grid Layout for stats below the title */}
      {stats && stats.length > 0 && (
        <div className={cn(
          "grid gap-5 w-full",
          stats.length === 3 
            ? "grid-cols-1 sm:grid-cols-3" 
            : stats.length === 4 
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" 
              : "grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
        )}>
          {stats.map((stat, idx) => {
            const isCustomGenderCard = stat.lakiCount !== undefined && stat.perempuanCount !== undefined;
            
            if (isCustomGenderCard) {
              return (
                <div 
                  key={idx} 
                  className="relative bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:shadow-md hover:translate-y-[-2px] transition-all duration-300 flex flex-col justify-between overflow-hidden text-left"
                >
                  {/* Ribbon style rounded border on the left side */}
                  <div 
                    className="absolute left-0 top-0 bottom-0 w-2 rounded-l-2xl" 
                    style={{ backgroundColor: stat.borderColor || "#9333EA" }} 
                  />
                  
                  {/* Upper row: icon, large uppercase title, and BIG colored value on the right */}
                  <div className="flex items-center justify-between w-full pl-2.5 pb-2">
                    <div className="flex items-center gap-3">
                      {stat.icon && (
                        <div 
                          className="p-2.5 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: stat.iconBgColor || "rgba(147, 51, 234, 0.1)" }}
                        >
                          {stat.icon}
                        </div>
                      )}
                      <span className="text-sm font-extrabold uppercase tracking-wide text-slate-700 leading-tight">
                        {stat.label}
                      </span>
                    </div>
                    <span className="text-3xl font-black" style={{ color: stat.valueColor || stat.borderColor || "#9333EA" }}>
                      {stat.value}
                    </span>
                  </div>
                  
                  {/* Lower row: Laki-laki and Perempuan lists with colored dots */}
                  <div className="space-y-1.5 mt-1 pt-3 border-t border-slate-100 w-full pl-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#5b89ff] shrink-0" />
                        <span className="font-bold text-slate-500">Laki-laki</span>
                      </div>
                      <span className="font-black text-slate-700">{stat.lakiCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#fe649b] shrink-0" />
                        <span className="font-bold text-slate-500">Perempuan</span>
                      </div>
                      <span className="font-black text-slate-700">{stat.perempuanCount}</span>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div 
                key={idx} 
                className={cn(
                  "p-4 rounded-2xl border border-slate-100 flex items-center justify-between w-full shadow-sm bg-white transition-all hover:shadow-md border-l-4 text-left",
                  stat.className
                )}
                style={stat.borderColor ? { borderLeftColor: stat.borderColor } : undefined}
              >
                <div className="flex flex-col justify-center pr-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">{stat.label}</span>
                  <div className="text-xl font-black mt-0.5 text-slate-800">
                    {stat.useRawValue ? stat.value : (() => {
                      const label = stat.label.toLowerCase();
                      if (label.includes("total")) {
                        if (stat.hideBreakdown) return filteredData.length;
                        const kelasCounts: Record<string, number> = {};
                        filteredData.forEach(row => {
                          const kVal = String(row["Kelas"] || row["Kelas_Siswa"] || row["kelas"] || "").trim();
                          if (kVal) {
                            kelasCounts[kVal] = (kelasCounts[kVal] || 0) + 1;
                          }
                        });
                        const kelasEntries = Object.entries(kelasCounts).sort((a, b) => a[0].localeCompare(b[0]));

                        return (
                          <div className="flex flex-col items-start leading-none">
                            <span className="text-xl font-black leading-none">{filteredData.length}</span>
                            {kelasEntries.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1 max-w-[240px]">
                                {kelasEntries.map(([className, count]) => (
                                  <span key={className} className="text-[9px] text-slate-500 font-bold bg-slate-50 border border-slate-150 rounded px-1.5 py-0.5 whitespace-nowrap">
                                    {className.replace("Kelas ", "")}: {count}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }
                      if (label === "laki-laki" || label.includes("laki")) {
                        return filteredData.filter(row => {
                          let val = row["L/P"];
                          if (val === undefined || val === null) {
                            val = row["L_P"];
                          }
                          if (val === undefined || val === null) {
                            val = row["Jenis Kelamin"];
                          }
                          const sVal = String(val || "").trim().toUpperCase();
                          return sVal === "L" || sVal === "LAKI-LAKI" || sVal === "LAKI LAKI" || sVal.startsWith("LAK");
                        }).length;
                      }
                      if (label === "perempuan" || label.includes("perempuan")) {
                        return filteredData.filter(row => {
                          let val = row["L/P"];
                          if (val === undefined || val === null) {
                            val = row["L_P"];
                          }
                          if (val === undefined || val === null) {
                            val = row["Jenis Kelamin"];
                          }
                          const sVal = String(val || "").trim().toUpperCase();
                          return sVal === "P" || sVal === "PEREMPUAN" || sVal.startsWith("PER");
                        }).length;
                      }
                      return stat.value;
                    })()}
                  </div>
                </div>
                {stat.icon && (
                  <div 
                    className="p-2.5 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                    style={stat.iconBgColor ? { backgroundColor: stat.iconBgColor } : undefined}
                  >
                    {stat.icon}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Search Box & Action Buttons Row (aligned neat & tidy as its own full row with premium Action Bar capsule styling) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full bg-slate-50/60 p-4 rounded-2xl border border-slate-100/80 backdrop-blur-xs">
        {/* Search Box on the Left */}
        {!alignSearchWithFilters ? (
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder={searchPlaceholder || "Cari siswa dengan nama, NISN, dll..."} 
              value={searchTerm}
              onChange={(e) => {
                const val = e.target.value;
                setSearchTerm(val);
                if (onSearch) onSearch(val);
              }}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/80 hover:border-slate-300 rounded-xl text-sm focus:border-[#3CC4C4] focus:ring-1 focus:ring-[#3CC4C4]/10 outline-none transition-all shadow-xs font-semibold text-slate-700 placeholder:text-slate-400"
            />
          </div>
        ) : (
          <div className="hidden md:block md:w-20" />
        )}

        {/* Action buttons on the Right */}
        <div className="flex flex-wrap items-center gap-2.5 justify-start md:justify-end">
          {!hideDownloadTemplate && onDownloadTemplate && (
            <button
              onClick={onDownloadTemplate}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-150 hover:border-emerald-250 rounded-xl text-xs font-bold text-emerald-700 hover:bg-emerald-100/60 cursor-pointer shadow-xs transition-all active:scale-95"
              title="Unduh file template Excel"
              id="btn-download-template"
            >
              <Download className="w-3.5 h-3.5 text-emerald-650" />
              <span>Unduh Template</span>
            </button>
          )}

          {!hideUploadTemplate && onUploadTemplate && (
            <>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-150 hover:border-indigo-250 rounded-xl text-xs font-bold text-indigo-700 hover:bg-indigo-100/60 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Unggah file Excel yang telah diisi"
                id="btn-upload-template"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-650" />
                <span>Unggah Template</span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".xlsx,.xls"
                className="hidden"
              />
            </>
          )}

          {/* Export Button */}
          {!hideExport && (
            <button 
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer shadow-xs transition-all active:scale-95"
              title="Export sebagai file Excel"
              id="btn-export-excel"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{exportLabel || "Export Excel"}</span>
            </button>
          )}

          {/* Tambah Data Button */}
          {!hideAdd && onAdd && (
            <button 
              onClick={onAdd}
              className="flex items-center gap-2 px-4 py-2 bg-[#3CC4C4] border border-[#309e9e] rounded-xl text-xs font-extrabold text-white hover:bg-[#32a2a2] shadow-sm cursor-pointer transition-all active:scale-95"
              id="btn-tambah-data"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addLabel || "Tambah Siswa"}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {(!hideFilters || renderHeaderLeft || alignSearchWithFilters) && (
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 w-full">
              <div className="flex flex-wrap items-center gap-4 flex-1 w-full">
                {alignSearchWithFilters && (
                  <div className="relative w-full sm:w-64 md:w-80">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder={searchPlaceholder || "Cari..."} 
                      value={searchTerm}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSearchTerm(val);
                        if (onSearch) onSearch(val);
                      }}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:border-[#3CC4C4] focus:ring-1 focus:ring-[#3CC4C4]/10 outline-none transition-all font-semibold text-slate-750 placeholder:text-slate-400"
                    />
                  </div>
                )}
                {renderHeaderLeft && renderHeaderLeft(selectedFilters) && (
                  <div className="shrink-0 flex justify-start text-left w-full sm:w-auto">
                    {renderHeaderLeft(selectedFilters)}
                  </div>
                )}
              </div>

              {!hideFilters && filterFields && (
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto justify-start xl:justify-end">
                  {/* Custom Dynamic Filters */}
                  {filterFields.map(field => {
                    const options = filterOptions[field.key] || [];
                    return (
                      <div key={field.key} className="relative min-w-[150px]">
                        <select
                          value={selectedFilters[field.key] || ""}
                          onChange={(e) => {
                            setSelectedFilters(prev => ({
                              ...prev,
                              [field.key]: e.target.value
                            }));
                          }}
                          className="w-full pl-3 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 hover:border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/10 outline-none transition-all appearance-none cursor-pointer font-medium"
                        >
                          <option value="" className="bg-white">
                            {field.key === "Kelas" ? "Semua Kelas" : `Semua ${field.label}`}
                          </option>
                          {options.map(opt => (
                            <option key={opt} value={opt} className="bg-white">
                              {field.key === "L/P" 
                                ? (opt === "L" ? "Laki-laki" : (opt === "P" ? "Perempuan" : opt)) 
                                : opt}
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                          <Filter className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })}

                  {/* Reset Button if any filter is active */}
                  {Object.values(selectedFilters).some(v => v !== "") && (
                    <button
                      onClick={() => setSelectedFilters({})}
                      className="text-xs text-red-600 hover:text-red-700 font-semibold px-2.5 py-2 bg-red-50 hover:bg-red-100 rounded-lg transition-all"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="overflow-auto max-h-[600px] relative scrollbar-thin">
          <table className="w-full text-left border-collapse table-auto">
            <thead>
              <tr className="border-b border-slate-100">
                {onDeleteMultiple && !hideSelection && (
                  <th 
                    className={cn(
                      "w-12 px-6 py-4 text-center sticky top-0 z-20",
                      headerBgColor ? "" : "bg-slate-100/90 backdrop-blur-sm"
                    )}
                    style={headerBgColor ? { backgroundColor: headerBgColor, color: headerTextColor || '#ffffff' } : undefined}
                  >
                    <input
                      type="checkbox"
                      checked={filteredData.length > 0 && filteredData.every(row => selectedIds.has(String(row.ID || row.id)))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const allIds = filteredData.map(row => String(row.ID || row.id));
                          setSelectedIds(new Set(allIds));
                        } else {
                          setSelectedIds(new Set());
                        }
                      }}
                      className="w-4 h-4 rounded text-[#3CC4C4] border-slate-300 focus:ring-[#3CC4C4] focus:ring-opacity-50 cursor-pointer accent-[#3CC4C4] transition-all"
                      title="Pilih semua baris"
                    />
                  </th>
                )}
                {!hideActions && actionPosition === "front" && (
                  <th 
                    className={cn(
                      "px-6 py-4 text-xs font-bold uppercase tracking-wider text-center sticky top-0 z-20",
                      headerBgColor ? "" : "text-slate-500 bg-slate-100/90 backdrop-blur-sm"
                    )}
                    style={headerBgColor ? { backgroundColor: headerBgColor, color: headerTextColor || '#ffffff' } : undefined}
                  >
                    <span>Aksi</span>
                  </th>
                )}
                {columns.map(col => {
                  const isName = col.key === "Nama Lengkap" || col.key === "Nama";
                  return (
                    <th 
                       key={col.key} 
                       className={cn(
                         "px-6 py-4 text-xs font-bold uppercase tracking-wider sticky top-0 z-20",
                         isName ? "text-left" : "text-center",
                         headerBgColor ? "" : "text-slate-500 bg-slate-100/90 backdrop-blur-sm"
                       )}
                       style={headerBgColor ? { backgroundColor: headerBgColor, color: headerTextColor || '#ffffff' } : undefined}
                     >
                       {col.label}
                     </th>
                  );
                })}
                {!hideActions && actionPosition !== "front" && (
                  <th 
                    className={cn(
                      "px-6 py-4 text-xs font-bold uppercase tracking-wider text-center sticky top-0 right-0 z-30 shadow-[-4px_0_10px_-2px_rgba(0,0,0,0.08)]",
                      headerBgColor ? "" : "text-slate-500 bg-slate-100/95 backdrop-blur-sm"
                    )}
                    style={headerBgColor ? { backgroundColor: headerBgColor, color: headerTextColor || '#ffffff' } : undefined}
                  >
                    <span>Aksi</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (onDeleteMultiple && !hideSelection ? 1 : 0) + (hideActions ? 0 : 1)} className="px-6 py-12 text-center text-slate-400 bg-white">
                    Tidak ada data ditemukan.
                  </td>
                </tr>
              ) : (
                filteredData.map((row, i) => {
                  const isKepalaSekolah = row && String(row.Jabatan || "").toLowerCase() === "kepala sekolah";
                  const customCellBgClass = rowClassName ? rowClassName(row) : "";
                  const cellBgClass = customCellBgClass || (isKepalaSekolah
                    ? "bg-[#FFF8EB] group-hover:bg-[#F2DFBA] transition-colors"
                    : "bg-white group-hover:bg-slate-100 transition-colors");
                  
                  return (
                    <tr key={i} className="transition-colors group">
                      {onDeleteMultiple && !hideSelection && (
                        <td 
                          className={cn(
                            "w-12 px-6 py-4 text-center whitespace-nowrap",
                            cellBgClass
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={selectedIds.has(String(row.ID || row.id))}
                            onChange={(e) => {
                              const id = String(row.ID || row.id);
                              const next = new Set(selectedIds);
                              if (e.target.checked) {
                                next.add(id);
                              } else {
                                next.delete(id);
                              }
                              setSelectedIds(next);
                            }}
                            className="w-4 h-4 rounded text-[#3CC4C4] border-slate-300 focus:ring-[#3CC4C4] focus:ring-opacity-50 cursor-pointer accent-[#3CC4C4] transition-all"
                            title="Pilih data"
                          />
                        </td>
                      )}
                      {!hideActions && actionPosition === "front" && (
                        <td 
                          className={cn(
                            "px-6 py-4 text-center whitespace-nowrap",
                            cellBgClass
                          )}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            {renderExtraActions && (
                              <div className="flex items-center">
                                {renderExtraActions(row)}
                              </div>
                            )}
                            {onEdit && (!canEditRow || canEditRow(row)) && (
                              <button 
                                onClick={() => onEdit?.(row)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-4.5 h-4.5" />
                              </button>
                            )}
                            {onDelete && (!canDeleteRow || canDeleteRow(row)) && (
                              <button 
                                onClick={() => onDelete?.(row.ID || row.id)}
                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 className="w-4.5 h-4.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                      {columns.map(col => {
                        const isPhoto = col.key === "Photo URL";
                        const isName = col.key === "Nama Lengkap" || col.key === "Nama";
                        const alignClass = isName ? "text-left" : "text-center";
                        return (
                          <td 
                            key={col.key} 
                            className={cn(
                              "px-6 py-4 text-sm whitespace-nowrap",
                              alignClass,
                              isName ? "font-semibold" : "",
                              (isName && !customCellBgClass.includes("text-")) ? "text-slate-900" : "",
                              (!customCellBgClass.includes("text-")) ? "text-slate-600" : "",
                              cellBgClass
                            )}
                          >
                            {col.render ? col.render(row[col.key], row) : row[col.key] || "-"}
                          </td>
                        );
                      })}
                      {!hideActions && actionPosition !== "front" && (
                        <td 
                          className={cn(
                            "px-6 py-4 sticky right-0 z-10 shadow-[-4px_0_10px_-2px_rgba(0,0,0,0.08)] text-center",
                            cellBgClass
                          )}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            {renderExtraActions && (
                              <div className="flex items-center">
                                {renderExtraActions(row)}
                              </div>
                            )}
                            {onEdit && (!canEditRow || canEditRow(row)) && (
                              <button 
                                onClick={() => onEdit?.(row)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-4.5 h-4.5" />
                              </button>
                            )}
                            {onDelete && (!canDeleteRow || canDeleteRow(row)) && (
                              <button 
                                onClick={() => onDelete?.(row.ID || row.id)}
                                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 className="w-4.5 h-4.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium bg-white">
          <p>Menampilkan {filteredData.length} data</p>
          <div className="flex items-center gap-1">
            <button className="px-3 py-1 border border-slate-200 rounded bg-white disabled:opacity-50" disabled>Sebelumnya</button>
            <button className="px-3 py-1 border border-slate-200 rounded bg-white disabled:opacity-50" disabled>Berikutnya</button>
          </div>
        </div>
      </div>

      {/* Floating Bottom Action Bar */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ y: 80, x: "-50%", opacity: 0 }}
            animate={{ y: 0, x: "-50%", opacity: 1 }}
            exit={{ y: 80, x: "-50%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 350, damping: 26 }}
            className="fixed bottom-6 left-1/2 z-50 bg-slate-900 border border-slate-800 text-white shadow-2xl rounded-2xl px-6 py-4 flex items-center gap-6"
            style={{ minWidth: "320px" }}
          >
            <div className="flex flex-col">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Terpilih ({selectedIds.size})</span>
              <span className="text-[10px] text-slate-500 font-medium">Baris data yang dicentang</span>
            </div>
            <div className="h-8 w-[1px] bg-slate-800" />
            <div className="flex items-center gap-3">
              {renderBulkActions && renderBulkActions(Array.from(selectedIds), () => setSelectedIds(new Set()))}
              {!hideActions && onDeleteMultiple && (
                <button
                  onClick={() => {
                    onDeleteMultiple(Array.from(selectedIds));
                    setSelectedIds(new Set());
                  }}
                  className="flex items-center gap-2 px-3.5 py-2 bg-red-950/20 hover:bg-red-950/40 border border-red-900/40 hover:border-red-800 rounded-xl text-xs font-black text-red-400 transition-all active:scale-95 cursor-pointer"
                  title="Hapus baris yang terpilih"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  <span>Hapus Terpilih</span>
                </button>
              )}
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="px-3.5 py-2 text-xs text-slate-400 hover:text-white font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
