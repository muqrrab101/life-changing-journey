// --- LCJ: Life Changing Journey - Script.js ---

const STORAGE_KEY_PREFIX = 'lcj_week_';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const COMPLETION_STATES = { '0': 'Pending (0%)', '25': 'In Progress (25%)', '50': 'Halfway (50%)', '100': 'Completed (100%)' };

let weeklyTasks = {}; 
let currentWeekStart = getStartOfWeek(new Date());
let draggedTaskElement = null;
let draggedTaskDay = null;

// --- Utility Functions ---
function generateId() { return Date.now().toString(36) + Math.random().toString(36).substring(2, 9); }

function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(d.setDate(diff));
    startOfWeek.setHours(0, 0, 0, 0);
    return startOfWeek;
}

function formatDateRange(startDate) {
    const start = new Date(startDate);
    const endDate = new Date(start);
    endDate.setDate(start.getDate() + 6);
    return `${start.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})} - ${endDate.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}, ${start.getFullYear()}`;
}

function getCurrentWeekKey() { return `${STORAGE_KEY_PREFIX}${currentWeekStart.toISOString().slice(0, 10)}`; }

// --- Data Management ---
function loadTasks() {
    const key = getCurrentWeekKey();
    const storedData = localStorage.getItem(key);
    weeklyTasks = storedData ? JSON.parse(storedData) : DAYS.reduce((acc, day) => ({ ...acc, [day]: [] }), {});
    updateWeekIndicator();
    renderWeeklyDashboard(); 
}

function saveTasks() { localStorage.setItem(getCurrentWeekKey(), JSON.stringify(weeklyTasks)); }

function changeWeek(days) {
    saveTasks(); 
    currentWeekStart.setDate(currentWeekStart.getDate() + days);
    currentWeekStart = getStartOfWeek(currentWeekStart);
    loadTasks();
}

// --- UI Rendering ---
function renderWeeklyDashboard() {
    const daysContainer = document.getElementById('days-container');
    daysContainer.innerHTML = ''; 

    DAYS.forEach(day => {
        const tasksForDay = weeklyTasks[day] || [];
        const dayElement = document.createElement('div');
        dayElement.className = 'day-column p-4 bg-gray-800/50 rounded-xl border border-gray-700 flex flex-col h-full';
        dayElement.innerHTML = `
            <div class="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                <h3 class="text-[10px] font-bold text-accent uppercase tracking-wider">${day}</h3>
                <button data-day="${day}" data-action="clear-day" class="text-[9px] bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white px-2 py-1 rounded transition font-bold">CLEAR</button>
            </div>
            <div id="tasks-${day.toLowerCase()}" data-day="${day}" class="tasks-list space-y-3 flex-grow min-h-[100px]">
                ${tasksForDay.map(task => createTaskCard(task)).join('')}
            </div>
        `;
        daysContainer.appendChild(dayElement);
    });

    attachTaskEventListeners();
    attachDragAndDropListeners();
    updateWeeklyProgress();
    generateWeeklyReport();
}

function createTaskCard(task) {
    const isDone = task.progress === '100';
    return `
        <div id="task-${task.id}" data-id="${task.id}" data-day="${task.day}" data-progress="${task.progress}" 
             class="task-card p-3 rounded-lg shadow-lg border-l-4 ${isDone ? 'border-success opacity-70' : 'border-accent'} bg-gray-800 hover:bg-gray-700 cursor-grab"
             draggable="true">
            <div class="flex justify-between items-center mb-1">
                <span class="text-[10px] font-bold text-gray-400 uppercase">${task.timeSlot}</span>
                <button data-id="${task.id}" data-action="delete" class="text-red-400 font-bold hover:text-red-500">×</button>
            </div>
            <p data-id="${task.id}" data-action="edit-description" class="text-sm font-semibold mb-2 ${isDone ? 'line-through text-gray-500' : ''}">${task.description}</p>
            <select data-id="${task.id}" data-action="update-progress" class="w-full p-1 text-[10px] rounded bg-gray-700 border-none outline-none text-white">
                ${Object.entries(COMPLETION_STATES).map(([val, text]) => `<option value="${val}" ${task.progress === val ? 'selected' : ''}>${text}</option>`).join('')}
            </select>
        </div>
    `;
}

function attachTaskEventListeners() {
    document.querySelectorAll('[data-action]').forEach(element => {
        const action = element.dataset.action;
        if (action === 'update-progress') element.addEventListener('change', handleTaskAction);
        else if (action === 'edit-description') element.addEventListener('dblclick', handleTaskAction);
        else element.addEventListener('click', handleTaskAction);
    });
}

function handleTaskAction(event) {
    const target = event.currentTarget;
    const action = target.dataset.action;
    
    if (action === 'clear-day') {
        const dayToClear = target.dataset.day;
        if (confirm(`Delete ALL tasks for ${dayToClear}?`)) {
            weeklyTasks[dayToClear] = [];
            saveTasks();
            renderWeeklyDashboard();
        }
        return;
    }

    const taskId = target.dataset.id;
    let task = null, taskDay = '';
    for (const day of DAYS) {
        task = weeklyTasks[day].find(t => t.id === taskId);
        if (task) { taskDay = day; break; }
    }
    if (!task) return; 

    if (action === 'update-progress') {
        task.progress = target.value;
    } else if (action === 'delete') {
        if (confirm('Delete this task?')) {
            weeklyTasks[taskDay] = weeklyTasks[taskDay].filter(t => t.id !== taskId);
        }
    } else if (action === 'edit-description') {
        const newDesc = prompt('Edit Task:', task.description);
        if (newDesc) task.description = newDesc.trim();
    }
    saveTasks();
    renderWeeklyDashboard();
}

function attachDragAndDropListeners() {
    document.querySelectorAll('.task-card').forEach(card => {
        card.addEventListener('dragstart', (e) => {
            draggedTaskElement = card;
            draggedTaskDay = card.dataset.day;
            e.dataTransfer.setData('text/plain', card.dataset.id);
            setTimeout(() => card.classList.add('dragging'), 0);
        });
        card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });
    document.querySelectorAll('.tasks-list').forEach(list => {
        list.addEventListener('dragover', (e) => {
            e.preventDefault();
            list.classList.add('drag-over');
        });
        list.addEventListener('dragleave', () => list.classList.remove('drag-over'));
        list.addEventListener('drop', (e) => {
            e.preventDefault();
            list.classList.remove('drag-over');
            const id = e.dataTransfer.getData('text/plain');
            const targetDay = list.dataset.day;

            let taskToMove = null;
            for (const d of DAYS) {
                const idx = weeklyTasks[d].findIndex(t => t.id === id);
                if (idx !== -1) {
                    [taskToMove] = weeklyTasks[d].splice(idx, 1);
                    break;
                }
            }
            if (taskToMove) {
                taskToMove.day = targetDay;
                weeklyTasks[targetDay].push(taskToMove);
                saveTasks();
                renderWeeklyDashboard();
            }
        });
    });
}

function updateWeeklyProgress() {
    let total = 0, achieved = 0;
    DAYS.forEach(day => {
        weeklyTasks[day].forEach(t => {
            total += 100;
            achieved += parseInt(t.progress);
        });
    });
    
    const percent = total > 0 ? Math.round((achieved / total) * 100) : 0;
    const bar = document.getElementById('weekly-progress-bar');
    const text = document.getElementById('weekly-progress-text');
    
    bar.style.width = `${percent}%`;
    text.textContent = `${percent}% Complete`;
    
    if (percent < 40) bar.style.backgroundColor = 'var(--color-danger)';
    else if (percent < 75) bar.style.backgroundColor = '#f59e0b'; 
    else bar.style.backgroundColor = 'var(--color-success)';
}

function generateWeeklyReport() {
    let totalTasks = 0, completedTasks = 0, pendingTasks = 0, totalAchieved = 0;
    let rows = '';

    DAYS.forEach(day => {
        weeklyTasks[day].forEach(task => {
            totalTasks++;
            totalAchieved += parseInt(task.progress);
            if (task.progress === '100') completedTasks++; else pendingTasks++;
            rows += `
                <tr class="border-b border-gray-700 hover:bg-gray-800 transition">
                    <td class="px-4 py-3 font-bold text-accent text-sm">${day}</td>
                    <td class="px-4 py-3 text-sm">${task.description}</td>
                    <td class="px-4 py-3 text-xs text-gray-400">${task.timeSlot}</td>
                    <td class="px-4 py-3">
                        <span class="px-2 py-1 rounded text-[10px] font-bold ${task.progress === '100' ? 'bg-success/20 text-success' : 'bg-red-500/20 text-red-400'}">
                            ${COMPLETION_STATES[task.progress]}
                        </span>
                    </td>
                </tr>
            `;
        });
    });

    const weeklyScore = totalTasks > 0 ? Math.round((totalAchieved / (totalTasks * 100)) * 100) : 0;

    document.getElementById('report-content').innerHTML = `
        <div class="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <h2 class="text-3xl font-black text-white">Weekly Performance Report</h2>
            <button onclick="window.print()" class="px-4 py-2 bg-purple-600 text-white font-bold rounded-lg shadow-md hover:bg-purple-700 transition">🖨️ Print / PDF</button>
        </div>
        <p class="text-gray-400 mb-6 italic">Week: ${formatDateRange(currentWeekStart)}</p>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div class="p-6 bg-gray-800 rounded-xl border border-gray-700 stats-card text-center">
                <p class="text-xs font-bold uppercase text-gray-400 mb-1">Total Tasks</p>
                <p class="text-3xl font-black">${totalTasks}</p>
            </div>
            <div class="p-6 bg-success/10 rounded-xl border border-success/30 stats-card text-center">
                <p class="text-xs font-bold uppercase text-success/70 mb-1">Completed</p>
                <p class="text-3xl font-black text-success">${completedTasks}</p>
            </div>
            <div class="p-6 bg-red-500/10 rounded-xl border border-red-500/30 stats-card text-center">
                <p class="text-xs font-bold uppercase text-red-400 mb-1">Pending</p>
                <p class="text-3xl font-black text-red-400">${pendingTasks}</p>
            </div>
            <div class="p-6 bg-accent/10 rounded-xl border border-accent/30 stats-card text-center">
                <p class="text-xs font-bold uppercase text-accent/70 mb-1">Weekly Score</p>
                <p class="text-3xl font-black text-accent">${weeklyScore}%</p>
            </div>
        </div>

        <div class="overflow-x-auto rounded-xl border border-gray-700">
            <table class="min-w-full text-left">
                <thead class="bg-gray-700/50">
                    <tr><th class="px-4 py-3 text-[10px] font-black uppercase text-gray-300">Day</th><th class="px-4 py-3 text-[10px] font-black uppercase text-gray-300">Task</th><th class="px-4 py-3 text-[10px] font-black uppercase text-gray-300">Time</th><th class="px-4 py-3 text-[10px] font-black uppercase text-gray-300">Status</th></tr>
                </thead>
                <tbody>${totalTasks > 0 ? rows : '<tr><td colspan="4" class="p-8 text-center italic text-gray-500">No tasks logged.</td></tr>'}</tbody>
            </table>
        </div>
    `;
}

function updateWeekIndicator() { document.getElementById('week-indicator').textContent = `Current Week: ${formatDateRange(currentWeekStart)}`; }

function forwardTasks(onlyIncomplete) {
    if (!confirm('Forward tasks to next week?')) return;
    const currentTasks = JSON.parse(JSON.stringify(weeklyTasks));
    changeWeek(7);
    DAYS.forEach(day => {
        const filtered = currentTasks[day].filter(t => !onlyIncomplete || t.progress !== '100');
        weeklyTasks[day] = [...weeklyTasks[day], ...filtered.map(t => ({...t, id: generateId(), progress: '0'}))];
    });
    saveTasks(); renderWeeklyDashboard();
}

document.getElementById('add-task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const day = document.getElementById('task-day').value;
    const desc = document.getElementById('task-description').value.trim();
    const time = document.getElementById('task-time-slot').value.trim();
    if (desc && time) {
        weeklyTasks[day].push({ id: generateId(), day, description: desc, timeSlot: time, progress: '0' });
        saveTasks(); renderWeeklyDashboard();
        e.target.reset();
    }
});

document.getElementById('prev-week-btn').onclick = () => changeWeek(-7);
document.getElementById('next-week-btn').onclick = () => changeWeek(7);
document.getElementById('forward-all-btn').onclick = () => forwardTasks(false);
document.getElementById('forward-incomplete-btn').onclick = () => forwardTasks(true);
document.getElementById('theme-toggle').onclick = () => document.body.classList.toggle('light-mode');

document.getElementById('task-day').innerHTML = DAYS.map(d => `<option value="${d}">${d}</option>`).join('');

loadTasks();