import { STAT_LABELS, type Profile, type Stats } from '../lib/api';

/** "Carta de personaje": arquetipo, superpoder y stats 0-10 como barras. */
export default function ProfileCard({ profile, name, picture }: { profile: Profile; name?: string; picture?: string }) {
  const stats = profile.stats;
  return (
    <article class="card char-card stack">
      <header class="row">
        {picture ? (
          <img src={picture} alt="" class="avatar big" referrerpolicy="no-referrer" />
        ) : (
          <span class="avatar big initials">{(name ?? '?').slice(0, 1)}</span>
        )}
        <div>
          <div class="muted small">{name}</div>
          <h2 class="gold">{profile.arquetipo || profile.profesion}</h2>
          {profile.frase && <p class="small quote">“{profile.frase}”</p>}
        </div>
      </header>

      {profile.superpoder && (
        <p>
          <strong>⚡ Superpoder:</strong> {profile.superpoder}
        </p>
      )}

      {stats && (
        <dl class="stats">
          {(Object.keys(STAT_LABELS) as (keyof Stats)[]).map((k) => (
            <div class="stat" key={k}>
              <dt>{STAT_LABELS[k]}</dt>
              <dd>
                <span class="bar" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={stats[k]}
                  aria-label={STAT_LABELS[k]}>
                  <span style={{ width: `${stats[k] * 10}%` }} />
                </span>
                <span class="stat-num">{stats[k]}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      {profile.skills.length > 0 && (
        <div class="tags">{profile.skills.map((s) => <span class="tag" key={s}>{s}</span>)}</div>
      )}

      <div class="small muted char-meta">
        {profile.ciudad && <span>📍 {profile.ciudad}</span>}
        {profile.idiomas.length > 0 && <span>🗣️ {profile.idiomas.join(', ')}</span>}
        <span>⏰ {profile.horasSemana} h/sem</span>
        <span>💰 capital {profile.capital}</span>
      </div>
    </article>
  );
}
