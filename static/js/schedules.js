import { apiRequest } from './api.js';
import { escapeHtml, parseDateBadge } from './utils.js';

let allSchedules = [];

export async function loadSchedules() {
  try {
    const schedules = await apiRequest('/schedules');
    allSchedules = schedules;
    renderSchedules();
  } catch (err) {
    console.error('学校予定の取得に失敗しました:', err);
  }
}

export function renderSchedules() {
  const container = document.getElementById('schedules-list-container');
  if (!container) return;

  if (allSchedules.length === 0) {
    container.innerHTML = `
      <div class="schedules-empty">
        <div class="schedules-empty__icon">🗓️</div>
        <div class="schedules-empty__text">登録されている学校行事・予定はありません</div>
      </div>
    `;
    return;
  }

  container.innerHTML = allSchedules.map(s => {
    const { month, day } = parseDateBadge(s.event_date);
    const typeBadge = getScheduleTypeBadge(s.event_type);

    return `
      <div class="schedule-card" data-schedule-id="${s.id}">
        <div class="schedule-left">
          <div class="schedule-date-badge">
            <span class="schedule-date-month">${month}</span>
            <span class="schedule-date-day">${day}</span>
          </div>
          <div class="schedule-details">
            <div class="schedule-title-row">
              <span class="schedule-title">${escapeHtml(s.title)}</span>
              ${typeBadge}
            </div>
            ${s.notes ? `<div class="schedule-notes">${escapeHtml(s.notes)}</div>` : ''}
          </div>
        </div>
        <div>
          <button class="btn btn-danger btn-sm schedule-delete-btn" title="削除">🗑️ 削除</button>
        </div>
      </div>
    `;
  }).join('');

  attachScheduleEvents();
}

function attachScheduleEvents() {
  const items = document.querySelectorAll('.schedule-card');
  items.forEach(item => {
    const scheduleId = item.dataset.scheduleId;
    const schedule = allSchedules.find(s => s.id === scheduleId);
    if (!schedule) return;

    const deleteBtn = item.querySelector('.schedule-delete-btn');
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`予定「${schedule.title}」を削除しますか？`)) return;
      try {
        await apiRequest(`/schedules/${scheduleId}`, { method: 'DELETE' });
        window.showToast('予定を削除しました', 'success');
        loadSchedules();
      } catch (err) {
        window.showToast(err.message, 'error');
      }
    });
  });
}

export function openScheduleModal() {
  const modal = document.getElementById('schedule-modal');
  const form = document.getElementById('schedule-form');
  form.reset();

  // デフォルト日付を今日にセット
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('schedule-date').value = today;

  modal.classList.add('is-active');
}

export function initSchedulesControls() {
  const form = document.getElementById('schedule-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('schedule-title').value.trim();
    const event_date = document.getElementById('schedule-date').value;
    const event_type = document.getElementById('schedule-type').value;
    const notes = document.getElementById('schedule-notes').value.trim() || null;

    if (!title || !event_date) return;

    try {
      await apiRequest('/schedules', {
        method: 'POST',
        body: JSON.stringify({ title, event_date, event_type, notes }),
      });
      window.showToast('学校予定を登録しました', 'success');
      document.getElementById('schedule-modal').classList.remove('is-active');
      loadSchedules();
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  });
}

function getScheduleTypeBadge(type) {
  switch (type) {
    case 'exam':
      return '<span class="schedule-type-badge badge-exam">定期試験</span>';
    case 'holiday':
      return '<span class="schedule-type-badge badge-holiday">休講・休日</span>';
    case 'substitute':
      return '<span class="schedule-type-badge badge-substitute">授業振替</span>';
    case 'event':
      return '<span class="schedule-type-badge badge-event">学校行事・イベント</span>';
    default:
      return '<span class="schedule-type-badge badge-exam">予定</span>';
  }
}
