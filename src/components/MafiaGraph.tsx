import { useMemo, useState } from 'preact/hooks';
import type { Member, RoomDetail } from '../lib/api';

/**
 * Grafo radial de la mafia:
 *   centro = creador · anillo interno = negocios (color por negocio) · afuera = amigos.
 * Más cerca del negocio y línea más gruesa = más afinidad (score).
 * Los roles que nadie cubre aparecen como nodos fantasma punteados.
 *
 * Colores: tokens --neg-1..3 (global.css), validados para daltonismo y ≥ 3:1 en modo claro y oscuro (máx. 3 negocios).
 */
export const NEGOCIO_COLORS = ['var(--neg-1)', 'var(--neg-2)', 'var(--neg-3)'];

const SIZE = 640;
const C = SIZE / 2;
const HUB_R = 120; // radio del anillo de negocios
const NEAR = 200; // distancia al centro con score 100 (deja aire para la etiqueta del negocio)
const FAR = 285; // distancia al centro con score 0

const polar = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
};
const pct = (v: number) => `${(v / SIZE) * 100}%`;
const short = (s: string, n = 28) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

interface Props {
  room: RoomDetail;
  missingByNegocio: string[][];
  selected: string | null;
  onSelect: (userId: string | null) => void;
}

export default function MafiaGraph({ room, missingByNegocio, selected, onSelect }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const n = room.negocios.length || 1;
  const sector = 360 / n;

  const layout = useMemo(() => {
    const hubs = room.negocios.map((neg, i) => ({
      i,
      label: short(neg.descripcion),
      angle: -90 + i * sector,
      ...polar(n === 1 ? 0 : HUB_R, -90 + i * sector),
    }));

    const evaluated = room.members.filter((m) => m.evaluacion);
    const pending = room.members.filter((m) => !m.evaluacion);

    // Amigos agrupados por el negocio al que más suman, repartidos dentro del sector de ese negocio
    const friends: { m: Member; hub: number; x: number; y: number; score: number }[] = [];
    const ghosts: { role: string; hub: number; x: number; y: number }[] = [];
    hubs.forEach((hub) => {
      const group = evaluated
        .filter((m) => Math.min(m.evaluacion!.negocioIndex ?? 0, n - 1) === hub.i)
        .sort((a, b) => b.evaluacion!.score - a.evaluacion!.score);
      const roles = missingByNegocio[hub.i]?.slice(0, 3) ?? [];
      const slots = group.length + roles.length;
      // Reparto parejo y centrado en el eje del negocio; con pocos nodos no se abren de más
      const spread = n === 1 ? 330 : sector * 0.85;
      const step = slots > 1 ? Math.min(spread / (slots - 1), n === 1 ? 60 : 34) : 0;
      const angleFor = (k: number) => hub.angle + (k - (slots - 1) / 2) * step;
      group.forEach((m, k) => {
        const score = m.evaluacion!.score;
        const r = FAR - ((FAR - NEAR) * score) / 100;
        friends.push({ m, hub: hub.i, score, ...polar(r, angleFor(k)) });
      });
      roles.forEach((role, k) => ghosts.push({ role, hub: hub.i, ...polar(FAR - 10, angleFor(group.length + k)) }));
    });

    return { hubs, friends, ghosts, pending };
  }, [room, missingByNegocio, n, sector]);

  const active = hover ?? selected;
  const hovered = layout.friends.find((f) => f.m.user._id === hover);

  return (
    <div class="graph-wrap">
      {n > 1 && (
        <ul class="legend" aria-label="Negocios">
          {room.negocios.map((neg, i) => (
            <li key={i}>
              <span class="swatch" style={{ background: NEGOCIO_COLORS[i] }} />
              {short(neg.descripcion, 40)}
            </li>
          ))}
        </ul>
      )}

      <div class="graph" role="group" aria-label="Grafo de afinidad de tu mafia" onClick={() => onSelect(null)}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          {/* guías: anillos de afinidad */}
          {[NEAR, (NEAR + FAR) / 2, FAR].map((r) => (
            <circle key={r} cx={C} cy={C} r={r} class="guide" />
          ))}
          {n > 1 &&
            layout.hubs.map((h) => (
              <line key={`h${h.i}`} x1={C} y1={C} x2={h.x} y2={h.y} style={{ stroke: NEGOCIO_COLORS[h.i] }} stroke-width={2} />
            ))}
          {layout.ghosts.map((g, k) => {
            const hub = layout.hubs[g.hub];
            return <line key={`g${k}`} x1={hub.x} y1={hub.y} x2={g.x} y2={g.y} class="ghost-edge" />;
          })}
          {layout.friends.map((f) => {
            const hub = layout.hubs[f.hub];
            const dim = active && active !== f.m.user._id;
            return (
              <line key={f.m.user._id} x1={hub.x} y1={hub.y} x2={f.x} y2={f.y}
                style={{ stroke: NEGOCIO_COLORS[f.hub] }} stroke-width={1 + f.score / 25} stroke-linecap="round"
                opacity={dim ? 0.2 : 0.85} class="edge" />
            );
          })}
        </svg>

        {/* Nodos en HTML (permite <img> con referrerpolicy y foco de teclado) */}
        <div class="node owner" style={{ left: pct(C), top: pct(C) }} title={`${room.owner.name}${room.owner.arquetipo ? ` · ${room.owner.arquetipo}` : ''}`}>
          {room.owner.picture ? (
            <img src={room.owner.picture} alt="" referrerpolicy="no-referrer" />
          ) : (
            <span>{initials(room.owner.name)}</span>
          )}
          <span class="crown" aria-hidden="true">👑</span>
          <span class="sr-only">{room.owner.name} (tú)</span>
        </div>

        {n > 1 &&
          layout.hubs.map((h) => (
            <div key={`hub${h.i}`} class="node hub" title={room.negocios[h.i].descripcion}
              style={{ left: pct(h.x), top: pct(h.y), borderColor: NEGOCIO_COLORS[h.i] }}>
              <span class="hub-label">{h.label}</span>
            </div>
          ))}

        {layout.ghosts.map((g, k) => (
          <div key={`ghost${k}`} class="node ghost" style={{ left: pct(g.x), top: pct(g.y) }} title={`Falta: ${g.role}`}>
            <span>?</span>
            <div class="node-label"><small>{short(g.role, 22)}</small></div>
          </div>
        ))}

        {layout.friends.map((f, i) => (
          <button key={f.m.user._id} type="button"
            class={`node friend ${active === f.m.user._id ? 'active' : ''} ${active && active !== f.m.user._id ? 'dim' : ''}`}
            style={{ left: pct(f.x), top: pct(f.y), borderColor: NEGOCIO_COLORS[f.hub], animationDelay: `${i * 70}ms` }}
            aria-label={`${f.m.user.name}: ${f.score} puntos, ${f.m.evaluacion!.rolSugerido}`}
            onMouseEnter={() => setHover(f.m.user._id)} onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(f.m.user._id)} onBlur={() => setHover(null)}
            onClick={(e) => { e.stopPropagation(); onSelect(f.m.user._id); }}>
            {f.m.user.picture ? <img src={f.m.user.picture} alt="" referrerpolicy="no-referrer" /> : <span>{initials(f.m.user.name)}</span>}
            <span class="badge">{f.score}</span>
            <div class="node-label"><strong>{short(f.m.user.name, 16)}</strong></div>
          </button>
        ))}

        {hovered && (
          <div class="graph-tip" style={{ left: pct(hovered.x), top: pct(hovered.y) }} role="tooltip">
            <strong>{hovered.m.user.name}</strong>
            <span class="tip-score">{hovered.score} / 100</span>
            <span>{hovered.m.evaluacion!.rolSugerido}</span>
            <span class="muted">{short(room.negocios[hovered.hub]?.descripcion ?? '', 40)}</span>
          </div>
        )}
      </div>

      <p class="muted small center-text">
        Más cerca y línea más gruesa = más afinidad. Los <span class="ghost-inline">?</span> son roles que aún te faltan.
      </p>
    </div>
  );
}
