import { useState } from 'preact/hooks';
import { api } from '../lib/api';
import { session } from '../lib/session';
import { generateSecret } from '../lib/secret';
import { OwnerSecretHelp, HowToGetKey } from './KeySecretHelp';

interface Props {
  roomId: string;
  secret: string | null;
  onSecret: (secret: string | null) => void;
  /** Se generó un secret nuevo: hay que mostrarlo una vez (el anterior deja de servir). */
  onNewSecret: (secret: string) => void;
}

/**
 * El creador usa la IA de su proyecto con su secret, que vive solo en esta pestaña (sessionStorage).
 * Su API key nunca se guarda en el navegador. Si perdió el secret, pega una key y se genera un secret nuevo.
 */
export default function OwnerSecretGate({ roomId, secret, onSecret, onNewSecret }: Props) {
  const [mode, setMode] = useState<'enter' | 'lost'>('enter');
  const [value, setValue] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [newSecret, setNewSecret] = useState(generateSecret);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Con el secret activo no se muestra nada aquí: copiarlo u olvidarlo está junto al link de invitación.
  if (secret) return null;

  const unlock = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const s = value.trim();
      await api.checkSecret(roomId, s);
      session.setRoomSecret(roomId, s);
      onSecret(s);
      setValue('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.setRoomKey(roomId, apiKey.trim(), newSecret);
      setApiKey(''); // la key se usó en esa petición y se olvida
      session.setRoomSecret(roomId, newSecret);
      onSecret(newSecret);
      onNewSecret(newSecret);
      setNewSecret(generateSecret());
      setMode('enter');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'lost')
    return (
      <form class="card stack" onSubmit={regenerate}>
        <strong>🔑 Perdí mi secret</strong>
        <p class="small muted">
          No guardamos tu secret, así que no se puede recuperar. Pega tu API key de Gemini (la de siempre u otra) y la
          ciframos con un <strong>secret nuevo</strong>. Tu key no se queda en el navegador.
        </p>
        <p class="small">
          ⚠️ El secret anterior dejará de funcionar: pásale el nuevo a quien aún no responde. Las respuestas y
          evaluaciones que ya existen se conservan.
        </p>
        <label>
          API key de Gemini
          <input required type="password" autoComplete="off" value={apiKey} placeholder="AIza…"
            onInput={(e) => setApiKey((e.target as HTMLInputElement).value)} />
        </label>
        <HowToGetKey />
        <label>
          Tu nuevo secret
          <div class="row">
            <input required minLength={12} class="mono" value={newSecret}
              onInput={(e) => setNewSecret((e.target as HTMLInputElement).value)} />
            <button type="button" class="btn btn-ghost" onClick={() => setNewSecret(generateSecret())} aria-label="Generar otro">🎲</button>
          </div>
        </label>
        {error && <p class="error">{error}</p>}
        <div class="row">
          <button type="button" class="btn btn-ghost" onClick={() => { setMode('enter'); setError(null); }}>Cancelar</button>
          <button class="btn" disabled={busy}>{busy ? 'Guardando…' : 'Generar secret nuevo'}</button>
        </div>
      </form>
    );

  return (
    <form class="card stack" onSubmit={unlock}>
      <strong>🔒 Escribe el secret de este proyecto</strong>
      <p class="small muted">
        Es la contraseña que elegiste al crear el proyecto. Con él, la IA te ayuda a armar roles y quiz y a evaluar a tus
        amigos.
      </p>
      <div class="row">
        <input required class="mono" value={value} placeholder="xxxx-xxxx-xxxx-xxxx" aria-label="Secret del proyecto"
          onInput={(e) => setValue((e.target as HTMLInputElement).value)} />
        <button class="btn" disabled={busy}>{busy ? '…' : 'Desbloquear'}</button>
      </div>
      {error && <p class="error">{error}</p>}
      <OwnerSecretHelp />
      <button type="button" class="link-btn small" onClick={() => { setMode('lost'); setError(null); }}>
        Perdí mi secret
      </button>
    </form>
  );
}
