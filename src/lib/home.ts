import { navigate } from 'astro:transitions/client';
import { api } from './api';

/** A dónde va un usuario con sesión: siempre a sus proyectos (si no tiene, ahí puede crear el primero). El perfil es opcional. */
export async function homePath(): Promise<string> {
  try {
    const [mine, joined] = await Promise.all([api.listMyRooms(), api.listJoinedRooms()]);
    return mine.length + joined.length > 0 ? '/rooms' : '/rooms/nueva';
  } catch {
    return '/rooms';
  }
}

export async function goHome() {
  navigate(await homePath(), { history: 'replace' });
}
