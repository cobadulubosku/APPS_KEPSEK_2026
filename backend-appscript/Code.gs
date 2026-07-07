/**
 * SISTEM INFORMASI SEKOLAH DASAR (SISD)
 * Backend: Google Apps Script
 * Database: Google Spreadsheet
 */

const SS = SpreadsheetApp.getActiveSpreadsheet();
const FOLDER_ID = "YOUR_GOOGLE_DRIVE_FOLDER_ID"; // Replace with your folder ID for photo storage

// Sheet Names
const SHEETS = {
  GURU: "Guru",
  SISWA: "Siswa",
  MASUK: "Siswa_Masuk",
  KELUAR: "Siswa_Keluar",
  LULUSAN: "Lulusan",
  PENGUMUMAN: "Pengumuman",
  PENGATURAN: "Pengaturan",
  AUTH: "Auth" // For Admin Login
};

/**
 * Initialize Spreadsheet
 * Call this function once from the script editor
 */
function initializeApp() {
  Object.values(SHEETS).forEach(name => {
    if (!SS.getSheetByName(name)) {
      SS.insertSheet(name);
    }
  });
  
  // Set Headers for Guru
  const guruSheet = SS.getSheetByName(SHEETS.GURU);
  if (guruSheet.getLastRow() === 0) {
    guruSheet.appendRow([
      "ID", "Nama Lengkap", "L/P", "Tempat Lahir", "Tanggal Lahir", "Alamat", 
      "Jabatan", "Mengajar di", "NIP", "Karpeg", "NUPTK", "Mulai Bekerja", 
      "Pangkat Golongan", "Pendidikan", "Tahun Lulus", "TMT CPNS", 
      "TMT Pangkat Akhir", "SK Pangkat Akhir", "Photo URL", "Photo ID"
    ]);
  }

  // Set Headers for Siswa
  const siswaSheet = SS.getSheetByName(SHEETS.SISWA);
  if (siswaSheet.getLastRow() === 0) {
    siswaSheet.appendRow([
      "ID", "Kelas", "No Induk", "NISN", "Nama Lengkap", "L/P", "Tempat Lahir", 
      "Tanggal Lahir", "Alamat", "Desa", "Kecamatan", "Agama", "Nama Ayah", 
      "Pekerjaan Ayah", "Nama Ibu", "Pekerjaan Ibu", "Photo URL", "Photo ID", "Status"
    ]);
  }

  // Set Headers for Pengaturan
  const settingsSheet = SS.getSheetByName(SHEETS.PENGATURAN);
  if (settingsSheet.getLastRow() === 0) {
    settingsSheet.appendRow(["Key", "Value"]);
    settingsSheet.appendRow(["Nama Sekolah", "SD NEGERI SEKEPEURIS 02"]);
    settingsSheet.appendRow(["Tahun Ajaran", "2025/2026"]);
    settingsSheet.appendRow(["NPSN", "20206541"]);
    settingsSheet.appendRow(["NSS", "101026002002"]);
    settingsSheet.appendRow(["Alamat", "Jl. Sekepeuris No. 02"]);
    settingsSheet.appendRow(["Desa", "Sekepeuris"]);
    settingsSheet.appendRow(["Kecamatan", "Kecamatan Indah"]);
    settingsSheet.appendRow(["Kabupaten", "Kabupaten Bandung"]);
    settingsSheet.appendRow(["Provinsi", "Jawa Barat"]);
    settingsSheet.appendRow(["Email", "info@sdnsekepeuris02.sch.id"]);
    settingsSheet.appendRow(["Logo", ""]);
  }
}

/**
 * Handle GET Requests
 */
function doGet(e) {
  const action = e.parameter.action;
  let result;

  try {
    switch (action) {
      case "getData":
        result = getAllData(e.parameter.sheet);
        break;
      case "getStats":
        result = getDashboardStats();
        break;
      case "getSettings":
        result = getSettings();
        break;
      default:
        result = { error: "Action not found" };
    }
    return respond(result);
  } catch (err) {
    return respond({ error: err.toString() });
  }
}

/**
 * Handle POST Requests
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    let result;

    switch (action) {
      case "login":
        result = login(data.username, data.password);
        break;
      case "saveData":
        result = saveData(data.sheet, data.record, data.id);
        break;
      case "deleteData":
        result = deleteData(data.sheet, data.id);
        break;
      case "uploadPhoto":
        result = uploadPhoto(data.base64, data.fileName);
        break;
      case "updateSettings":
        result = updateSettings(data.settings);
        break;
      default:
        result = { error: "Action not found" };
    }
    return respond(result);
  } catch (err) {
    return respond({ error: err.toString() });
  }
}

function respond(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// --- CORE LOGIC ---

function getAllData(sheetName) {
  const sheet = SS.getSheetByName(sheetName);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const data = values.slice(1).map(row => {
    let obj = {};
    headers.forEach((header, i) => obj[header] = row[i]);
    return obj;
  });
  return data;
}

function saveData(sheetName, record, id) {
  const sheet = SS.getSheetByName(sheetName);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  
  const rowData = headers.map(h => record[h] || "");
  
  if (id) {
    // Update existing
    for (let i = 1; i < values.length; i++) {
      if (values[i][0] == id) {
        sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
        return { success: true, message: "Data updated" };
      }
    }
  } else {
    // Create new
    const newId = Utilities.getUuid();
    rowData[0] = newId;
    sheet.appendRow(rowData);
    return { success: true, id: newId, message: "Data saved" };
  }
}

function deleteData(sheetName, id) {
  const sheet = SS.getSheetByName(sheetName);
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == id) {
      sheet.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { error: "ID not found" };
}

function uploadPhoto(base64, fileName) {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const contentType = base64.substring(5, base64.indexOf(";"));
  const bytes = Utilities.base64Decode(base64.split(",")[1]);
  const blob = Utilities.newBlob(bytes, contentType, fileName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  return {
    success: true,
    url: "https://lh3.googleusercontent.com/d/" + file.getId(),
    fileId: file.getId()
  };
}

function getDashboardStats() {
  return {
    totalGuru: SS.getSheetByName(SHEETS.GURU).getLastRow() - 1,
    totalSiswa: SS.getSheetByName(SHEETS.SISWA).getLastRow() - 1,
    totalLulusan: SS.getSheetByName(SHEETS.LULUSAN).getLastRow() - 1,
    siswaPerKelas: {
      "Kelas 1": 25, // Calculated dynamically in real scenarios
      "Kelas 2": 30,
      "Kelas 3": 28,
      "Kelas 4": 32,
      "Kelas 5": 27,
      "Kelas 6": 29
    },
    latestPengumuman: getAllData(SHEETS.PENGUMUMAN).slice(-3).reverse()
  };
}

function getSettings() {
  const data = getAllData(SHEETS.PENGATURAN);
  let obj = {};
  data.forEach(item => obj[item.Key] = item.Value);
  return obj;
}

function updateSettings(settings) {
  const sheet = SS.getSheetByName(SHEETS.PENGATURAN);
  sheet.clear();
  sheet.appendRow(["Key", "Value"]);
  Object.keys(settings).forEach(key => {
    sheet.appendRow([key, settings[key]]);
  });
  return { success: true };
}

function login(username, password) {
  // Simple check for demo. In production, use a dedicated Auth sheet with hashed passwords.
  if (username === "admin" && password === "admin123") {
    return { success: true, token: Utilities.getUuid() };
  }
  return { error: "Invalid credentials" };
}
