import { initAuth } from './auth.js';
import { loadTimetableData, openCourseModal, initTimetableForm } from './timetable.js';
import { loadTasks, openTaskModal, initTasksControls } from './tasks.js';
import { loadSchedules, openScheduleModal, initSchedulesControls } from './schedules.js';

// グローバルヘルパー: トースト通知
window.showToast = function (message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const iconMap = {
    success: '✅',
    error: '❌',
    info: 'ℹ️',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${iconMap[type] || 'ℹ️'}</span><span>${message}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(12px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};

window.openTaskModalWithCourse = function (courseId) {
  openTaskModal({ course_id: courseId });
};

document.addEventListener('DOMContentLoaded', () => {
  // ナビゲーションタブ切り替え
  const navTabs = document.querySelectorAll('.nav-tab');
  const viewSections = document.querySelectorAll('.view-section');

  function switchTab(targetView) {
    navTabs.forEach(tab => {
      if (tab.dataset.target === targetView) {
        tab.classList.add('is-active');
      } else {
        tab.classList.remove('is-active');
      }
    });

    viewSections.forEach(sec => {
      if (sec.id === targetView) {
        sec.classList.add('is-active');
      } else {
        sec.classList.remove('is-active');
      }
    });

    // ビューに応じたデータ再読み込み
    if (targetView === 'view-timetable') {
      loadTimetableData();
    } else if (targetView === 'view-tasks') {
      loadTasks();
    } else if (targetView === 'view-schedules') {
      loadSchedules();
    }
  }

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.target);
    });
  });

  // モーダル閉じるボタンの共通処理
  document.querySelectorAll('.modal-close-btn, .modal-cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.modal-backdrop').forEach(modal => {
        if (modal.id === 'auth-modal') return;
        modal.classList.remove('is-active');
      });
    });
  });

  // 背景クリックでモーダルを閉じる
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        if (backdrop.id === 'auth-modal') return;
        backdrop.classList.remove('is-active');
      }
    });
  });

  // ESCキーでモーダルを閉じる (a11y)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.is-active').forEach(modal => {
        if (modal.id === 'auth-modal') return;
        modal.classList.remove('is-active');
      });
    }
  });

  // 各追加ボタンイベント
  const addCourseBtn = document.getElementById('add-course-btn');
  if (addCourseBtn) {
    addCourseBtn.addEventListener('click', () => openCourseModal());
  }

  const addTaskBtn = document.getElementById('add-task-btn');
  if (addTaskBtn) {
    addTaskBtn.addEventListener('click', () => openTaskModal());
  }

  const addScheduleBtn = document.getElementById('add-schedule-btn');
  if (addScheduleBtn) {
    addScheduleBtn.addEventListener('click', () => openScheduleModal());
  }

  // フォーム＆コントロールの初期化
  initTimetableForm();
  initTasksControls();
  initSchedulesControls();

  // 認証の初期化
  initAuth({
    onLoginSuccess: () => {
      loadTimetableData();
      loadTasks();
      loadSchedules();
    },
    onLogout: () => {
      const timetableContainer = document.getElementById('timetable-grid-container');
      const tasksContainer = document.getElementById('tasks-list-container');
      const schedulesContainer = document.getElementById('schedules-list-container');
      if (timetableContainer) timetableContainer.innerHTML = '';
      if (tasksContainer) tasksContainer.innerHTML = '';
      if (schedulesContainer) schedulesContainer.innerHTML = '';
    },
  });

  // 初期データ読み込み
  loadTimetableData();
  loadTasks();
  loadSchedules();
});
