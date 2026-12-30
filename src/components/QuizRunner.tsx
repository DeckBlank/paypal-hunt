import type { Question } from '../lib/quiz';
import { type Answers, toText } from '../lib/quizAnswers';

/** Una pregunta a la vez, como en un juego. Sirve para el quiz del perfil y para el de cada proyecto. */
export default function QuizRunner(props: {
  questions: Question[];
  index: number;
  answers: Answers;
  setAnswers: (a: Answers) => void;
  answered?: number;
  go: (i: number) => void;
  manual?: () => void;
  manualLabel?: string;
}) {
  const { index, answers, setAnswers, go } = props;
  const QUIZ = props.questions;
  const q = QUIZ[index];
  const a = answers[q.id] ?? { picked: [], text: '' };
  const update = (next: Partial<typeof a>) => setAnswers({ ...answers, [q.id]: { ...a, ...next } });
  const hasAnswer = Boolean(toText(q, a));

  const pick = (opt: string) => {
    if (q.kind === 'choice') {
      update({ picked: [opt] });
      setTimeout(() => go(index + 1), 220); // avanza solo, como en un juego
    } else {
      update({ picked: a.picked.includes(opt) ? a.picked.filter((x) => x !== opt) : [...a.picked, opt] });
    }
  };

  return (
    <div class="stack quiz">
      <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={QUIZ.length} aria-valuenow={index + 1}>
        <span style={{ width: `${((index + 1) / QUIZ.length) * 100}%` }} />
      </div>
      <div class="muted small row between">
        <span>Pregunta {index + 1} de {QUIZ.length}</span>
        {props.manual && <button class="link-btn" onClick={props.manual}>{props.manualLabel ?? 'Prefiero llenarlo a mano'}</button>}
      </div>

      <div class="card stack quiz-card" key={q.id}>
        <div class="quiz-emoji" aria-hidden="true">{q.emoji}</div>
        <h2>{q.q}</h2>

        {q.kind === 'text' && (
          <textarea rows={4} maxLength={500} value={a.text} placeholder={q.placeholder} autoFocus
            onInput={(e) => update({ text: (e.target as HTMLTextAreaElement).value })} />
        )}

        {q.kind !== 'text' && (
          <div class={q.kind === 'choice' ? 'options' : 'chips'}>
            {q.options.map((opt) => (
              <button type="button" key={opt} class={`opt ${a.picked.includes(opt) ? 'on' : ''}`}
                aria-pressed={a.picked.includes(opt)} onClick={() => pick(opt)}>
                {opt}
              </button>
            ))}
          </div>
        )}

        {q.kind === 'chips' && q.extra && (
          <input maxLength={200} value={a.text} placeholder={q.extra}
            onInput={(e) => update({ text: (e.target as HTMLInputElement).value })} />
        )}
      </div>

      <div class="row between">
        <button class="btn btn-ghost" disabled={index === 0} onClick={() => go(index - 1)}>← Atrás</button>
        <button class={hasAnswer ? 'btn' : 'btn btn-ghost'} onClick={() => go(index + 1)}>
          {hasAnswer ? (index === QUIZ.length - 1 ? 'Terminar ✨' : 'Siguiente →') : 'Saltar'}
        </button>
      </div>
    </div>
  );
}

