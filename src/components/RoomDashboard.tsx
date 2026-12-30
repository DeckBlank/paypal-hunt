import { useEffect, useMemo, useState } from 'preact/hooks';
import { api, ApiError, type Member, type RoomDetail } from '../lib/api';
import { session } from '../lib/session';
import MafiaGraph, { NEGOCIO_COLORS } from './MafiaGraph';
import OwnerSecretGate from './OwnerSecretGate';
import MemberList from './MemberList';
import TeamDraft from './TeamDraft';
import QuizEditor from './QuizEditor';
import AnswerList from './AnswerList';
import { useAuth, useQueryParam } from './useAuth';

/** Dominio para los links de invitación: PUBLIC_SITE_URL si está (p. ej. en previews de Vercel), si no, el actual. */
const siteUrl = () => (import.meta.env.PUBLIC_SITE_URL || location.origin).replace(/\/+$/, '');

const isBadSecret = (e: unknown) => e instanceof ApiError && e.status === 400 && /secret/i.test(e.message);

export default function RoomDashboard() {
  const user = useAuth();
  const id = useQueryParam('id');
  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shownSecret, setShownSecret] = useState<string | null>(null); // se muestra UNA vez al crearlo
  const [secret, setSecret] = useState<string | null>(null); // el de esta pestaña
  const [copied, setCopied] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [inviteSecretCopied, setInviteSecretCopied] = useState(false);
  const [evalState, setEvalState] = useState<{ done: number; total: number; errors: string[] } | null>(null);

  const reload = () => id && api.getRoom(id).then(setRoom).catch((e) => setError(e.message));

  useEffect(() => {
    if (!user || !id) return;
    const key = `pmm.newSecret.${id}`;
    setShownSecret(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    setSecret(session.roomSecret(id));
    reload();
  }, [user, id]);

  const ranking = useMemo(
    () => (room?.members ?? []).filter((m) => m.evaluacion).sort((a, b) => b.evaluacion!.score - a.evaluacion!.score),
    [room],
  );
  const pendientes = useMemo(() => (room?.members ?? []).filter((m) => m.estado === 'respondio'), [room]);

  // Roles pedidos por el creador que nadie cubre todavía, por negocio
  const missingByNegocio = useMemo(() => {
    if (!room) return [];
    const cubiertos = new Set(ranking.flatMap((m) => m.evaluacion!.rolesQueCubre.map((r) => r.toLowerCase())));
    return room.negocios.map((n) => [...new Set(n.rolesBuscados)].filter((r) => !cubiertos.has(r.toLowerCase())));
  }, [room, ranking]);

  if (!user) return null;
  if (error) return <p class="error">{error}</p>;
  if (!room) return <p class="muted">Cargando…</p>;

  const link = `${siteUrl()}/i?c=${room.inviteSlug}`;
  const rolesListos = room.equipo.fuente === 'ia';
  const quizListo = Boolean(room.quiz);

  const forgetSecret = () => {
    session.setRoomSecret(room._id, null);
    setSecret(null);
  };

  const share = async () => {
    const text = `Te invito a mi proyecto "${room.nombre}" en PayPal Mafia Hunt 👑`;
    if (navigator.share) await navigator.share({ title: room.nombre, text, url: link }).catch(() => {});
    else {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    }
  };

  /** Uno por uno (no una petición gigante): así no choca con timeouts ni con el límite por minuto de Gemini. */
  const evaluate = async (list: Member[]) => {
    if (!secret) return setEvalState({ done: 0, total: 0, errors: ['Primero desbloquea el proyecto con tu secret.'] });
    const state = { done: 0, total: list.length, errors: [] as string[] };
    setEvalState({ ...state });
    for (const m of list) {
      try {
        await api.evaluateMember(room._id, m.user._id, { secret });
      } catch (e) {
        if (isBadSecret(e)) {
          forgetSecret();
          state.errors.push('Tu secret ya no es válido: escríbelo de nuevo.');
          break;
        }
        state.errors.push(`${m.user.name}: ${(e as Error).message}`);
      }
      state.done += 1;
      setEvalState({ ...state });
    }
    // Con evaluados nuevos, la IA reparte otra vez los roles mirando a todo el equipo
    if (state.done > state.errors.length && session.roomSecret(room._id)) {
      await api.regroup(room._id, { secret }).catch((e) => state.errors.push(`Reagrupar: ${(e as Error).message}`));
    }
    setEvalState({ ...state });
    await reload();
  };

  return (
    <div class="stack">
      <div>
        <h1>{room.nombre}</h1>
        <p class="muted small">👑 {room.owner.name}{room.owner.arquetipo && ` · ${room.owner.arquetipo}`}</p>
      </div>

      {shownSecret && (
        <div class="card warn stack">
          <strong>Guarda tu secret ahora, no lo volveremos a mostrar:</strong>
          <div class="row">
            <code class="mono big">{shownSecret}</code>
            <button class="btn btn-small btn-ghost"
              onClick={() => navigator.clipboard.writeText(shownSecret).then(() => setSecretCopied(true)).catch(() => {})}>
              {secretCopied ? 'Copiado ✔' : 'Copiar'}
            </button>
          </div>
          <span class="small">
            Queda activo en esta pestaña. Si la cierras, te lo pediremos de nuevo. Mándalo a tus amigos por un canal
            distinto al del link.
          </span>
          <button type="button" class="btn btn-small btn-ghost" onClick={() => setShownSecret(null)}>Ya lo guardé</button>
        </div>
      )}

      <OwnerSecretGate roomId={room._id} secret={secret} onSecret={setSecret} onNewSecret={setShownSecret} />

      {!quizListo && (
        <ol class="progress-steps small" aria-label="Pasos para armar tu proyecto">
          <li class="done">1. Negocios ✓</li>
          <li class={rolesListos ? 'done' : 'on'}>2. Roles {rolesListos && '✓'}</li>
          <li class={rolesListos ? 'on' : ''}>3. Quiz</li>
          <li>4. Invitar</li>
        </ol>
      )}

      <TeamDraft roomId={room._id} team={room.equipo} negocios={room.negocios} onSelect={setSelected}
        onChanged={reload} secret={secret} />

      <QuizEditor roomId={room._id} roomName={room.nombre} quiz={room.quiz} desactualizado={room.quizDesactualizado}
        roles={room.equipo.core} negocios={room.negocios} secret={secret} onSaved={reload} />

      <div class="card stack">
        <strong>Link de invitación</strong>
        <code class="mono">{link}</code>
        {!quizListo && <p class="small">⏳ Publica el quiz primero: mientras tanto, quien abra el link verá que lo estás preparando.</p>}
        <button class="btn" onClick={share}>{copied ? 'Copiado ✔' : 'Compartir link'}</button>

        <strong>Secret para tus amigos</strong>
        <p class="small">
          ⚠️ Con el secret, tus amigos <strong>usan tu API key de Gemini</strong> para que la IA corrija sus respuestas.
          Cada envío gasta un poco de tu cuota gratis (con límite por día y por amigo). Pásalo solo a quien invitas, por
          mensaje privado y aparte del link.
        </p>
        {secret ? (
          <div class="row wrap">
            <button class="btn btn-ghost"
              onClick={() => navigator.clipboard.writeText(secret).then(() => setInviteSecretCopied(true)).catch(() => {})}>
              {inviteSecretCopied ? 'Secret copiado ✔' : '🔒 Copiar secret'}
            </button>
            <button type="button" class="link-btn small" onClick={forgetSecret}
              title="Lo quita de esta pestaña; para volver a usar la IA tendrás que escribirlo de nuevo">
              Olvidar en esta pestaña
            </button>
          </div>
        ) : (
          <p class="muted small">🔒 Para copiarlo, escribe tu secret arriba (en “Desbloquear”).</p>
        )}
        <p class="muted small">Si un amigo tiene su propia API key, puede usarla y no gasta la tuya.</p>
      </div>

      {(pendientes.length > 0 || evalState) && (
        <section class="stack">
          <div class="row between wrap">
            <h2>Por evaluar <span class="muted small">({pendientes.length})</span></h2>
            {pendientes.length > 0 && (
              <button type="button" class="btn" disabled={!!evalState && evalState.done < evalState.total}
                onClick={() => evaluate(pendientes)}>
                {evalState && evalState.done < evalState.total
                  ? `Evaluando ${evalState.done + 1}/${evalState.total}… 🤔`
                  : `🧑‍⚖️ Evaluar pendientes (${pendientes.length})`}
              </button>
            )}
          </div>
          {evalState && evalState.total > 0 && (
            <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={evalState.total} aria-valuenow={evalState.done}>
              <span style={{ width: `${(evalState.done / evalState.total) * 100}%` }} />
            </div>
          )}
          {evalState?.errors.map((e) => <p class="error" key={e}>{e}</p>)}
          <p class="muted small">
            Cada evaluación usa tu key (con tu secret). Al terminar, la IA reagrupa los roles con todo el equipo. Tus
            amigos no ven su puntaje: solo que ya revisaste su perfil.
          </p>
          {pendientes.map((m) => (
            <details class="card" key={m.user._id}>
              <summary class="row between">
                <span>
                  <strong>{m.user.name}</strong>
                  {!m.conPerfil && <span class="tag small"> sin perfil</span>}
                  {m.alerta && <span class="tag tag-missing small"> ⚠️ revisar</span>}
                </span>
                <span class="muted small">respondió {m.respondidoEn && new Date(m.respondidoEn).toLocaleDateString()}</span>
              </summary>
              <div class="stack small">
                {m.alerta && <p>⚠️ {m.alerta}</p>}
                {m.quizVersion !== room.quiz?.version && <p class="muted">Respondió una versión anterior del quiz (v{m.quizVersion}).</p>}
                {m.respuestas && <AnswerList respuestas={m.respuestas} />}
                <button type="button" class="btn btn-small" disabled={!!evalState && evalState.done < evalState.total}
                  onClick={() => evaluate([m])}>Evaluar solo a {m.user.name.split(' ')[0]}</button>
              </div>
            </details>
          ))}
        </section>
      )}

      <section class="stack">
        <h2>Tu mafia</h2>
        {room.members.length === 0 ? (
          <p class="muted">Aún no hay nadie. ¡Comparte tu link!</p>
        ) : ranking.length === 0 ? (
          <p class="muted">Ya se unieron {room.members.length}, pero nadie está evaluado. El grafo aparece con la primera evaluación.</p>
        ) : (
          <MafiaGraph room={room} missingByNegocio={missingByNegocio} selected={selected} onSelect={setSelected} />
        )}
      </section>

      {room.members.length > 0 && <MemberList members={room.members} onSelect={setSelected} />}

      <section class="stack">
        <h2>Ranking de afinidad</h2>
        {ranking.length === 0 && <p class="muted">Aún no evalúas a nadie.</p>}
        {ranking.map((m, i) => {
          const ev = m.evaluacion!;
          const color = NEGOCIO_COLORS[Math.min(ev.negocioIndex ?? 0, room.negocios.length - 1)];
          return (
            <details class={`card ${selected === m.user._id ? 'selected' : ''}`} key={m.user._id}
              open={selected === m.user._id}
              onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setSelected(m.user._id)}>
              <summary class="row between">
                <span class="row">
                  <span class="swatch" style={{ background: color }} aria-hidden="true" />
                  <span>#{i + 1} <strong>{m.user.name}</strong> · {ev.rolSugerido}</span>
                </span>
                <span class="score">{ev.score}</span>
              </summary>
              <div class="stack small">
                <div><strong>Negocio más afín:</strong> {ev.negocioMasAfin}</div>
                <div><strong>Por qué suma:</strong><ul>{ev.porQueSuma.map((x) => <li>{x}</li>)}</ul></div>
                {ev.riesgos.length > 0 && <div><strong>Riesgos:</strong><ul>{ev.riesgos.map((x) => <li>{x}</li>)}</ul></div>}
                <div class="tags">{ev.rolesQueCubre.map((r) => <span class="tag">{r}</span>)}</div>
                {ev.conPerfil === false && <p class="muted">Evaluado solo con el quiz (no llenó su perfil).</p>}
                {m.alerta && <p>⚠️ {m.alerta}</p>}
                {m.respuestas && m.respuestas.length > 0 && (
                  <details>
                    <summary>Sus respuestas del quiz</summary>
                    <AnswerList respuestas={m.respuestas} />
                  </details>
                )}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
