import type { Negocio, RoomRole } from '../lib/api';

interface Props {
  roles: RoomRole[];
  creadorRoles: string[];
  negocios: Negocio[];
  onChange: (roles: RoomRole[], creadorRoles: string[]) => void;
}

const newRole = (): RoomRole => ({
  id: `rol-${Math.random().toString(36).slice(2, 7)}`,
  emoji: '🧩',
  nombre: '',
  cargo: '',
  descripcion: '',
  porQuePeru: '',
  prioridad: 'imprescindible',
  negocioIndex: null,
});

const short = (s: string, n = 28) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Lista editable de roles del equipo: la IA propone, el creador decide (no es estricto). */
export default function RolesEditor({ roles, creadorRoles, negocios, onChange }: Props) {
  const update = (i: number, patch: Partial<RoomRole>) =>
    onChange(roles.map((r, j) => (j === i ? { ...r, ...patch } : r)), creadorRoles);
  const remove = (i: number) =>
    onChange(roles.filter((_, j) => j !== i), creadorRoles.filter((id) => id !== roles[i].id));
  const toggleMine = (id: string, on: boolean) =>
    onChange(roles, on ? [...new Set([...creadorRoles, id])] : creadorRoles.filter((x) => x !== id));

  return (
    <div class="stack roles-editor">
      {roles.map((r, i) => (
        <div class="card inner role-row" key={r.id}>
          <div class="row">
            <input class="emoji-input" maxLength={4} value={r.emoji} aria-label="Emoji"
              onInput={(e) => update(i, { emoji: (e.target as HTMLInputElement).value })} />
            <input required maxLength={60} value={r.nombre} placeholder="Nombre del rol" aria-label="Nombre del rol"
              onInput={(e) => update(i, { nombre: (e.target as HTMLInputElement).value })} />
            <button type="button" class="btn btn-small btn-ghost" aria-label={`Quitar ${r.nombre}`} onClick={() => remove(i)}>✕</button>
          </div>
          {r.descripcion && <p class="small muted">{r.descripcion}</p>}
          {r.porQuePeru && <p class="small muted">🇵🇪 {r.porQuePeru}</p>}
          <div class="row wrap small">
            <select value={r.prioridad} aria-label="Prioridad"
              onChange={(e) => update(i, { prioridad: (e.target as HTMLSelectElement).value as RoomRole['prioridad'] })}>
              <option value="imprescindible">Imprescindible</option>
              <option value="recomendado">Recomendado</option>
            </select>
            <select value={r.negocioIndex ?? ''} aria-label="Para qué negocio"
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                update(i, { negocioIndex: v === '' ? null : Number(v) });
              }}>
              <option value="">Toda la empresa</option>
              {negocios.map((n, k) => <option value={k} key={k}>Solo: {short(n.descripcion)}</option>)}
            </select>
            <label class="check">
              <input type="checkbox" checked={creadorRoles.includes(r.id)}
                onChange={(e) => toggleMine(r.id, (e.target as HTMLInputElement).checked)} />
              <span>Lo cubro yo</span>
            </label>
          </div>
        </div>
      ))}
      {roles.length < 12 && (
        <button type="button" class="btn btn-ghost" onClick={() => onChange([...roles, newRole()], creadorRoles)}>
          + Agregar rol
        </button>
      )}
    </div>
  );
}
