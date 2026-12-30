import { useEffect, useRef, useState } from 'preact/hooks';
import { navigate } from 'astro:transitions/client';
import { api } from '../lib/api';
import { session } from '../lib/session';
import { goHome } from '../lib/home';

// Tipos mínimos de Google Identity Services
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(opts: { client_id: string; callback: (r: { credential: string }) => void }): void;
          renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
        };
      };
    };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';

function loadGsi(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('No se pudo cargar Google Sign-In'));
    document.head.appendChild(s);
  });
}

export default function GoogleLogin() {
  const btn = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session.token) {
      afterLogin();
      return;
    }
    loadGsi()
      .then(() => {
        window.google!.accounts.id.initialize({
          client_id: import.meta.env.PUBLIC_GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            setLoading(true);
            setError(null);
            try {
              const { token, user } = await api.loginWithGoogle(credential);
              session.login(token, user);
              afterLogin();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setLoading(false);
            }
          },
        });
        window.google!.accounts.id.renderButton(btn.current!, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
        });
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div class="stack center">
      <div ref={btn} />
      {loading && <p class="muted">Entrando…</p>}
      {error && <p class="error">{error}</p>}
    </div>
  );
}

function afterLogin() {
  const invite = session.pendingInvite;
  if (invite) {
    session.pendingInvite = null;
    navigate(`/i?c=${encodeURIComponent(invite)}`);
  } else goHome();
}
