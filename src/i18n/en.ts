import type { Messages } from './es';

export const en: Messages = {
  languageName: 'English',

  common: {
    close: 'Close',
    home: 'Home',
    levels: 'Levels',
    play: 'Play',
    help: 'Help',
    settings: 'Settings',
    share: 'Share',
    seeEnding: 'Watch the ending',
    record: 'Best',
    time: 'Time',
    points: 'Points',
    attempts: 'Attempts',
    stars: 'Stars',
    equation: 'Equation',
    starsOf: (earned) => `${earned} of 3 stars`,
    piecesOf: (count, total) => `Equation: ${count} of ${total} pieces`,
  },

  home: {
    tagline: 'A mathematical adventure',
    score: 'Score',
    start: 'Start expedition',
  },

  rotate: 'Turn your phone',

  map: {
    title: 'Expedition map',
    world: (number) => `World ${number}`,
    level: (number, name, stars) =>
      `Level ${number}: ${name}, ${stars} of 3 stars`,
  },

  hud: {
    level: (number) => `Level ${number}`,
    levelOf: (number, total) => `Level ${number} of ${total}`,
    pointsShort: 'Pts',
    attemptsShort: 'Try',
    menu: 'Menu',
    resume: 'Resume',
    soundOff: 'Mute sound',
    soundOn: 'Turn sound on',
    fullscreen: 'Full screen',
    windowed: 'Exit full screen',
    undo: 'Undo',
    stop: 'Stop',
    repeatShot: 'Repeat the last shot',
    cancelShot: 'Release = cancel',
    pullToLaunch: 'Pull the orb to launch',
    rotateStage: 'Turn the stage; tap to centre it',
    rotateStageHint: 'Drag to turn the stage, tap to centre it',
  },

  result: {
    defeatLabel: 'Defeat',
    defeat: 'Defeat!',
    winLabel: 'Level complete',
    win: 'Level complete!',
    newRecord: 'New best!',
    retry: 'Try again',
    next: 'Next',
  },

  ending: {
    title: 'Congratulations!',
    subtitle: 'Moebius has crossed the five temples on your equations',
    incomplete: 'Unfinished equation',
    end: 'The end',
    equations: 'Equations',
  },

  segment: {
    tabs: 'f(x) sections',
    letter: 'S',
    profile: 'f(x) profile',
    gapFormula: 'Gap (no bridge · free jump)',
    gapHint: 'This section is left fully open, to jump over traps.',
    sliders: 'Adjust with sliders',
    height: 'Height',
    shift: 'Shift',
    width: 'Width',
    start: 'Start',
    end: 'End',
    range: 'X range',
    rangeStart: 'Section start in X',
    rangeEnd: 'Section end in X',
    customInput: 'Free equation for this section',
  },

  kinds: {
    line: { name: 'Line', short: 'm·x', a: 'Slope', b: '' },
    sin: { name: 'Sine', short: 'sin', a: 'Amplitude', b: 'Frequency' },
    cos: { name: 'Cosine', short: 'cos', a: 'Amplitude', b: 'Frequency' },
    parabola: { name: 'Parabola', short: 'x²', a: 'Curvature', b: 'Tilt' },
    tanh: { name: 'Tanh', short: 'tanh', a: 'Step', b: 'Steepness' },
    gap: { name: 'Jump', short: 'Gap', a: '', b: '' },
    custom: { name: 'Free', short: 'f(x)', a: '', b: '' },
  },

  errors: {
    inSegment: (number, message) => `Section ${number}: ${message}`,
    loading: 'Loading formulas…',
    loadFailed: 'The formulas could not be loaded. Open the level again.',
    empty: 'Write an equation f(x) to build the ground.',
    notAllowed: 'Not allowed: use only a mathematical formula in terms of x.',
    unknownSymbol: (symbol) =>
      `Unknown symbol: "${symbol}". Use x and standard functions (sin, cos, sqrt, etc.).`,
    notANumber: 'The equation must give a real number.',
    syntax: (detail) => `Syntax error: ${detail}`,
    undefinedHere:
      'The function does not exist between the ends of this section.',
  },

  help: {
    pages: { launch: 'The shot', segment: 'The section' },
    fromLevel: (number) => `From level ${number}`,
    steps: {
      pull: {
        label: 'Pull',
        touch: 'Pull Moebius back and let go',
        mouse: 'Pull Moebius back and let go',
      },
      gravity: {
        label: 'Gravity',
        touch: 'Lower the weight: more gravity',
        mouse: 'Lower the weight: more gravity',
      },
      bounce: {
        label: 'Bounce',
        touch: 'Tap Moebius and raise the ring: more bounce',
        mouse: 'Click Moebius and raise the ring: more bounce',
      },
      height: {
        label: 'Height',
        touch: 'One finger up or down',
        mouse: 'Drag up or down',
      },
      edge: {
        label: 'End',
        touch: 'One finger sideways, near the end',
        mouse: 'Drag sideways, near the end',
      },
      shift: {
        label: 'Shift',
        touch: 'One finger sideways, in the middle',
        mouse: 'Drag sideways, in the middle',
      },
      shape: {
        label: 'Shape',
        touch: 'Two fingers up or down',
        mouse: 'Shift and wheel',
      },
      frequency: {
        label: 'Frequency',
        touch: 'Two fingers sideways',
        mouse: 'In the panel below',
      },
      width: { label: 'Width', touch: 'Pinch sideways', mouse: 'Wheel' },
      kind: { label: 'Function', touch: 'Double tap', mouse: 'Double click' },
    },
  },

  settings: {
    language: 'Language',
    sound: 'Sound',
    vibration: 'Vibration',
    on: 'On',
    off: 'Off',
    progress: 'Progress',
    save: 'Save a copy',
    load: 'Restore',
    loaded: 'Progress restored',
    notABackup: 'That file is not a copy',
    clear: 'Delete',
    clearQuestion: 'Delete levels and records?',
    clearConfirm: 'Yes, delete',
    cancel: 'No',
    cleared: 'Progress deleted',
  },

  about: {
    title: 'About',
    version: (version) => `Version ${version}`,
    author: 'A game by',
    libraries: 'Made with React, Three.js, Rapier and mathjs',
    fonts: 'Typefaces: Anton, Courier Prime and STIX Two Text',
    icons: 'Icons by Lucide',
    privacy:
      'Your progress and settings are only saved on this device. We count visits anonymously and without cookies.',
  },

  share: {
    game: 'Build bridges with equations and guide Moebius to the goal.',
    win: (stage) => `I cleared “${stage}” in MathRider.`,
    discovery: (equation) =>
      `I discovered this equation in MathRider: ${equation}.`,
    bridgeAnd: (discovery) => `${discovery} Look at my bridge.`,
    borrowed: 'Shared bridge: change something to make it count',
    copied: 'Link copied',
    failed: 'Could not copy',
  },

  failure: {
    title: 'Something went wrong',
    crash: 'The game has stopped. Your progress is saved.',
    noWebgl:
      'This browser cannot show 3D. Try another one or turn it on in its settings.',
    contextLost: 'The device has run out of memory for 3D. Reload to carry on.',
    reload: 'Reload',
  },

  worlds: {
    'sine-temple': 'The Sine Temple',
    'fractal-jungle': 'The Fractal Jungle',
    'gravity-chamber': 'The Gravity Chamber',
    'infinite-bridge': 'The Infinite Bridge',
    'chaos-ruins': 'The Ruins of Chaos',
  },

  stages: {
    'sine-1': {
      name: 'The sine bridge',
      equation: 'Pythagorean identity',
      use: 'It turns objects on a screen without distorting them, like the stage in this game.',
    },
    'sine-2': {
      name: 'The resonance arch',
      equation: 'Euler’s formula',
      use: 'It describes the waves your wifi uses to carry data.',
    },
    'fractal-1': {
      name: 'Harmonics in the jungle',
      equation: 'Basel problem',
      use: 'Two random numbers share no divisors 61% of the time: that is 6/π².',
    },
    'fractal-2': {
      name: 'The Weierstrass pass',
      equation: 'Mandelbrot set',
      use: 'Repeating a simple rule also makes the mountains and clouds in films.',
    },
    'gravity-1': {
      name: 'The parabolic valley',
      equation: 'Universal gravitation',
      use: 'It is used to work out the paths of satellites and probes.',
    },
    'gravity-2': {
      name: 'The orbital sling',
      equation: 'Mass-energy equivalence',
      use: 'The Sun shines because every second it turns four million tonnes of its mass into light.',
    },
    'infinite-1': {
      name: 'The asymptotic flight',
      equation: 'Euler’s number',
      use: 'One euro at 100% a year, with interest added at every instant, ends the year as e euros.',
    },
    'infinite-2': {
      name: 'The sinc horizon',
      equation: 'Dirichlet integral',
      use: 'The curve sin(x)/x rebuilds the sound in a digital file.',
    },
    'chaos-1': {
      name: 'The attractor valley',
      equation: 'Lorenz attractor',
      use: 'It explains why the weather cannot be forecast many weeks ahead.',
    },
    'chaos-2': {
      name: 'The great final circle',
      equation: 'Euler’s identity',
      use: 'A wave plus itself given half a turn makes zero: that is how your headphones cancel noise.',
    },
  },
};
