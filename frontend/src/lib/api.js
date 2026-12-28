const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const TOKEN_KEY = 'campushelp_jwt';

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedCallback = fn;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function buildUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path}`;
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(buildUrl(path), { ...options, headers });

  if (res.status === 401 && path !== '/api/auth/login') {
    setToken('');
    if (onUnauthorizedCallback) onUnauthorizedCallback();
    throw new Error('Sesi berakhir, silakan login kembali.');
  }

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) errMsg = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore non-JSON error
    }
    throw new Error(errMsg);
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res;
}

export const api = {
  health: () => apiFetch('/api/health'),
  login: (nim, password) =>
    apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ nim, password }),
    }),
  me: () => apiFetch('/api/me'),
  jadwal: () => apiFetch('/api/jadwal'),
  krs: () => apiFetch('/api/krs'),
  khs: (semester) => apiFetch(semester ? `/api/khs?semester=${semester}` : '/api/khs'),
  transkrip: () => apiFetch('/api/transkrip'),
  ujian: () => apiFetch('/api/ujian'),
  briefing: () => apiFetch('/api/chat/briefing'),
  chatHistory: () => apiFetch('/api/chat/history'),
  clearChatHistory: () => apiFetch('/api/chat/history', { method: 'DELETE' }),
};

/**
 * Parser SSE via fetch + ReadableStream (karena EventSource tidak mendukung POST & Header JWT).
 */
export async function streamChat(message, { onToken, onDone, onError, signal } = {}) {
  const token = getToken();
  const res = await fetch(buildUrl('/api/chat'), {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({ message }),
  });

  if (res.status === 401) {
    setToken('');
    if (onUnauthorizedCallback) onUnauthorizedCallback();
    throw new Error('Sesi berakhir, silakan login kembali.');
  }

  if (!res.ok || !res.body) {
    throw new Error(`Gagal menghubungi AI Co-Pilot (HTTP ${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const dispatchBlock = (rawBlock) => {
    const lines = rawBlock.split('\n');
    let eventName = 'message';
    const dataLines = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (!dataLines.length) return;
    const rawData = dataLines.join('\n');
    let parsed;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      return;
    }
    if (eventName === 'token' && onToken) onToken(parsed);
    else if (eventName === 'done' && onDone) onDone(parsed);
    else if (eventName === 'error' && onError) onError(new Error(parsed.detail || 'Stream error'));
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

    let sepIdx;
    while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, sepIdx).trim();
      buffer = buffer.slice(sepIdx + 2);
      if (block) dispatchBlock(block);
    }
  }

  if (buffer.trim()) {
    dispatchBlock(buffer.trim());
  }
}

export async function sendVoiceChat(blob, filename = 'rekaman.webm') {
  const formData = new FormData();
  formData.append('audio', blob, filename);
  return apiFetch('/api/chat/voice', {
    method: 'POST',
    body: formData,
  });
}

/**
 * Unduh file .ics secara aman menggunakan JWT Header + Blob object URL.
 * Jangan memakai <a href={ics_url}> karena browser tidak menyisipkan Authorization Bearer.
 */
export async function downloadIcsFile(icsUrl) {
  const res = await apiFetch(icsUrl, { method: 'GET' });
  const blob = await res.blob();
  const safeName = icsUrl.split('/').pop() || 'jadwal_siakad.ics';
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
