import { apiRequest } from './api.js';
import { loadTimetableData } from './timetable.js';
import { escapeHtml, formatDateTime, getColorModifierClass } from './utils.js';

let allTasks = [];
let currentFilter = 'all'; // 'all' | 'pending' | 'completed'
let selectedCourseFilter = '';

export async function loadTasks() {
  try {
    const tasks = await apiRequest('/tasks');
    allTasks = tasks;
    renderTasks();
  } catch (err) {
    console.error('タスクの取得に失敗しました:', err);
  }
}

export function renderTasks() {
  const container = document.getElementById('tasks-list-container');
  if (!container) return;

  let filtered = allTasks;

  if (currentFilter === 'pending') {
    filtered = filtered.filter(t => !t.completed);
  } else if (currentFilter === 'completed') {
    filtered = filtered.filter(t => t.completed);
  }

  if (selectedCourseFilter) {
    filtered = filtered.filter(t => t.course_id === selectedCourseFilter);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="tasks-empty">
        <div class="tasks-empty__icon">📋</div>
        <div class="tasks-empty__text">該当する課題・タスクはありません</div>
      </div>
    `;
    return;
  }

  const now = new Date();

  container.innerHTML = filtered.map(t => {
    let isOverdue = false;
    let isDueToday = false;
    let formattedDue = '';

    if (t.due_date) {
      const d = new Date(t.due_date);
      if (!isNaN(d.getTime())) {
        if (!t.completed) {
          if (d < now) {
            isOverdue = true;
          } else {
            const diffHours = (d.getTime() - now.getTime()) / (1000 * 60 * 60);
            if (diffHours <= 24) {
              isDueToday = true;
            }
          }
        }
        formattedDue = formatDateTime(d);
      }
    }

    const typeBadge = getTypeBadge(t.task_type);

    return `
      <div class="task-item ${t.completed ? 'is-completed' : ''}" data-task-id="${t.id}">
        <div class="task-left">
          <label class="task-checkbox-wrap" title="${t.completed ? '未完了に戻す' : '完了にする'}">
            <input type="checkbox" ${t.completed ? 'checked' : ''} class="task-checkbox">
            <span class="task-checkbox-mark"></span>
          </label>
          <div class="task-content">
            <div class="task-header-row">
              ${t.course_name ? `<span class="task-course-tag ${getColorModifierClass(t.course_color)}">${escapeHtml(t.course_name)}</span>` : ''}
              ${typeBadge}
              <span class="task-title">${escapeHtml(t.title)}</span>
            </div>
            ${t.description ? `<div class="task-desc">${escapeHtml(t.description)}</div>` : ''}
          </div>
        </div>
        <div class="task-right">
          ${formattedDue ? `
            <div class="task-due ${isOverdue ? 'is-overdue' : isDueToday ? 'is-today' : ''}">
              ${isOverdue ? '🚨 期限超過: ' : isDueToday ? '⚠️ まもなく締切: ' : '📅 締切: '}
              ${formattedDue}
            </div>
          ` : ''}
          <div class="task-actions">
            <button class="btn btn-secondary btn-sm task-edit-btn" title="編集">✏️ 編集</button>
            <button class="btn btn-danger btn-sm task-delete-btn" title="削除">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  attachTaskEvents();
}

function attachTaskEvents() {
  const items = document.querySelectorAll('.task-item');
  items.forEach(item => {
    const taskId = item.dataset.taskId;
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;

    // 完了チェック
    const checkbox = item.querySelector('.task-checkbox');
    checkbox.addEventListener('change', async (e) => {
      const completed = e.target.checked;
      try {
        await apiRequest(`/tasks/${taskId}`, {
          method: 'PUT',
          body: JSON.stringify({ completed }),
        });
        task.completed = completed;
        renderTasks();
        loadTimetableData(); // 時間割の未完了バッジを更新
      } catch (err) {
        window.showToast(err.message, 'error');
      }
    });

    // 編集ボタン
    const editBtn = item.querySelector('.task-edit-btn');
    editBtn.addEventListener('click', () => {
      openTaskModal(task);
    });

    // 削除ボタン
    const deleteBtn = item.querySelector('.task-delete-btn');
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`課題「${task.title}」を削除しますか？`)) return;
      try {
        await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' });
        window.showToast('課題を削除しました', 'success');
        loadTasks();
        loadTimetableData();
      } catch (err) {
        window.showToast(err.message, 'error');
      }
    });
  });
}

export function openTaskModal(task = null) {
  const modal = document.getElementById('task-modal');
  const form = document.getElementById('task-form');
  const title = document.getElementById('task-modal-title');
  const idInput = document.getElementById('task-id');
  const titleInput = document.getElementById('task-title');
  const courseInput = document.getElementById('task-course-select');
  const typeInput = document.getElementById('task-type');
  const dueInput = document.getElementById('task-due');
  const descInput = document.getElementById('task-desc');

  form.reset();

  if (task && task.id) {
    title.textContent = '課題・タスクの編集';
    idInput.value = task.id;
    titleInput.value = task.title;
    courseInput.value = task.course_id || '';
    typeInput.value = task.task_type || 'assignment';
    descInput.value = task.description || '';
    if (task.due_date) {
      // YYYY-MM-DDTHH:mm 形式に変換
      const d = new Date(task.due_date);
      const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      dueInput.value = localIso;
    }
  } else {
    title.textContent = '新規課題・タスクの追加';
    idInput.value = '';
    if (task && task.course_id) {
      courseInput.value = task.course_id;
    }
  }

  modal.classList.add('is-active');
}

export function initTasksControls() {
  // フィルターボタン
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  // 科目選択フィルター
  const courseFilter = document.getElementById('task-filter-course');
  if (courseFilter) {
    courseFilter.addEventListener('change', (e) => {
      selectedCourseFilter = e.target.value;
      renderTasks();
    });
  }

  // タスクフォーム送信
  const form = document.getElementById('task-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('task-id').value;
      const title = document.getElementById('task-title').value.trim();
      const course_id = document.getElementById('task-course-select').value || null;
      const task_type = document.getElementById('task-type').value;
      const due_raw = document.getElementById('task-due').value;
      const description = document.getElementById('task-desc').value.trim() || null;

      if (!title) return;

      let due_date = null;
      if (due_raw) {
        // NaiveDateTime形式 (YYYY-MM-DDTHH:MM:SS)
        due_date = due_raw.length === 16 ? `${due_raw}:00` : due_raw;
      }

      try {
        if (id) {
          await apiRequest(`/tasks/${id}`, {
            method: 'PUT',
            body: JSON.stringify({
              title,
              course_id: course_id ? course_id : null,
              task_type,
              due_date,
              description,
            }),
          });
          window.showToast('課題を更新しました', 'success');
        } else {
          await apiRequest('/tasks', {
            method: 'POST',
            body: JSON.stringify({
              title,
              course_id,
              task_type,
              due_date,
              description,
            }),
          });
          window.showToast('課題を追加しました', 'success');
        }

        document.getElementById('task-modal').classList.remove('is-active');
        loadTasks();
        loadTimetableData();
      } catch (err) {
        window.showToast(err.message, 'error');
      }
    });
  }
}

function getTypeBadge(type) {
  switch (type) {
    case 'report':
      return '<span class="badge badge-report">レポート</span>';
    case 'quiz':
      return '<span class="badge badge-quiz">小テスト</span>';
    case 'prep':
      return '<span class="badge badge-prep">予習・復習</span>';
    case 'assignment':
      return '<span class="badge badge-assignment">提出課題</span>';
    default:
      return '<span class="badge badge-other">その他</span>';
  }
}
