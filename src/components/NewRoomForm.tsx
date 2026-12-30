import { useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { api, type Negocio } from '../lib/api';
import { session } from '../lib/session';
import { useAuth, splitList } from './useAuth';
import { generateSecret } from '../lib/secret';
import { CreatorKeyHelp } from './KeySecretHelp';

interface NegocioDraft {
  descripcion: string;
  roles: string;
  experto: boolean;
}

const emptyNegocio = (): NegocioDraft => ({ descripcion: '', roles: '', experto: false });

/**
 * Paso 1 de un proyecto: negocios + API key + secret. Es la ÚNICA vez que viaja la API key: el back pule los textos
 * con ella y la guarda cifrada con el secret. Desde aquí el navegador solo recuerda el secret (en esta pestaña).
 * Los pasos 2 (roles) y 3 (quiz) siguen en el dashboard del proyecto.
 */
export default function NewRoomForm() {
  const user = useAuth();
  const [nombre, setNombre] = useState('');
  const [negocios, setNegocios] = useState<NegocioDraft[]>([emptyNegocio()]);
  const [apiKey, setApiKey] = useState('');
  const [secret, setSecret] = useState(generateSecret);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const updateNegocio = <K extends keyof NegocioDraft>(i: number, field: K, value: NegocioDraft[K]) =>
    setNegocios(negocios.map((n, j) => (j === i ? { ...n, [field]: value } : n)));

  const submit = async (e: Event) => {
    e.preventDefault();
    if (secret.trim().length < 12) return setError('El secret debe tener al menos 12 caracteres.');
    setSaving(true);
    setError(null);
    try {
      const payload: Negocio[] = negocios
        .filter((n) => n.descripcion.trim())
        .map((n) => ({ descripcion: n.descripcion.trim(), rolesBuscados: splitList(n.roles), creadorEsExperto: n.experto }));
      const room = await api.createRoom(nombre, payload, apiKey.trim(), secret.trim());
      setApiKey(''); // la key ya está cifrada en el servidor: aquí se olvida
      session.setRoomSecret(room._id, secret.trim());
      // El dashboard muestra el secret una sola vez para que lo copies
      sessionStorage.setItem(`pmm.newSecret.${room._id}`, secret.trim());
      navigate(`/rooms/ver?id=${room._id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form class="card stack" onSubmit={submit}>
      <ol class="progress-steps small" aria-label="Pasos">
        <li class="on">1. Tus negocios</li>
        <li>2. Roles</li>
        <li>3. Quiz</li>
        <li>4. Invitar</li>
      </ol>

      <label>
        Nombre de tu proyecto
        <input required maxLength={80} value={nombre} onInput={(e) => setNombre((e.target as HTMLInputElement).value)}
          placeholder="La mafia de los viernes" />
      </label>
      <p class="muted small">👀 Tus amigos verán este nombre: si no quieres que adivinen el negocio, no lo pongas aquí.</p>

      <fieldset class="stack">
        <legend>¿Qué negocios quieres armar?</legend>
        <p class="muted small">Esto solo lo ves tú y la IA: tus amigos responderán un quiz sin saber de qué se trata.</p>
        {negocios.map((n, i) => (
          <div class="card inner stack" key={i}>
            <label>
              Negocio #{i + 1}
              <textarea required maxLength={400} rows={2} value={n.descripcion}
                onInput={(e) => updateNegocio(i, 'descripcion', (e.target as HTMLTextAreaElement).value)}
                placeholder="Importadora de electrónicos desde China. Soy contador y llevo la parte fiscal." />
            </label>
            <label>
              Roles que buscas (separados por coma)
              <input maxLength={200} value={n.roles}
                onInput={(e) => updateNegocio(i, 'roles', (e.target as HTMLInputElement).value)}
                placeholder="agente aduanal, habla mandarín, contactos en Arequipa" />
            </label>
            <label class="check">
              <input type="checkbox" checked={n.experto}
                onChange={(e) => updateNegocio(i, 'experto', (e.target as HTMLInputElement).checked)} />
              <span>🎓 Tengo experiencia trabajando en este rubro</span>
            </label>
            {negocios.length > 1 && (
              <button type="button" class="btn btn-small btn-ghost" onClick={() => setNegocios(negocios.filter((_, j) => j !== i))}>
                Quitar
              </button>
            )}
          </div>
        ))}
        {negocios.length < 3 && (
          <button type="button" class="btn btn-ghost" onClick={() => setNegocios([...negocios, emptyNegocio()])}>
            + Agregar otro negocio
          </button>
        )}
      </fieldset>

      <fieldset class="stack">
        <legend>Tu API key y tu secret</legend>
        <CreatorKeyHelp />
        <label>
          API key
          <input required type="password" autoComplete="off" value={apiKey}
            onInput={(e) => setApiKey((e.target as HTMLInputElement).value)} placeholder="AIza…" />
        </label>
        <label>
          Secret del proyecto
          <div class="row">
            <input required minLength={12} value={secret} class="mono"
              onInput={(e) => setSecret((e.target as HTMLInputElement).value)} />
            <button type="button" class="btn btn-ghost" onClick={() => setSecret(generateSecret())} aria-label="Generar otro">🎲</button>
          </div>
        </label>
        <p class="muted small">
          ✍️ Anótalo ahora o usa uno que recuerdes (mínimo 12 caracteres). Te lo mostraremos otra vez al crear el proyecto.
        </p>
      </fieldset>

      <p class="muted small">
        ✍️ Al crear, la IA corrige la redacción del nombre y de tus negocios. Lo que escribiste tal cual solo lo ves tú.
      </p>
      <button class="btn" disabled={saving}>{saving ? 'La IA está puliendo tus textos…' : 'Crear proyecto →'}</button>
      {error && <p class="error">{error}</p>}
    </form>
  );
}
