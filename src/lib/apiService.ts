/**
 * API Service for SISD
 * Handles communication with Google Apps Script
 */

const GAS_WEBAPP_URL = (import.meta as any).env.VITE_GAS_URL || "";

export enum EntityType {
  GURU = "Guru",
  SISWA = "Siswa",
  MASUK = "Siswa_Masuk",
  KELUAR = "Siswa_Keluar",
  LULUSAN = "Lulusan",
  PENGUMUMAN = "Pengumuman",
  PENGATURAN = "Pengaturan"
}

export interface ApiResponse<T = any> {
  success?: boolean;
  error?: string;
  data?: T;
  message?: string;
  id?: string;
  url?: string;
  fileId?: string;
}

class ApiService {
  private isMock = !GAS_WEBAPP_URL;

  constructor() {
    this.ensureDummySiswaInitialized();
  }

  ensureDummySiswaInitialized(force = false) {
    try {
      const clearedKey = "data_Siswa_v6_dynamic";
      const clearedV6 = localStorage.getItem(clearedKey);
      
      const existingDataStr = localStorage.getItem("data_Siswa");
      let hasStudents = false;
      if (existingDataStr) {
        try {
          const parsed = JSON.parse(existingDataStr);
          if (Array.isArray(parsed) && parsed.length > 0) {
            hasStudents = true;
          }
        } catch (e) {}
      }

      // If we already have student records and it's not a forced/deliberate reset, do NOT overwrite.
      if (hasStudents && !force) {
        return;
      }
      
      if (clearedV6 !== "true" || force) {
        // Fetch current school settings
        let classList = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
        const storedSettings = localStorage.getItem("school_settings");
        if (storedSettings) {
          try {
            const parsed = JSON.parse(storedSettings);
            if (parsed && parsed["Nama Kelas"]) {
              classList = parsed["Nama Kelas"]
                .split(",")
                .map((s: any) => s.trim())
                .filter(Boolean);
            }
          } catch (e) {
            console.error("Gagal parse school_settings:", e);
          }
        }
        
        // Generate exactly 5 students for each class
        const dummySiswa: any[] = [];
        classList.forEach((className, classIndex) => {
          const classSiswa = this.generateGroupOf5Siswa(className, classIndex);
          dummySiswa.push(...classSiswa);
        });
        
        localStorage.setItem("data_Siswa", JSON.stringify(dummySiswa));
        localStorage.setItem(clearedKey, "true");
        localStorage.setItem("data_Siswa_v5_cleared", "true"); // keep older legacy flags synced
      }
    } catch (e) {
      console.error("Gagal menginisialisasi dummy siswa:", e);
    }
  }

  generateGroupOf5Siswa(className: string, classIndex: number) {
    const maleFirstNames = ["Aditya", "Budi", "Candra", "Dedi", "Erfan", "Fahri", "Gilang", "Hadi", "Indra", "Joko", "Krisna", "Muhammad", "Naufal", "Oki", "Pratama", "Rian", "Soni", "Tegar", "Umar", "Vino", "Wahyu", "Yuda", "Zaki"];
    const femaleFirstNames = ["Anisa", "Bunga", "Citra", "Dian", "Elsa", "Fitri", "Gita", "Hesti", "Indah", "Julia", "Kartika", "Larasati", "Melati", "Novita", "Olivia", "Putri", "Ratih", "Siti", "Tari", "Utami", "Winda", "Yuni", "Zahra"];
    const lastNames = ["Pratama", "Lestari", "Wijaya", "Sari", "Hermansyah", "Azzahra", "Ramadhan", "Purwanti", "Lesmana", "Perez", "Mukti", "Rahayu", "Risky", "Sari", "Maniani", "Ariani", "Billar", "Putri", "Wicaksono", "Handayani", "Adriansyah", "Olivia", "Yuda", "Amelia", "Sunandar", "Putro"];
    const places = ["Bandung", "Sekepeuris", "Jakarta", "Garut", "Sumedang", "Bogor", "Cianjur", "Tasikmalaya", "Purwakarta", "Subang"];
    const religions = ["Islam", "Islam", "Islam", "Kristen", "Katolik", "Hindu", "Buddha"];
    const streetNames = ["Jl. Sekepeuris No. ", "Jl. Merdeka No. ", "Jl. Kiara Condong No. ", "Jl. Pasteur No. ", "Gg. Slamet III No. ", "Jl. Terusan No. ", "Kp. Baru RT 0", "Jl. Jati No. "];
    
    const siswaList = [];
    for (let i = 1; i <= 5; i++) {
       const isMale = i % 2 !== 0; // Alternating genders
       const firstName = isMale 
         ? maleFirstNames[(classIndex * 5 + i) % maleFirstNames.length] 
         : femaleFirstNames[(classIndex * 5 + i) % femaleFirstNames.length];
       const lastName = lastNames[(classIndex * 5 + i * 2) % lastNames.length];
       const fullName = `${firstName} ${lastName}`;
       const gender = isMale ? "L" : "P";
       const id = `S${classIndex + 1}${10 + i}`;
       const nisn = `00${9 - classIndex}${1234560 + i}`;
       const noInduk = `${classIndex + 1}00${classIndex * 5 + i}`;
       
       const birthYear = 2020 - classIndex; // Estimate birth year based on classIndex
       const birthMonth = String(((i * 3) % 12) + 1).padStart(2, "0");
       const birthDay = String(((i * 7) % 28) + 1).padStart(2, "0");
       const tglLahir = `${birthYear}-${birthMonth}-${birthDay}`;
       
       siswaList.push({
         ID: id,
         id: id,
         "Nama Lengkap": fullName,
         NISN: nisn,
         "No Induk": noInduk,
         "L/P": gender,
         L_P: gender,
         Kelas: className,
         "Tempat Lahir": places[(classIndex + i) % places.length],
         "Tanggal Lahir": tglLahir,
         "Tgl Lahir": tglLahir,
         Agama: religions[(classIndex + i) % religions.length],
         "Alamat Siswa": `${streetNames[(classIndex + i) % streetNames.length]}${10 + i * 3}`,
         Status: "Siswa Aktif",
         "Tgl Masuk": `${2026 - (6 - classIndex)}-07-15`, // estimated entry date
         "Photo URL": `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(firstName)}`
       });
    }
    return siswaList;
  }

  private async request<T = any>(method: "GET" | "POST", params: any = {}): Promise<T> {
    if (this.isMock) {
      console.warn("Using mock data as VITE_GAS_URL is not defined in .env");
      return this.handleMock(params);
    }

    const url = new URL(GAS_WEBAPP_URL);
    
    if (method === "GET") {
      Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));
      const response = await fetch(url.toString());
      return response.json();
    } else {
      const response = await fetch(url.toString(), {
        method: "POST",
        body: JSON.stringify(params),
        headers: { "Content-Type": "text/plain;charset=utf-8" } // GAS needs text/plain or form-urlencoded
      });
      return response.json();
    }
  }

  // --- PUBLIC METHODS ---

  async login(username: string, password: string): Promise<ApiResponse> {
    return this.request("POST", { action: "login", username, password });
  }

  async getData<T = any>(sheet: EntityType): Promise<T[]> {
    const res = await this.request("GET", { action: "getData", sheet });
    return Array.isArray(res) ? res : [];
  }

  async saveData(sheet: EntityType, record: any, id?: string): Promise<ApiResponse> {
    return this.request("POST", { action: "saveData", sheet, record, id });
  }

  async deleteData(sheet: EntityType, id: string): Promise<ApiResponse> {
    return this.request("POST", { action: "deleteData", sheet, id });
  }

  async getStats(): Promise<any> {
    return this.request("GET", { action: "getStats" });
  }

  async getSettings(): Promise<any> {
    return this.request("GET", { action: "getSettings" });
  }

  async updateSettings(settings: any): Promise<ApiResponse> {
    const res = await this.request("POST", { action: "updateSettings", settings });
    return res;
  }

  async uploadPhoto(base64: string, fileName: string): Promise<ApiResponse> {
    return this.request("POST", { action: "uploadPhoto", base64, fileName });
  }

  // --- MOCK DATA FOR PREVIEW ---

  private async handleMock(params: any): Promise<any> {
    await new Promise(r => setTimeout(r, 300)); // Simulate lag

    if (params.action === "login") {
      const allowedCredentials = [
        { u: "admin", p: "admin123" },
        { u: "admin123", p: "admin123" },
        { u: "admin01", p: "admin123" },
        { u: "admin021", p: "admin123" },
        { u: "admin022", p: "admin123" },
        { u: "admin023", p: "admin123" },
        { u: "admin024", p: "admin123" },
        { u: "admin025", p: "admin123" },
        { u: "admin026", p: "admin123" },
        { u: "admin03", p: "admin123" },
        { u: "admin04", p: "admin123" }
      ];
      
      // Fetch custom teacher passwords from localStorage
      let expectedPassword = "admin123";
      try {
        const customPasswords = JSON.parse(localStorage.getItem("teacher_passwords") || "{}");
        if (params.username && customPasswords[params.username]) {
          expectedPassword = customPasswords[params.username];
        }
      } catch (err) {
        console.error("Error reading custom passwords", err);
      }

      const isValidDefault = allowedCredentials.some(c => c.u === params.username && c.p === params.password);
      const isDynamicMatch = params.password === expectedPassword && params.username.trim().length > 0;

      if (isValidDefault || isDynamicMatch) {
        return { success: true, token: "mock-token" };
      }
      return { error: "Username atau Password salah!" };
    }

    if (params.action === "uploadPhoto") {
      return { success: true, url: params.base64 };
    }

    if (params.action === "getData") {
      if (params.sheet === EntityType.GURU) {
        const storedGuru = localStorage.getItem("data_Guru");
        if (storedGuru) {
          return JSON.parse(storedGuru);
        } else {
          const defaultGuru = [
            { ID: "1", id: "1", "Nama Lengkap": "Drs. H. Ahmad Saefulloh", Jabatan: "Kepala Sekolah", NIP: "196504121988031005", "L/P": "L", L_P: "L", "Status Guru": "PNS", "Pangkat Golongan": "IV/b", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Ahmad" },
            { ID: "2", id: "2", "Nama Lengkap": "Siti Aminah, S.Pd.", Jabatan: "Guru Kelas 1", NIP: "198005152010012015", "L/P": "P", L_P: "P", "Status Guru": "PNS", "Pangkat Golongan": "III/d", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Siti" },
            { ID: "3", id: "3", "Nama Lengkap": "Eko Prasetyo, S.Pd.", Jabatan: "Guru Kelas 2", NIP: "198507202015021003", "L/P": "L", L_P: "L", "Status Guru": "PPPK", "Pangkat Golongan": "IX", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Eko" },
            { ID: "4", id: "4", "Nama Lengkap": "Rina Hartati, S.Pd.", Jabatan: "Guru Kelas 3", NIP: "198811122019032001", "L/P": "P", L_P: "P", "Status Guru": "PNS", "Pangkat Golongan": "III/c", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Rina" },
            { ID: "5", id: "5", "Nama Lengkap": "Dedi Kurniawan, S.Pd.", Jabatan: "Guru Kelas 4", NIP: "199001012022011005", "L/P": "L", L_P: "L", "Status Guru": "Honorer", "Pangkat Golongan": "-", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Dedi" },
            { ID: "6", id: "6", "Nama Lengkap": "Maya Fitriani, S.Pd.", Jabatan: "Guru Kelas 5", NIP: "199203102023022010", "L/P": "P", L_P: "P", "Status Guru": "PPPK", "Pangkat Golongan": "IX", "Photo URL": "https://api.dicebear.com/7.x/avataaars/svg?seed=Maya" },
          ];
          localStorage.setItem("data_Guru", JSON.stringify(defaultGuru));
          return defaultGuru;
        }
      }

      if (params.sheet === EntityType.SISWA) {
        this.ensureDummySiswaInitialized();
        const storedSiswa = localStorage.getItem("data_Siswa");
        return storedSiswa ? JSON.parse(storedSiswa) : [];
      }

      if (params.sheet === EntityType.PENGUMUMAN) {
        const storedPengumuman = localStorage.getItem("data_Pengumuman");
        if (storedPengumuman) {
          return JSON.parse(storedPengumuman);
        } else {
          const defaultPengumuman = [
            { ID: "P1", id: "P1", Judul: "Persiapan Ujian Akhir", Isi: "Seluruh siswa Kelas 6 diharapkan mengikuti bimbel tambahan mulai senin depan.", Tanggal: "2024-05-20" },
            { ID: "P2", id: "P2", Judul: "Penerimaan Siswa Baru", Isi: "Informasi PPDB Tahun Ajaran 2024/2025 kini sudah tersedia di brosur sekolah.", Tanggal: "2024-05-15" },
            { ID: "P3", id: "P3", Judul: "Lomba Kebersihan Kelas", Isi: "Pengumuman pemenang lomba kebersihan akan disampaikan saat upacara hari Senin.", Tanggal: "2024-05-10" }
          ];
          localStorage.setItem("data_Pengumuman", JSON.stringify(defaultPengumuman));
          return defaultPengumuman;
        }
      }
      return [];
    }

    if (params.action === "saveData") {
      const sheet = params.sheet;
      const record = params.record;
      const id = params.id;
      const key = `data_${sheet}`;
      
      let list = [];
      try {
        const stored = localStorage.getItem(key);
        if (stored) {
          list = JSON.parse(stored);
        }
      } catch (e) {
        console.error(e);
      }
      
      if (list.length === 0) {
        list = await this.handleMock({ action: "getData", sheet });
      }

      if (id) {
        const index = list.findIndex((item: any) => String(item.ID) === String(id) || String(item.id) === String(id));
        if (index !== -1) {
          const originalId = list[index].ID || list[index].id || id;
          list[index] = { ...list[index], ...record, ID: originalId, id: originalId };
          if (list[index]["L/P"] !== undefined) list[index].L_P = list[index]["L/P"];
          else if (list[index].L_P !== undefined) list[index]["L/P"] = list[index].L_P;
        } else {
          record.ID = id;
          record.id = id;
          if (record["L/P"] !== undefined) record.L_P = record["L/P"];
          else if (record.L_P !== undefined) record["L/P"] = record.L_P;
          list.push(record);
        }
      } else {
        const newId = String(Date.now());
        record.ID = newId;
        record.id = newId;
        if (record["L/P"] !== undefined) record.L_P = record["L/P"];
        else if (record.L_P !== undefined) record["L/P"] = record.L_P;
        list.push(record);
      }
      
      localStorage.setItem(key, JSON.stringify(list));
      return { success: true, message: "Data berhasil disimpan" };
    }

    if (params.action === "deleteData") {
      const sheet = params.sheet;
      const id = params.id;
      const key = `data_${sheet}`;
      
      let list = [];
      try {
        const stored = localStorage.getItem(key);
        if (stored) {
          list = JSON.parse(stored);
        }
      } catch (e) {
        console.error(e);
      }
      
      if (list.length === 0) {
        list = await this.handleMock({ action: "getData", sheet });
      }
      
      list = list.filter((item: any) => String(item.ID) !== String(id) && String(item.id) !== String(id));
      localStorage.setItem(key, JSON.stringify(list));
      return { success: true, message: "Data berhasil dihapus" };
    }

    if (params.action === "getStats") {
      let guruList = [];
      try {
        const stored = localStorage.getItem("data_Guru");
        if (stored) guruList = JSON.parse(stored);
        else guruList = await this.handleMock({ action: "getData", sheet: EntityType.GURU });
      } catch (e) {
        console.error(e);
      }

      let siswaList = [];
      try {
        this.ensureDummySiswaInitialized();
        const stored = localStorage.getItem("data_Siswa");
        if (stored) siswaList = JSON.parse(stored);
        else siswaList = await this.handleMock({ action: "getData", sheet: EntityType.SISWA });
      } catch (e) {
        console.error(e);
      }

      const totalGuru = guruList.length;
      const guruL = guruList.filter((g: any) => g["L/P"] === "L" || g.L_P === "L").length;
      const guruP = guruList.filter((g: any) => g["L/P"] === "P" || g.L_P === "P").length;

      const activeSiswa = siswaList.filter((s: any) => s.Status !== "Lulus" && s.Status !== "Tidak Lulus" && !s["Tgl Keluar"]) || [];
      const totalSiswa = activeSiswa.length;
      const siswaL = activeSiswa.filter((s: any) => s["L/P"] === "L" || s.L_P === "L").length;
      const siswaP = activeSiswa.filter((s: any) => s["L/P"] === "P" || s.L_P === "P").length;

      const classesMap = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
      const storedSettings = localStorage.getItem("school_settings");
      let configuredClasses: string[] = [];
      if (storedSettings) {
        try {
          const parsed = JSON.parse(storedSettings);
          if (parsed && parsed["Nama Kelas"]) {
            configuredClasses = parsed["Nama Kelas"]
              .split(",")
              .map((s: any) => s.trim())
              .filter(Boolean);
          }
        } catch (e) {}
      }
      const finalClassesMap = Array.from(new Set([
        ...classesMap,
        ...configuredClasses,
        ...activeSiswa.map((s: any) => String(s.Kelas || "").trim()).filter(Boolean)
      ]));

      const sPerKelasGender: Record<string, { L: number, P: number }> = {};
      finalClassesMap.forEach(c => {
        const match = activeSiswa.filter((s: any) => s.Kelas === c) || [];
        sPerKelasGender[c] = {
          L: match.filter((s: any) => s["L/P"] === "L" || s.L_P === "L").length,
          P: match.filter((s: any) => s["L/P"] === "P" || s.L_P === "P").length
        };
      });

      return {
        totalGuru,
        guruL,
        guruP,
        totalSiswa,
        siswaL,
        siswaP,
        totalLulusan: siswaList.filter((s: any) => s.Status === "Lulus" || s.Status === "Tidak Lulus" || s["Keterangan Status"] === "Lulus" || s["Keterangan Status"] === "Tidak Lulus").length,
        lulusanPerTahun: {
          "2021": 42, "2022": 48, "2023": 51, "2024": 56
        },
        siswaMasuk: 32,
        siswaKeluar: 4,
        siswaPerKelasGender: sPerKelasGender,
        latestPengumuman: [
          { Judul: "Persiapan Ujian Akhir", Isi: "Seluruh siswa Kelas 6 diharapkan mengikuti bimbel tambahan mulai senin depan.", Tanggal: "2024-05-20" },
          { Judul: "Penerimaan Siswa Baru", Isi: "Informasi PPDB Tahun Ajaran 2024/2025 kini sudah tersedia di brosur sekolah.", Tanggal: "2024-05-15" },
          { Judul: "Lomba Kebersihan Kelas", Isi: "Pengumuman pemenang lomba kebersihan akan disampaikan saat upacara hari Senin.", Tanggal: "2024-05-10" }
        ]
      };
    }

    if (params.action === "updateSettings") {
      try {
        localStorage.setItem("school_settings", JSON.stringify(params.settings));
        return { success: true, message: "Pengaturan berhasil diperbarui" };
      } catch (err) {
        return { error: "Gagal menyimpan ke penyimpanan lokal" };
      }
    }

    if (params.action === "getSettings") {
      try {
        const stored = localStorage.getItem("school_settings");
        if (stored) {
          return JSON.parse(stored);
        }
      } catch (e) {
        console.error("Local storage reads failed", e);
      }
      return {
        "Nama Sekolah": "SD NEGERI SEKEPEURIS 02",
        "Tahun Ajaran": "2025/2026",
        "NPSN": "20206541",
        "NSS": "101026002002",
        "Alamat": "Jl. Sekepeuris No. 02",
        "Desa": "Sekepeuris",
        "Kecamatan": "Kecamatan Indah",
        "Kabupaten": "Kabupaten Bandung",
        "Provinsi": "Jawa Barat",
        "Email": "info@sdnsekepeuris02.sch.id",
        "Logo": "",
        "Jumlah Rombel": "6",
        "Nama Kelas": "Kelas 1, Kelas 2, Kelas 3, Kelas 4, Kelas 5, Kelas 6"
      };
    }

    return { success: true, message: "Action successful (MOCK MODE)" };
  }
}

export const apiService = new ApiService();
