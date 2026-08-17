/**
 * 共通DOM & フォーマットユーティリティ (GEMINI.md セキュリティ標準準拠)
 */

/**
 * HTML特殊文字をエスケープしてXSSを防止
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[m]));
}

/**
 * 安全なURLを検証して返却 (javascript: スキーム等を遮断)
 * @param {string} url
 * @returns {string}
 */
export function safeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  return '#';
}

/**
 * カラーコードから安全なCSS修飾クラス名を取得 (インライン style を排除)
 * @param {string} colorHex
 * @returns {string}
 */
export function getColorModifierClass(colorHex) {
  switch (colorHex) {
    case '#52796f':
      return 'theme-forest';
    case '#14b8a6':
      return 'theme-teal';
    case '#f43f5e':
      return 'theme-rose';
    case '#f59e0b':
      return 'theme-amber';
    case '#a855f7':
      return 'theme-purple';
    case '#6366f1':
    default:
      return 'theme-indigo';
  }
}

/**
 * 日付オブジェクトまたは文字列を YYYY/MM/DD HH:mm 形式にフォーマット
 * @param {string|Date} dateVal
 * @returns {string}
 */
export function formatDateTime(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const date = d.getDate();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}/${month}/${date} ${hours}:${minutes}`;
}

/**
 * 日付オブジェクトまたは文字列から月日オブジェクト { month: 'X月', day: 'Y' } を取得
 * @param {string|Date} dateVal
 * @returns {{ month: string, day: string }}
 */
export function parseDateBadge(dateVal) {
  if (!dateVal) return { month: '', day: '' };
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return { month: '', day: String(dateVal) };
  return {
    month: `${d.getMonth() + 1}月`,
    day: String(d.getDate()),
  };
}
