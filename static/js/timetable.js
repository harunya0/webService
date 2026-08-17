import { apiRequest } from './api.js';
import { escapeHtml, getColorModifierClass, formatDateTime } from './utils.js';

let currentCourses = [];
let currentTasks = [];

const PERIOD_TIMES = [
  { period: 1, label: '1限', time: '08:50 - 10:20' },
  { period: 2, label: '2限', time: '10:30 - 12:00' },
  { period: 3, label: '3限', time: '13:00 - 14:30' },
  { period: 4, label: '4限', time: '14:40 - 16:10' },
  { period: 5, label: '5限', time: '16:20 - 17:50' },
];

const DAYS = [
  { day: 1, name: '月曜日', short: '月' },
  { day: 2, name: '火曜日', short: '火' },
  { day: 3, name: '水曜日', short: '水' },
  { day: 4, name: '木曜日', short: '木' },
  { day: 5, name: '金曜日', short: '金' },
];

export async function loadTimetableData() {
  try {
    const [courses, tasks] = await Promise.all([
      apiRequest('/courses'),
      apiRequest('/tasks'),
    ]);
    currentCourses = courses;
    currentTasks = tasks;
    renderTimetable();
    populateCourseSelects();
  } catch (err) {
    console.error('時間割データの読み込みに失敗しました:', err);
  }
}

export function renderTimetable() {
  const container = document.getElementById('timetable-grid-container');
  if (!container) return;

  // 現在の曜日（JavaScript: 日=0, 月=1, 火=2, 水=3, 木=4, 金=5, 土=6）
  const todayDay = new Date().getDay();

  let html = `
    <div class="timetable-scroll-area">
      <div class="timetable-grid">
        <div class="timetable-header">時限</div>
        ${DAYS.map(d => {
          const isToday = d.day === todayDay;
          return `
            <div class="timetable-header ${isToday ? 'is-today' : ''}">
              <span>${d.name}</span>
              ${isToday ? '<span class="timetable-header-badge">今日</span>' : ''}
            </div>
          `;
        }).join('')}
  `;

  for (const pt of PERIOD_TIMES) {
    html += `
      <div class="period-cell">
        <span class="period-num">${pt.label}</span>
        <span class="period-time">${pt.time}</span>
      </div>
    `;

    for (const d of DAYS) {
      const course = currentCourses.find(c => c.day_of_week === d.day && c.period === pt.period);
      const isTodayCol = d.day === todayDay;

      if (course) {
        // この授業に紐づく未完了タスク数をカウント
        const pendingTasks = currentTasks.filter(t => t.course_id === course.id && !t.completed);
        const taskBadge = pendingTasks.length > 0
          ? `<span class="course-tasks-badge">📝 未完了 ${pendingTasks.length}件</span>`
          : '';
        const themeClass = getColorModifierClass(course.color);

        html += `
          <div class="course-cell ${isTodayCol ? 'is-today-col' : ''}" data-course-id="${course.id}" data-day="${d.day}" data-period="${pt.period}">
            <div class="course-card ${themeClass}">
              <div>
                <div class="course-title">${escapeHtml(course.name)}</div>
                <div class="course-meta">
                  ${course.room ? `<div class="course-room"><span class="course-meta-icon">📍</span> ${escapeHtml(course.room)}</div>` : ''}
                  ${course.instructor ? `<div class="course-instructor"><span class="course-meta-icon">👤</span> ${escapeHtml(course.instructor)}</div>` : ''}
                </div>
              </div>
              ${taskBadge}
            </div>
          </div>
        `;
      } else {
        html += `
          <div class="course-cell is-empty ${isTodayCol ? 'is-today-col' : ''}" data-day="${d.day}" data-period="${pt.period}">
            <span class="empty-slot-btn">＋ 科目を登録</span>
          </div>
        `;
      }
    }
  }

  html += '</div></div>';
  container.innerHTML = html;

  attachTimetableEvents();
}

function attachTimetableEvents() {
  const cells = document.querySelectorAll('.course-cell');
  cells.forEach(cell => {
    cell.addEventListener('click', () => {
      const courseId = cell.dataset.courseId;
      const day = parseInt(cell.dataset.day, 10);
      const period = parseInt(cell.dataset.period, 10);

      if (courseId) {
        const course = currentCourses.find(c => c.id === courseId);
        if (course) openCourseDetailModal(course);
      } else {
        openCourseModal({ day_of_week: day, period: period });
      }
    });
  });
}

export function populateCourseSelects() {
  const taskCourseSelect = document.getElementById('task-course-select');
  const taskFilterSelect = document.getElementById('task-filter-course');

  if (taskCourseSelect) {
    let options = '<option value="">指定なし (単体タスク)</option>';
    currentCourses.forEach(c => {
      options += `<option value="${c.id}">${escapeHtml(c.name)} (${getDayName(c.day_of_week)} ${c.period}限)</option>`;
    });
    taskCourseSelect.innerHTML = options;
  }

  if (taskFilterSelect) {
    let options = '<option value="">すべての科目</option>';
    currentCourses.forEach(c => {
      options += `<option value="${c.id}">${escapeHtml(c.name)}</option>`;
    });
    taskFilterSelect.innerHTML = options;
  }
}

// 科目登録・編集モーダル制御
export function openCourseModal(course = null) {
  const modal = document.getElementById('course-modal');
  const form = document.getElementById('course-form');
  const title = document.getElementById('course-modal-title');
  const idInput = document.getElementById('course-id');
  const nameInput = document.getElementById('course-name');
  const dayInput = document.getElementById('course-day');
  const periodInput = document.getElementById('course-period');
  const roomInput = document.getElementById('course-room');
  const instructorInput = document.getElementById('course-instructor');
  const colorInput = document.getElementById('course-color');

  form.reset();

  if (course && course.id) {
    title.textContent = '科目情報の編集';
    idInput.value = course.id;
    nameInput.value = course.name;
    dayInput.value = course.day_of_week;
    periodInput.value = course.period;
    roomInput.value = course.room || '';
    instructorInput.value = course.instructor || '';
    colorInput.value = course.color || '#6366f1';
  } else {
    title.textContent = '科目の新規登録';
    idInput.value = '';
    if (course) {
      if (course.day_of_week) dayInput.value = course.day_of_week;
      if (course.period) periodInput.value = course.period;
    }
  }

  modal.classList.add('is-active');
}

// 授業詳細 & 関連課題モーダル
function openCourseDetailModal(course) {
  const modal = document.getElementById('course-detail-modal');
  const titleEl = document.getElementById('cd-title');
  const infoEl = document.getElementById('cd-info');
  const tasksListEl = document.getElementById('cd-tasks-list');
  const editBtn = document.getElementById('cd-edit-btn');
  const deleteBtn = document.getElementById('cd-delete-btn');
  const addTaskBtn = document.getElementById('cd-add-task-btn');

  titleEl.textContent = course.name;
  const themeClass = getColorModifierClass(course.color);
  titleEl.className = `modal-title ${themeClass}`;

  infoEl.innerHTML = `
    <div><strong>開講時限:</strong> ${getDayName(course.day_of_week)} ${course.period}限 (08:50〜)</div>
    ${course.room ? `<div><strong>教室・講義室:</strong> ${escapeHtml(course.room)}</div>` : ''}
    ${course.instructor ? `<div><strong>担当教員:</strong> ${escapeHtml(course.instructor)}</div>` : ''}
  `;

  // 関連課題の表示
  const relatedTasks = currentTasks.filter(t => t.course_id === course.id);
  if (relatedTasks.length === 0) {
    tasksListEl.innerHTML = '<div class="tasks-empty tasks-empty--compact"><div class="tasks-empty__text">この授業に紐づく課題はありません</div></div>';
  } else {
    tasksListEl.innerHTML = relatedTasks.map(t => `
      <div class="task-item ${t.completed ? 'is-completed' : ''} task-item--mb">
        <div class="task-left">
          <label class="task-checkbox-wrap">
            <input type="checkbox" data-task-id="${t.id}" ${t.completed ? 'checked' : ''} class="task-toggle-cd">
            <span class="task-checkbox-mark"></span>
          </label>
          <div class="task-content">
            <div class="task-title">${escapeHtml(t.title)}</div>
            ${t.due_date ? `<div class="task-due font-mono">📅 締切: ${formatDateTime(t.due_date)}</div>` : ''}
          </div>
        </div>
      </div>
    `).join('');

    // チェックボックストグル
    tasksListEl.querySelectorAll('.task-toggle-cd').forEach(cb => {
      cb.addEventListener('change', async (e) => {
        const taskId = e.target.dataset.taskId;
        const completed = e.target.checked;
        try {
          await apiRequest(`/tasks/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ completed }),
          });
          loadTimetableData();
        } catch (err) {
          window.showToast(err.message, 'error');
        }
      });
    });
  }

  editBtn.onclick = () => {
    modal.classList.remove('is-active');
    openCourseModal(course);
  };

  deleteBtn.onclick = async () => {
    if (!confirm(`科目「${course.name}」を削除しますか？\n（紐づく課題の科目は「指定なし」になります）`)) return;
    try {
      await apiRequest(`/courses/${course.id}`, { method: 'DELETE' });
      modal.classList.remove('is-active');
      window.showToast('科目を削除しました', 'success');
      loadTimetableData();
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  };

  addTaskBtn.onclick = () => {
    modal.classList.remove('is-active');
    window.openTaskModalWithCourse(course.id);
  };

  modal.classList.add('is-active');
}

export function initTimetableForm() {
  const form = document.getElementById('course-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('course-id').value;
    const name = document.getElementById('course-name').value.trim();
    const day_of_week = parseInt(document.getElementById('course-day').value, 10);
    const period = parseInt(document.getElementById('course-period').value, 10);
    const room = document.getElementById('course-room').value.trim() || null;
    const instructor = document.getElementById('course-instructor').value.trim() || null;
    const color = document.getElementById('course-color').value || '#6366f1';

    if (!name) return;

    try {
      if (id) {
        await apiRequest(`/courses/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ name, day_of_week, period, room, instructor, color }),
        });
        window.showToast('科目を更新しました', 'success');
      } else {
        await apiRequest('/courses', {
          method: 'POST',
          body: JSON.stringify({ name, day_of_week, period, room, instructor, color }),
        });
        window.showToast('科目を登録しました', 'success');
      }

      document.getElementById('course-modal').classList.remove('is-active');
      loadTimetableData();
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  });
}

function getDayName(day) {
  const match = DAYS.find(d => d.day === day);
  return match ? match.name : `${day}曜`;
}
