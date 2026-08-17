import { apiRequest, setCurrentUsername, getCurrentUsername, clearClientAuth } from './api.js';

let isUserLoggedIn = false;

export function initAuth({ onLoginSuccess, onLogout }) {
  const authModal = document.getElementById('auth-modal');
  const authForm = document.getElementById('auth-form');
  const authTitle = document.getElementById('auth-modal-title');
  const authSubmitBtn = document.getElementById('auth-submit-btn');
  const authToggleText = document.getElementById('auth-toggle-mode');
  const userDisplay = document.getElementById('header-user-display');
  const userNameEl = document.getElementById('user-name-label');
  const logoutBtn = document.getElementById('logout-btn');

  let isRegisterMode = false;

  function setLoggedInUI(username) {
    isUserLoggedIn = true;
    setCurrentUsername(username);
    authModal.classList.remove('is-active');
    userDisplay.classList.remove('is-hidden');
    userNameEl.textContent = username;
  }

  function setLoggedOutUI() {
    isUserLoggedIn = false;
    clearClientAuth();
    userDisplay.classList.add('is-hidden');
    openAuthModal(false);
  }

  function openAuthModal(register = false) {
    isRegisterMode = register;
    authModal.classList.add('is-active');
    if (isRegisterMode) {
      authTitle.textContent = '新規アカウント作成';
      authSubmitBtn.textContent = 'アカウント作成';
      authToggleText.innerHTML = 'すでにアカウントをお持ちですか？ <a href="#" id="switch-to-login">ログイン</a>';
    } else {
      authTitle.textContent = 'ログイン';
      authSubmitBtn.textContent = 'ログイン';
      authToggleText.innerHTML = 'アカウントをお持ちでないですか？ <a href="#" id="switch-to-register">新規登録</a>';
    }
  }

  authToggleText.addEventListener('click', (e) => {
    e.preventDefault();
    if (e.target.id === 'switch-to-register') {
      openAuthModal(true);
    } else if (e.target.id === 'switch-to-login') {
      openAuthModal(false);
    }
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('auth-username').value.trim();
    const password = document.getElementById('auth-password').value;

    if (!username || !password) return;

    try {
      if (isRegisterMode) {
        await apiRequest('/register', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        window.showToast('アカウントを作成しました。ログイン中...', 'success');
      }

      const res = await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      setLoggedInUI(res.username);
      window.showToast(`ようこそ、${res.username} さん`, 'success');
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  });

  logoutBtn.addEventListener('click', async () => {
    try {
      await apiRequest('/logout', { method: 'POST' });
    } catch (err) {
      console.warn('ログアウトAPI呼び出し:', err);
    }
    setLoggedOutUI();
    window.showToast('ログアウトしました', 'info');
    if (onLogout) onLogout();
  });

  window.addEventListener('auth:unauthorized', () => {
    setLoggedOutUI();
  });

  // 初回起動時のセッション有効性確認
  async function checkInitialSession() {
    try {
      const user = await apiRequest('/me');
      setLoggedInUI(user.username);
      if (onLoginSuccess) onLoginSuccess();
    } catch {
      setLoggedOutUI();
    }
  }

  checkInitialSession();
}
