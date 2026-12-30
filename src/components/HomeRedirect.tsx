import { useEffect } from 'preact/hooks';
import { session } from '../lib/session';
import { goHome } from '../lib/home';

/** En la landing: si ya hay sesión, manda a tus proyectos (o a tu perfil si no tienes ninguno). */
export default function HomeRedirect() {
  useEffect(() => {
    if (session.token) goHome();
  }, []);
  return null;
}
