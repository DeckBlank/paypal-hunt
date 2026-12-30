import { useState } from 'preact/hooks';
import { api, type Profile } from '../lib/api';
import { splitList } from './useAuth';

export const EMPTY_PROFILE: Profile = {
  profesion: '',
  experiencia: '',
  skills: [],
  idiomas: [],
  ciudad: '',
  contactos: '',
  capital: 'ninguno',
  horasSemana: 5,
  intereses: '',
};

const MAX = 400; // límite por campo: menos costo y menos espacio para prompt injection

interface Props {
  initial?: Profile | null;
  onSaved: (p: Profile) => void;
  onCancel?: () => void;
}

/** Revisión/edición manual del perfil (lo que generó la IA o lo ya guardado). */
export default function ProfileForm({ initial, onSaved, onCancel }: Props) {
  const [p, setP] = useState<Profile>({ ...EMPTY_PROFILE, ...initial });
  const [skills, setSkills] = useState(p.skills.join(', '));
  const [idiomas, setIdiomas] = useState(p.idiomas.join(', '));
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Profile>(k: K) => (e: Event) =>
    setP({ ...p, [k]: (e.target as HTMLInputElement).value });

  const submit = async (e: Event) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const saved = await api.saveMyProfile({
        ...p,
        horasSemana: Number(p.horasSemana),
        skills: splitList(skills),
        idiomas: splitList(idiomas),
      });
      onSaved(saved);
    } catch (err) {
      setStatus({ kind: 'error', msg: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form class="card stack" onSubmit={submit}>
      <label>
        Profesión / a qué te dedicas
        <input required maxLength={120} value={p.profesion} onInput={set('profesion')} placeholder="Contador público" />
      </label>
      <label>
        Experiencia relevante
        <textarea maxLength={MAX} rows={3} value={p.experiencia} onInput={set('experiencia')}
          placeholder="8 años en despacho fiscal, llevo contabilidad de 3 importadoras" />
      </label>
      <label>
        Skills (separados por coma)
        <input maxLength={MAX} value={skills} onInput={(e) => setSkills((e.target as HTMLInputElement).value)}
          placeholder="impuestos, Excel, negociación" />
      </label>
      <label>
        Idiomas (separados por coma)
        <input maxLength={120} value={idiomas} onInput={(e) => setIdiomas((e.target as HTMLInputElement).value)}
          placeholder="español, inglés, mandarín" />
      </label>
      <label>
        Ciudad / país donde vives
        <input maxLength={120} value={p.ciudad} onInput={set('ciudad')} placeholder="Monterrey, México" />
      </label>
      <label>
        Contactos o redes que podrías aportar
        <textarea maxLength={MAX} rows={2} value={p.contactos} onInput={set('contactos')}
          placeholder="Conozco agentes aduanales en Manzanillo" />
      </label>
      <div class="row">
        <label>
          Capital disponible
          <select value={p.capital} onChange={set('capital')}>
            <option value="ninguno">Ninguno</option>
            <option value="bajo">Bajo</option>
            <option value="medio">Medio</option>
            <option value="alto">Alto</option>
          </select>
        </label>
        <label>
          Horas por semana
          <input type="number" min={0} max={80} value={p.horasSemana} onInput={set('horasSemana')} />
        </label>
      </div>
      <label>
        ¿Qué te gustaría emprender?
        <textarea maxLength={MAX} rows={2} value={p.intereses} onInput={set('intereses')} />
      </label>
      <label>
        Arquetipo
        <input maxLength={60} value={p.arquetipo ?? ''} onInput={set('arquetipo')} placeholder="El Ejecutor Numérico" />
      </label>
      <label>
        Superpoder
        <input maxLength={160} value={p.superpoder ?? ''} onInput={set('superpoder')} />
      </label>
      <div class="row">
        {onCancel && <button type="button" class="btn btn-ghost" onClick={onCancel}>Cancelar</button>}
        <button class="btn" disabled={saving}>{saving ? 'Guardando…' : 'Guardar perfil'}</button>
      </div>
      {status && <p class={status.kind === 'ok' ? 'ok' : 'error'}>{status.msg}</p>}
    </form>
  );
}
