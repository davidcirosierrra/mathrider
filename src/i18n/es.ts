/** Castellano: el idioma de referencia. Los demás tienen que tener lo mismo. */
export const es = {
  languageName: 'Castellano',

  common: {
    close: 'Cerrar',
    home: 'Inicio',
    levels: 'Fases',
    play: 'Jugar',
    help: 'Ayuda',
    settings: 'Ajustes',
    share: 'Compartir',
    seeEnding: 'Ver el final',
    record: 'Récord',
    time: 'Tiempo',
    points: 'Puntos',
    attempts: 'Intentos',
    stars: 'Estrellas',
    equation: 'Ecuación',
    starsOf: (earned: number) => `${earned} de 3 estrellas`,
    piecesOf: (count: number, total: number) =>
      `Ecuación: ${count} de ${total} trozos`,
  },

  home: {
    tagline: 'Una aventura matemática',
    score: 'Puntuación',
    start: 'Comenzar expedición',
  },

  rotate: 'Gira el móvil',

  map: {
    title: 'Mapa de expedición',
    world: (number: number) => `Mundo ${number}`,
    level: (number: number, name: string, stars: number) =>
      `Fase ${number}: ${name}, ${stars} de 3 estrellas`,
  },

  hud: {
    level: (number: string) => `Fase ${number}`,
    levelOf: (number: string, total: number) => `Fase ${number} de ${total}`,
    pointsShort: 'Pts',
    attemptsShort: 'Int',
    menu: 'Menú',
    resume: 'Seguir',
    soundOff: 'Quitar sonido',
    soundOn: 'Poner sonido',
    fullscreen: 'Pantalla completa',
    windowed: 'Ver en ventana',
    undo: 'Deshacer',
    stop: 'Parar',
    repeatShot: 'Repetir el último tiro',
    cancelShot: 'Soltar = cancelar',
    pullToLaunch: 'Tira del orbe para lanzar',
    rotateStage: 'Girar el escenario; un toque lo centra',
    rotateStageHint: 'Arrastra para girar el escenario, toca para centrarlo',
  },

  result: {
    defeatLabel: 'Derrota',
    defeat: '¡Derrota!',
    winLabel: 'Fase completa',
    win: '¡Fase completa!',
    newRecord: '¡Récord!',
    retry: 'Reintentar',
    next: 'Siguiente',
  },

  ending: {
    title: '¡Enhorabuena!',
    subtitle: 'Moebius ha cruzado los cinco templos sobre tus ecuaciones',
    incomplete: 'Ecuación sin completar',
    end: 'Fin',
    equations: 'Ecuaciones',
  },

  segment: {
    tabs: 'Tramos f(x)',
    letter: 'T',
    profile: 'Perfil f(x)',
    gapFormula: 'Hueco (sin puente · salto libre)',
    gapHint:
      'Este tramo queda completamente abierto para saltar sobre trampas.',
    sliders: 'Ajustar con deslizadores',
    height: 'Altura',
    shift: 'Desplazar',
    width: 'Ancho',
    start: 'Inicio',
    end: 'Fin',
    range: 'Tramo X',
    rangeStart: 'Inicio X del tramo',
    rangeEnd: 'Fin X del tramo',
    customInput: 'Ecuación libre del tramo',
  },

  /** `a` y `b` son los nombres de los dos deslizadores de cada función. */
  kinds: {
    line: { name: 'Recta', short: 'm·x', a: 'Pendiente', b: '' },
    sin: { name: 'Seno', short: 'sin', a: 'Amplitud', b: 'Frecuencia' },
    cos: { name: 'Coseno', short: 'cos', a: 'Amplitud', b: 'Frecuencia' },
    parabola: {
      name: 'Parábola',
      short: 'x²',
      a: 'Curvatura',
      b: 'Inclinación',
    },
    tanh: { name: 'Tanh', short: 'tanh', a: 'Desnivel', b: 'Suavidad' },
    gap: { name: 'Salto', short: 'Hueco', a: '', b: '' },
    custom: { name: 'Libre', short: 'f(x)', a: '', b: '' },
  },

  errors: {
    inSegment: (number: number, message: string) =>
      `Tramo ${number}: ${message}`,
    loading: 'Cargando las fórmulas…',
    loadFailed:
      'No se han podido cargar las fórmulas. Vuelve a entrar en la fase.',
    empty: 'Escribe una ecuación f(x) para generar el terreno.',
    notAllowed:
      'Expresión no permitida: usa solo una fórmula matemática en función de x.',
    unknownSymbol: (symbol: string) =>
      `Símbolo no reconocido: "${symbol}". Usa x y funciones estándar (sin, cos, sqrt, etc.).`,
    notANumber: 'La ecuación debe devolver un número real.',
    syntax: (detail: string) => `Error de sintaxis: ${detail}`,
    undefinedHere: 'La función no existe entre los extremos de este tramo.',
  },

  help: {
    pages: { launch: 'El tiro', segment: 'El tramo' },
    fromLevel: (number: number) => `Desde la fase ${number}`,
    steps: {
      pull: {
        label: 'Tirar',
        touch: 'Tira de Moebius hacia atrás y suelta',
        mouse: 'Tira de Moebius hacia atrás y suelta',
      },
      gravity: {
        label: 'Gravedad',
        touch: 'Baja la pesa: más gravedad',
        mouse: 'Baja la pesa: más gravedad',
      },
      bounce: {
        label: 'Rebote',
        touch: 'Toca a Moebius y sube el aro: más rebote',
        mouse: 'Pulsa a Moebius y sube el aro: más rebote',
      },
      height: {
        label: 'Altura',
        touch: 'Un dedo arriba o abajo',
        mouse: 'Arrastra arriba o abajo',
      },
      edge: {
        label: 'Extremo',
        touch: 'Un dedo a los lados, cerca del extremo',
        mouse: 'Arrastra a los lados, cerca del extremo',
      },
      shift: {
        label: 'Desplazar',
        touch: 'Un dedo a los lados, en el centro',
        mouse: 'Arrastra a los lados, en el centro',
      },
      shape: {
        label: 'Forma',
        touch: 'Dos dedos arriba o abajo',
        mouse: 'Mayúsculas y rueda',
      },
      frequency: {
        label: 'Frecuencia',
        touch: 'Dos dedos a los lados',
        mouse: 'En el panel de abajo',
      },
      width: { label: 'Ancho', touch: 'Pellizca a los lados', mouse: 'Rueda' },
      kind: { label: 'Función', touch: 'Doble toque', mouse: 'Doble clic' },
    },
  },

  settings: {
    language: 'Idioma',
    sound: 'Sonido',
    vibration: 'Vibración',
    on: 'Sí',
    off: 'No',
    progress: 'Progreso',
    save: 'Guardar copia',
    load: 'Recuperar',
    loaded: 'Progreso recuperado',
    notABackup: 'Ese archivo no es una copia',
    clear: 'Borrar',
    clearQuestion: '¿Borrar fases y récords?',
    clearConfirm: 'Sí, borrar',
    cancel: 'No',
    cleared: 'Progreso borrado',
  },

  about: {
    title: 'Acerca de',
    version: (version: string) => `Versión ${version}`,
    author: 'Un juego de',
    libraries: 'Hecho con React, Three.js, Rapier y mathjs',
    fonts: 'Letras Anton, Courier Prime y STIX Two Text',
    icons: 'Iconos de Lucide',
    privacy:
      'Tu progreso y tus ajustes solo se guardan en este dispositivo. Contamos las visitas de forma anónima y sin cookies.',
  },

  share: {
    game: 'Construye puentes con ecuaciones y guía a Moebius hasta la meta.',
    win: (stage: string) => `He superado «${stage}» en MathRider.`,
    discovery: (equation: string) =>
      `He descubierto esta ecuación en MathRider: ${equation}.`,
    bridgeAnd: (discovery: string) => `${discovery} Mira mi puente.`,
    borrowed: 'Puente compartido: cambia algo para que cuente',
    copied: 'Enlace copiado',
    failed: 'No se ha podido copiar',
  },

  failure: {
    title: 'Algo ha fallado',
    crash: 'La partida se ha parado. Tu progreso está guardado.',
    noWebgl:
      'Este navegador no puede mostrar 3D. Prueba con otro o actívalo en sus ajustes.',
    contextLost:
      'El dispositivo se ha quedado sin memoria para el 3D. Recarga para seguir.',
    reload: 'Recargar',
  },

  worlds: {
    'sine-temple': 'El templo del seno',
    'fractal-jungle': 'La jungla fractal',
    'gravity-chamber': 'La cámara de la gravedad',
    'infinite-bridge': 'El puente infinito',
    'chaos-ruins': 'Las ruinas del caos',
  },

  /** Nombre de cada fase, el de su ecuación famosa y para qué sirve. */
  stages: {
    'sine-1': {
      name: 'El puente del seno',
      equation: 'Identidad de Pitágoras',
      use: 'Gira objetos en una pantalla sin deformarlos, como el escenario de este juego.',
    },
    'sine-2': {
      name: 'El arco de resonancia',
      equation: 'Fórmula de Euler',
      use: 'Describe las ondas con las que tu wifi lleva los datos.',
    },
    'fractal-1': {
      name: 'Armónicos en la selva',
      equation: 'Problema de Basilea',
      use: 'Dos números al azar no comparten divisores el 61 % de las veces: es 6/π².',
    },
    'fractal-2': {
      name: 'El paso de Weierstrass',
      equation: 'Conjunto de Mandelbrot',
      use: 'Repetir una regla sencilla también genera montañas y nubes en el cine.',
    },
    'gravity-1': {
      name: 'El valle parabólico',
      equation: 'Gravitación universal',
      use: 'Con ella se calcula la ruta de satélites y sondas.',
    },
    'gravity-2': {
      name: 'La honda orbital',
      equation: 'Equivalencia masa-energía',
      use: 'El Sol brilla porque cada segundo convierte en luz cuatro millones de toneladas de su masa.',
    },
    'infinite-1': {
      name: 'El vuelo asintótico',
      equation: 'Número de Euler',
      use: 'Un euro al 100 % anual, con intereses a cada instante, acaba el año en e euros.',
    },
    'infinite-2': {
      name: 'El horizonte del sinc',
      equation: 'Integral de Dirichlet',
      use: 'La curva sin(x)/x reconstruye el sonido de un archivo digital.',
    },
    'chaos-1': {
      name: 'El valle del atractor',
      equation: 'Atractor de Lorenz',
      use: 'Explica por qué el tiempo no se puede prever a muchas semanas vista.',
    },
    'chaos-2': {
      name: 'El gran círculo final',
      equation: 'Identidad de Euler',
      use: 'Una onda más ella misma girada media vuelta da cero: así cancelan el ruido tus auriculares.',
    },
  },
};

export type Messages = typeof es;
