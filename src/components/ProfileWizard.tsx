import { useEffect, useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { api, ApiError, type Profile, type QuizAnswer } from '../lib/api';
import { QUIZ, MIN_ANSWERS } from '../lib/quiz';
import { type Answers, toText, fromSaved, countAnswered } from '../lib/quizAnswers';
import QuizRunner from './QuizRunner';
import { session } from '../lib/session';
import { useAuth } from './useAuth';
import ProfileCard from './ProfileCard';
import ProfileForm from './ProfileForm';
import AnswerList from './AnswerList';
import { GuestSecretHelp, HowToGetKey } from './KeySecretHelp';

type Step =
  | { name: 'loading' }
  | { name: 'card'; profile: Profile }
  | { name: 'quiz'; index: number }
  | { name: 'key' }
  | { name: 'generating' }
  | { name: 'review'; draft: Profile }
  | { name: 'edit'; profile: Profile | null };

const LOADING_LINES = [
  'El gurú está leyendo tu historia…',
  'Calculando tu nivel de ejecución…',
  'Buscando tu superpoder oculto…',
  'Asignando tu arquetipo de fundador…',
];

export default function ProfileWizard() {
  const user = useAuth();
  const [step, setStep] = useState<Step>({ name: 'loading' });
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (!user) return;
    api
      .getMyProfile()
      .then((p) => {
        if (p) {
          // El quiz se rehace con lo que escribiste tal cual, no con la versión pulida
          setAnswers(fromSaved(QUIZ, p.respuestasOriginales?.length ? p.respuestasOriginales : p.respuestas));
          setStep({ name: 'card', profile: p });
        } else setStep({ name: 'quiz', index: 0 });
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 404) setStep({ name: 'quiz', index: 0 });
        else setError(e.message);
      });
  }, [user]);

  useEffect(() => {
    if (step.name !== 'generating') return;
    const t = setInterval(() => setLine((l) => (l + 1) % LOADING_LINES.length), 1800);
    return () => clearInterval(t);
  }, [step.name]);

  if (!user) return null;
  if (error && step.name === 'loading') return <p class="error">{error}</p>;

  const answered = countAnswered(QUIZ, answers);
  const respuestas: QuizAnswer[] = QUIZ.map((q) => ({ q: q.q, a: toText(q, answers[q.id]) })).filter((x) => x.a);

  const generate = async (auth: { apiKey: string } | { inviteSlug: string; secret: string }) => {
    setError(null);
    setStep({ name: 'generating' });
    try {
      const draft = await api.generateProfile(respuestas, auth);
      setStep({ name: 'review', draft });
    } catch (e) {
      setError((e as Error).message);
      setStep({ name: 'key' });
    }
  };

  const onSaved = (p: Profile) => {
    const invite = session.pendingInvite;
    if (invite) {
      session.pendingInvite = null;
      navigate(`/i?c=${encodeURIComponent(invite)}`);
      return;
    }
    setStep({ name: 'card', profile: p });
  };

  switch (step.name) {
    case 'loading':
      return <p class="muted">Cargando…</p>;

    case 'card':
      return (
        <div class="stack">
          <ProfileCard profile={step.profile} name={user.name} picture={user.picture} />
          <div class="row">
            <button class="btn btn-ghost" onClick={() => setStep({ name: 'edit', profile: step.profile })}>
              ✏️ Editar a mano
            </button>
            <button class="btn" onClick={() => setStep({ name: 'quiz', index: 0 })}>🎲 Rehacer el quiz</button>
          </div>
        </div>
      );

    case 'quiz':
      return (
        <QuizRunner
          questions={QUIZ}
          index={step.index}
          answers={answers}
          setAnswers={setAnswers}
          answered={answered}
          go={(index) => setStep(index >= QUIZ.length ? { name: 'key' } : { name: 'quiz', index })}
          manual={() => setStep({ name: 'edit', profile: null })}
        />
      );

    case 'key':
      return (
        <KeyStep
          error={error}
          canGenerate={answered >= MIN_ANSWERS}
          answered={answered}
          back={() => setStep({ name: 'quiz', index: QUIZ.length - 1 })}
          generate={generate}
        />
      );

    case 'generating':
      return (
        <div class="card stack center generating">
          <div class="crystal" aria-hidden="true">🔮</div>
          <p aria-live="polite">{LOADING_LINES[line]}</p>
        </div>
      );

    case 'review':
      return (
        <div class="stack">
          <p class="muted">Así te ve el gurú. Ajusta lo que quieras y guarda.</p>
          <ProfileCard profile={step.draft} name={user.name} picture={user.picture} />
          {step.draft.respuestas && step.draft.respuestas.length > 0 && (
            <details class="card inner">
              <summary>✍️ Así verán tus respuestas tus amigos</summary>
              <p class="muted small">La IA corrigió la redacción. Lo que escribiste tal cual solo lo ves tú.</p>
              <AnswerList respuestas={step.draft.respuestas} />
            </details>
          )}
          <ProfileForm initial={step.draft} onSaved={onSaved} onCancel={() => setStep({ name: 'quiz', index: 0 })} />
        </div>
      );

    case 'edit':
      return (
        <ProfileForm
          initial={step.profile}
          onSaved={onSaved}
          onCancel={step.profile ? () => setStep({ name: 'card', profile: step.profile! }) : undefined}
        />
      );
  }
}

// ── Con qué key se genera ───────────────────────────────────────────────────
function KeyStep(props: {
  error: string | null;
  canGenerate: boolean;
  answered: number;
  back: () => void;
  generate: (auth: { apiKey: string } | { inviteSlug: string; secret: string }) => void;
}) {
  const invite = session.pendingInvite;
  const [mode, setMode] = useState<'key' | 'secret'>(invite ? 'secret' : 'key');
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState(invite ? session.roomSecret(invite) ?? '' : '');

  if (!props.canGenerate)
    return (
      <div class="card stack">
        <p>
          Respondiste {props.answered} de {QUIZ.length}. El gurú necesita al menos {MIN_ANSWERS} respuestas para
          conocerte.
        </p>
        <button class="btn" onClick={props.back}>← Volver al quiz</button>
      </div>
    );

  const submit = (e: Event) => {
    e.preventDefault();
    if (mode === 'key') {
      props.generate({ apiKey: apiKey.trim() }); // se usa en esta petición y se olvida
    } else if (invite) {
      session.setRoomSecret(invite, secret.trim());
      props.generate({ inviteSlug: invite, secret: secret.trim() });
    }
  };

  return (
    <form class="card stack" onSubmit={submit}>
      <h2>✨ ¡Listo! Ahora el gurú arma tu carta</h2>
      {invite && (
        <div class="segmented" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'secret'} class={mode === 'secret' ? 'on' : ''}
            onClick={() => setMode('secret')}>Usar el secret del proyecto</button>
          <button type="button" role="tab" aria-selected={mode === 'key'} class={mode === 'key' ? 'on' : ''}
            onClick={() => setMode('key')}>Usar mi API key</button>
        </div>
      )}

      {mode === 'key' ? (
        <>
          <label>
            Tu API key de Gemini
            <input required type="password" autoComplete="off" value={apiKey} placeholder="AIza…"
              onInput={(e) => setApiKey((e.target as HTMLInputElement).value)} />
          </label>
          <p class="muted small">
            Es tu acceso a la IA de Google (Gemini). Solo se usa para armar tu carta: no la guardamos.
          </p>
          <HowToGetKey />
        </>
      ) : (
        <>
          <label>
            Secret que te pasó quien te invitó
            <input required class="mono" value={secret} placeholder="xxxx-xxxx-xxxx-xxxx"
              onInput={(e) => setSecret((e.target as HTMLInputElement).value)} />
          </label>
          <GuestSecretHelp owner="quien te invitó" />
        </>
      )}

      {props.error && <p class="error">{props.error}</p>}
      <div class="row between">
        <button type="button" class="btn btn-ghost" onClick={props.back}>← Atrás</button>
        <button class="btn">Generar mi carta 🔮</button>
      </div>
    </form>
  );
}
