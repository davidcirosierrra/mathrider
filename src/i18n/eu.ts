import type { Messages } from './es';

export const eu: Messages = {
  languageName: 'Euskara',

  common: {
    close: 'Itxi',
    home: 'Hasiera',
    levels: 'Faseak',
    play: 'Jokatu',
    help: 'Laguntza',
    settings: 'Ezarpenak',
    share: 'Partekatu',
    seeEnding: 'Ikusi amaiera',
    record: 'Errekorra',
    time: 'Denbora',
    points: 'Puntuak',
    attempts: 'Saiakerak',
    stars: 'Izarrak',
    equation: 'Ekuazioa',
    starsOf: (earned) => `3 izarretatik ${earned}`,
    piecesOf: (count, total) => `Ekuazioa: ${total} zatitatik ${count}`,
  },

  home: {
    tagline: 'Abentura matematiko bat',
    score: 'Puntuazioa',
    start: 'Hasi espedizioa',
  },

  rotate: 'Biratu mugikorra',

  map: {
    title: 'Espedizioaren mapa',
    world: (number) => `${number}. mundua`,
    level: (number, name, stars) =>
      `${number}. fasea: ${name}, 3 izarretatik ${stars}`,
  },

  hud: {
    level: (number) => `${number}. fasea`,
    levelOf: (number, total) => `${number}. fasea, ${total}etik`,
    pointsShort: 'Pnt',
    attemptsShort: 'Sai',
    menu: 'Menua',
    resume: 'Jarraitu',
    soundOff: 'Kendu soinua',
    soundOn: 'Jarri soinua',
    fullscreen: 'Pantaila osoa',
    windowed: 'Ikusi leihoan',
    undo: 'Desegin',
    stop: 'Gelditu',
    repeatShot: 'Errepikatu azken jaurtiketa',
    cancelShot: 'Askatu = utzi',
    pullToLaunch: 'Tiratu orbeari jaurtitzeko',
    rotateStage: 'Biratu eszenatokia; ukitu batek erdiratzen du',
    rotateStageHint: 'Arrastatu eszenatokia biratzeko, ukitu erdiratzeko',
  },

  result: {
    defeatLabel: 'Porrota',
    defeat: 'Porrota!',
    winLabel: 'Fasea gaindituta',
    win: 'Fasea gaindituta!',
    newRecord: 'Errekorra!',
    retry: 'Saiatu berriro',
    next: 'Hurrengoa',
  },

  ending: {
    title: 'Zorionak!',
    subtitle: 'Moebiusek bost tenpluak zeharkatu ditu zure ekuazioen gainean',
    incomplete: 'Osatu gabeko ekuazioa',
    end: 'Amaiera',
    equations: 'Ekuazioak',
  },

  segment: {
    tabs: 'f(x) zatiak',
    letter: 'Z',
    profile: 'f(x) profila',
    gapFormula: 'Hutsunea (zubirik gabe · jauzi librea)',
    gapHint:
      'Zati hau guztiz irekita geratzen da, tranpen gainetik jauzi egiteko.',
    sliders: 'Doitu graduatzaileekin',
    height: 'Altuera',
    shift: 'Desplazatu',
    width: 'Zabalera',
    start: 'Hasiera',
    end: 'Amaiera',
    range: 'X tartea',
    rangeStart: 'Zatiaren X hasiera',
    rangeEnd: 'Zatiaren X amaiera',
    customInput: 'Zatiaren ekuazio librea',
  },

  kinds: {
    line: { name: 'Zuzena', short: 'm·x', a: 'Malda', b: '' },
    sin: { name: 'Sinua', short: 'sin', a: 'Anplitudea', b: 'Maiztasuna' },
    cos: { name: 'Kosinua', short: 'cos', a: 'Anplitudea', b: 'Maiztasuna' },
    parabola: {
      name: 'Parabola',
      short: 'x²',
      a: 'Kurbadura',
      b: 'Inklinazioa',
    },
    tanh: { name: 'Tanh', short: 'tanh', a: 'Desnibela', b: 'Leuntasuna' },
    gap: { name: 'Jauzia', short: 'Hutsunea', a: '', b: '' },
    custom: { name: 'Librea', short: 'f(x)', a: '', b: '' },
  },

  errors: {
    inSegment: (number, message) => `${number}. zatia: ${message}`,
    loading: 'Formulak kargatzen…',
    loadFailed: 'Ezin izan dira formulak kargatu. Sartu berriro fasean.',
    empty: 'Idatzi f(x) ekuazio bat lurra sortzeko.',
    notAllowed:
      'Adierazpen hori ez da onartzen: erabili x-ren araberako formula matematiko bat bakarrik.',
    unknownSymbol: (symbol) =>
      `Sinbolo ezezaguna: "${symbol}". Erabili x eta funtzio estandarrak (sin, cos, sqrt, etab.).`,
    notANumber: 'Ekuazioak zenbaki erreal bat eman behar du.',
    syntax: (detail) => `Sintaxi-errorea: ${detail}`,
    undefinedHere: 'Funtzioa ez da existitzen zati honen muturren artean.',
  },

  help: {
    pages: { launch: 'Jaurtiketa', segment: 'Zatia' },
    fromLevel: (number) => `${number}. fasetik aurrera`,
    steps: {
      pull: {
        label: 'Tiratu',
        touch: 'Tiratu Moebiusi atzerantz eta askatu',
        mouse: 'Tiratu Moebiusi atzerantz eta askatu',
      },
      gravity: {
        label: 'Grabitatea',
        touch: 'Jaitsi pisua: grabitate handiagoa',
        mouse: 'Jaitsi pisua: grabitate handiagoa',
      },
      bounce: {
        label: 'Errebotea',
        touch: 'Ukitu Moebius eta igo uztaia: errebote handiagoa',
        mouse: 'Sakatu Moebius eta igo uztaia: errebote handiagoa',
      },
      height: {
        label: 'Altuera',
        touch: 'Hatz bat gora edo behera',
        mouse: 'Arrastatu gora edo behera',
      },
      edge: {
        label: 'Muturra',
        touch: 'Hatz bat alboetara, muturretik gertu',
        mouse: 'Arrastatu alboetara, muturretik gertu',
      },
      shift: {
        label: 'Desplazatu',
        touch: 'Hatz bat alboetara, erdian',
        mouse: 'Arrastatu alboetara, erdian',
      },
      shape: {
        label: 'Forma',
        touch: 'Bi hatz gora edo behera',
        mouse: 'Maiuskulak eta gurpila',
      },
      frequency: {
        label: 'Maiztasuna',
        touch: 'Bi hatz alboetara',
        mouse: 'Beheko panelean',
      },
      width: {
        label: 'Zabalera',
        touch: 'Egin atximur alboetara',
        mouse: 'Gurpila',
      },
      kind: {
        label: 'Funtzioa',
        touch: 'Ukitu bikoitza',
        mouse: 'Klik bikoitza',
      },
    },
  },

  settings: {
    language: 'Hizkuntza',
    sound: 'Soinua',
    vibration: 'Bibrazioa',
    on: 'Bai',
    off: 'Ez',
    progress: 'Aurrerapena',
    save: 'Gorde kopia',
    load: 'Berreskuratu',
    loaded: 'Aurrerapena berreskuratuta',
    notABackup: 'Fitxategi hori ez da kopia bat',
    clear: 'Ezabatu',
    clearQuestion: 'Faseak eta errekorrak ezabatu?',
    clearConfirm: 'Bai, ezabatu',
    cancel: 'Ez',
    cleared: 'Aurrerapena ezabatuta',
  },

  about: {
    title: 'Honi buruz',
    version: (version) => `${version} bertsioa`,
    author: 'Egilea:',
    libraries: 'React, Three.js, Rapier eta mathjs-ekin egina',
    fonts: 'Letra-tipoak: Anton, Courier Prime eta STIX Two Text',
    icons: 'Ikonoak: Lucide',
    privacy:
      'Zure aurrerapena eta ezarpenak gailu honetan bakarrik gordetzen dira. Bisitak modu anonimoan eta cookierik gabe zenbatzen ditugu.',
  },

  share: {
    game: 'Eraiki zubiak ekuazioekin eta gidatu Moebius helmugaraino.',
    win: (stage) => `«${stage}» gainditu dut MathRider-en.`,
    discovery: (equation) =>
      `Ekuazio hau aurkitu dut MathRider-en: ${equation}.`,
    bridgeAnd: (discovery) => `${discovery} Ikusi nire zubia.`,
    borrowed: 'Partekatutako zubia: aldatu zerbait kontuan har dadin',
    copied: 'Esteka kopiatuta',
    failed: 'Ezin izan da kopiatu',
  },

  failure: {
    title: 'Zerbaitek huts egin du',
    crash: 'Partida gelditu egin da. Zure aurrerapena gordeta dago.',
    noWebgl:
      'Nabigatzaile honek ezin du 3D erakutsi. Probatu beste batekin edo aktibatu ezarpenetan.',
    contextLost:
      'Gailua 3Drako memoriarik gabe geratu da. Kargatu berriro jarraitzeko.',
    reload: 'Kargatu berriro',
  },

  worlds: {
    'sine-temple': 'Sinuaren tenplua',
    'fractal-jungle': 'Oihan fraktala',
    'gravity-chamber': 'Grabitatearen ganbera',
    'infinite-bridge': 'Zubi infinitua',
    'chaos-ruins': 'Kaosaren hondakinak',
  },

  stages: {
    'sine-1': {
      name: 'Sinuaren zubia',
      equation: 'Pitagorasen identitatea',
      use: 'Objektuak pantailan biratzen ditu desitxuratu gabe, joko honetako eszenatokia bezala.',
    },
    'sine-2': {
      name: 'Erresonantzia-arkua',
      equation: 'Eulerren formula',
      use: 'Zure wifiak datuak eramateko erabiltzen dituen uhinak deskribatzen ditu.',
    },
    'fractal-1': {
      name: 'Harmonikoak oihanean',
      equation: 'Basileako problema',
      use: 'Ausazko bi zenbakik ez dute zatitzaile komunik kasuen % 61ean: 6/π² da.',
    },
    'fractal-2': {
      name: 'Weierstrassen pasabidea',
      equation: 'Mandelbroten multzoa',
      use: 'Arau sinple bat errepikatuz, zinemako mendiak eta hodeiak ere sortzen dira.',
    },
    'gravity-1': {
      name: 'Haran parabolikoa',
      equation: 'Grabitazio unibertsala',
      use: 'Harekin kalkulatzen da sateliteen eta zunden ibilbidea.',
    },
    'gravity-2': {
      name: 'Habaila orbitala',
      equation: 'Masa-energia baliokidetza',
      use: 'Eguzkiak distira egiten du segundoro bere masaren lau milioi tona argi bihurtzen dituelako.',
    },
    'infinite-1': {
      name: 'Hegaldi asintotikoa',
      equation: 'Eulerren zenbakia',
      use: 'Euro bat urteko % 100ean, interesak une oro gehituta, e euro da urte amaieran.',
    },
    'infinite-2': {
      name: 'Sinc-en ostertza',
      equation: 'Dirichleten integrala',
      use: 'sin(x)/x kurbak fitxategi digital baten soinua berreraikitzen du.',
    },
    'chaos-1': {
      name: 'Erakartzailearen harana',
      equation: 'Lorenzen erakartzailea',
      use: 'Eguraldia hainbat asteren aurretik zergatik ezin den iragarri azaltzen du.',
    },
    'chaos-2': {
      name: 'Azken zirkulu handia',
      equation: 'Eulerren identitatea',
      use: 'Uhin bat gehi uhin bera bira erdi emanda, zero da: horrela ezabatzen dute zarata zure entzungailuek.',
    },
  },
};
