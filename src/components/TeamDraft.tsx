import { useState } from 'preact/hooks';
import { api, type AiAuth, type Negocio, type RoomRole, type Team, type TeamPlayer, type TeamRole } from '../lib/api';
import { NEGOCIO_COLORS } from './MafiaGraph';
import RolesEditor from './RolesEditor';

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function Avatar({ p }: { p: TeamPlayer }) {
  return p.picture ? (
    <img src={p.picture} alt="" class="avatar" referrerpolicy="no-referrer" />
  ) : (
    <span class="avatar initials">{initials(p.name)}</span>
  );
}

interface Props {
  roomId: string;
  team: Team;
  negocios: Negocio[];
  onSelect: (userId: string) => void;
  onChanged: () => void;
  /** Secret del proyecto en esta pestaña (sin él no se puede usar la IA). */
  secret: string | null;
}

type Action = 'regroup' | 'suggest';
type Panel = null | { kind: 'edit' };

const isGlobal = (r: RoomRole) => r.negocioIndex === null || r.negocioIndex === undefined;
const toRoomRole = ({ cubiertoPor: _c, creadorLoCubre: _m, porque: _p, ...r }: TeamRole): RoomRole => r;

/**
 * El equipo del proyecto: roles que propuso la IA al crearlo (o la plantilla base), editables por el creador.
 * Tras evaluar amigos, "Reagrupar con IA" reasigna titular y suplentes de cada rol mirando a todo el equipo.
 */
export default function TeamDraft({ roomId, team, negocios, onSelect, onChanged, secret }: Props) {
  const { resumen, reagrupe } = team;
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ roles: RoomRole[]; creadorRoles: string[] } | null>(null);

  const openEditor = (roles?: RoomRole[], creadorRoles?: string[]) => {
    setDraft({
      roles: roles ?? team.core.map(toRoomRole),
      creadorRoles: creadorRoles ?? team.core.filter((r) => r.creadorLoCubre).map((r) => r.id),
    });
    setPanel({ kind: 'edit' });
  };

  const run = async (action: Action, auth: AiAuth) => {
    setBusy(action);
    setError(null);
    try {
      if (action === 'regroup') {
        await api.regroup(roomId, auth);
        setPanel(null);
        onChanged();
      } else {
        const s = await api.suggestRoles({ roomId }, auth);
        openEditor(s.roles, s.creadorRoles);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const start = (action: Action) => {
    if (secret) run(action, { secret });
    else setError('Primero desbloquea el proyecto con tu secret (arriba).');
  };

  const saveDraft = async () => {
    if (!draft) return;
    const roles = draft.roles.filter((r) => r.nombre.trim());
    if (roles.length < 2) return setError('Deja al menos 2 roles.');
    setBusy('save');
    setError(null);
    try {
      await api.saveRoles(roomId, roles, draft.creadorRoles.filter((id) => roles.some((r) => r.id === id)));
      setPanel(null);
      setDraft(null);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const toggleMine = async (r: TeamRole) => {
    setBusy(r.id);
    setError(null);
    try {
      await api.setCreatorRole(roomId, r.id, !r.creadorLoCubre);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const globales = team.core.filter(isGlobal);
  const porNegocio = team.core.filter((r) => !isGlobal(r));

  const renderSlot = (r: TeamRole) => {
    const [first, ...rest] = r.cubiertoPor;
    const color = isGlobal(r) ? undefined : NEGOCIO_COLORS[r.negocioIndex!];
    return (
      <li key={r.id} class={`slot card ${first ? 'filled' : 'empty'} ${color ? 'expert' : ''}`}
        style={color ? { borderTopColor: color } : undefined}>
        {r.prioridad === 'recomendado' && <span class="slot-prio">recomendado</span>}
        <div class="slot-emoji" aria-hidden="true">{r.emoji}</div>
        <strong>{r.nombre}</strong>
        {r.cargo && <small class="muted">{r.cargo}</small>}

        {first ? (
          <button type="button" class="slot-player" disabled={first.esCreador}
            onClick={() => onSelect(first.userId)}>
            <Avatar p={first} />
            <span class="slot-name">{first.esCreador ? 'Tú' : first.name.split(' ')[0]}</span>
            {first.score !== null && <span class="estado estado-evaluado">{first.score}</span>}
          </button>
        ) : (
          <span class="slot-vacante">Vacante</span>
        )}
        {rest.length > 0 && (
          <small class="muted" title={rest.map((p) => (p.esCreador ? 'Tú' : p.name)).join(', ')}>
            suplente{rest.length > 1 ? 's' : ''}: {rest.map((p) => (p.esCreador ? 'tú' : p.name.split(' ')[0])).join(', ')}
          </small>
        )}
        {(!first || first.esCreador || r.creadorLoCubre) && (
          <button type="button" class="link-btn small" disabled={busy === r.id} onClick={() => toggleMine(r)}>
            {r.creadorLoCubre ? 'Ya no lo cubro' : 'Lo cubro yo'}
          </button>
        )}

        {(r.porque || r.descripcion || r.porQuePeru) && (
          <details class="slot-why">
            <summary>¿Por qué?</summary>
            {r.porque && <p>🤖 {r.porque}</p>}
            {r.descripcion && <p>{r.descripcion}</p>}
            {r.porQuePeru && <p><strong>🇵🇪</strong> {r.porQuePeru}</p>}
          </details>
        )}
      </li>
    );
  };

  return (
    <section class="stack">
      <div class="row between team-head">
        <h2>Tu equipo</h2>
        <span class="team-pct" aria-label={`Equipo ${team.pct}% completo`}>{team.pct}%</span>
      </div>
      <div class="progress big" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={team.pct}>
        <span style={{ width: `${team.pct}%` }} />
      </div>
      <p class="muted small">
        Imprescindibles {resumen.imprescindiblesDone}/{resumen.imprescindiblesTotal} · todos los roles{' '}
        {resumen.coreDone}/{resumen.coreTotal}
        {resumen.espTotal > 0 && <> · roles que pediste {resumen.espDone}/{resumen.espTotal}</>}
        {' '}· {team.fuente === 'ia' ? 'roles de tu proyecto' : 'plantilla base: revísalos con ✏️ Editar roles'}
      </p>

      <div class="row wrap">
        <button type="button" class="btn" disabled={!!busy} onClick={() => start('regroup')}>
          {busy === 'regroup' ? 'Reagrupando… 🤔' : '🔄 Reagrupar con IA'}
          {reagrupe.nuevas > 0 && <span class="pill-new">{reagrupe.nuevas} nuevo{reagrupe.nuevas > 1 ? 's' : ''}</span>}
        </button>
        {team.fuente !== 'ia' && (
          <button type="button" class="btn btn-ghost" disabled={!!busy} onClick={() => start('suggest')}>
            {busy === 'suggest' ? 'Pensando… 🤔' : '✨ Proponer roles con IA'}
          </button>
        )}
        <button type="button" class="btn btn-ghost" disabled={!!busy} onClick={() => openEditor()}>
          ✏️ Editar roles
        </button>
      </div>
      <p class="muted small">
        {reagrupe.fecha
          ? <>Último reagrupe: {new Date(reagrupe.fecha).toLocaleString()}{reagrupe.nuevas > 0 ? " ·" : ""}{reagrupe.nuevas > 0 && ' hay evaluados nuevos desde entonces, reagrupa.'}</>
          : <>Asignación provisional (cuenta quien tiene {team.umbral}+ de afinidad). Cuando tus amigos se evalúen, reagrupa para que la IA reparta los roles mirando a todo el equipo.</>}
      </p>

      {panel?.kind === 'edit' && draft && (
        <div class="card stack">
          <div class="row between wrap">
            <h3>Roles del proyecto</h3>
            <button type="button" class="btn btn-small btn-ghost" disabled={!!busy} onClick={() => start('suggest')}>
              {busy === 'suggest' ? 'Pensando… 🤔' : '✨ Que la IA los proponga de nuevo'}
            </button>
          </div>
          <p class="muted small">No es estricto: quita, agrega o renombra. Guardar reinicia la asignación (vuelve a reagrupar después).</p>
          <RolesEditor roles={draft.roles} creadorRoles={draft.creadorRoles} negocios={negocios}
            onChange={(roles, creadorRoles) => setDraft({ roles, creadorRoles })} />
          <div class="row">
            <button type="button" class="btn btn-ghost" onClick={() => { setPanel(null); setDraft(null); }}>Cancelar</button>
            <button type="button" class="btn" disabled={!!busy} onClick={saveDraft}>
              {busy === 'save' ? 'Guardando…' : 'Guardar roles'}
            </button>
          </div>
        </div>
      )}

      {error && <p class="error">{error}</p>}

      {reagrupe.fecha && (reagrupe.resumen || reagrupe.faltantes?.length) && (
        <div class="card inner regroup-summary">
          {reagrupe.resumen && <p>🤖 {reagrupe.resumen}</p>}
          {reagrupe.faltantes && reagrupe.faltantes.length > 0 && (
            <p class="small"><strong>Te falta:</strong> {reagrupe.faltantes.join(' · ')}</p>
          )}
        </div>
      )}

      {globales.length > 0 && (
        <>
          <h3 class="small muted upper">Para toda la empresa</h3>
          <ol class="draft">{globales.map(renderSlot)}</ol>
        </>
      )}

      {porNegocio.length > 0 && (
        <>
          <h3 class="small muted upper">Por negocio · incluye al experto de cada rubro</h3>
          <ol class="draft">{porNegocio.map(renderSlot)}</ol>
        </>
      )}

      {team.especificos.length > 0 && (
        <>
          <h3 class="small muted upper">Roles que pediste</h3>
          <ul class="tags">
            {team.especificos.map((r) => {
              const p = r.cubiertoPor[0];
              return (
                <li key={`${r.negocioIndex}-${r.rol}`} class={`tag role-tag ${p ? '' : 'tag-missing'}`}
                  title={negocios[r.negocioIndex]?.descripcion}>
                  <span class="swatch" style={{ background: NEGOCIO_COLORS[r.negocioIndex] }} aria-hidden="true" />
                  {p ? '✓' : '○'} {r.rol}
                  {p && <span class="muted"> · {p.esCreador ? 'tú' : p.name.split(' ')[0]}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
