import type { QuizAnswer } from '../lib/api';

/** Respuestas del quiz en su versión pulida por la IA (la que ven los demás). */
export default function AnswerList({ respuestas }: { respuestas: QuizAnswer[] }) {
  return (
    <dl class="answers small">
      {respuestas.map((r) => (
        <div key={r.q}>
          <dt class="muted">{r.q}</dt>
          <dd>{r.a}</dd>
        </div>
      ))}
    </dl>
  );
}
