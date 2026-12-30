import type { Member, MemberEstado } from '../lib/api';

const ESTADO: Record<MemberEstado, { label: string; icon: string; hint: string }> = {
  evaluado: { label: 'Evaluado', icon: '✅', hint: 'Ya lo evaluaste' },
  respondio: { label: 'Por evaluar', icon: '📝', hint: 'Respondió el quiz: evalúalo en "Por evaluar"' },
  unido: { label: 'Se unió', icon: '👋', hint: 'Entró con tu link; aún no responde el quiz' },
};
const ORDER: MemberEstado[] = ['evaluado', 'respondio', 'unido'];

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Todos los que entraron con el link, con su estado: así el creador ve quién falta y a quién recordarle. */
export default function MemberList({ members, onSelect }: { members: Member[]; onSelect: (id: string) => void }) {
  const sorted = [...members].sort(
    (a, b) => ORDER.indexOf(a.estado) - ORDER.indexOf(b.estado) || (b.evaluacion?.score ?? 0) - (a.evaluacion?.score ?? 0),
  );
  const faltan = members.filter((m) => m.estado !== 'evaluado').length;

  return (
    <section class="stack">
      <h2>
        Miembros <span class="muted small">({members.length}{faltan > 0 && ` · ${faltan} sin evaluar`})</span>
      </h2>
      <ul class="member-list">
        {sorted.map((m) => {
          const e = ESTADO[m.estado];
          return (
            <li key={m.user._id}>
              <button type="button" class="card member" disabled={m.estado !== 'evaluado'}
                onClick={() => onSelect(m.user._id)} title={e.hint}>
                {m.user.picture ? (
                  <img src={m.user.picture} alt="" class="avatar" referrerpolicy="no-referrer" />
                ) : (
                  <span class="avatar initials">{initials(m.user.name)}</span>
                )}
                <span class="member-info">
                  <strong>{m.user.name}</strong>
                  {m.arquetipo ? <small class="muted">{m.arquetipo}</small> : !m.conPerfil && <small class="muted">sin perfil</small>}
                </span>
                <span class={`estado estado-${m.estado}`}>
                  {e.icon} {m.estado === 'evaluado' ? m.evaluacion!.score : e.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {faltan > 0 && (
        <p class="muted small">
          📝 <strong>Por evaluar</strong> = ya respondió el quiz, te toca evaluarlo. 👋 <strong>Se unió</strong> = aún no responde
          el quiz. El perfil es opcional.
        </p>
      )}
    </section>
  );
}
