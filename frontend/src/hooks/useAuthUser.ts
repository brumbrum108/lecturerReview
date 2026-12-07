import { useEffect, useState } from 'react';
import { authStore } from '../services/authStore';
import { SessionUser } from '../types';

export function useAuthUser() {
  const [user, setUser] = useState<SessionUser | null>(() => authStore.getUser());

  useEffect(() => authStore.subscribe(() => setUser(authStore.getUser())), []);

  return user;
}
