// รายชื่อห้องทั้ง 4 ชั้น
const roomList = [
    "211", "212", "213", "214", 
    "221", "222", "223", "224", "225", 
    "231", "232", "233", "234", "235", 
    "241"
];

let roomData = JSON.parse(localStorage.getItem('vault_room_db')) || {};
let logsData = JSON.parse(localStorage.getItem('vault_logs_db')) || [];

let currentFloorFilter = 'all';
let currentStatusFilter = 'all';
let activeRoom = null;
let capturedImageData = null;

// ตั้งค่าเริ่มต้นถ้าไม่มีข้อมูล
roomList.forEach(room => {
    if (!roomData[room]) {
        roomData[room] = { status: 'available', borrower: '', department: '', time: '' };
    }
});

function playAudio(id) {
    const audio = document.getElementById(id);
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }
}

function updateClock() {
    const now = new Date();
    const clock = document.getElementById('live-clock');
    if (clock) clock.innerText = now.toLocaleTimeString('th-TH');
}
setInterval(updateClock, 1000);
updateClock();

// ควบคุม Mobile Drawer Menu
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobile-menu-backdrop');
    
    if (sidebar.classList.contains('-translate-x-full')) {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
    } else {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
    }
}

function closeMobileMenuOnSelect() {
    if (window.innerWidth < 768) {
        toggleMobileMenu();
    }
}

function renderGrid() {
    const grid = document.getElementById('room-grid');
    const searchKeyword = document.getElementById('search-input').value.toLowerCase().trim();
    grid.innerHTML = '';

    let availableCount = 0;
    let borrowedCount = 0;

    roomList.forEach(room => {
        const info = roomData[room];
        const isAvailable = info.status === 'available';

        if (isAvailable) availableCount++;
        else borrowedCount++;

        const matchFloor = currentFloorFilter === 'all' || room.startsWith(currentFloorFilter);
        const matchStatus = currentStatusFilter === 'all' || info.status === currentStatusFilter;
        const matchSearch = room.includes(searchKeyword) || 
                            info.borrower.toLowerCase().includes(searchKeyword) || 
                            (info.department && info.department.toLowerCase().includes(searchKeyword));

        if (matchFloor && matchStatus && matchSearch) {
            const card = document.createElement('div');
            card.className = `glass-card p-3.5 sm:p-4 rounded-2xl relative overflow-hidden flex flex-col justify-between border-t-2 ${
                isAvailable ? 'border-t-emerald-500 hover:shadow-emerald-500/10' : 'border-t-rose-500 hover:shadow-rose-500/10'
            }`;

            card.innerHTML = `
                <div>
                    <div class="flex items-center justify-between mb-2 sm:mb-3">
                        <span class="text-lg sm:text-xl font-extrabold tracking-tight text-white">ห้อง ${room}</span>
                        <span class="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold tracking-wide ${
                            isAvailable ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }">
                            ${isAvailable ? 'AVAILABLE' : 'BORROWED'}
                        </span>
                    </div>
                    
                    <div class="text-xs space-y-1 my-2 sm:my-3 min-h-[42px] sm:min-h-[48px]">
                        ${isAvailable ? `
                            <p class="text-slate-400">สถานะ: <span class="text-emerald-400 font-medium">พร้อมใช้งาน</span></p>
                            <p class="text-[10px] sm:text-[11px] text-slate-500">กุญแจอยู่ที่ห้องพักครู</p>
                        ` : `
                            <p class="text-slate-200 font-medium truncate"><i data-lucide="user" class="w-3 h-3 inline mr-1 text-rose-400"></i>${info.borrower}</p>
                            <p class="text-[11px] text-cyan-400 truncate"><i data-lucide="building-2" class="w-3 h-3 inline mr-1"></i>${info.department || 'ไม่ระบุแผนก'}</p>
                            <p class="text-[10px] text-slate-400"><i data-lucide="clock" class="w-3 h-3 inline mr-1 text-slate-500"></i>${info.time}</p>
                        `}
                    </div>
                </div>

                <button onclick="openModal('${room}')" class="w-full py-2.5 sm:py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-95 ${
                    isAvailable 
                    ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-white border border-emerald-500/40' 
                    : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white border border-rose-500/40'
                }">
                    <i data-lucide="${isAvailable ? 'key' : 'camera'}" class="w-4 h-4 sm:w-3.5 sm:h-3.5"></i>
                    ${isAvailable ? 'เบิกยืมกุญแจ' : 'ถ่ายรูปคืนกุญแจ'}
                </button>
            `;
            grid.appendChild(card);
        }
    });

    document.getElementById('stat-available').innerHTML = `${availableCount} <span class="text-[10px] sm:text-xs font-normal text-slate-500">ห้อง</span>`;
    document.getElementById('stat-borrowed').innerHTML = `${borrowedCount} <span class="text-[10px] sm:text-xs font-normal text-slate-500">ห้อง</span>`;

    saveState();
    renderLogs();
    if (window.lucide) lucide.createIcons();
}

function handleSearch() {
    renderGrid();
}

function filterByFloor(floor) {
    playAudio('snd-click');
    currentFloorFilter = floor;
    document.getElementById('current-category-label').innerHTML = `<i data-lucide="filter" class="w-5 h-5 text-cyan-400"></i> แสดงผล: ชั้น ${floor === 'all' ? 'ทั้งหมด' : floor.charAt(1)}`;
    renderGrid();
}

function filterByStatus(status) {
    playAudio('snd-click');
    currentStatusFilter = status;
    ['all', 'available', 'borrowed'].forEach(s => {
        const btn = document.getElementById(`btn-status-${s}`);
        if (s === status) {
            btn.className = "flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-lg bg-blue-600 text-white font-medium transition shadow active:scale-95";
        } else {
            btn.className = "flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-lg text-slate-400 hover:text-white transition active:scale-95";
        }
    });
    renderGrid();
}

function openModal(room) {
    playAudio('snd-click');
    activeRoom = room;
    capturedImageData = null;
    const info = roomData[room];
    const isAvailable = info.status === 'available';
    
    const modal = document.getElementById('action-modal');
    const title = document.getElementById('modal-title');
    const subtitle = document.getElementById('modal-subtitle');
    const body = document.getElementById('modal-body');
    const submitBtn = document.getElementById('modal-submit-btn');
    const iconBg = document.getElementById('modal-icon-bg');

    if (isAvailable) {
        title.innerText = `เบิกยืมกุญแจห้อง ${room}`;
        subtitle.innerText = "ระบุชื่อผู้ยืมและแผนก/วิชาที่สอน";
        iconBg.className = "p-3 rounded-xl bg-emerald-500/20 text-emerald-400";
        body.innerHTML = `
            <div class="space-y-3">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">ชื่อ-นามสกุล ผู้ยืม *</label>
                    <input type="text" id="borrower-name" 
                        class="w-full px-4 py-3 sm:py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" 
                        placeholder="เช่น ครูสมชาย ใจดี / นายวิชัย (นักเรียน)">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">แผนก / ชั้นเรียน / กลุ่มสาระ *</label>
                    <input type="text" id="borrower-dept" 
                        class="w-full px-4 py-3 sm:py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" 
                        placeholder="เช่น กลุ่มสาระวิทยาศาสตร์ / ม.5/1">
                </div>
            </div>
        `;
        submitBtn.innerText = 'ยืนยันยืมกุญแจ';
        submitBtn.className = 'w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition active:scale-95';
        submitBtn.onclick = executeBorrow;
    } else {
        title.innerText = `คืนกุญแจห้อง ${room}`;
        subtitle.innerText = "ถ่ายรูปหรือแนบรูปถ่ายเป็นหลักฐาน";
        iconBg.className = "p-3 rounded-xl bg-rose-500/20 text-rose-400";
        body.innerHTML = `
            <div class="space-y-4">
                <div class="bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
                    <p class="text-slate-400">ผู้ยืม: <span class="text-white font-medium">${info.borrower}</span></p>
                    <p class="text-slate-400">แผนก: <span class="text-cyan-400 font-medium">${info.department || '-'}</span></p>
                    <p class="text-slate-400">ยืมเมื่อ: <span class="text-slate-200 font-mono">${info.time}</span></p>
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">ถ่ายรูปกุญแจที่นำมาคืน *</label>
                    <div class="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-2xl bg-slate-900/50 cursor-pointer relative" onclick="document.getElementById('photo-input').click()">
                        <!-- กล้องถ่ายรูป รองรับทั้ง iOS (Safari) และ Android (Chrome) -->
                        <input type="file" id="photo-input" accept="image/*" capture="environment" class="hidden" onchange="handleImageUpload(event)">
                        <div id="upload-placeholder" class="text-center space-y-1">
                            <i data-lucide="camera" class="w-8 h-8 text-cyan-400 mx-auto mb-1"></i>
                            <p class="text-xs text-slate-300 font-medium">กดเพื่อถ่ายรูป หรือ เลือกรูปภาพ</p>
                            <p class="text-[10px] text-slate-500">เปิดกล้องมือถืออัตโนมัติ</p>
                        </div>
                        <img id="image-preview" class="hidden w-full h-40 object-cover rounded-xl border border-slate-700">
                    </div>
                </div>
            </div>
        `;
        submitBtn.innerText = 'ยืนยันรับคืนกุญแจ';
        submitBtn.className = 'w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-medium bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 transition active:scale-95';
        submitBtn.onclick = executeReturn;
    }

    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            capturedImageData = e.target.result;
            const preview = document.getElementById('image-preview');
            const placeholder = document.getElementById('upload-placeholder');
            preview.src = capturedImageData;
            preview.classList.remove('hidden');
            placeholder.classList.add('hidden');
        };
        reader.readAsDataURL(file);
    }
}

function closeModal() {
    document.getElementById('action-modal').classList.add('hidden');
}

function executeBorrow() {
    const nameInput = document.getElementById('borrower-name');
    const deptInput = document.getElementById('borrower-dept');
    
    const name = nameInput ? nameInput.value.trim() : '';
    const dept = deptInput ? deptInput.value.trim() : '';

    if (!name || !dept) {
        alert('กรุณากรอกชื่อ-นามสกุล และ แผนก/ชั้นเรียน ให้ครบถ้วน');
        return;
    }

    const timeStr = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    roomData[activeRoom] = { status: 'borrowed', borrower: name, department: dept, time: timeStr };
    
    addLogRecord(activeRoom, name, dept, 'ยืมกุญแจ', null);
    playAudio('snd-success');
    closeModal();
    renderGrid();
}

function executeReturn() {
    if (!capturedImageData) {
        alert('กรุณาถ่ายรูปหรือแนบรูปถ่ายกุญแจเป็นหลักฐานการคืนก่อนครับ');
        return;
    }

    const previousBorrower = roomData[activeRoom].borrower;
    const previousDept = roomData[activeRoom].department;

    roomData[activeRoom] = { status: 'available', borrower: '', department: '', time: '' };
    
    addLogRecord(activeRoom, previousBorrower, previousDept, 'คืนกุญแจ', capturedImageData);
    playAudio('snd-return');
    closeModal();
    renderGrid();
}

function addLogRecord(room, name, dept, action, image) {
    const timestamp = new Date().toLocaleString('th-TH');
    logsData.unshift({ timestamp, room, name, dept, action, image });
    if (logsData.length > 30) logsData.pop();
}

function viewImage(imgSrc) {
    const modal = document.getElementById('image-modal');
    const imgTarget = document.getElementById('preview-img-target');
    imgTarget.src = imgSrc;
    modal.classList.remove('hidden');
}

function renderLogs() {
    const tbody = document.getElementById('log-history');
    if (logsData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500 text-xs">ยังไม่มีประวัติการทำรายการ</td></tr>`;
        return;
    }

    tbody.innerHTML = logsData.map(log => `
        <tr class="hover:bg-slate-800/30 transition">
            <td class="p-2.5 sm:p-3 text-[11px] sm:text-xs font-mono text-slate-400 whitespace-nowrap">${log.timestamp}</td>
            <td class="p-2.5 sm:p-3 font-semibold text-white whitespace-nowrap">ห้อง ${log.room}</td>
            <td class="p-2.5 sm:p-3 text-slate-300">${log.name}</td>
            <td class="p-2.5 sm:p-3 text-cyan-400 text-xs">${log.dept || '-'}</td>
            <td class="p-2.5 sm:p-3 text-center">
                <span class="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-medium inline-block whitespace-nowrap ${
                    log.action === 'ยืมกุญแจ' 
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                }">
                    ${log.action}
                </span>
            </td>
            <td class="p-2.5 sm:p-3 text-center">
                ${log.image ? `
                    <button onclick="viewImage('${log.image}')" class="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg text-xs inline-flex items-center gap-1 active:scale-95">
                        <i data-lucide="image" class="w-3.5 h-3.5"></i> <span class="hidden sm:inline">ดูรูปถ่าย</span>
                    </button>
                ` : '<span class="text-slate-600 text-xs">-</span>'}
            </td>
        </tr>
    `).join('');
    if (window.lucide) lucide.createIcons();
}

function saveState() {
    localStorage.setItem('vault_room_db', JSON.stringify(roomData));
    localStorage.setItem('vault_logs_db', JSON.stringify(logsData));
}

renderGrid();