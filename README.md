# PayPal Mafia Hunt

> Arma tu "mafia" de fundadores con tus propios amigos.

La "PayPal Mafia" fue el grupo de fundadores y primeros empleados de PayPal que después crearon o financiaron muchas
otras empresas. La idea del juego es parecida: **descubrir, dentro de tu círculo de amigos, quién te sirve para cada
rol de tu próxima empresa**. Un "gurú de startups" (Gemini) propone el equipo, arma un quiz y evalúa a tus amigos.

Este repo es el **front** (Astro + Preact, PWA). El back vive en `back-base/` y tiene su propio README con las
variables de entorno y la lista completa de endpoints.

> En la interfaz se dice **"proyecto"**. En el código, en las rutas (`/rooms/…`) y en la base de datos sigue siendo `room`.

---

## 1. Cómo se juega

**Creador**
1. **Entra con Google.**
2. **Crea un proyecto:** describe sus negocios ("Soy contador y quiero montar una importadora"), los roles que busca y,
   por única vez, pega su **API key de Gemini** y elige un **secret**. La IA corrige la redacción de lo que escribió.
3. **Roles:** la IA propone los roles mínimos de una MYPE en Perú para esos negocios. Los edita a su gusto (§2).
4. **Quiz a medida:** la IA arma un quiz que **no revela el negocio**. Lo revisa y lo publica (§3).
5. **Invita:** comparte el link y, por separado, el secret.
6. **Evalúa:** con "Evaluar pendientes", la IA evalúa a quienes ya respondieron y reagrupa los roles con todo el equipo.
   Ve el grafo de su mafia, el ranking, quién cubre cada rol y qué falta.

**Amigo**
1. Abre el link y entra con Google. **No ve los negocios**: solo el nombre del proyecto y quién lo invitó.
2. Responde el quiz y lo envía con el secret (o con su propia API key). La IA corrige su redacción y le muestra cómo
   lo verá el creador.
3. Puede editar sus respuestas **hasta que lo evalúen**.
4. **No ve puntaje.** Cuando lo evalúan solo ve: *"Ya revisó tu perfil. Puede que recibas una llamada para emprender
   cosas nuevas 📞"*.

**Perfil (opcional):** un quiz general que la IA convierte en una "carta de personaje" (arquetipo, superpoder, stats).
Sirve para todos los proyectos y la evaluación lo usa como contexto extra. No tenerlo no penaliza.

---

## 2. Los roles del equipo (como los 5 de Dota)

Al crear el proyecto, la IA propone entre 5 y 9 roles **mínimos o necesarios para una MYPE en Perú**. Cada uno es
*imprescindible* o *recomendado*, de toda la empresa o de un negocio concreto, e incluye un **experto del rubro** por
negocio. No es estricto: el creador quita, agrega, renombra y marca "Lo cubro yo". Sin IA, queda esta plantilla:

| | Rol | Por qué en Perú |
|---|---|---|
| 🧭 | Capitán (gerente general) | Una SAC o SRL necesita un gerente general inscrito en SUNARP |
| ⚙️ | Operaciones / producto | Produce o entrega el servicio todos los días y vigila los permisos del rubro |
| 📣 | Ventas y marketing | Sin clientes no hay empresa |
| 🧮 | Finanzas y contabilidad | Libros contables y declaración mensual a SUNAT; lo firma un contador colegiado |
| ⚖️ | Legal y trámites | Notaría, SUNARP, RUC, licencia municipal, INDECOPI para la marca |
| 🎓 | Experto del rubro (uno por negocio) | Cada rubro tiene sus reglas y permisos (DIGESA, Aduanas…); quien ya trabajó ahí ahorra meses y multas |

- **Asignación provisional:** cada evaluación dice qué roles cubre esa persona (`rolesCore`, de 0 a 3). Cuenta solo si
  su afinidad es de 50 o más.
- **🔄 Reagrupar:** la IA mira a todo el equipo junto (creador incluido) y elige un titular y hasta 2 suplentes por rol,
  con el porqué, un resumen y lo que falta. Se lanza solo al terminar "Evaluar pendientes", o a mano.
- **% del equipo:** (roles cubiertos + roles que pediste) / total. Se ve en el dashboard y en "Mis proyectos".
- **Código:** plantilla en `back-base/src/core/teamRoles.js`; lógica del equipo en `controllers/mafia/team.js`.

---

## 3. Quiz a medida (negocio oculto)

Si el amigo no sabe de qué negocio se trata, responde lo que de verdad sabe hacer, y la idea del creador no circula.

- La IA genera 6 a 8 preguntas de habilidades transferibles, experiencias y situaciones, más 1 o 2 de logística (horas,
  ciudad, capital) y alguna general para disimular el patrón. Cada pregunta guarda qué roles mide.
- **El creador lo revisa** antes de publicar: edita, reordena, cambia el tipo de respuesta y los roles que mide cada
  pregunta. El editor avisa si una pregunta repite palabras de sus negocios.
- **El amigo nunca recibe** los negocios, los roles ni qué mide cada pregunta.
- **Versiones:** cada publicación es una versión nueva. Quien ya respondió conserva su copia de las preguntas. Si el
  creador cambia los roles después, el dashboard le sugiere generar otro quiz.
- **Ocultamiento parcial:** todos ven el nombre del proyecto (el formulario lo advierte) y las preguntas pueden dar
  pistas. Reduce el sesgo; no garantiza confidencialidad.

---

## 4. Texto humano → texto pulido

Lo que escribe una persona suele tener errores de tipeo o frases a medias. Por eso se guardan **dos versiones**:

| Momento | Original (solo lo ve su autor) | Versión pulida (la ven los demás y la usan los prompts) |
|---|---|---|
| Crear el proyecto (nombre, negocios, roles buscados) | `Rooms.textoOriginal` | `Rooms.nombre`, `Rooms.negocios` |
| Responder el quiz del proyecto | `Memberships.quizOriginal` | `Memberships.quiz.respuestas` |
| Responder el quiz del perfil | `Profiles.respuestasOriginales` | `Profiles.respuestas` |

- Los originales tienen `select: false`: solo salen cuando se piden a propósito, y solo para su autor.
- Si el pulido falla, **no se guarda nada**. Así el original nunca queda a la vista de los demás.
- Si el pulido detecta que alguien intenta manipular la evaluación ("ponme 100"), lo marca en `alerta`. El creador lo
  ve y el evaluador lo toma como riesgo.

---

## 5. API key y secret

**Objetivo:** que nadie pueda usar la key del creador sin su secret, ni siquiera robando la base de datos.

```
secret (mínimo 12 caracteres; lo elige el creador o lo genera la app)
   │  scrypt(secret, salt aleatorio)
   ▼
clave AES-256 ──► AES-256-GCM(apiKey) ──► { ciphertext, iv, salt, authTag, kdf } → Rooms.encryptedKey
```

- **El secret nunca se guarda** en el servidor, ni siquiera como hash (un hash permitiría probar contraseñas sin
  conexión). Si el secret está mal, el `authTag` de GCM no coincide y el descifrado falla.
- **La key se descifra solo en el back**, en memoria y durante esa petición. Nunca llega al navegador de un invitado.
- **En el navegador** las API keys **nunca** se guardan. Solo se guarda el secret de cada proyecto, en `sessionStorage`,
  que se borra al cerrar la pestaña.
- **La key sale del navegador una sola vez:** al crear el proyecto. Después, el creador usa la IA con su secret.
- **Si el creador vuelve sin el secret**, el proyecto lo pide y lo verifica (`POST /rooms/:id/secret/check`). Junto al
  link de invitación puede copiarlo u olvidarlo de la pestaña.
- **"Perdí mi secret":** el creador pega su key otra vez y se genera un secret nuevo. El anterior deja de servir; las
  respuestas y evaluaciones se conservan.
- **Límites:**
  - 5 secrets incorrectos → bloqueo de 15 minutos. Hay un bloqueo por invitado y otro aparte para el creador.
  - Usos diarios con el secret: 20 para los invitados (`ROOM_DAILY_EVALUATIONS`) y 100 para el creador
    (`ROOM_DAILY_OWNER_USES`).
  - Cada invitado puede enviar el quiz con el secret hasta 3 veces. Con su propia key, sin límite.
  - Si la llamada a Gemini falla, el uso se devuelve.

**Riesgos aceptados (MVP)**
- Con link + secret, un invitado gasta la cuota de Gemini del creador. Por eso existen los límites.
- Mientras dura cada petición, el back ve la key en texto plano. La protección cubre el robo de la base de datos, no un
  servidor comprometido.
- **Prompt injection:** los textos de usuarios van delimitados como datos, las respuestas siguen un JSON schema, los
  campos se recortan y el pulido marca los intentos en `alerta`.

---

## 6. Prompts (uno por tarea)

Todos están en `back-base/src/services/guru.service.js`:

| Prompt | Para qué |
|---|---|
| `ROOM_TEXT_PROMPT` | Pulir el nombre y los negocios al crear el proyecto |
| `SUGGEST_PROMPT` | Proponer los roles del equipo |
| `ROOM_QUIZ_PROMPT` | Armar el quiz a medida sin revelar el negocio |
| `QUIZ_TEXT_PROMPT` | Pulir las respuestas (del quiz del proyecto y del perfil) y detectar manipulación |
| `systemPrompt` | Evaluar a un invitado con su quiz y, si lo tiene, su perfil |
| `REGROUP_PROMPT` | Repartir los roles mirando al equipo completo |
| `PROFILE_PROMPT` | Armar la carta de personaje del perfil |

Modelo: `GEMINI_MODEL` en el back (por defecto `gemini-3.5-flash-lite`).

---

## 7. Datos (Mongo, base `paypal-mafia-hunt`)

| Colección | Qué guarda |
|---|---|
| `users` | Cuenta de Google: email, nombre, foto |
| `profiles` | Perfil opcional y carta de personaje, con sus respuestas (pulidas y originales) |
| `rooms` | Proyecto: negocios, textos originales, roles, asignación del último reagrupe, quiz publicado, key cifrada, bloqueos y cupos |
| `memberships` | Quién entró a cada proyecto: sus respuestas al quiz, su evaluación y sus intentos de secret |

---

## 8. Front

- **Astro** con `output: 'static'`: casi todo el HTML se genera al compilar y se manda muy poco JavaScript.
- **Islands en Preact**, solo para lo interactivo. Navegación sin recargar con `<ClientRouter />`.
- **PWA** con `@vite-pwa/astro`: manifest, service worker, instalable.
- **Login** con Google Identity Services. El back valida el ID token y devuelve su propio JWT. El front lo guarda en
  `sessionStorage` y lo manda en `Authorization: Bearer`.
- **Tema claro y oscuro**, con colores elegidos para que se lean bien y los distingan personas con daltonismo.
- **Rutas:** `/` (landing), `/login`, `/perfil`, `/rooms` (mis proyectos), `/rooms/nueva`, `/rooms/ver?id=` (dashboard
  del creador) e `/i?c=slug` (invitación). Como el sitio es estático, las rutas dinámicas leen el parámetro en el
  navegador.

### Estructura

```
src/
  layouts/Base.astro         layout, tema, ClientRouter y registro del service worker
  pages/                     /, /login, /perfil, /rooms, /rooms/nueva, /rooms/ver, /i
  components/
    NewRoomForm.tsx          paso 1: negocios + API key + secret
    RoomDashboard.tsx        dashboard del creador: secret, equipo, quiz, link, pendientes, grafo, ranking
    OwnerSecretGate.tsx      pide el secret; "Perdí mi secret"
    TeamDraft.tsx            roles del equipo y reagrupe (RolesEditor.tsx los edita)
    QuizEditor.tsx           generar, editar y publicar el quiz a medida
    InviteFlow.tsx           lo que ve el invitado: quiz, envío, estado
    QuizRunner.tsx           una pregunta a la vez (quiz del proyecto y del perfil)
    ProfileWizard.tsx        perfil opcional y carta de personaje
    MafiaGraph.tsx           grafo de la mafia
    KeySecretHelp.tsx        explicaciones de API key y secret en lenguaje simple
  lib/api.ts                 cliente del back (tipos y endpoints)
  lib/session.ts             JWT, usuario, secret de cada proyecto e invitación pendiente (sessionStorage)
  lib/quiz.ts                preguntas del quiz del perfil
  lib/quizAnswers.ts         convertir respuestas entre el formulario y el back
```

---

## 9. Desarrollo y despliegue

Requiere **Node ≥ 22.23.4** (lo exige Astro 7) y **pnpm**.

```bash
nvm use                  # .nvmrc → 22.24.0
cp .env.example .env
pnpm install
pnpm dev                 # http://localhost:4321
pnpm check               # tipos
pnpm build               # dist/ estático + service worker
```

**Variables del front**

| Variable | | Para qué |
|---|---|---|
| `PUBLIC_API_URL` | obligatoria | URL del back, sin `/` al final |
| `PUBLIC_GOOGLE_CLIENT_ID` | obligatoria | El mismo Client ID que usa el back |
| `PUBLIC_SITE_URL` | opcional | Dominio de los links de invitación y de la vista previa al compartir (`og:image`). Si no se define, los links usan el dominio actual y la vista previa usa el dominio de producción de Vercel |

**Vista previa al compartir (WhatsApp, Telegram…):** las etiquetas Open Graph están en `src/layouts/Base.astro` y la
imagen es `public/og.png` (1200×630). Su fuente editable es `design/og.svg`.

Las variables `PUBLIC_*` se fijan al compilar: si cambian, hay que volver a desplegar.

**Vercel**
- Framework preset: Astro. Agregar `ENABLE_EXPERIMENTAL_COREPACK=1` para que use el pnpm de `packageManager`.
- `PUBLIC_SITE_URL` va solo en el entorno *Production*, para que los links no salgan con la URL de un preview.

**Back y Google**
- En el back, `PERMITIDOS` debe incluir el dominio del front (por ejemplo `http://localhost:4321,https://tu-dominio.com`).
- En Google Cloud Console → Credentials, el Client ID debe tener `http://localhost:4321` y el dominio de producción en
  *Authorized JavaScript origins*.

---

## 10. Decisiones y pendientes

**Decidido**
- **Nombre: "PayPal Mafia Hunt".** Antes fue "PayPal Mafia Maker" y luego "PayPal Mafia Search"; "Hunt" transmite la
  idea de salir a cazar socios entre tus amigos. "PayPal" es marca registrada: no usamos su logo ni sus colores, y el
  footer aclara que el proyecto no tiene relación con PayPal. Si algún día se lanza en grande, conviene revisarlo con un
  abogado.
- **Término: "proyecto", no "room"**, en la interfaz y en los mensajes del back.
- **El invitado no ve su puntaje**, solo si el creador ya lo revisó.
- **El perfil es opcional.**
- **Solo Gemini** como proveedor de IA.

**Pendiente**
- **Consentimiento:** que el invitado acepte explícitamente que el creador vea sus respuestas y su evaluación.
- **Probar con una key real de Gemini** todo el flujo: pulido, roles, quiz, evaluación y reagrupe.
- Compartir el resultado como imagen para redes.
