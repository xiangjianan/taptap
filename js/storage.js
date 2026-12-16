// Keep the existing WeChat keys and the browser score-history namespace.
export function readStorage(key, fallback = null) {
  try {
    const raw = typeof wx !== 'undefined'
      ? wx.getStorageSync(key)
      : window.localStorage.getItem('find100.' + key);
    if (raw == null || raw === '') return fallback;
    if (typeof raw !== 'string' || key === 'gameMode') return raw;
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    if (typeof wx !== 'undefined') {
      // Older WeChat versions of the game stored progress as an object.
      wx.setStorageSync(key, key !== 'gameProgress' && typeof value === 'object'
        ? JSON.stringify(value) : value);
    } else {
      window.localStorage.setItem('find100.' + key, typeof value === 'string' ? value : JSON.stringify(value));
    }
  } catch {
    // Storage can be disabled. Retain the current in-memory session.
  }
}
