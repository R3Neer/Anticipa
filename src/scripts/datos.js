/* ================= SVGs FIJOS PARA EMOCIONES Y VALORACIÓN DEL DIARIO ================= */
const emotionSVGs = {
  Neutral: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#eee5d9" stroke="#514954" stroke-width="3.5"/><circle cx="22" cy="25" r="3.2" fill="#282638"/><circle cx="42" cy="25" r="3.2" fill="#282638"/><path d="M22 43h20" stroke="#514954" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  'Muy mal': `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffd6d6" stroke="#b82e2e" stroke-width="3.5"/><circle cx="22" cy="25" r="3.2" fill="#202d2a"/><circle cx="42" cy="25" r="3.2" fill="#202d2a"/><path d="M18 19l8 4M46 19l-8 4" stroke="#202d2a" stroke-width="3" stroke-linecap="round"/><path d="M20 46c3.5-6 20.5-6 24 0" fill="none" stroke="#b82e2e" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  Mal: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffe8cc" stroke="#c76a00" stroke-width="3.5"/><circle cx="22" cy="25" r="3.2" fill="#202d2a"/><circle cx="42" cy="25" r="3.2" fill="#202d2a"/><path d="M22 44c3-3.5 17-3.5 20 0" fill="none" stroke="#c76a00" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  Bien: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#e2f3e8" stroke="#315b4b" stroke-width="3.5"/><circle cx="22" cy="25" r="3.2" fill="#202d2a"/><circle cx="42" cy="25" r="3.2" fill="#202d2a"/><path d="M21 39c3.5 4.5 18.5 4.5 22 0" fill="none" stroke="#315b4b" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  'Muy bien': `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#cbe6d4" stroke="#1f6e43" stroke-width="3.5"/><path d="M18 25c2-3 6-3 8 0M38 25c2-3 6-3 8 0" fill="none" stroke="#202d2a" stroke-width="3" stroke-linecap="round"/><path d="M19 37c3 9 23 9 26 0z" fill="#1f6e43" stroke="#1f6e43" stroke-width="2" stroke-linejoin="round"/></svg>`,
  Alegría: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#fff3bf" stroke="#d99b00" stroke-width="3.5"/><circle cx="22" cy="25" r="3" fill="#202d2a"/><circle cx="42" cy="25" r="3" fill="#202d2a"/><path d="M20 37c3.5 7 20.5 7 24 0" fill="none" stroke="#d99b00" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  Tranquilidad: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#dbeafe" stroke="#2b7de9" stroke-width="3.5"/><path d="M18 26h8M38 26h8" stroke="#202d2a" stroke-width="3" stroke-linecap="round"/><path d="M23 40c3 3 15 3 18 0" fill="none" stroke="#2b7de9" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  Nervios: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#f3e8ff" stroke="#7e22ce" stroke-width="3.5"/><circle cx="22" cy="25" r="3.5" fill="#202d2a"/><circle cx="42" cy="25" r="3.5" fill="#202d2a"/><path d="M19 42l4-3 4 3 4-3 4 3 4-3 4 3" fill="none" stroke="#7e22ce" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  Sorpresa: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffedd5" stroke="#ea580c" stroke-width="3.5"/><circle cx="22" cy="23" r="3" fill="#202d2a"/><circle cx="42" cy="23" r="3" fill="#202d2a"/><circle cx="32" cy="42" r="6" fill="none" stroke="#ea580c" stroke-width="3.5"/></svg>`,
};

/* ================= MULTI-USUARIO DI ASIGNADOS AL TUTOR ================= */
const diUsers = [
  {
    id: 'carlos',
    name: 'Carlos',
    tutorName: 'Laura',
    profile: {
      format: 'facil',
      textSize: 'normal',
      detail: 'simple',
      visual: 'si',
    },
    events: [
      {
        id: 'prado',
        name: 'Excursión al Museo del Prado',
        date: 'Viernes 4 de diciembre',
        day: '04',
        kind: 'pendientes',
        coverTerm: 'museo',
        coverImg: '',
        steps: [
          {
            title: 'Nos encontramos en el centro',
            when: 'Viernes 4 de diciembre a las 09:00.',
            where: 'En la entrada del centro.',
            who: 'Con Laura y tu grupo.',
            question: '¿Dónde espero?',
            answer:
              'Espera a Laura sentado en los bancos de la entrada del centro. Ella pasará lista a las 09:00.',
          },
          {
            title: 'Entramos en el museo',
            when: 'Viernes 4 de diciembre a las 10:15.',
            where: 'Por la Puerta de Velázquez.',
            who: 'Con Laura y tu grupo.',
            question: '¿Por dónde entramos?',
            answer: 'Entramos por la Puerta de Velázquez.',
          },
          {
            title: 'Vemos los cuadros',
            when: 'Viernes 4 de diciembre a las 11:00.',
            where: 'En las salas del museo.',
            who: 'Con Laura y tu grupo.',
            question: '¿Qué vamos a ver?',
            answer: 'Vamos a ver cuadros con Laura.',
          },
          {
            title: 'Comemos juntos',
            when: 'Viernes 4 de diciembre a las 13:00.',
            where: 'En la zona de descanso.',
            who: 'Con Laura y tu grupo.',
            question: '¿Dónde comemos?',
            answer: 'Comemos en la zona de descanso.',
          },
          {
            title: 'Llegamos al centro',
            when: 'Viernes 4 de diciembre por la tarde.',
            where: 'En la entrada del centro.',
            who: 'Con Laura y tu grupo.',
            question: '¿Cómo volvemos?',
            answer: 'Volvemos al centro en el autobús.',
          },
        ],
      },
      {
        id: 'parque',
        name: 'Paseo por el parque',
        date: 'Lunes 7 de diciembre',
        day: '07',
        kind: 'pendientes',
        coverTerm: 'parque',
        coverImg: '',
        steps: [
          {
            title: 'Entramos en el parque',
            when: 'Lunes 7 de diciembre a las 11:00.',
            where: 'Por la entrada principal.',
            who: 'Con Laura y tu grupo.',
            question: '¿Qué llevo?',
            answer: 'Lleva una botella de agua.',
          },
          {
            title: 'Vemos las luces del parque',
            when: 'Lunes 7 de diciembre a las 20:15.',
            where: 'Por el camino del estanque.',
            who: 'Con Laura y tu grupo.',
            question: '¿Qué vamos a ver?',
            answer: 'Vamos a ver las luces con Laura.',
          },
        ],
      },
      {
        id: 'biblioteca',
        name: 'Visita a la biblioteca',
        date: 'Martes 24 de noviembre',
        day: '24',
        kind: 'pasados',
        coverTerm: 'biblioteca',
        coverImg: '',
        steps: [
          {
            title: 'Visitamos la biblioteca',
            when: 'Martes 24 de noviembre a las 10:00.',
            where: 'En la biblioteca del barrio.',
            who: 'Con Laura y tu grupo.',
            question: '¿Qué hicimos?',
            answer: 'Vimos libros y nos enseñaron la biblioteca.',
          },
        ],
      },
    ],
  },
  {
    id: 'maria',
    name: 'María',
    tutorName: 'Laura',
    profile: {
      format: 'visual',
      textSize: 'grande',
      detail: 'simple',
      visual: 'si',
    },
    events: [
      {
        id: 'piscina',
        name: 'Clase de natación',
        date: 'Jueves 3 de diciembre',
        day: '03',
        kind: 'pendientes',
        coverTerm: 'piscina',
        coverImg: '',
        steps: [
          {
            title: 'Llegamos al polideportivo',
            when: 'Jueves 3 de diciembre a las 16:30.',
            where: 'En la puerta principal.',
            who: 'Con Laura y tus compañeros.',
            question: '¿Qué llevo?',
            answer: 'Lleva tu mochila con bañador y toalla.',
          },
          {
            title: 'Entramos a la piscina',
            when: 'Jueves 3 de diciembre a las 17:00.',
            where: 'En la piscina pequeña.',
            who: 'Con el monitor y Laura.',
            question: '¿Quién estará conmigo?',
            answer: 'Laura estará fuera mirando y el monitor en el agua.',
          },
        ],
      },
      {
        id: 'cine',
        name: 'Tarde de cine',
        date: 'Domingo 29 de noviembre',
        day: '29',
        kind: 'pasados',
        coverTerm: 'cine',
        coverImg: '',
        steps: [
          {
            title: 'Vimos una película',
            when: 'Domingo 29 de noviembre a las 18:00.',
            where: 'En los cines del centro.',
            who: 'Con Laura.',
            question: '¿Qué vimos?',
            answer: 'Vimos una película de aventuras.',
          },
        ],
      },
    ],
  },
];

const exampleParticipantEvents = structuredClone(diUsers[0].events);

function addExampleForecasts() {
  const forecasts = {
    prado: ['clear', 'cloudy', null, 'rain', 'storm'],
    parque: ['cloudy', 'clear'],
  };
  for (const user of diUsers) {
    for (const event of user.events) {
      forecasts[event.id]?.forEach((value, index) => {
        const step = event.steps[index];
        if (value && step && step.forecast === undefined) step.forecast = value;
      });
    }
  }
}

let currentSession = null;
let activeDI = diUsers[0];
let eventFilter = 'pendientes';
let selectedEvent = activeDI.events[0];
let stepIndex = 0;
let diaryIndex = 0;
const eventAlerts = new Map([
  [
    'carlos:prado',
    {
      id: 'alert-bus-prado',
      title: 'Retraso detectado en el autobús de regreso',
      detail:
        'El servicio de transporte informa de un retraso de 30 minutos en la línea del Museo del Prado (nueva hora estimada: 14:30).',
      stepIndex: 4,
      suggestedTime: '14:30',
      suggestedNote: 'Esperamos en la zona de descanso con Laura.',
      resolved: false,
    },
  ],
]);

const positionsByEvent = new Map();
const records = new Map();
const corrections = new Map();
const diaries = new Map();

function makeStep(overrides = {}) {
  return {
    type: 'actividad',
    title: '',
    start: '09:00',
    end: '10:00',
    place: '',
    origin: '',
    dest: '',
    aiNeedsReview: false,
    aiResolved: false,
    aiNote: '',
    ...overrides,
  };
}

let draft = {
  name: '',
  date: '',
  who: '',
  coverImg: '',
  coverTerm: '',
  steps: [
    makeStep({
      title: 'Llegada y encuentro',
      start: '09:00',
      end: '09:30',
      place: 'Entrada principal',
      aiNeedsReview: true,
      aiResolved: false,
      aiNote: 'Indicar punto de espera visible y aseos cercanos en la entrada.',
    }),
    makeStep({
      title: 'Actividad principal',
      start: '09:30',
      end: '11:00',
      place: 'Sala de actividades',
      aiNeedsReview: false,
      aiResolved: false,
      aiNote: '',
    }),
  ],
  materials: [],
  notes: '',
};
