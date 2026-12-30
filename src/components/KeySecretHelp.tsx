/**
 * Explica la key y el secret en lenguaje simple, para alguien que llega por primera vez.
 * Responde lo que esa persona se pregunta: qué es, para qué sirve, quién lo usa, cuándo se pide y qué pasa si lo pierde.
 */

const AI_STUDIO = 'https://aistudio.google.com/apikey';

export function HowToGetKey() {
  return (
    <details class="help-more">
      <summary>¿Cómo consigo una API key? (gratis, 1 minuto)</summary>
      <ol>
        <li>Entra a <a href={AI_STUDIO} target="_blank" rel="noopener">Google AI Studio</a> con tu cuenta de Google.</li>
        <li>Toca <strong>“Create API key”</strong>.</li>
        <li>Cópiala: es un texto largo que empieza con <code>AIza…</code>. Pégala aquí.</li>
      </ol>
    </details>
  );
}

/** Para el creador del proyecto: la primera vez que ve los campos. */
export function CreatorKeyHelp() {
  return (
    <div class="help card inner stack">
      <strong>¿Cómo funciona? En 30 segundos</strong>
      <dl class="help-grid">
        <div>
          <dt>🔑 API key</dt>
          <dd>
            Es tu acceso a la IA de Google (Gemini). La IA de tu proyecto la usa para corregir textos, armar el quiz y
            evaluar a tus amigos. Es gratis hasta cierto límite diario. <strong>La pegas una sola vez</strong>, al crear el proyecto.
          </dd>
        </div>
        <div>
          <dt>🔒 Secret</dt>
          <dd>
            Es la contraseña de tu proyecto. Guardamos tu key <strong>bajo llave</strong> y solo el secret la abre. Nosotros no
            guardamos el secret: <strong>anótalo</strong>. Si lo pierdes, creas otro pegando tu key de nuevo.
          </dd>
        </div>
        <div>
          <dt>🔗 Link</dt>
          <dd>
            Es la puerta de tu proyecto. Tus amigos entran con el link y usan el secret para enviar sus respuestas. Eso
            gasta un poquito de tu key, con un límite por día.
          </dd>
        </div>
      </dl>
      <p class="small">
        👉 <strong>Regla de oro:</strong> manda el link y el secret por separado (por ejemplo, el link al grupo y el
        secret por mensaje privado a cada amigo).
      </p>
      <HowToGetKey />
    </div>
  );
}

/** Para el creador cuando entra a su proyecto y el secret no está en esta pestaña. */
export function OwnerSecretHelp() {
  return (
    <details class="help-more">
      <summary>¿Por qué me lo pide otra vez?</summary>
      <ul class="small">
        <li>
          Por seguridad, el secret solo se recuerda <strong>mientras esta pestaña esté abierta</strong>. Es la contraseña
          que elegiste (o que te generamos) al crear el proyecto.
        </li>
        <li>
          Es la <strong>única llave</strong> de la API key de este proyecto. Tu key está guardada bajo llave y nadie puede
          usarla sin el secret: ni tus amigos, ni quien entre a tu cuenta, ni nosotros.
        </li>
        <li>
          Si olvidas el secret, tu key queda inservible: <strong>se pierde junto con él</strong>. No es un error: es lo que
          la protege.
        </li>
        <li>
          ¿No lo anotaste? Toca “Perdí mi secret”, pega tu API key y te damos uno nuevo. A los amigos que aún no
          respondan tendrás que pasarles el nuevo.
        </li>
      </ul>
    </details>
  );
}

/** Para el invitado, al enviar sus respuestas. */
export function GuestSecretHelp({ owner }: { owner: string }) {
  return (
    <div class="help card inner stack small">
      <p>
        🔒 <strong>El secret</strong> es una clave que te pasa {owner}, por mensaje. Con ella, la IA de su proyecto corrige la
        redacción de tus respuestas. <strong>A ti no te cuesta nada.</strong>
      </p>
      <p>¿No lo tienes? Pídeselo a {owner}. Si tienes tu propia API key de Gemini, también puedes usarla. No la guardamos.</p>
      <HowToGetKey />
    </div>
  );
}
