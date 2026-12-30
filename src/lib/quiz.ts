// Preguntas del quiz. Son situacionales a propósito: la IA deduce el perfil de cómo responde la persona.
export type Question =
  | { id: string; kind: 'text'; emoji: string; q: string; placeholder?: string; optional?: boolean }
  | { id: string; kind: 'choice'; emoji: string; q: string; options: string[]; optional?: boolean }
  | { id: string; kind: 'chips'; emoji: string; q: string; options: string[]; extra?: string; optional?: boolean };

export const QUIZ: Question[] = [
  {
    id: 'intro',
    kind: 'text',
    emoji: '🎮',
    q: 'Preséntate como personaje de videojuego: ¿quién eres, qué estudiaste y en qué has trabajado?',
    placeholder: 'Dev full stack con 10+ años, ingeniero electrónico, 2 años en petróleo, técnico mecánico…',
  },
  {
    id: 'crisis',
    kind: 'choice',
    emoji: '🔥',
    q: 'Lunes 9 a. m., se cae todo en la empresa. ¿Qué haces primero?',
    options: [
      'Abro un Excel y saco números',
      'Llamo a quien sepa del tema',
      'Me arremango y lo arreglo yo',
      'Calmo al equipo y reparto tareas',
      'Busco la oportunidad escondida',
    ],
  },
  {
    id: 'favores',
    kind: 'text',
    emoji: '🙋',
    q: '¿Qué es lo que tus amigos SIEMPRE te piden que les ayudes?',
    placeholder: 'Que les revise el crédito hipotecario, que les arme una web…',
  },
  {
    id: 'mundos',
    kind: 'chips',
    emoji: '🌎',
    q: '¿En qué mundos te mueves como pez en el agua?',
    options: [
      'Tecnología', 'Finanzas y bancos', 'Bienes raíces', 'Comida y restaurantes', 'Comercio exterior',
      'Gobierno y política', 'Salud', 'Educación', 'Marketing y redes', 'Industria', 'Energía y petróleo', 'Legal',
    ],
    extra: '¿Otro?',
  },
  {
    id: 'agenda',
    kind: 'chips',
    emoji: '📇',
    q: 'Tu agenda secreta: ¿a quién le escribes hoy y te contesta?',
    options: [
      'Banqueros', 'Abogados', 'Contadores', 'Proveedores en el extranjero', 'Agentes aduanales',
      'Funcionarios públicos', 'Inversionistas', 'Influencers y medios', 'Desarrolladores',
      'Dueños de restaurantes', 'Constructoras e inmobiliarias',
    ],
    extra: 'Detalla (ej. "agentes aduanales en Manzanillo")',
  },
  {
    id: 'idiomas',
    kind: 'chips',
    emoji: '🗣️',
    q: '¿En qué idiomas podrías cerrar un trato?',
    options: ['Español', 'Inglés', 'Portugués', 'Mandarín', 'Francés', 'Alemán', 'Quechua'],
    extra: '¿Otro?',
  },
  {
    id: 'ciudad',
    kind: 'text',
    emoji: '📍',
    q: '¿Dónde vives y con qué otras ciudades o países tienes conexión?',
    placeholder: 'Vivo en Lima; tengo familia en Madrid y viajo seguido a Santiago',
  },
  {
    id: 'diezk',
    kind: 'choice',
    emoji: '💸',
    q: 'Te regalan USD 10 000 para emprender mañana. ¿Qué haces?',
    options: [
      'Los meto todos al negocio',
      'Valido la idea con 500 y guardo el resto',
      'Busco socios para duplicarlo',
      'Uff, prefiero no arriesgar',
    ],
  },
  {
    id: 'capital',
    kind: 'choice',
    emoji: '🏦',
    q: 'Siendo honesto, ¿cuánto capital propio podrías poner?',
    options: ['Ninguno, pongo sudor', 'Algo pequeño', 'Una cantidad media', 'Puedo invertir en serio'],
  },
  {
    id: 'tiempo',
    kind: 'choice',
    emoji: '⏰',
    q: '¿Cuánto tiempo REAL le puedes meter por semana?',
    options: ['Menos de 5 h', '5 a 10 h', '10 a 20 h', 'Más de 20 h', 'Full time'],
  },
  {
    id: 'sueno',
    kind: 'text',
    emoji: '🚀',
    q: '¿Qué negocio harías aunque al inicio nadie te pagara?',
    placeholder: 'Una dark kitchen, algo inmobiliario, software…',
  },
  {
    id: 'odio',
    kind: 'text',
    emoji: '🙅',
    q: '¿Qué tarea odias tanto que se la darías a un socio sin pensarlo?',
    placeholder: 'Vender por teléfono, los trámites…',
    optional: true,
  },
];

export const MIN_ANSWERS = 6;
