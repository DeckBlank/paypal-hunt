import { useEffect, useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { session, type SessionUser } from '../lib/session';

/** Redirige a /login si no hay sesión. Devuelve el usuario cuando ya se verificó. */
export function useAuth(): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => {
    const u = session.user;
    if (!u || !session.token) navigate('/login');
    else setUser(u);
  }, []);
  return user;
}

/** Lee un parámetro de la URL (las rutas dinámicas se resuelven en el navegador). */
export function useQueryParam(name: string): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => setValue(new URLSearchParams(location.search).get(name)), [name]);
  return value;
}

/** Convierte "a, b ,c" en ["a","b","c"]. */
export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
