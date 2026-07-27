// Grama Niladhari Web System - Fully English Javascript Controller
// Powered by SheetJS (xlsx.js) and IndexedDB

// Database Configuration
const DB_NAME = 'GramaNiladhariDB_EN';
const DB_VERSION = 1;
let db = null;

// Store Schemas
const STORES = {
    vasama: { keyPath: 'vasama_id', headers: ['vasama_id', 'vasama_name', 'gn_id', 'district', 'divisional_secretariat', 'registered_date'] },
    gn: { keyPath: 'gn_id', headers: ['vasama_id', 'gn_id', 'name', 'nic', 'phone', 'email', 'house_no', 'street', 'postal_name', 'appointed_date', 'registered_date', 'photo_path'] },
    person: { keyPath: 'id_number', headers: ['vasama_id', 'id_number', 'full_name', 'name_with_initials', 'nic', 'date_of_birth', 'gender', 'house_no', 'street', 'postal_name', 'phone', 'email', 'occupation', 'registered_date', 'photo_path'] },
    well: { keyPath: 'well_id', headers: ['vasama_id', 'well_id', 'location', 'capacity', 'condition', 'last_maintenance', 'notes', 'registered_date', 'photo_path'] },
    former_gn: { keyPath: 'former_gn_id', headers: ['vasama_id', 'former_gn_id', 'name', 'nic', 'phone', 'email', 'appointed_date', 'end_date', 'reason', 'registered_date', 'photo_path'] },
    society: { keyPath: 'society_id', headers: ['vasama_id', 'society_id', 'society_name', 'society_type', 'president', 'contact', 'members_count', 'registered_date', 'photo_path'] },
    religious: { keyPath: 'religious_id', headers: ['vasama_id', 'religious_id', 'place_name', 'religion', 'address', 'contact_person', 'contact_phone', 'registered_date', 'photo_path'] },
    achievement: { keyPath: 'achievement_id', headers: ['vasama_id', 'achievement_id', 'title', 'description', 'achiever_name', 'achiever_nic', 'achievement_date', 'category', 'registered_date', 'photo_path'] },
    project: { keyPath: 'project_id', headers: ['vasama_id', 'project_id', 'project_name', 'description', 'start_date', 'end_date', 'budget', 'status', 'photo_path', 'registered_date'] },
    communication: { keyPath: 'communication_id', headers: ['vasama_id', 'communication_id', 'society_name', 'person_name', 'position', 'phone', 'registered_date', 'photo_path'] },
    dao_baba: { autoIncrement: true, headers: ['vasama_id', 'de_Bero_Garcia', 'gerodas', 'gerosas_exos_acarao', 'D_0', '60g_gro_digora', 'u66_u6aco', 'qc68e_x4ono', 'Magora', 'Dissad'] },
    gerogas: { autoIncrement: true, headers: ['vasama_id', 'NIC', 'ID', 'sn8', 'esd_s80as_evas_qrqesf_adorio'] }
};

// Sheet names in English
const SHEET_NAMES_MAP = {
    vasama: 'Divisions',
    gn: 'Grama Niladhari',
    person: 'People',
    well: 'Wells',
    former_gn: 'Former Grama Niladhari',
    society: 'Societies',
    religious: 'Religious Places',
    achievement: 'Achievements',
    project: 'Projects',
    communication: 'Communications',
    dao_baba: 'Dao_Baba',
    gerogas: 'gerogas'
};

// Active state variables
let currentView = 'dashboard';
let currentVasamaId = null;
let currentDetailTab = 'gn';
let editingRecord = null;

// --- DATABASE HANDLERS ---
function initDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function(e) {
            const dbInstance = e.target.result;
            for (const [storeName, config] of Object.entries(STORES)) {
                if (!dbInstance.objectStoreNames.contains(storeName)) {
                    if (config.keyPath) {
                        dbInstance.createObjectStore(storeName, { keyPath: config.keyPath });
                    } else if (config.autoIncrement) {
                        dbInstance.createObjectStore(storeName, { autoIncrement: true });
                    }
                }
            }
        };

        request.onsuccess = function(e) {
            db = e.target.result;
            resolve(db);
        };

        request.onerror = function(e) {
            console.error("Database open error:", e.target.error);
            reject(e.target.error);
        };
    });
}

function getAllRecords(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

function getRecordsByVasama(storeName, vasamaId) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = function() {
            const results = request.result.filter(record => String(record.vasama_id) === String(vasamaId));
            resolve(results);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

function saveRecord(storeName, record) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.put(record);

        request.onsuccess = function() {
            resolve(request.result);
            syncDatabaseToServer();
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

function deleteRecord(storeName, key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.delete(key);

        request.onsuccess = function() {
            resolve();
            syncDatabaseToServer();
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

function getRecordByKey(storeName, key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(key);

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

function clearStore(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const store = transaction.objectStore(storeName);
        const request = store.clear();

        request.onsuccess = function() {
            resolve();
            syncDatabaseToServer();
        };

        request.onerror = function() {
            reject(request.error);
        };
    });
}

// --- IMAGE COMPRESSION ---
function compressImage(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve('');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                const maxSize = 150;
                if (width > height) {
                    if (width > maxSize) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    }
                } else {
                    if (height > maxSize) {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
                resolve(compressedBase64);
            };
            img.onerror = function() {
                reject(new Error("Image loading error"));
            };
            img.src = e.target.result;
        };
        reader.onerror = function() {
            reject(new Error("File reading error"));
        };
        reader.readAsDataURL(file);
    });
}

// --- EXCEL DATA READ/WRITE (SHEETJS) ---
function loadExcelDatabase(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                
                for (const storeName of Object.keys(STORES)) {
                    await clearStore(storeName);
                }

                for (const [storeName, sheetName] of Object.entries(SHEET_NAMES_MAP)) {
                    // Support both English sheet name and Sinhala sheet name if migrating
                    let sheet = workbook.Sheets[sheetName];
                    if (!sheet) {
                        // Fallback translation matches
                        const sinhalaFallbackMap = {
                            vasama: 'වසම්',
                            gn: 'ග්‍රාම නිලදාරීන්',
                            person: 'පුද්ගල දත්ත',
                            well: 'වැව්',
                            former_gn: 'හිටපු ග්‍රාම නිලදාරීන්',
                            society: 'සමිති සමාගම්',
                            religious: 'ආගමික ස්ථාන',
                            achievement: 'ජයග්‍රහණ',
                            project: 'ව්‍යාපෘති',
                            communication: 'සන්නිවේදන කටයුතු'
                        };
                        sheet = workbook.Sheets[sinhalaFallbackMap[storeName]];
                    }
                    if (!sheet) continue;

                    const jsonRows = XLSX.utils.sheet_to_json(sheet);
                    for (const row of jsonRows) {
                        const mappedRow = {};
                        const headers = STORES[storeName].headers;
                        headers.forEach(header => {
                            if (row[header] !== undefined) {
                                mappedRow[header] = row[header];
                            }
                        });
                        await saveRecord(storeName, mappedRow);
                    }
                }
                resolve();
            } catch (err) {
                reject(err);
            }
        };
        reader.readAsArrayBuffer(file);
    });
}

async function exportExcelDatabase() {
    try {
        const workbook = XLSX.utils.book_new();

        for (const [storeName, sheetName] of Object.entries(SHEET_NAMES_MAP)) {
            const records = await getAllRecords(storeName);
            const headers = STORES[storeName].headers;
            
            const formattedRecords = records.map(record => {
                const row = {};
                headers.forEach(header => {
                    row[header] = record[header] !== undefined ? record[header] : '';
                });
                return row;
            });

            const worksheet = XLSX.utils.json_to_sheet(formattedRecords, { header: headers });
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        }

        XLSX.writeFile(workbook, 'Grama_Niladhari_Database.xlsx');
        showToast('Database exported successfully!', 'success');
    } catch (err) {
        console.error("Export error:", err);
        showToast('Error exporting database.', 'error');
    }
}

// --- MIGRATOR FOR OLD PYTHON FILES ---
async function mergeOldSystemFiles(mainFile, detailFiles) {
    try {
        if (!mainFile) throw new Error("Please select the main vasama_list.xlsx file.");

        showToast("Processing files...", "warning");

        const mainBuffer = await readFileAsArrayBuffer(mainFile);
        const mainWorkbook = XLSX.read(mainBuffer, { type: 'array' });
        
        await clearStore('vasama');
        await clearStore('person');

        // Parse Vasama Sheet (Sinhala: "වසම්")
        const vasamaSheet = mainWorkbook.Sheets['වසම්'] || mainWorkbook.Sheets['Divisions'];
        if (vasamaSheet) {
            const vasamaRows = XLSX.utils.sheet_to_json(vasamaSheet);
            for (const row of vasamaRows) {
                const mapped = {
                    vasama_id: row.vasama_id,
                    vasama_name: row.vasama_name,
                    gn_id: row.gn_id,
                    district: row.district,
                    divisional_secretariat: row.divisional_secretariat,
                    registered_date: row.registered_date || new Date().toISOString().substring(0, 10)
                };
                await saveRecord('vasama', mapped);
            }
        }

        // Parse Combined People List (Sinhala: "පුද්ගල දත්ත")
        const peopleSheet = mainWorkbook.Sheets['පුද්ගල දත්ත'] || mainWorkbook.Sheets['People'];
        if (peopleSheet) {
            const peopleRows = XLSX.utils.sheet_to_json(peopleSheet);
            for (const row of peopleRows) {
                const mapped = {
                    vasama_id: row.vasama_id,
                    id_number: row.id_number || row.nic,
                    full_name: row.full_name,
                    name_with_initials: row.name_with_initials,
                    nic: row.nic,
                    date_of_birth: row.date_of_birth,
                    gender: row.gender,
                    house_no: row.house_no,
                    street: row.street,
                    postal_name: row.postal_name,
                    phone: row.phone,
                    email: row.email,
                    occupation: row.occupation,
                    registered_date: row.registered_date || new Date().toISOString().substring(0, 10),
                    photo_path: row.photo_path || ''
                };
                if (mapped.id_number) {
                    await saveRecord('person', mapped);
                }
            }
        }

        // Process detail files
        if (detailFiles && detailFiles.length > 0) {
            for (const file of detailFiles) {
                const vasamaIdMatch = file.name.match(/^(\w+)_data/i) || file.name.match(/^(\w+)/);
                if (!vasamaIdMatch) continue;
                const vId = vasamaIdMatch[1];

                const buffer = await readFileAsArrayBuffer(file);
                const workbook = XLSX.read(buffer, { type: 'array' });

                // Map Sinhala sheets from old system files
                const oldSheetMap = {
                    gn: 'ග්‍රාම නිලදාරීන්',
                    person: 'පුද්ගල දත්ත',
                    well: 'වැව්',
                    former_gn: 'හිටපු ග්‍රාම නිලදාරීන්',
                    society: 'සමිති සමාගම්',
                    religious: 'ආගමික ස්ථාන',
                    achievement: 'ජයග්‍රහණ',
                    project: 'ව්‍යාපෘති',
                    communication: 'සන්නිවේදන කටයුතු',
                    dao_baba: 'Dao_Baba',
                    gerogas: 'gerogas'
                };

                for (const storeName of Object.keys(STORES)) {
                    if (storeName === 'vasama') continue;
                    
                    const sinhalaName = oldSheetMap[storeName];
                    const sheet = workbook.Sheets[sinhalaName] || workbook.Sheets[SHEET_NAMES_MAP[storeName]];
                    if (!sheet) continue;

                    const rows = XLSX.utils.sheet_to_json(sheet);
                    for (const row of rows) {
                        const mapped = { vasama_id: vId };
                        STORES[storeName].headers.forEach(header => {
                            if (row[header] !== undefined) {
                                mapped[header] = row[header];
                            }
                        });

                        if (storeName === 'person' && !mapped.id_number) {
                            mapped.id_number = row.nic || row.id_number;
                        }

                        await saveRecord(storeName, mapped);
                    }
                }
            }
        }

        showToast("Files merged and database loaded successfully!", "success");
        navigate('dashboard');
    } catch (err) {
        console.error("Migration error:", err);
        showToast("Error merging files: " + err.message, "error");
    }
}

function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = e => reject(e.target.error);
        reader.readAsArrayBuffer(file);
    });
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'info') {
    const container = document.getElementById('notification-container');
    const toast = document.createElement('div');
    toast.className = `alert-toast alert-toast-${type}`;
    
    let icon = 'fa-info-circle';
    if (type === 'success') icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    if (type === 'warning') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// --- FIELD LABELS FORMATTER ---
function formatFieldName(name) {
    const specialCases = {
        vasama_id: 'Division ID',
        vasama_name: 'Division Name',
        gn_id: 'Grama Niladhari ID',
        nic: 'NIC Number',
        id_number: 'ID Number',
        full_name: 'Full Name',
        name_with_initials: 'Name with Initials',
        date_of_birth: 'Date of Birth',
        house_no: 'House Number / Address',
        former_gn_id: 'Former GN ID',
        well_id: 'Well ID',
        society_id: 'Society ID',
        society_name: 'Society Name',
        society_type: 'Society Type',
        members_count: 'Members Count',
        religious_id: 'Place ID',
        place_name: 'Place Name',
        contact_person: 'Contact Person Name',
        contact_phone: 'Contact Phone Number',
        achievement_id: 'Achievement ID',
        achievement_date: 'Date of Achievement',
        project_id: 'Project ID',
        project_name: 'Project Name',
        communication_id: 'Communication ID',
        photo_path: 'Photo',
        de_Bero_Garcia: 'de Bero Garcia',
        gerosas_exos_acarao: 'gerosas exos acarao',
        '60g_gro_digora': '60g gro digora',
        u66_u6aco: 'u66 u6aco',
        qc68e_x4ono: 'qc68e x4ono',
        esd_s80as_evas_qrqesf_adorio: 'esd s80as evas qrqesf adorio'
    };
    if (specialCases[name]) return specialCases[name];
    
    return name.split('_')
               .map(word => word.charAt(0).toUpperCase() + word.slice(1))
               .join(' ');
}

// --- NAVIGATION ROUTER ---
async function navigate(viewName, vasamaId = null) {
    currentView = viewName;
    if (vasamaId) currentVasamaId = vasamaId;

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.view === viewName) {
            item.classList.add('active');
        }
    });

    const mainArea = document.getElementById('view-content-area');
    mainArea.innerHTML = '<div style="text-align:center; padding: 50px;"><i class="fas fa-spinner fa-spin fa-2x" style="color:var(--primary)"></i></div>';

    if (viewName !== 'settings') {
        const vasamas = await getAllRecords('vasama');
        if (vasamas.length === 0) {
            renderOnboardingView(mainArea);
            return;
        }
    }

    switch (viewName) {
        case 'dashboard':
            renderDashboardView(mainArea);
            break;
        case 'vasamas':
            renderVasamasView(mainArea);
            break;
        case 'vasama_details':
            renderVasamaDetailsView(mainArea, currentVasamaId);
            break;
        case 'search':
            renderSearchView(mainArea);
            break;
        case 'settings':
            renderSettingsView(mainArea);
            break;
        default:
            renderDashboardView(mainArea);
    }
}

// --- RENDER VIEWS ---

// 1. ONBOARDING
function renderOnboardingView(container) {
    container.innerHTML = `
        <div class="onboarding-container glass-card">
            <i class="fas fa-folder-open onboarding-icon"></i>
            <h2>Grama Niladhari Management System</h2>
            <p>Welcome! Setup your system by initializing a new empty database or importing your existing unified Excel file.</p>
            
            <div class="onboarding-buttons">
                <button class="btn btn-primary" onclick="createNewDatabase()"><i class="fas fa-plus"></i> Create New Database</button>
                <div style="margin: 15px 0; color: var(--text-secondary); font-weight: 600;">OR</div>
                <div class="file-upload-box" onclick="document.getElementById('onboard-file-input').click()">
                    <i class="fas fa-file-excel" style="font-size:32px; color:#217346; margin-bottom:10px;"></i>
                    <p style="font-weight:600;">Upload Unified Excel Database</p>
                    <p style="font-size:12px; color:var(--text-secondary); margin-top:5px;">(Grama_Niladhari_Database.xlsx)</p>
                    <input type="file" id="onboard-file-input" style="display:none" accept=".xlsx" onchange="importUnifiedFile(event)">
                </div>
                <button class="btn btn-secondary" style="margin-top: 15px;" onclick="navigate('settings')"><i class="fas fa-exchange-alt"></i> Merge Old System Excel Files</button>
            </div>
        </div>
    `;
}

async function createNewDatabase() {
    try {
        const sampleVasama = {
            vasama_id: 'V001',
            vasama_name: 'Sample Division (Colombo)',
            gn_id: 'GN001',
            district: 'Colombo',
            divisional_secretariat: 'Thimbirigasyaya',
            registered_date: new Date().toISOString().substring(0, 10)
        };
        await saveRecord('vasama', sampleVasama);
        showToast("New database initialized successfully!", "success");
        navigate('dashboard');
    } catch (err) {
        showToast("Error initializing database: " + err.message, "error");
    }
}

async function importUnifiedFile(e) {
    const file = e.target.files[0];
    if (!file) return;

    try {
        showToast("Loading Excel file...", "warning");
        await loadExcelDatabase(file);
        showToast("Database imported successfully!", "success");
        navigate('dashboard');
    } catch (err) {
        console.error(err);
        showToast("Error reading file: " + err.message, "error");
    }
}

// 2. DASHBOARD
async function renderDashboardView(container) {
    const vasamas = await getAllRecords('vasama');
    const people = await getAllRecords('person');
    const wells = await getAllRecords('well');
    const societies = await getAllRecords('society');
    const achievements = await getAllRecords('achievement');
    const religious = await getAllRecords('religious');
    const communication = await getAllRecords('communication');

    container.innerHTML = `
        <div class="view-header">
            <h2 class="view-title"><i class="fas fa-home"></i> Dashboard Overview</h2>
        </div>

        <div class="stats-grid">
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-map-marked-alt"></i></div>
                <div class="stat-value">${vasamas.length}</div>
                <div class="stat-label">Divisions</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-users"></i></div>
                <div class="stat-value">${people.length}</div>
                <div class="stat-label">People</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-tint"></i></div>
                <div class="stat-value">${wells.length}</div>
                <div class="stat-label">Wells & Tanks</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-building"></i></div>
                <div class="stat-value">${societies.length}</div>
                <div class="stat-label">Societies</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-trophy"></i></div>
                <div class="stat-value">${achievements.length}</div>
                <div class="stat-label">Achievements</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-place-of-worship"></i></div>
                <div class="stat-value">${religious.length}</div>
                <div class="stat-label">Religious Places</div>
            </div>
            <div class="glass-card stat-card">
                <div class="stat-icon"><i class="fas fa-comments"></i></div>
                <div class="stat-value">${communication.length}</div>
                <div class="stat-label">Communications</div>
            </div>
        </div>

        <div class="glass-card" style="margin-top:10px;">
            <h3 style="margin-bottom:15px; color:var(--text-primary); font-size:16px;"><i class="fas fa-search"></i> Search Divisions (Vasama)</h3>
            <div class="search-wrapper">
                <div class="search-input-group">
                    <i class="fas fa-search"></i>
                    <input type="text" id="dashboard-search-input" class="search-bar" placeholder="Enter Division ID or Name..." onkeyup="filterDashboardVasamas()">
                </div>
            </div>
            <div id="dashboard-vasama-results" class="cards-grid"></div>
        </div>
    `;

    filterDashboardVasamas();
}

async function filterDashboardVasamas() {
    const query = document.getElementById('dashboard-search-input').value.trim().toLowerCase();
    const vasamas = await getAllRecords('vasama');
    const container = document.getElementById('dashboard-vasama-results');

    const filtered = vasamas.filter(v => 
        String(v.vasama_id).toLowerCase().includes(query) || 
        String(v.vasama_name).toLowerCase().includes(query) ||
        (v.district && String(v.district).toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        container.innerHTML = `<div style="grid-column: 1/-1; text-align:center; padding:20px; color:var(--text-secondary)">No divisions found.</div>`;
        return;
    }

    container.innerHTML = filtered.map(v => `
        <div class="glass-card data-card" onclick="navigate('vasama_details', '${v.vasama_id}')">
            <h4 class="card-title" style="color: var(--primary)"><i class="fas fa-map-marker-alt"></i> ${v.vasama_name}</h4>
            <div class="card-info-row">
                <span class="info-label">Division ID:</span>
                <span class="info-val">${v.vasama_id}</span>
            </div>
            <div class="card-info-row">
                <span class="info-label">District:</span>
                <span class="info-val">${v.district || 'N/A'}</span>
            </div>
            <div class="card-info-row">
                <span class="info-label">Divisional Sec.:</span>
                <span class="info-val">${v.divisional_secretariat || 'N/A'}</span>
            </div>
            <div class="card-info-row">
                <span class="info-label">GN ID:</span>
                <span class="info-val">${v.gn_id || 'N/A'}</span>
            </div>
        </div>
    `).join('');
}

// 3. DIVISIONS LIST
async function renderVasamasView(container) {
    container.innerHTML = `
        <div class="view-header">
            <h2 class="view-title"><i class="fas fa-map-marked-alt"></i> Divisions Management</h2>
            <button class="btn btn-primary" onclick="openAddModal('vasama')"><i class="fas fa-plus"></i> New Division</button>
        </div>

        <div class="glass-card">
            <div class="search-wrapper">
                <div class="search-input-group">
                    <i class="fas fa-search"></i>
                    <input type="text" id="vasamas-list-search" class="search-bar" placeholder="Search by ID, Name, District..." onkeyup="filterVasamasTable()">
                </div>
            </div>
            
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Division ID</th>
                            <th>Division Name</th>
                            <th>GN ID</th>
                            <th>District</th>
                            <th>Divisional Sec.</th>
                            <th>Registered Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="vasamas-table-body"></tbody>
                </table>
            </div>
        </div>
    `;

    filterVasamasTable();
}

async function filterVasamasTable() {
    const query = document.getElementById('vasamas-list-search').value.trim().toLowerCase();
    const vasamas = await getAllRecords('vasama');
    const tbody = document.getElementById('vasamas-table-body');

    const filtered = vasamas.filter(v => 
        String(v.vasama_id).toLowerCase().includes(query) || 
        String(v.vasama_name).toLowerCase().includes(query) ||
        (v.district && String(v.district).toLowerCase().includes(query)) ||
        (v.divisional_secretariat && String(v.divisional_secretariat).toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-secondary)">No records found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(v => `
        <tr>
            <td style="font-weight:600; color:var(--primary)">${v.vasama_id}</td>
            <td style="font-weight:500;">${v.vasama_name}</td>
            <td>${v.gn_id}</td>
            <td>${v.district || '-'}</td>
            <td>${v.divisional_secretariat || '-'}</td>
            <td>${v.registered_date || '-'}</td>
            <td class="action-cell">
                <button class="btn btn-secondary btn-icon" onclick="navigate('vasama_details', '${v.vasama_id}')" title="Details"><i class="fas fa-eye"></i></button>
                <button class="btn btn-primary btn-icon" onclick="openEditModal('vasama', '${v.vasama_id}')" title="Edit"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-icon" onclick="confirmDeleteRecord('vasama', '${v.vasama_id}')" title="Delete"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

// 4. DIVISION DETAILS (TABS)
async function renderVasamaDetailsView(container, vasamaId) {
    let vasama = await getRecordByKey('vasama', vasamaId);
    if (!vasama && !isNaN(vasamaId)) {
        vasama = await getRecordByKey('vasama', Number(vasamaId));
    }
    if (!vasama) {
        container.innerHTML = `<div class="alert-box alert-box-error">Division not found (ID: ${vasamaId})</div>`;
        return;
    }

    container.innerHTML = `
        <div class="view-header">
            <h2 class="view-title">
                <button class="btn btn-secondary btn-icon" onclick="navigate('dashboard')" style="padding: 6px 12px; border-radius: 8px;"><i class="fas fa-arrow-left"></i></button>
                <span>${vasama.vasama_name} (ID: ${vasamaId})</span>
            </h2>
            <div style="display:flex; gap:10px;">
                <button class="btn btn-primary" onclick="openAddModal(currentDetailTab)"><i class="fas fa-plus"></i> Add New Record</button>
            </div>
        </div>

        <!-- TABS HEADER -->
        <div class="tabs-header">
            <button class="tab-btn ${currentDetailTab === 'gn' ? 'active' : ''}" onclick="switchDetailTab('gn')">Grama Niladhari</button>
            <button class="tab-btn ${currentDetailTab === 'person' ? 'active' : ''}" onclick="switchDetailTab('person')">People</button>
            <button class="tab-btn ${currentDetailTab === 'well' ? 'active' : ''}" onclick="switchDetailTab('well')">Wells</button>
            <button class="tab-btn ${currentDetailTab === 'former_gn' ? 'active' : ''}" onclick="switchDetailTab('former_gn')">Former GNs</button>
            <button class="tab-btn ${currentDetailTab === 'society' ? 'active' : ''}" onclick="switchDetailTab('society')">Societies</button>
            <button class="tab-btn ${currentDetailTab === 'religious' ? 'active' : ''}" onclick="switchDetailTab('religious')">Religious Places</button>
            <button class="tab-btn ${currentDetailTab === 'achievement' ? 'active' : ''}" onclick="switchDetailTab('achievement')">Achievements</button>
            <button class="tab-btn ${currentDetailTab === 'project' ? 'active' : ''}" onclick="switchDetailTab('project')">Projects</button>
            <button class="tab-btn ${currentDetailTab === 'communication' ? 'active' : ''}" onclick="switchDetailTab('communication')">Communications</button>
            <button class="tab-btn ${currentDetailTab === 'dao_baba' ? 'active' : ''}" onclick="switchDetailTab('dao_baba')">Dao_Baba</button>
            <button class="tab-btn ${currentDetailTab === 'gerogas' ? 'active' : ''}" onclick="switchDetailTab('gerogas')">gerogas</button>
        </div>

        <div class="glass-card" id="tab-content-container"></div>
    `;

    renderActiveTabContent();
}

function switchDetailTab(tabName) {
    currentDetailTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Set active style
    const tabs = document.querySelectorAll('.tab-btn');
    const targetText = SHEET_NAMES_MAP[tabName];
    const btn = Array.from(tabs).find(t => t.innerText.trim() === targetText || (tabName === 'gn' && t.innerText.trim() === 'Grama Niladhari') || (tabName === 'former_gn' && t.innerText.trim() === 'Former GNs'));
    if (btn) btn.classList.add('active');

    renderActiveTabContent();
}

async function renderActiveTabContent() {
    const container = document.getElementById('tab-content-container');
    container.innerHTML = '<div style="text-align:center; padding:30px;"><i class="fas fa-spinner fa-spin fa-lg" style="color:var(--primary)"></i></div>';

    const records = await getRecordsByVasama(currentDetailTab, currentVasamaId);
    
    let html = `
        <div class="search-wrapper">
            <div class="search-input-group">
                <i class="fas fa-search"></i>
                <input type="text" id="tab-search-input" class="search-bar" placeholder="Search table..." onkeyup="filterTabTable('${currentDetailTab}')">
            </div>
        </div>
        <div class="table-responsive">
            <table class="data-table">
                <thead id="tab-table-head"></thead>
                <tbody id="tab-table-body"></tbody>
            </table>
        </div>
    `;
    container.innerHTML = html;

    const th = document.getElementById('tab-table-head');
    const headers = STORES[currentDetailTab].headers.filter(h => h !== 'vasama_id');
    
    let trHead = '<tr>';
    if (headers.includes('photo_path')) {
        trHead += '<th>Photo</th>';
    }
    headers.forEach(h => {
        if (h !== 'photo_path') {
            trHead += `<th>${formatFieldName(h)}</th>`;
        }
    });
    trHead += '<th>Actions</th></tr>';
    th.innerHTML = trHead;

    filterTabTable(currentDetailTab);
}

async function filterTabTable(storeName) {
    const query = document.getElementById('tab-search-input').value.trim().toLowerCase();
    const records = await getRecordsByVasama(storeName, currentVasamaId);
    const tbody = document.getElementById('tab-table-body');
    const headers = STORES[storeName].headers.filter(h => h !== 'vasama_id');

    const filtered = records.filter(r => {
        return Object.entries(r).some(([key, val]) => {
            if (key === 'photo_path' || key === 'vasama_id') return false;
            return String(val).toLowerCase().includes(query);
        });
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${headers.length + 2}" style="text-align:center; color:var(--text-secondary)">No records found.</td></tr>`;
        return;
    }

    const keyPath = STORES[storeName].keyPath;

    tbody.innerHTML = filtered.map((r, index) => {
        const recordKey = keyPath ? r[keyPath] : index;
        let rowHtml = '<tr>';
        
        if (headers.includes('photo_path')) {
            if (r.photo_path && r.photo_path.startsWith('data:image')) {
                rowHtml += `<td><img src="${r.photo_path}" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:1px solid var(--border-color)"></td>`;
            } else {
                rowHtml += `<td><div style="width:40px; height:40px; border-radius:50%; background:#e2e8f0; display:flex; align-items:center; justify-content:center; color:#94a3b8"><i class="fas fa-user"></i></div></td>`;
            }
        }

        headers.forEach(h => {
            if (h !== 'photo_path') {
                rowHtml += `<td>${r[h] !== undefined ? r[h] : ''}</td>`;
            }
        });

        rowHtml += `
            <td class="action-cell">
                <button class="btn btn-primary btn-icon" onclick="openEditModal('${storeName}', '${recordKey}')" title="Edit"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-icon" onclick="confirmDeleteRecord('${storeName}', '${recordKey}')" title="Delete"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`;
        return rowHtml;
    }).join('');
}

// 5. GLOBAL SEARCH
async function renderSearchView(container) {
    container.innerHTML = `
        <div class="view-header">
            <h2 class="view-title"><i class="fas fa-search"></i> Advanced People Search</h2>
        </div>

        <div class="glass-card">
            <div class="search-wrapper">
                <div class="search-input-group">
                    <i class="fas fa-search"></i>
                    <input type="text" id="global-search-input" class="search-bar" placeholder="Search by name, nic, phone or address..." onkeyup="filterGlobalSearch()">
                </div>
            </div>

            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Photo</th>
                            <th>Division ID</th>
                            <th>ID Number</th>
                            <th>Full Name</th>
                            <th>NIC</th>
                            <th>Phone</th>
                            <th>Address</th>
                            <th>Occupation</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="global-search-results"></tbody>
                </table>
            </div>
        </div>
    `;

    filterGlobalSearch();
}

async function filterGlobalSearch() {
    const query = document.getElementById('global-search-input').value.trim().toLowerCase();
    const people = await getAllRecords('person');
    const tbody = document.getElementById('global-search-results');

    const filtered = people.filter(p => 
        (p.full_name && String(p.full_name).toLowerCase().includes(query)) ||
        (p.nic && String(p.nic).toLowerCase().includes(query)) ||
        (p.phone && String(p.phone).toLowerCase().includes(query)) ||
        (p.id_number && String(p.id_number).toLowerCase().includes(query)) ||
        (p.street && String(p.street).toLowerCase().includes(query)) ||
        (p.postal_name && String(p.postal_name).toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:var(--text-secondary)">No people found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(p => `
        <tr>
            <td>
                ${p.photo_path ? `<img src="${p.photo_path}" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:1px solid var(--border-color)">` : `<div style="width:40px; height:40px; border-radius:50%; background:#e2e8f0; display:flex; align-items:center; justify-content:center; color:#94a3b8"><i class="fas fa-user"></i></div>`}
            </td>
            <td style="font-weight:600; color:var(--primary)">${p.vasama_id}</td>
            <td>${p.id_number}</td>
            <td style="font-weight:500;">${p.full_name}</td>
            <td>${p.nic || '-'}</td>
            <td>${p.phone || '-'}</td>
            <td>${p.house_no || ''} ${p.street || ''} ${p.postal_name || ''}</td>
            <td>${p.occupation || '-'}</td>
            <td class="action-cell">
                <button class="btn btn-secondary btn-icon" onclick="navigate('vasama_details', '${p.vasama_id}')" title="Go to Division"><i class="fas fa-external-link-alt"></i></button>
            </td>
        </tr>
    `).join('');
}

// 6. SETTINGS & EXCEL MANAGER
function renderSettingsView(container) {
    container.innerHTML = `
        <div class="view-header">
            <h2 class="view-title"><i class="fas fa-cogs"></i> Data Management</h2>
        </div>

        <div class="glass-card" style="margin-bottom: 24px;">
            <h3><i class="fas fa-download"></i> Export Data (Export Excel)</h3>
            <p style="margin:10px 0; color:var(--text-secondary); font-size:14px;">Download a single unified Excel spreadsheet containing all division profiles, residents, wells, and achievements.</p>
            <button class="btn btn-success" onclick="exportExcelDatabase()"><i class="fas fa-file-excel"></i> Export Excel Workbook</button>
            <button class="btn btn-secondary" style="margin-left:10px" onclick="downloadEmptyTemplate()"><i class="fas fa-file-download"></i> Download Blank Template</button>
        </div>

        <div class="glass-card" style="margin-bottom: 24px;">
            <h3><i class="fas fa-upload"></i> Import Data (Import Excel)</h3>
            <p style="margin:10px 0; color:var(--text-secondary); font-size:14px;">Select and load a previously exported <strong>Grama_Niladhari_Database.xlsx</strong> to overwrite the database. (Warning: This replaces all local records.)</p>
            <div class="file-upload-box" onclick="document.getElementById('settings-file-input').click()">
                <i class="fas fa-file-excel" style="font-size:32px; color:#217346; margin-bottom:10px;"></i>
                <p style="font-weight:600;">Select Unified Excel File</p>
                <input type="file" id="settings-file-input" style="display:none" accept=".xlsx" onchange="importUnifiedFile(event)">
            </div>
        </div>

        <div class="glass-card" style="margin-bottom: 24px;">
            <h3><i class="fas fa-exchange-alt"></i> Merge Legacy Python Sheets</h3>
            <p style="margin:10px 0; color:var(--text-secondary); font-size:14px;">If you have legacy files like <code>vasama_list.xlsx</code> and separate <code>*_data.xlsx</code> sheets, load them together to consolidate them into this system.</p>
            
            <div class="merge-upload-grid">
                <div class="merge-card">
                    <h4>1. Select main vasama_list.xlsx file *</h4>
                    <input type="file" id="old-main-file" accept=".xlsx">
                </div>
                <div class="merge-card">
                    <h4>2. Select all division *_data.xlsx files</h4>
                    <input type="file" id="old-detail-files" accept=".xlsx" multiple>
                </div>
            </div>
            
            <button class="btn btn-primary" style="margin-top: 15px;" onclick="triggerOldMigration()"><i class="fas fa-sync"></i> Merge and Load Database</button>
        </div>

        <div class="glass-card" style="border-color:var(--danger)">
            <h3 style="color:var(--danger)"><i class="fas fa-exclamation-triangle"></i> Reset System</h3>
            <p style="margin:10px 0; color:var(--text-secondary); font-size:14px;">Completely wipe out all records from local storage. (This action cannot be undone.)</p>
            <button class="btn btn-danger" onclick="confirmResetSystem()"><i class="fas fa-trash-alt"></i> Reset System</button>
        </div>
    `;
}

function triggerOldMigration() {
    const mainFile = document.getElementById('old-main-file').files[0];
    const detailFiles = document.getElementById('old-detail-files').files;
    mergeOldSystemFiles(mainFile, detailFiles);
}

async function confirmResetSystem() {
    if (confirm("Are you absolutely sure you want to delete all database tables?")) {
        try {
            for (const storeName of Object.keys(STORES)) {
                await clearStore(storeName);
            }
            showToast("System reset successfully!", "success");
            navigate('dashboard');
        } catch (err) {
            showToast("Error resetting: " + err.message, "error");
        }
    }
}

// Download a formatted empty workbook
function downloadEmptyTemplate() {
    try {
        const workbook = XLSX.utils.book_new();
        for (const [storeName, sheetName] of Object.entries(SHEET_NAMES_MAP)) {
            const headers = STORES[storeName].headers;
            // Empty sheet with only header names
            const worksheet = XLSX.utils.json_to_sheet([], { header: headers });
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        }
        XLSX.writeFile(workbook, 'Grama_Niladhari_Blank_Template.xlsx');
        showToast('Blank template downloaded!', 'success');
    } catch (err) {
        showToast('Error generating template: ' + err.message, 'error');
    }
}

// --- CRUD MODALS ---

function openAddModal(storeName) {
    editingRecord = null;
    renderFormInModal(storeName, 'add');
}

async function openEditModal(storeName, key) {
    try {
        const searchKey = isNaN(key) ? key : Number(key);
        const transaction = db.transaction(storeName, 'readonly');
        const store = transaction.objectStore(storeName);
        
        let record = null;
        if (!STORES[storeName].keyPath) {
            const records = await getRecordsByVasama(storeName, currentVasamaId);
            record = records[key];
            editingRecord = { index: key, data: record };
        } else {
            record = await getRecordByKey(storeName, searchKey);
            editingRecord = { key: searchKey, data: record };
        }

        if (!record) {
            showToast("Record not found.", "error");
            return;
        }

        renderFormInModal(storeName, 'edit', record);
    } catch (err) {
        console.error("Open edit modal error:", err);
    }
}

function confirmDeleteRecord(storeName, key) {
    if (confirm("Delete this record permanently?")) {
        triggerDeleteRecord(storeName, key);
    }
}

async function triggerDeleteRecord(storeName, key) {
    try {
        const searchKey = isNaN(key) ? key : Number(key);
        
        if (!STORES[storeName].keyPath) {
            const records = await getRecordsByVasama(storeName, currentVasamaId);
            const allRecords = await getAllRecords(storeName);
            const targetRecord = records[key];

            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            await store.clear();
            for (const r of allRecords) {
                if (JSON.stringify(r) !== JSON.stringify(targetRecord)) {
                    await store.put(r);
                }
            }
        } else {
            await deleteRecord(storeName, searchKey);
        }

        showToast("Record deleted successfully!", "success");
        if (storeName === 'vasama') {
            navigate('vasamas');
        } else {
            renderActiveTabContent();
        }
    } catch (err) {
        showToast("Error deleting record: " + err.message, "error");
    }
}

function renderFormInModal(storeName, mode, record = {}) {
    const modal = document.getElementById('modal-overlay');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-form-body');

    const titleEnglish = SHEET_NAMES_MAP[storeName] || storeName;
    title.innerHTML = `<i class="fas ${mode === 'add' ? 'fa-plus' : 'fa-edit'}"></i> ${mode === 'add' ? 'Add New' : 'Edit'} - ${titleEnglish}`;

    let fieldsHtml = '';
    const headers = STORES[storeName].headers;

    fieldsHtml += `<input type="hidden" name="_storeName" value="${storeName}">`;
    fieldsHtml += `<input type="hidden" name="_mode" value="${mode}">`;

    headers.forEach(h => {
        const val = record[h] !== undefined ? record[h] : '';
        
        if (h === 'vasama_id') {
            const vId = record.vasama_id || currentVasamaId || '';
            if (storeName === 'vasama') {
                fieldsHtml += `
                    <div class="form-group">
                        <label class="form-label">Division ID (Key) *</label>
                        <input type="text" name="vasama_id" class="form-control" value="${vId}" required ${mode === 'edit' ? 'readonly' : ''} placeholder="e.g. V001">
                    </div>
                `;
            } else {
                fieldsHtml += `<input type="hidden" name="vasama_id" value="${vId}">`;
            }
            return;
        }

        const isKeyPath = STORES[storeName].keyPath === h;
        const readOnlyAttr = (mode === 'edit' && isKeyPath) ? 'readonly' : '';
        const requiredAttr = isKeyPath ? 'required' : '';

        if (h === 'photo_path') {
            fieldsHtml += `
                <div class="form-group form-group-full">
                    <label class="form-label">Photo</label>
                    <div class="image-upload-wrapper">
                        <img id="form-image-preview" src="${val || ''}" class="avatar-preview" style="display:${val ? 'block' : 'none'}">
                        <div class="image-upload-btn-container">
                            <input type="file" id="form-file-input" accept="image/*" style="display:none" onchange="previewFormImage(event)">
                            <button type="button" class="btn btn-secondary" onclick="document.getElementById('form-file-input').click()"><i class="fas fa-camera"></i> Choose Photo</button>
                            <input type="hidden" name="photo_path" id="form-photo-path-input" value="${val}">
                        </div>
                    </div>
                </div>
            `;
        } else if (h === 'gender') {
            fieldsHtml += `
                <div class="form-group">
                    <label class="form-label">Gender</label>
                    <select name="gender" class="form-control">
                        <option value="">Select</option>
                        <option value="Male" ${val === 'Male' ? 'selected' : ''}>Male</option>
                        <option value="Female" ${val === 'Female' ? 'selected' : ''}>Female</option>
                    </select>
                </div>
            `;
        } else if (h === 'reason') {
            fieldsHtml += `
                <div class="form-group">
                    <label class="form-label">Reason</label>
                    <select name="reason" class="form-control">
                        <option value="">Select</option>
                        <option value="Retirement" ${val === 'Retirement' ? 'selected' : ''}>Retirement</option>
                        <option value="Transfer" ${val === 'Transfer' ? 'selected' : ''}>Transfer</option>
                        <option value="Resignation" ${val === 'Resignation' ? 'selected' : ''}>Resignation</option>
                        <option value="Other" ${val === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                </div>
            `;
        } else if (h === 'status') {
            fieldsHtml += `
                <div class="form-group">
                    <label class="form-label">Project Status</label>
                    <select name="status" class="form-control">
                        <option value="">Select</option>
                        <option value="Planning" ${val === 'Planning' ? 'selected' : ''}>Planning</option>
                        <option value="Active" ${val === 'Active' ? 'selected' : ''}>Active</option>
                        <option value="Completed" ${val === 'Completed' ? 'selected' : ''}>Completed</option>
                        <option value="Suspended" ${val === 'Suspended' ? 'selected' : ''}>Suspended</option>
                    </select>
                </div>
            `;
        } else if (h.includes('date') || h === 'last_maintenance' || h === 'date_of_birth' || h === 'achievement_date') {
            fieldsHtml += `
                <div class="form-group">
                    <label class="form-label">${formatFieldName(h)}</label>
                    <input type="date" name="${h}" class="form-control" value="${val}" ${readOnlyAttr}>
                </div>
            `;
        } else if (h === 'description' || h === 'notes' || h === 'address') {
            fieldsHtml += `
                <div class="form-group form-group-full">
                    <label class="form-label">${formatFieldName(h)}</label>
                    <textarea name="${h}" class="form-control">${val}</textarea>
                </div>
            `;
        } else if (h === 'registered_date') {
            const todayStr = val || new Date().toISOString().substring(0, 10);
            fieldsHtml += `<input type="hidden" name="registered_date" value="${todayStr}">`;
        } else {
            fieldsHtml += `
                <div class="form-group">
                    <label class="form-label">${formatFieldName(h)} ${requiredAttr ? '*' : ''}</label>
                    <input type="text" name="${h}" class="form-control" value="${val}" ${readOnlyAttr} ${requiredAttr} placeholder="Enter ${formatFieldName(h)}">
                </div>
            `;
        }
    });

    body.innerHTML = fieldsHtml;
    modal.classList.add('active');
}

function closeModal() {
    document.getElementById('modal-overlay').classList.remove('active');
    editingRecord = null;
}

async function previewFormImage(e) {
    const file = e.target.files[0];
    if (!file) return;

    try {
        const compressedBase64 = await compressImage(file);
        document.getElementById('form-image-preview').src = compressedBase64;
        document.getElementById('form-image-preview').style.display = 'block';
        document.getElementById('form-photo-path-input').value = compressedBase64;
    } catch (err) {
        showToast("Error processing image: " + err.message, "error");
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const storeName = formData.get('_storeName');
    const mode = formData.get('_mode');

    const record = {};
    STORES[storeName].headers.forEach(h => {
        if (formData.has(h)) {
            record[h] = formData.get(h);
        }
    });

    if (record.budget) record.budget = Number(record.budget) || 0;
    if (record.members_count) record.members_count = Number(record.members_count) || 0;

    if (!record.registered_date) {
        record.registered_date = new Date().toISOString().substring(0, 10);
    }

    try {
        const keyPath = STORES[storeName].keyPath;
        if (mode === 'add' && keyPath) {
            const keyVal = record[keyPath];
            const existing = await getRecordByKey(storeName, keyVal);
            if (existing) {
                alert(`This unique key already exists in database: ${keyVal}`);
                return;
            }
        }

        if (mode === 'edit' && !keyPath) {
            const allRecords = await getAllRecords(storeName);
            const index = editingRecord.index;
            const targetRecord = (await getRecordsByVasama(storeName, currentVasamaId))[index];

            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            await store.clear();
            for (const r of allRecords) {
                if (JSON.stringify(r) === JSON.stringify(targetRecord)) {
                    await store.put(record);
                } else {
                    await store.put(r);
                }
            }
        } else {
            await saveRecord(storeName, record);
        }

        showToast("Record saved successfully!", "success");
        closeModal();

        if (storeName === 'vasama') {
            navigate('vasamas');
        } else {
            renderActiveTabContent();
        }
    } catch (err) {
        console.error(err);
        showToast("Error saving: " + err.message, "error");
    }
}

// --- AUTO SYNC FROM LOCAL FOLDERS ---
async function autoLoadFromLocalServer() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
        console.log("Running via file:// protocol. Auto-load bypassed.");
        return;
    }

    try {
        showToast("Synchronizing database with local Excel folders...", "warning");
        
        // 1. Fetch vasama_list.xlsx
        const response = await fetch('../grama_niladhari_data/vasama_list.xlsx');
        if (!response.ok) {
            console.log("Local vasama_list.xlsx not found on server.");
            return;
        }
        
        const arrayBuffer = await response.arrayBuffer();
        const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
        
        await clearStore('vasama');
        await clearStore('person');

        // Load Vasamas
        const vasamaSheet = workbook.Sheets['වසම්'] || workbook.Sheets['Divisions'];
        let divisions = [];
        if (vasamaSheet) {
            const rows = XLSX.utils.sheet_to_json(vasamaSheet);
            divisions = rows.map(row => ({
                vasama_id: row.vasama_id,
                vasama_name: row.vasama_name,
                gn_id: row.gn_id,
                district: row.district,
                divisional_secretariat: row.divisional_secretariat,
                registered_date: row.registered_date || new Date().toISOString().substring(0, 10)
            }));
            for (const d of divisions) {
                await saveRecord('vasama', d);
            }
        }

        // Load Combined People
        const peopleSheet = workbook.Sheets['පුද්ගල දත්ත'] || workbook.Sheets['People'];
        if (peopleSheet) {
            const rows = XLSX.utils.sheet_to_json(peopleSheet);
            for (const row of rows) {
                const mapped = {
                    vasama_id: row.vasama_id,
                    id_number: row.id_number || row.nic,
                    full_name: row.full_name,
                    name_with_initials: row.name_with_initials,
                    nic: row.nic,
                    date_of_birth: row.date_of_birth,
                    gender: row.gender,
                    house_no: row.house_no,
                    street: row.street,
                    postal_name: row.postal_name,
                    phone: row.phone,
                    email: row.email,
                    occupation: row.occupation,
                    registered_date: row.registered_date || new Date().toISOString().substring(0, 10),
                    photo_path: row.photo_path || ''
                };
                if (mapped.id_number) {
                    await saveRecord('person', mapped);
                }
            }
        }

        // 2. Fetch each division's data file
        for (const div of divisions) {
            try {
                const dResponse = await fetch(`../grama_niladhari_data/${div.vasama_id}/${div.vasama_id}_data.xlsx`);
                if (!dResponse.ok) continue;

                const dBuffer = await dResponse.arrayBuffer();
                const dWorkbook = XLSX.read(new Uint8Array(dBuffer), { type: 'array' });

                const oldSheetMap = {
                    gn: 'ග්‍රාම නිලදාරීන්',
                    person: 'පුද්ගල දත්ත',
                    well: 'වැව්',
                    former_gn: 'හිටපු ග්‍රාම නිලදාරීන්',
                    society: 'සමිති සමාගම්',
                    religious: 'ආගමික ස්ථාන',
                    achievement: 'ජයග්‍රහණ',
                    project: 'ව්‍යාපෘති',
                    communication: 'සන්නිවේදන කටයුතු',
                    dao_baba: 'Dao_Baba',
                    gerogas: 'gerogas'
                };

                for (const storeName of Object.keys(STORES)) {
                    if (storeName === 'vasama') continue;
                    const sinhalaName = oldSheetMap[storeName];
                    const sheet = dWorkbook.Sheets[sinhalaName] || dWorkbook.Sheets[SHEET_NAMES_MAP[storeName]];
                    if (!sheet) continue;

                    const rows = XLSX.utils.sheet_to_json(sheet);
                    for (const row of rows) {
                        const mapped = { vasama_id: div.vasama_id };
                        STORES[storeName].headers.forEach(header => {
                            if (row[header] !== undefined) {
                                mapped[header] = row[header];
                            }
                        });
                        if (storeName === 'person' && !mapped.id_number) {
                            mapped.id_number = row.nic || row.id_number;
                        }
                        await saveRecord(storeName, mapped);
                    }
                }
            } catch (err) {
                console.warn(`Could not auto-load sheet for division ${div.vasama_id}:`, err);
            }
        }
        showToast("Local Excel folders synchronized successfully!", "success");
    } catch (err) {
        console.error("Auto-load failed:", err);
    }
}

// --- AUTO-SYNC TO SERVER ---
async function syncDatabaseToServer() {
    try {
        const workbook = XLSX.utils.book_new();

        for (const [storeName, englishName] of Object.entries(SHEET_NAMES_MAP)) {
            const records = await getAllRecords(storeName);
            const headers = STORES[storeName].headers;
            const formattedRecords = records.map(record => {
                const row = {};
                headers.forEach(header => {
                    row[header] = record[header] !== undefined ? record[header] : '';
                });
                return row;
            });

            const worksheet = XLSX.utils.json_to_sheet(formattedRecords, { header: headers });
            XLSX.utils.book_append_sheet(workbook, worksheet, englishName);
        }

        const wopts = { bookType: 'xlsx', bookSST: false, type: 'array' };
        const wbout = XLSX.write(workbook, wopts);
        
        await fetch('/api/save_database', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/octet-stream'
            },
            body: wbout
        });
        console.log("Auto-saved database directly to Excel file.");
    } catch (err) {
        console.error("Error auto-saving database:", err);
    }
}

// --- INITIALIZATION ---
window.addEventListener('DOMContentLoaded', async () => {
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme') || 'light';
    
    document.documentElement.setAttribute('data-theme', currentTheme);
    themeToggle.checked = (currentTheme === 'dark');

    themeToggle.addEventListener('change', (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    });

    try {
        await initDatabase();
        
        let loadedFromServer = false;
        // Sync database from server if available (fast path)
        try {
            const response = await fetch('/api/get_database');
            if (response.ok) {
                const buffer = await response.arrayBuffer();
                const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
                
                // Clear existing databases in memory
                for (const storeName of Object.keys(STORES)) {
                    const transaction = db.transaction(storeName, 'readwrite');
                    await new Promise((resolve) => {
                        transaction.objectStore(storeName).clear().onsuccess = () => resolve();
                    });
                }
                
                // Load data
                for (const [storeName, englishName] of Object.entries(SHEET_NAMES_MAP)) {
                    const sheet = workbook.Sheets[englishName];
                    if (!sheet) continue;
                    
                    const jsonRows = XLSX.utils.sheet_to_json(sheet);
                    for (const row of jsonRows) {
                        const mappedRow = {};
                        const headers = STORES[storeName].headers;
                        headers.forEach(header => {
                            if (row[header] !== undefined) {
                                mappedRow[header] = row[header];
                            }
                        });
                        
                        const transaction = db.transaction(storeName, 'readwrite');
                        await new Promise((resolve) => {
                            transaction.objectStore(storeName).put(mappedRow).onsuccess = () => resolve();
                        });
                    }
                }
                console.log("Synced local database with Excel file from server.");
                loadedFromServer = true;
            }
        } catch (fetchErr) {
            console.warn("Could not sync with server on load, falling back to local files:", fetchErr);
        }

        // Fallback to separate local files if unified file not loaded
        if (!loadedFromServer && (location.protocol === 'http:' || location.protocol === 'https:')) {
            await autoLoadFromLocalServer();
        }

        const vasamas = await getAllRecords('vasama');
        if (vasamas.length === 0) {
            navigate('dashboard');
        } else {
            navigate('dashboard');
        }
    } catch (err) {
        console.error("Database initialization error:", err);
        showToast("Error starting database: " + err.message, "error");
    }
});
