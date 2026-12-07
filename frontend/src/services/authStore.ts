import { Role, SessionUser } from '../types';

const tokenKey = 'lecturer_review_access_token';
const userKey = 'lecturer_review_current_user';
const authChangedEvent = 'lecturer-review-auth-changed';

export type StoredAuth = {
  accessToken: string;
  user: SessionUser;
};

export const authStore = {
  getToken() {
    return localStorage.getItem(tokenKey);
  },

  getUser(): SessionUser | null {
    const raw = localStorage.getItem(userKey);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as SessionUser;
    } catch {
      localStorage.removeItem(userKey);
      return null;
    }
  },

  getRole(): Role | null {
    return this.getUser()?.role ?? null;
  },

  set(auth: StoredAuth) {
    localStorage.setItem(tokenKey, auth.accessToken);
    localStorage.setItem(userKey, JSON.stringify(auth.user));
    window.dispatchEvent(new Event(authChangedEvent));
  },

  clear() {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    window.dispatchEvent(new Event(authChangedEvent));
  },

  subscribe(callback: () => void) {
    window.addEventListener(authChangedEvent, callback);
    window.addEventListener('storage', callback);

    return () => {
      window.removeEventListener(authChangedEvent, callback);
      window.removeEventListener('storage', callback);
    };
  }
};
