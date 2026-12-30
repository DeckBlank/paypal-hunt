import { useEffect, useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { api, ApiError, type InviteInfo } from '../lib/api';
import { session } from '../lib/session';
import { type Answers, toText, fromSaved, countAnswered } from '../lib/quizAnswers';
import { useQueryParam } from './useAuth';
import QuizRunner from './QuizRunner';
import AnswerList from './AnswerList';
import { GuestSecretHelp } from './KeySecretHelp';

type Step = 'loading' | 'error' | 'home' | 'quiz' | 'send';

const MIN = 3;

/**
 * Lo que vive el invitado: entra con el link, responde el quiz del proyecto (sin saber de qué negocio se trata),
 * la IA pule sus respuestas con el secret o su propia key, y espera a que el creador lo revise. Sin puntaje.
 */
export default function InviteFlow() {
  const slug = useQueryParam('c');
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [step, setStep] = useState<Step>('loading');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);

  const load = async (s: string) => {
    let inv = await api.getInvite(s);
    if (inv.isOwner) {
      navigate(`/rooms/ver?id=${inv.roomId}`);
      return;
    }
    if (!inv.joined) {
      await api.joinInvite(s);
      inv = await api.getInvite(s);
    }
    setInfo(inv);
    if (inv.quiz && inv.mio) setAnswers(fromSaved(inv.quiz.preguntas, inv.mio.respuestasOriginales));
    setStep('home');
  };

  useEffect(() => {
    if (!slug) return;
    // Sin sesión: recordamos la invitación y mandamos a crear cuenta.
    if (!session.token) {
      session.pendingInvite = slug;
      navigate('/login');
      return;
    }
    load(slug).catch((e) => {
      setError((e as Error).message);
      setStep('error');
    });
  }, [slug]);

  if (step === 'loading') return <p class="muted">Cargando invitación…</p>;
  if (step === 'error') return <p class="error">{error}</p>;
  if (!info || !slug) return null;

  const owner = info.owner.name;
  const first = owner.split(' ')[0];
  const quiz = info.quiz;
  const mio = info.mio;

  const header = (
    <div class="card row">
      {info.owner.picture && <img src={info.owner.picture} alt="" class="avatar" referrerpolicy="no-referrer" />}
      <span>
        <strong>{owner}</strong> te invitó a <strong>{info.nombre}</strong>
      </span>
    </div>
  );

  const profileNudge = !info.tienePerfil && (
    <div class="card inner stack">
      <strong>🃏 ¿Completas tu perfil?</strong>
      <p class="small muted">
        Es opcional, pero ayuda a {first} a conocerte mejor (idiomas, contactos, capital…) y te sirve para cualquier
        otro proyecto al que te inviten.
      </p>
      <a class="btn btn-ghost" href="/perfil" onClick={() => (session.pendingInvite = slug)}>Completar mi perfil</a>
    </div>
  );

  // ── Quiz en curso ──
  if (step === 'quiz' && quiz)
    return (
      <div class="stack">
        {header}
        <QuizRunner
          questions={quiz.preguntas}
          index={index}
          answers={answers}
          setAnswers={setAnswers}
          go={(i) => (i >= quiz.preguntas.length ? setStep('send') : setIndex(Math.max(0, i)))}
        />
      </div>
    );

  if (step === 'send' && quiz && mio)
    return (
      <div class="stack">
        {header}
        <SendStep
          slug={slug}
          info={info}
          answers={answers}
          back={() => { setIndex(quiz.preguntas.length - 1); setStep('quiz'); }}
          onSent={() => load(slug)}
        />
      </div>
    );

  // ── Pantalla principal según el estado ──
  return (
    <div class="stack">
      {header}

      {!quiz && (
        <div class="card stack center">
          <div class="quiz-emoji" aria-hidden="true">⏳</div>
          <p>{first} aún está preparando el quiz de su proyecto. Vuelve en un rato: este link te traerá aquí.</p>
        </div>
      )}

      {quiz && mio?.estado === 'evaluado' && (
        <div class="card stack center">
          <div class="quiz-emoji" aria-hidden="true">👀</div>
          <h2>{first} ya revisó tu perfil</h2>
          <p>Puede que recibas una llamada para emprender cosas nuevas 📞</p>
        </div>
      )}

      {quiz && mio?.estado === 'respondido' && (
        <div class="card stack">
          <div class="row between wrap">
            <strong>✅ Respuestas enviadas</strong>
            <span class="tag">Esperando que {first} las revise</span>
          </div>
          {mio.quizVersion !== quiz.version && (
            <p class="small">🆕 {first} actualizó el quiz. Si quieres, puedes responder la versión nueva.</p>
          )}
          <details>
            <summary class="small">✍️ Así verá tus respuestas {first}</summary>
            <p class="muted small">La IA corrigió la redacción. Lo que escribiste tal cual solo lo ves tú.</p>
            <AnswerList respuestas={mio.respuestas} />
          </details>
          <button type="button" class="btn btn-ghost" onClick={() => { setIndex(0); setStep('quiz'); }}>
            ✏️ Editar mis respuestas
          </button>
          <p class="muted small">Puedes editarlas hasta que {first} te evalúe.</p>
        </div>
      )}

      {quiz && mio?.estado === 'pendiente' && (
        <div class="card stack center">
          <div class="quiz-emoji" aria-hidden="true">🎲</div>
          <h2>{quiz.preguntas.length} preguntas rápidas</h2>
          <p>
            No te diremos de qué negocio se trata 🤫: responde lo que de verdad sabes hacer. Si escribes con prisa,
            tranqui: la IA corrige la redacción antes de que {first} la lea.
          </p>
          <button type="button" class="btn" onClick={() => { setIndex(0); setStep('quiz'); }}>Empezar</button>
        </div>
      )}

      {quiz && mio && profileNudge}
    </div>
  );
}

// ── Enviar: la IA pule las respuestas con el secret del proyecto o tu propia key ──
function SendStep({ slug, info, answers, back, onSent }: {
  slug: string;
  info: InviteInfo;
  answers: Answers;
  back: () => void;
  onSent: () => void;
}) {
  const quiz = info.quiz!;
  const mio = info.mio!;
  const first = info.owner.name.split(' ')[0];
  const sinEnvios = mio.enviosRestantes <= 0;
  const [mode, setMode] = useState<'secret' | 'key'>(sinEnvios ? 'key' : 'secret');
  const [secret, setSecret] = useState(session.roomSecret(slug) ?? '');
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answered = countAnswered(quiz.preguntas, answers);
  const min = Math.min(MIN, quiz.preguntas.length);

  if (answered < min)
    return (
      <div class="card stack">
        <p>Respondiste {answered} de {quiz.preguntas.length}. Necesitamos al menos {min} para que {first} te conozca.</p>
        <button class="btn" onClick={back}>← Volver al quiz</button>
      </div>
    );

  const submit = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const respuestas = quiz.preguntas.map((q) => ({ id: q.id, a: toText(q, answers[q.id]) })).filter((x) => x.a);
      const auth = mode === 'secret' ? { secret: secret.trim() } : { apiKey: apiKey.trim() };
      await api.submitAnswers(slug, respuestas, auth);
      if (mode === 'secret') session.setRoomSecret(slug, secret.trim());
      setApiKey(''); // tu key se usó en esa petición y se olvida
      onSent();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && /secret/i.test(err.message)) session.setRoomSecret(slug, null);
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form class="card stack" onSubmit={submit}>
      <h2>✨ ¡Listo! Envía tus respuestas</h2>
      <p class="small muted">
        Antes de que {first} las lea, la IA corrige la redacción. Guardamos también lo que escribiste tal cual, pero eso
        solo lo ves tú.
      </p>
      <div class="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'secret'} class={mode === 'secret' ? 'on' : ''}
          disabled={sinEnvios} onClick={() => setMode('secret')}>Secret del proyecto</button>
        <button type="button" role="tab" aria-selected={mode === 'key'} class={mode === 'key' ? 'on' : ''}
          onClick={() => setMode('key')}>Mi API key</button>
      </div>

      {mode === 'secret' ? (
        <>
          <label>
            Secret que te pasó {first}
            <input required class="mono" value={secret} placeholder="xxxx-xxxx-xxxx-xxxx"
              onInput={(e) => setSecret((e.target as HTMLInputElement).value)} />
          </label>
          <p class="muted small">
            Te quedan {mio.enviosRestantes} {mio.enviosRestantes === 1 ? 'envío' : 'envíos'} con el secret.
          </p>
        </>
      ) : (
        <>
          <label>
            Tu API key de Gemini
            <input required type="password" autoComplete="off" value={apiKey} placeholder="AIza…"
              onInput={(e) => setApiKey((e.target as HTMLInputElement).value)} />
          </label>
          <p class="muted small">
            {sinEnvios && 'Ya usaste tus envíos con el secret. '}Solo se usa para esta petición: no la guardamos.
          </p>
        </>
      )}

      <GuestSecretHelp owner={first} />
      {error && <p class="error">{error}</p>}
      <div class="row between">
        <button type="button" class="btn btn-ghost" onClick={back}>← Atrás</button>
        <button class="btn" disabled={busy}>{busy ? 'Puliendo tus respuestas… ✍️' : 'Enviar'}</button>
      </div>
    </form>
  );
}
