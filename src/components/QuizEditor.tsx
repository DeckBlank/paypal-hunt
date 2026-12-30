import { useState } from 'preact/hooks';
import { api, type Negocio, type RoomQuestion, type RoomQuiz, type RoomRole } from '../lib/api';

interface Props {
  roomId: string;
  roomName: string;
  quiz: RoomQuiz | null;
  desactualizado: boolean;
  roles: RoomRole[];
  negocios: Negocio[];
  secret: string | null;
  onSaved: () => void;
}

type Draft = RoomQuestion & { optsText: string };

const TIPOS: Record<RoomQuestion['tipo'], string> = { habilidad: 'Habilidad', logistica: 'Logística', general: 'General' };
const KINDS: Record<RoomQuestion['kind'], string> = { choice: 'Elige una', chips: 'Elige varias', text: 'Texto libre' };

// Palabras comunes que no delatan nada
const STOP = new Set(
  'desde hasta para sobre entre donde cuando quien quienes porque tambien tienes puedes hacer hecho alguna algun algunos todas todos otras otros nuestro nuestra empresa negocio negocios trabajo trabajar personas cliente clientes'.split(' '),
);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const words = (s: string) => norm(s).split(/[^a-zñ0-9]+/).filter((w) => w.length >= 5 && !STOP.has(w));

/** Palabras del negocio (descripción, roles buscados, nombre del proyecto) que aparecen en la pregunta. */
const leaks = (q: Draft, vocab: Set<string>) => {
  const extra = q as { placeholder?: string; extra?: string };
  const text = new Set(words(`${q.q} ${q.optsText} ${extra.placeholder ?? ''} ${extra.extra ?? ''}`));
  return [...vocab].filter((w) => text.has(w));
};

const toDraft = (q: RoomQuestion): Draft => ({ ...q, optsText: q.kind === 'text' ? '' : q.options.join('\n') });
const fromDraft = ({ optsText, ...q }: Draft): RoomQuestion =>
  (q.kind === 'text'
    ? { ...q, kind: 'text', options: [] }
    : { ...q, options: optsText.split('\n').map((x) => x.trim()).filter(Boolean) }) as RoomQuestion;

const blank = (): Draft =>
  ({ id: `p${Date.now().toString(36)}`, kind: 'text', emoji: '❓', q: '', options: [], tipo: 'habilidad', roleIds: [], optsText: '' }) as Draft;

/** Paso 3 del proyecto: la IA arma un quiz que NO delata el negocio; el creador lo revisa y lo publica. */
export default function QuizEditor({ roomId, roomName, quiz, desactualizado, roles, negocios, secret, onSaved }: Props) {
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const [busy, setBusy] = useState<'gen' | 'save' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const vocab = new Set([...negocios.flatMap((n) => [...words(n.descripcion), ...n.rolesBuscados.flatMap(words)]), ...words(roomName)]);
  const roleName = new Map(roles.map((r) => [r.id, `${r.emoji} ${r.nombre}`]));

  const generate = async () => {
    if (!secret) return setError('Primero desbloquea el proyecto con tu secret (arriba).');
    setBusy('gen');
    setError(null);
    try {
      const out = await api.generateQuiz(roomId, { secret });
      setDraft(out.preguntas.map(toDraft));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    if (!draft) return;
    const preguntas = draft.map(fromDraft).filter((q) => q.q.trim());
    if (preguntas.length < 3) return setError('El quiz necesita al menos 3 preguntas.');
    setBusy('save');
    setError(null);
    try {
      await api.saveQuiz(roomId, preguntas);
      setDraft(null);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const update = (i: number, patch: Partial<Draft>) => setDraft(draft!.map((q, j) => (j === i ? ({ ...q, ...patch } as Draft) : q)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...draft!];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setDraft(next);
  };

  if (!draft)
    return (
      <section class="stack">
        <h2>Quiz para tus amigos</h2>
        {quiz ? (
          <div class="card stack">
            <div class="row between wrap">
              <span>✅ Publicado · versión {quiz.version} · {quiz.preguntas.length} preguntas</span>
              <span class="row">
                <button type="button" class="btn btn-small btn-ghost" onClick={() => setDraft(quiz.preguntas.map(toDraft))}>✏️ Editar</button>
                <button type="button" class="btn btn-small btn-ghost" disabled={!!busy} onClick={generate}>
                  {busy === 'gen' ? 'Pensando… 🤔' : '✨ Generar otro'}
                </button>
              </span>
            </div>
            {desactualizado && (
              <p class="small">⚠️ Cambiaste los roles después de publicar el quiz: conviene generar uno nuevo.</p>
            )}
            <details>
              <summary class="small">Ver preguntas</summary>
              <ol class="small stack quiz-preview">
                {quiz.preguntas.map((q) => (
                  <li key={q.id}>
                    {q.emoji} {q.q}
                    <div class="muted">{TIPOS[q.tipo]}{q.roleIds.length > 0 && ` · mide: ${q.roleIds.map((id) => roleName.get(id) ?? id).join(', ')}`}</div>
                  </li>
                ))}
              </ol>
            </details>
          </div>
        ) : (
          <div class="card stack">
            <p>
              La IA arma un quiz a medida de los roles que buscas, <strong>sin decir de qué negocio se trata</strong>:
              así tus amigos responden lo que de verdad saben hacer. Lo revisas antes de publicarlo.
            </p>
            <button type="button" class="btn" disabled={!!busy} onClick={generate}>
              {busy === 'gen' ? 'Armando tu quiz… 🤔' : '✨ Generar quiz con IA'}
            </button>
            <p class="muted small">Hasta que lo publiques, quien abra tu link verá que aún lo estás preparando.</p>
          </div>
        )}
        {error && <p class="error">{error}</p>}
      </section>
    );

  return (
    <section class="stack">
      <h2>Revisa tu quiz</h2>
      <p class="muted small">
        Tus amigos solo verán las preguntas y opciones. El tipo y los roles que mide cada una son solo para ti y para la
        IA. {quiz && 'Publicar crea una versión nueva: quien ya respondió conserva sus respuestas.'}
      </p>
      <ol class="stack quiz-editor">
        {draft.map((q, i) => {
          const leak = leaks(q, vocab);
          return (
            <li class="card inner stack" key={q.id}>
              <div class="row">
                <input class="emoji-input" maxLength={4} value={q.emoji} aria-label="Emoji"
                  onInput={(e) => update(i, { emoji: (e.target as HTMLInputElement).value })} />
                <textarea rows={2} maxLength={200} value={q.q} placeholder="Pregunta" aria-label={`Pregunta ${i + 1}`}
                  onInput={(e) => update(i, { q: (e.target as HTMLTextAreaElement).value })} />
              </div>
              {leak.length > 0 && <p class="small leak">⚠️ Podría delatar el negocio: {leak.join(', ')}</p>}
              <div class="row wrap small">
                <select value={q.kind} aria-label="Tipo de respuesta"
                  onChange={(e) => update(i, { kind: (e.target as HTMLSelectElement).value as Draft['kind'] })}>
                  {Object.entries(KINDS).map(([k, label]) => <option value={k} key={k}>{label}</option>)}
                </select>
                <select value={q.tipo} aria-label="Qué mide"
                  onChange={(e) => update(i, { tipo: (e.target as HTMLSelectElement).value as Draft['tipo'] })}>
                  {Object.entries(TIPOS).map(([k, label]) => <option value={k} key={k}>{label}</option>)}
                </select>
                <span class="row">
                  <button type="button" class="btn btn-small btn-ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir">↑</button>
                  <button type="button" class="btn btn-small btn-ghost" disabled={i === draft.length - 1} onClick={() => move(i, 1)} aria-label="Bajar">↓</button>
                  <button type="button" class="btn btn-small btn-ghost" onClick={() => setDraft(draft.filter((_, j) => j !== i))} aria-label="Quitar">✕</button>
                </span>
              </div>
              {q.kind !== 'text' && (
                <label class="small">
                  Opciones (una por línea)
                  <textarea rows={3} value={q.optsText} onInput={(e) => update(i, { optsText: (e.target as HTMLTextAreaElement).value })} />
                </label>
              )}
              <div class="chips small" role="group" aria-label="Roles que mide">
                {roles.map((r) => {
                  const on = q.roleIds.includes(r.id);
                  return (
                    <button type="button" key={r.id} class={`opt ${on ? 'on' : ''}`} aria-pressed={on}
                      onClick={() => update(i, { roleIds: on ? q.roleIds.filter((x) => x !== r.id) : [...q.roleIds, r.id] })}>
                      {r.emoji} {r.nombre}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {draft.length < 10 && (
        <button type="button" class="btn btn-ghost" onClick={() => setDraft([...draft, blank()])}>+ Agregar pregunta</button>
      )}
      {error && <p class="error">{error}</p>}
      <div class="row">
        <button type="button" class="btn btn-ghost" onClick={() => { setDraft(null); setError(null); }}>Cancelar</button>
        <button type="button" class="btn" disabled={!!busy} onClick={publish}>
          {busy === 'save' ? 'Publicando…' : quiz ? 'Publicar nueva versión' : 'Publicar quiz'}
        </button>
      </div>
    </section>
  );
}
