import type { Question } from './quiz';
import type { QuizAnswer } from './api';

/** Respuesta en curso a una pregunta: opciones elegidas + texto libre. */
export type Answers = Record<string, { picked: string[]; text: string }>;

export const toText = (_q: Question, a?: { picked: string[]; text: string }) =>
  a ? [...a.picked, a.text.trim()].filter(Boolean).join(', ') : '';

/** Rearma respuestas guardadas (por id si lo tienen, si no por el texto de la pregunta). */
export const fromSaved = (questions: Question[], saved: QuizAnswer[] = []): Answers => {
  const out: Answers = {};
  for (const q of questions) {
    const s = saved.find((x) => (x.id ? x.id === q.id : x.q === q.q));
    if (!s) continue;
    if (q.kind === 'text') out[q.id] = { picked: [], text: s.a };
    else {
      const parts = s.a.split(',').map((x) => x.trim());
      const picked = parts.filter((x) => q.options.includes(x));
      out[q.id] = { picked, text: parts.filter((x) => !q.options.includes(x)).join(', ') };
    }
  }
  return out;
};

export const countAnswered = (questions: Question[], answers: Answers) =>
  questions.filter((q) => toText(q, answers[q.id])).length;
