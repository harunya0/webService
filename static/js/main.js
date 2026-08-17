/**
 * TaskFlow メインスクリプト
 * UI のインタラクションと状態管理
 */

import { api, authStorage } from './api.js';

// アプリケーション状態
const state = {
    tasks: [],
    currentFilter: 'all', // 'all' | 'active' | 'completed'
};

// DOM 要素
const elements = {
    toastContainer: document.getElementById('toast-container'),
    
    // 認証関連
    authSection: document.getElementById('auth-section'),
    mainSection: document.getElementById('main-section'),
    tabLogin: document.getElementById('tab-login'),
    tabRegister: document.getElementById('tab-register'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    loginUsernameInput: document.getElementById('login-username'),
    loginPasswordInput: document.getElementById('login-password'),
    regUsernameInput: document.getElementById('reg-username'),
    regPasswordInput: document.getElementById('reg-password'),
    displayUsername: document.getElementById('display-username'),
    btnLogout: document.getElementById('btn-logout'),

    // タスク関連
    createTaskForm: document.getElementById('create-task-form'),
    taskTitleInput: document.getElementById('task-title-input'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    countAll: document.getElementById('count-all'),
    countActive: document.getElementById('count-active'),
    countCompleted: document.getElementById('count-completed'),
};

// ==========================================================================
// Toast Notification Utility
// ==========================================================================
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px) scale(0.95)';
        setTimeout(() => toast.remove(), 200);
    }, 3200);
}

// ==========================================================================
// View State Management
// ==========================================================================
function checkAuthAndRenderView() {
    if (authStorage.isAuthenticated()) {
        elements.authSection.classList.add('hidden');
        elements.mainSection.classList.remove('hidden');
        elements.displayUsername.textContent = authStorage.getUsername();
        loadTasks();
    } else {
        elements.authSection.classList.remove('hidden');
        elements.mainSection.classList.add('hidden');
        state.tasks = [];
    }
}

// ==========================================================================
// Auth Handlers & Tab Switching
// ==========================================================================
function setupAuthEvents() {
    // タブ切り替え
    elements.tabLogin.addEventListener('click', () => {
        elements.tabLogin.classList.add('active');
        elements.tabRegister.classList.remove('active');
        elements.loginForm.classList.remove('hidden');
        elements.registerForm.classList.add('hidden');
    });

    elements.tabRegister.addEventListener('click', () => {
        elements.tabRegister.classList.add('active');
        elements.tabLogin.classList.remove('active');
        elements.registerForm.classList.remove('hidden');
        elements.loginForm.classList.add('hidden');
    });

    // ログイン送信
    elements.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = elements.loginUsernameInput.value.trim();
        const password = elements.loginPasswordInput.value.trim();

        if (!username || !password) return;

        const btn = elements.loginForm.querySelector('button[type="submit"]');
        btn.disabled = true;

        try {
            await api.login(username, password);
            showToast(`ようこそ、${username} さん！`, 'success');
            elements.loginForm.reset();
            checkAuthAndRenderView();
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            btn.disabled = false;
        }
    });

    // 新規登録送信
    elements.registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = elements.regUsernameInput.value.trim();
        const password = elements.regPasswordInput.value.trim();

        if (!username || !password) return;

        const btn = elements.registerForm.querySelector('button[type="submit"]');
        btn.disabled = true;

        try {
            await api.register(username, password);
            showToast('アカウントを作成しました！自動ログインします...', 'success');
            // 自動ログイン
            await api.login(username, password);
            elements.registerForm.reset();
            checkAuthAndRenderView();
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            btn.disabled = false;
        }
    });

    // ログアウト
    elements.btnLogout.addEventListener('click', () => {
        api.logout();
        showToast('ログアウトしました', 'success');
        checkAuthAndRenderView();
    });
}

// ==========================================================================
// Task Operations
// ==========================================================================
async function loadTasks() {
    try {
        const tasks = await api.getTasks();
        state.tasks = tasks;
        renderTaskList();
    } catch (error) {
        if (error.status === 401) {
            api.logout();
            checkAuthAndRenderView();
            showToast('セッションが切れました。再度ログインしてください', 'error');
        } else {
            showToast('タスクの読み込みに失敗しました', 'error');
        }
    }
}

function updateCounts() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const active = total - completed;

    elements.countAll.textContent = total;
    elements.countActive.textContent = active;
    elements.countCompleted.textContent = completed;
}

function renderTaskList() {
    updateCounts();

    const filteredTasks = state.tasks.filter(task => {
        if (state.currentFilter === 'active') return !task.completed;
        if (state.currentFilter === 'completed') return task.completed;
        return true;
    });

    elements.taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
        elements.emptyState.classList.remove('hidden');
    } else {
        elements.emptyState.classList.add('hidden');
        filteredTasks.forEach(task => {
            elements.taskList.appendChild(createTaskElement(task));
        });
    }
}

function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    // チェックボックス
    const checkbox = document.createElement('button');
    checkbox.className = 'task-checkbox';
    checkbox.setAttribute('aria-label', task.completed ? '未完了にする' : '完了にする');
    checkbox.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;

    checkbox.addEventListener('click', async () => {
        const newCompleted = !task.completed;
        try {
            const updated = await api.updateTask(task.id, { completed: newCompleted });
            task.completed = updated.completed;
            renderTaskList();
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    // タスク本文
    const body = document.createElement('div');
    body.className = 'task-body';

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    body.appendChild(title);

    // アクションボタン（削除）
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon';
    deleteBtn.setAttribute('aria-label', 'タスクを削除');
    deleteBtn.title = '削除';
    deleteBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
    `;

    deleteBtn.addEventListener('click', async () => {
        try {
            await api.deleteTask(task.id);
            state.tasks = state.tasks.filter(t => t.id !== task.id);
            renderTaskList();
            showToast('タスクを削除しました', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });

    actions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(body);
    li.appendChild(actions);

    return li;
}

function setupTaskEvents() {
    // タスク作成フォーム
    elements.createTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = elements.taskTitleInput.value.trim();
        if (!title) return;

        const addBtn = document.getElementById('btn-add-task');
        addBtn.disabled = true;

        try {
            const newTask = await api.createTask(title);
            state.tasks.unshift(newTask);
            elements.taskTitleInput.value = '';
            renderTaskList();
            showToast('タスクを追加しました', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            addBtn.disabled = false;
            elements.taskTitleInput.focus();
        }
    });

    // フィルタータブ切り替え
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.currentFilter = btn.dataset.filter;
            renderTaskList();
        });
    });
}

// ==========================================================================
// Initialization
// ==========================================================================
function init() {
    setupAuthEvents();
    setupTaskEvents();
    checkAuthAndRenderView();
}

document.addEventListener('DOMContentLoaded', init);
