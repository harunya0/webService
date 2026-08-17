// API クライアントモジュール (HttpOnly Cookie 認証対応)

const USERNAME_KEY = 'school_service_username';
const API_BASE = '/studytask';

export function setCurrentUsername(username) {
  if (username) {
    localStorage.setItem(USERNAME_KEY, username);
  } else {
    localStorage.removeItem(USERNAME_KEY);
  }
}

export function getCurrentUsername() {
  return localStorage.getItem(USERNAME_KEY) || 'ゲスト';
}

export function clearClientAuth() {
  localStorage.removeItem(USERNAME_KEY);
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'same-origin', // HttpOnly Cookie を同一オリジンで送受信
  });

  if (response.status === 401) {
    clearClientAuth();
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    throw new Error('セッションの有効期限が切れました。再度ログインしてください。');
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');
  let data = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMsg = (data && data.error) ? data.error : `リクエストエラー: ${response.status}`;
    throw new Error(errorMsg);
  }

  return data;
}
