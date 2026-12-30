import { session, type SessionUser } from './session';
import type { Question } from './quiz';

const BASE = import.meta.env.PUBLIC_API_URL ?? '';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}, bearer = session.token): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (bearer) headers.set('Authorization', `Bearer ${bearer}`);

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 || res.status === 403) {
    if (path !== '/login-or-signup') session.logout();
  }
  if (!res.ok) throw new ApiError(res.status, data?.message ?? `Error ${res.status}`);
  return data as T;
}

const json = (body: unknown) => JSON.stringify(body);

// ── Tipos (ver README §5) ───────────────────────────────────────────────────
export interface Profile {
  profesion: string;
  experiencia: string;
  skills: string[];
  idiomas: string[];
  ciudad: string;
  contactos: string;
  capital: 'ninguno' | 'bajo' | 'medio' | 'alto';
  horasSemana: number;
  intereses: string;
  // Carta de personaje (la genera la IA desde el quiz)
  arquetipo?: string;
  superpoder?: string;
  frase?: string;
  stats?: Stats;
  respuestas?: QuizAnswer[]; // pulidas por la IA: lo que ven los demás
  respuestasOriginales?: QuizAnswer[]; // lo que escribiste tal cual: solo tú
}

export const STAT_LABELS = {
  ejecucion: 'Ejecución',
  vision: 'Visión',
  ventas: 'Ventas',
  tecnico: 'Técnico',
  finanzas: 'Finanzas',
  redes: 'Redes',
} as const;
export type Stats = Record<keyof typeof STAT_LABELS, number>;

export interface QuizAnswer {
  id?: string; // en el quiz de un proyecto
  q: string;
  a: string;
}

export interface Negocio {
  descripcion: string;
  rolesBuscados: string[];
  creadorEsExperto?: boolean;
}

export interface Evaluacion {
  score: number;
  rolSugerido: string;
  porQueSuma: string[];
  riesgos: string[];
  negocioMasAfin: string;
  negocioIndex?: number;
  rolesQueCubre: string[];
}

export interface Room {
  _id: string;
  nombre: string;
  negocios: Negocio[];
  inviteSlug: string;
  hasKey: boolean;
  // Lo que escribió el creador tal cual (solo él lo recibe). nombre/negocios son la versión pulida por la IA.
  textoOriginal?: { nombre: string; negocios: { descripcion: string; rolesBuscados: string[] }[] } | null;
  // Solo en la lista de "Mis proyectos"
  pendientes?: number; // respondieron el quiz y esperan tu evaluación
  quizPublicado?: boolean;
  equipoPct?: number;
  equipoResumen?: Team['resumen'];
  miembros?: number;
}

export interface TeamPlayer {
  userId: string;
  name: string;
  picture?: string;
  score: number | null;
  esCreador: boolean;
}

/** Un rol del equipo de un proyecto (propuesto por la IA, editado por el creador o de la plantilla). */
export interface RoomRole {
  id: string;
  emoji: string;
  nombre: string;
  cargo: string;
  descripcion: string;
  porQuePeru: string;
  prioridad: 'imprescindible' | 'recomendado';
  negocioIndex?: number | null; // null/undefined = rol de toda la empresa
}

export interface TeamRole extends RoomRole {
  cubiertoPor: TeamPlayer[]; // [titular, ...suplentes]
  creadorLoCubre: boolean;
  porque?: string; // del último reagrupe
}

export interface Team {
  fuente: 'ia' | 'plantilla';
  core: TeamRole[];
  especificos: { rol: string; negocioIndex: number; cubiertoPor: TeamPlayer[] }[];
  umbral: number;
  corePct: number;
  pct: number;
  resumen: {
    coreDone: number;
    coreTotal: number;
    imprescindiblesDone: number;
    imprescindiblesTotal: number;
    espDone: number;
    espTotal: number;
  };
  reagrupe: { fecha: string | null; resumen?: string; faltantes?: string[]; nuevas: number };
}

export type AiAuth = { apiKey: string } | { secret: string };

/** Pregunta del quiz de un proyecto. `tipo` y `roleIds` solo los ve el creador. */
export type RoomQuestion = Question & { tipo: 'habilidad' | 'logistica' | 'general'; roleIds: string[] };

export interface RoomQuiz {
  version: number;
  preguntas: RoomQuestion[];
  rolesUsados: string[];
  fecha: string;
}

export interface RoomDetail extends Room {
  quiz: RoomQuiz | null;
  quizDesactualizado: boolean; // los roles cambiaron desde que se publicó
  equipo: Team;
  owner: { _id: string; name: string; picture?: string; arquetipo?: string };
  members: Member[];
}

export interface JoinedRoom {
  roomId: string;
  nombre: string;
  inviteSlug: string;
  owner: { name: string; picture?: string };
  estado: InviteEstado; // sin puntaje: solo si el creador ya te revisó
}

export type InviteEstado = 'sin-quiz' | 'pendiente' | 'respondido' | 'evaluado';
export type MemberEstado = 'unido' | 'respondio' | 'evaluado';

export interface Member {
  user: { _id: string; name: string; picture?: string };
  estado: MemberEstado;
  arquetipo?: string;
  joinedAt?: string;
  conPerfil: boolean;
  respuestas?: QuizAnswer[]; // versión pulida por la IA
  respondidoEn?: string;
  quizVersion?: number;
  alerta?: string; // la IA detectó intentos de manipular la evaluación
  evaluacion?: Evaluacion & { conPerfil?: boolean };
}

export interface InviteInfo {
  roomId: string;
  nombre: string;
  owner: { name: string; picture?: string };
  joined: boolean;
  isOwner: boolean;
  tienePerfil: boolean;
  // Sin negocios ni roles: el invitado no sabe de qué se trata
  quiz: { version: number; preguntas: Question[] } | null;
  mio: {
    estado: InviteEstado;
    respuestas: QuizAnswer[]; // pulidas: así te ve el creador
    respuestasOriginales: QuizAnswer[]; // lo que escribiste tal cual
    respondidoEn: string | null;
    quizVersion: number | null;
    enviosRestantes: number; // con el secret
  } | null;
}

// ── Endpoints (ver README §6) ───────────────────────────────────────────────
export const api = {
  /** Intercambia el ID token de Google por el JWT de sesión del back. */
  loginWithGoogle: (googleIdToken: string) =>
    request<{ user: SessionUser; token: string }>(
      '/login-or-signup',
      { method: 'POST', body: json({ role: 'user' }) },
      googleIdToken,
    ),

  getMyProfile: () => request<Profile | null>('/profile/me'),
  saveMyProfile: (p: Profile) => request<Profile>('/profile/me', { method: 'PUT', body: json(p) }),
  /** Genera un borrador con IA. Con tu key (no se guarda) o, si eres invitado, con el secret del proyecto. */
  generateProfile: (
    respuestas: QuizAnswer[],
    auth: { apiKey: string } | { inviteSlug: string; secret: string } | { roomId: string; secret: string },
  ) => request<Profile>('/profile/generate', { method: 'POST', body: json({ respuestas, ...auth }) }),

  /** Única vez que viaja tu API key: pule los textos y se guarda cifrada con el secret. Después, solo el secret. */
  createRoom: (nombre: string, negocios: Negocio[], apiKey: string, secret: string) =>
    request<Room>('/rooms', { method: 'POST', body: json({ nombre, negocios, apiKey, secret }) }),
  /** Verifica tu secret (al entrar a tu proyecto sin él en la pestaña). */
  checkSecret: (roomId: string, secret: string) =>
    request<{ ok: true }>(`/rooms/${roomId}/secret/check`, { method: 'POST', body: json({ secret }) }),
  generateQuiz: (roomId: string, auth: AiAuth) =>
    request<{ preguntas: RoomQuestion[] }>(`/rooms/${roomId}/quiz/generate`, { method: 'POST', body: json(auth) }),
  saveQuiz: (roomId: string, preguntas: RoomQuestion[]) =>
    request<RoomQuiz>(`/rooms/${roomId}/quiz`, { method: 'PUT', body: json({ preguntas }) }),
  evaluateMember: (roomId: string, userId: string, auth: AiAuth) =>
    request<Evaluacion>(`/rooms/${roomId}/members/${userId}/evaluate`, { method: 'POST', body: json(auth) }),
  /** La IA propone los roles del equipo (no guarda). Para un proyecto nuevo: negocios + apiKey; para uno existente: roomId + key/secret. */
  suggestRoles: (input: { negocios: Negocio[] } | { roomId: string }, auth: AiAuth) =>
    request<{ roles: RoomRole[]; creadorRoles: string[] }>('/rooms/suggest-roles', {
      method: 'POST',
      body: json({ ...input, ...auth }),
    }),
  saveRoles: (roomId: string, roles: RoomRole[], creadorRoles: string[]) =>
    request<{ ok: true }>(`/rooms/${roomId}/roles`, { method: 'PUT', body: json({ roles, creadorRoles }) }),
  setCreatorRole: (roomId: string, roleId: string, cubre: boolean) =>
    request<{ ok: true }>(`/rooms/${roomId}/creador-roles`, { method: 'PATCH', body: json({ roleId, cubre }) }),
  /** La IA reparte los roles mirando al equipo completo. */
  regroup: (roomId: string, auth: AiAuth) =>
    request<Team>(`/rooms/${roomId}/regroup`, { method: 'POST', body: json(auth) }),
  setRoomKey: (roomId: string, apiKey: string, secret: string) =>
    request<{ ok: true }>(`/rooms/${roomId}/key`, { method: 'PUT', body: json({ apiKey, secret }) }),
  listMyRooms: () => request<Room[]>('/rooms'),
  listJoinedRooms: () => request<JoinedRoom[]>('/rooms/joined'),
  getRoom: (roomId: string) => request<RoomDetail>(`/rooms/${roomId}`),

  getInvite: (slug: string) => request<InviteInfo>(`/invite/${slug}`),
  joinInvite: (slug: string) => request<{ roomId: string }>(`/invite/${slug}/join`, { method: 'POST' }),

  /** Responder (o editar hasta que te evalúen). La IA pule tus respuestas con el secret del proyecto o tu key. */
  submitAnswers: (slug: string, respuestas: { id: string; a: string }[], auth: AiAuth) =>
    request<{ respuestas: QuizAnswer[]; respondidoEn: string; envios: number }>(`/invite/${slug}/answers`, {
      method: 'PUT',
      body: json({ respuestas, ...auth }),
    }),
};
