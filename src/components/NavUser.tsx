import { useEffect, useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { session, SESSION_EVENT, type SessionUser } from '../lib/session';

export default function NavUser() {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const sync = () => setUser(session.user);
    sync();
    window.addEventListener(SESSION_EVENT, sync);
    return () => window.removeEventListener(SESSION_EVENT, sync);
  }, []);

  if (!user) return <a href="/login" class="btn btn-small">Entrar</a>;

  return (
    <nav class="nav-user">
      <a href="/rooms">Mis proyectos</a>
      <a href="/perfil">Perfil</a>
      {user.picture && <img src={user.picture} alt="" class="avatar" referrerpolicy="no-referrer" />}
      <button
        class="btn btn-small btn-ghost"
        onClick={() => {
          session.logout();
          navigate('/');
        }}
      >
        Salir
      </button>
    </nav>
  );
}
