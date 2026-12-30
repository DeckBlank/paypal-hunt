import { useEffect, useState } from 'preact/hooks';
import { api, type InviteEstado, type JoinedRoom, type Room } from '../lib/api';

const JOINED: Record<InviteEstado, { label: string; cls: string }> = {
  'sin-quiz': { label: '⏳ Preparando el quiz', cls: 'tag' },
  pendiente: { label: '🎲 Responde el quiz', cls: 'tag tag-missing' },
  respondido: { label: '📝 Esperando revisión', cls: 'tag' },
  evaluado: { label: '👀 Revisado', cls: 'tag' },
};
import { useAuth } from './useAuth';

export default function MyRooms() {
  const user = useAuth();
  const [mine, setMine] = useState<Room[] | null>(null);
  const [joined, setJoined] = useState<JoinedRoom[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([api.listMyRooms(), api.listJoinedRooms()])
      .then(([m, j]) => {
        setMine(m);
        setJoined(j);
      })
      .catch((e) => setError(e.message));
  }, [user]);

  if (!user) return null;
  if (error) return <p class="error">{error}</p>;
  if (!mine || !joined) return <p class="muted">Cargando…</p>;

  return (
    <div class="stack">
      <section class="stack">
        <div class="row between">
          <h2>👑 Proyectos que creé</h2>
          <a href="/rooms/nueva" class="btn btn-small">+ Nueva</a>
        </div>
        {mine.length === 0 && (
          <div class="card stack center">
            <p class="muted">Aún no tienes proyectos. Arma el primero y empieza a reclutar tu mafia.</p>
            <a href="/rooms/nueva" class="btn">Crear mi proyecto</a>
          </div>
        )}
        {mine.map((r) => (
          <a href={`/rooms/ver?id=${r._id}`} class="card room-item" key={r._id}>
            <div class="row between">
              <strong>{r.nombre}</strong>
              <span class="row">
                {!r.hasKey && <span class="tag tag-missing">sin API key</span>}
                {r.quizPublicado === false && <span class="tag tag-missing">sin quiz</span>}
                {(r.pendientes ?? 0) > 0 && <span class="tag">📝 {r.pendientes} por evaluar</span>}
              </span>
            </div>
            <ul class="small muted">
              {r.negocios.map((n) => <li key={n.descripcion}>{n.descripcion}</li>)}
            </ul>
            {r.equipoPct !== undefined && (
              <div class="stack room-team">
                <div class="row between small">
                  <span>
                    Equipo {r.equipoResumen && `· base ${r.equipoResumen.coreDone}/${r.equipoResumen.coreTotal}`}
                    {r.miembros !== undefined && ` · ${r.miembros} ${r.miembros === 1 ? 'miembro' : 'miembros'}`}
                  </span>
                  <strong>{r.equipoPct}%</strong>
                </div>
                <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.equipoPct}>
                  <span style={{ width: `${r.equipoPct}%` }} />
                </div>
              </div>
            )}
          </a>
        ))}
      </section>

      <section class="stack">
        <h2>🤝 Proyectos donde me invitaron</h2>
        {joined.length === 0 && <p class="muted">Cuando un amigo te invite, su proyecto aparecerá aquí.</p>}
        {joined.map((r) => (
          <a href={`/i?c=${r.inviteSlug}`} class="card room-item row between" key={r.roomId}>
            <span class="row">
              {r.owner.picture && <img src={r.owner.picture} alt="" class="avatar" referrerpolicy="no-referrer" />}
              <span>
                <strong>{r.nombre}</strong>
                <span class="small muted"> · de {r.owner.name}</span>
              </span>
            </span>
            <span class={JOINED[r.estado].cls}>{JOINED[r.estado].label}</span>
          </a>
        ))}
      </section>
    </div>
  );
}
