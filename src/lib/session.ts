// Todo vive en sessionStorage: se borra al cerrar la pestaña.
const TOKEN = 'pmm.token';
const USER = 'pmm.user';
const PENDING_INVITE = 'pmm.pendingInvite';

export interface SessionUser {
  _id: string;
  email: string;
  name?: string;
  picture?: string;
}

export const SESSION_EVENT = 'pmm:session';
const notify = () => typeof window !== 'undefined' && window.dispatchEvent(new Event(SESSION_EVENT));

const ss = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage);

export const session = {
  get token() {
    return ss()?.getItem(TOKEN) ?? null;
  },
  get user(): SessionUser | null {
    const raw = ss()?.getItem(USER);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  },
  login(token: string, user: SessionUser) {
    ss()?.setItem(TOKEN, token);
    ss()?.setItem(USER, JSON.stringify(user));
    notify();
  },
  logout() {
    ss()?.clear();
    notify();
  },

  // Las API keys de Gemini NUNCA se guardan en el navegador: se usan en una petición y se olvidan.
  // Lo único que se guarda (en esta pestaña) es el secret de cada proyecto.

  // Si llega por un link de invitación sin sesión, recordamos a dónde volver tras el login.
  get pendingInvite() {
    return ss()?.getItem(PENDING_INVITE) ?? null;
  },
  set pendingInvite(slug: string | null) {
    if (slug) ss()?.setItem(PENDING_INVITE, slug);
    else ss()?.removeItem(PENDING_INVITE);
  },

  // Secret de un proyecto (para no pedirlo dos veces en esta pestaña).
  // Creador: la clave es el id del proyecto. Invitado: el slug de la invitación.
  roomSecret(key: string) {
    return ss()?.getItem(`pmm.secret.${key}`) ?? null;
  },
  setRoomSecret(key: string, secret: string | null) {
    if (secret) ss()?.setItem(`pmm.secret.${key}`, secret);
    else ss()?.removeItem(`pmm.secret.${key}`);
  },
};
