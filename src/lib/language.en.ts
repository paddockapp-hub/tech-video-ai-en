import {
  hashString,
  jitterCallouts,
  layoutScenes,
  motifFor,
  mulberry32,
  sceneFrom,
} from './generator';
import type { Copy, CreateScriptOptions, CreateScriptResult } from './copy';
import type { FieldId } from './scriptPlan';
import { pickTopicFromBank } from './topicEngine';
import type { EpisodeScript, Scene } from './types';

/** Topic pool the studio draws from. */
const SEEDS: string[] = [
  'Why Airplane Windows Are Round',
  'Why Manhole Covers Are Round',
  'How Shinkansen Bullet Trains Defeated Sonic Booms',
  'Why the Tacoma Narrows Bridge Collapsed',
  'How the F1 Halo Survives 12 Tons of Force',
  'How to build Hellkitten the simple way',
];

const SUBJECTS: string[] = [
  'airplane windows', 'fuselage panels', 'cabin pressure', 'jet cockpits', 'comet windows', 'pressurized cabins', 'window corners', 'riveted skins',
  'manhole covers', 'pressure vessels', 'boiler drums', 'storage tanks', 'reactor vessels', 'hydraulic cylinders', 'pipe joints', 'pipeline valves',
  'Tacoma Narrows bridges', 'suspension bridges', 'cable-stayed spans', 'truss bridges', 'viaduct decks', 'bridge cables', 'guyed masts',
  'Shinkansen noses', 'bullet trains', 'maglev pods', 'tunnel booms', 'train pantographs', 'rail tracks', 'locomotives', 'tunnel seals',
  'turbine blades', 'jet engine rotors', 'compressor impellers', 'propeller blades', 'gas turbines', 'turbofan fans', 'steam turbines', 'rotor discs',
  'engine swaps', 'V8 muscle cars', 'supercharged hatchbacks', 'drift cars', 'sleeper sedans', 'turbo coupes', 'crate motors',
  'crane booms', 'gear teeth', 'bearing races', 'rocket nozzles', 'satellite panels', 'landing gears', 'welded joints', 'bolted flanges',
  'composite panels', 'titanium fittings', 'carbon fiber shells', 'steel frames', 'concrete dams', 'glass facades', 'aluminum hulls',
  'submarine hulls', 'spacecraft shells', 'satellite dishes', 'transmission towers', 'cooling towers', 'chimney stacks',
];

const TEMPLATES: string[] = [
  'Why {s} are round',
  'How {s} survived extreme load',
  'Why {s} failed',
  '{s} fatigue at 12000 rpm',
  'How to build {s} the simple way',
  'Why {s} use a smarter shape',
  'How {s} defeated sonic booms',
  'Why {s} cracked under pressure',
  'How {s} is made',
  'Why {s} use titanium',
  'How {s} handles 12 tons',
  'Why {s} are tapered',
  'How {s} survived the wind tunnel',
  'Why {s} use carbon fiber',
  'How {s} beats resonance',
  'Why {s} are riveted',
  'How {s} is reinforced',
  'How {s} survives cyclic stress',
  'How {s} passed the burst test',
  'Why {s} are composite',
  'How {s} handles hoop stress',
  'How {s} beat the fatigue limit',
  'How {s} survived 10 million cycles',
  'Why {s} use aluminum',
  'How {s} defeated galloping',
  'Why {s} are smooth',
  'How {s} survived the blast',
  'How {s} handled the shock wave',
  'Why {s} are curved',
  'How {s} passed the drop test',
  'How {s} survived the fire',
  'How {s} beat corrosion',
  'How {s} survived the quake',
  'How {s} handled the vacuum',
  'How {s} survived re-entry',
  'How {s} beat the pressure wave',
  'How {s} survived the crash',
];

/** Leading question words and trailing verb/preposition phrases. */
const LEAD_STOP = /^(why|how|what|when|where|does|do|did|is|are|was|were|can|could|should|would|will|the|a|an)\s+/i;
const TRAIL_STOP = /^(are|is|was|were|use|uses|used|fail|fails|failed|collapse|collapsed|crack|cracked|survive|survived|survives|defeat|defeated|handle|handles|handled|beat|beats|pass|passed|at|in|on|for|with|from|under|over|against|during|after|before)$/i;

/** Short noun phrase that names what the episode is about. */
function subjectOf(topic: string): string {
  let words = topic
    .replace(/\s*[—–]\s*.*$/, '')
    .replace(/[?.!]+$/, '')
    .replace(/,.*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  while (words.length > 2 && LEAD_STOP.test(words[0])) words = words.slice(1);
  const stop = words.findIndex((w, i) => i > 0 && TRAIL_STOP.test(w));
  if (stop > 0) words = words.slice(0, stop);
  return (words.slice(0, 4).join(' ') || titleFor(topic)).toLowerCase();
}

function titleFor(topic: string): string {
  const t = topic.trim().replace(/\s+/g, ' ');
  const cleaned = t.replace(/^(the|a|an)\s+/i, '').replace(/[?.!]+$/, '');
  const words = cleaned.split(' ');
  return words.slice(0, 6).join(' ');
}

const MOTIF_META: Record<string, { metric: string; unit: string; energy: string; part: string; specimen: string; rig: string; mechanism: string; subject: string }> = {
  fuselage: { metric: 'Cabin ΔP', unit: 'psi', energy: 'pressure stress', part: 'window corner', specimen: 'pressure barrel', rig: 'cyclic pressure rig', mechanism: 'the round frame spreads cabin pressure evenly, so no single corner ever carries the load', subject: 'the fuselage' },
  bridge: { metric: 'Deck sway', unit: 'm', energy: 'resonant motion', part: 'mid-span deck', specimen: 'aeroelastic span model', rig: 'wind tunnel', mechanism: 'aerodynamic shaping and tuned damping bleed the wind’s energy out of the deck instead of feeding it in', subject: 'the span' },
  train: { metric: 'Nose ΔP', unit: 'kPa', energy: 'pressure wave load', part: 'nose seal', specimen: 'tunnel-scale model', rig: 'tunnel blast chamber', mechanism: 'the long nose lets the pressure wave slide past the seal instead of slamming into it', subject: 'the trainset' },
  turbine: { metric: 'Blade stress', unit: 'MPa', energy: 'cyclic stress', part: 'blade root fillet', specimen: 'spinning disc rig', rig: 'spin-pit cell', mechanism: 'a generous root fillet lets cyclic load flow around the blade root instead of biting into one corner', subject: 'the rotor' },
  pressure: { metric: 'Wall stress', unit: 'MPa', energy: 'hoop stress', part: 'nozzle corner', specimen: 'pressure vessel', rig: 'burst-and-cycle rig', mechanism: 'a smooth reinforced transition lets hoop stress flow around the opening instead of crowding one corner', subject: 'the vessel' },
  car: { metric: 'Boost', unit: 'psi', energy: 'cylinder pressure', part: 'engine mount', specimen: 'swapped shell', rig: 'dyno cell', mechanism: 'the mounts and the rear end take the torque, so the shell never has to', subject: 'the donor car' },
  generic: { metric: 'Peak stress', unit: 'MPa', energy: 'local stress', part: 'load path corner', specimen: 'full-scale article', rig: 'cyclic test rig', mechanism: 'reshaped geometry gives the load a smooth path, so stress never piles up in one spot', subject: 'the structure' },
};

/** Short, whole-word specimen label for HUD callouts. */
function specimenLabel(topic: string): string {
  const words = subjectOf(topic).split(' ');
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > 22) break;
    out = next;
  }
  return (out || subjectOf(topic).slice(0, 22)).toUpperCase();
}

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function pickVals(rand: () => number) {
  return {
    limitPct: Math.round(70 + rand() * 18),
    years: Math.round(8 + rand() * 30),
    metricVal: Math.round(180 + rand() * 300),
    failCycle: Math.round(800000 + rand() * 2200000),
  };
}

const BUILD_PATTERN = /(^\s*how (to|i) (build|make|swap)|\bbuild (a|an|the|your|me)\b|the simple way|step[- ]by[- ]step)/i;

export function isBuildTopic(topic: string): boolean {
  return BUILD_PATTERN.test(topic);
}

function buildSubject(topic: string): string {
  const cleaned = topic
    .replace(/^\s*how (to|i) (build|make|swap|assemble)\s+/i, '')
    .replace(/\s*(—|-|:)?\s*(the\s+)?(simple|easy|cheap|fast|dumb)\s+way\s*$/i, '')
    .replace(/[?.!]+$/, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 4);
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Hellkitten';
}

/** “How to build X the simple way” — a five-step build guide, not a failure story. */
function generateBuildScript(topic: string): EpisodeScript {
  const name = buildSubject(topic);
  const rand = mulberry32(hashString(`${topic.toLowerCase()}::build`));

  const scenes: Scene[] = [
    sceneFrom(
      1, 'THE DONOR', 0, 0,
      'Buy The Cheapest Shell',
      `Step one. Buy the cheapest, lightest shell you can find. Ugly is fine. Cheap is better. In a ${name} build the engine costs more than the whole car.`,
      [
        { x: 40, y: 58, label: 'DONOR SHELL', at: 0.8 },
        { x: 68, y: 38, label: 'STRIP: INTERIOR', at: 4.2 },
      ],
      [
        { label: 'WEIGHT', unit: 'kg', min: 600, max: 1100 },
        { label: 'SCAN', unit: '%', min: 0, max: 100 },
        { label: 'BUDGET', unit: 'k$', min: 0, max: 20 },
      ],
      { from: { r: 7.6, theta: 0.9, phi: 1.0 }, to: { r: 5.9, theta: 1.2, phi: 0.88 } },
    ),
    sceneFrom(
      2, 'THE CRATE MOTOR', 0, 0,
      'Drop In A Supercharged V8',
      'Step two. Drop in the crate motor. A supercharged six point two litre V8. Seven hundred and seven horsepower, straight out of the box, no tuning.',
      [
        { x: 62, y: 32, label: '6.2L V8', at: 1.0 },
        { x: 44, y: 54, label: '! ENGINE BAY', at: 4.6 },
      ],
      [
        { label: 'BOOST', unit: 'psi', min: 0, max: 12 },
        { label: 'POWER', unit: 'hp', min: 300, max: 707 },
        { label: 'TORQUE', unit: 'lb·ft', min: 300, max: 650 },
      ],
      { from: { r: 6.8, theta: 1.0, phi: 0.92 }, to: { r: 5.0, theta: 1.45, phi: 0.78 } },
    ),
    sceneFrom(
      3, 'MAKE IT FIT', 0, 0,
      'Mounts, Shaft, Rear End',
      'Step three. Make it fit. Custom mounts, a short driveshaft, and a rear end that can take the torque. Nothing stock survives this part.',
      [
        { x: 48, y: 62, label: 'CUSTOM MOUNTS', at: 0.9 },
        { x: 30, y: 42, label: 'REAR END ▸', at: 4.8 },
      ],
      [
        { label: 'MOUNT LOAD', unit: 'kN', min: 0, max: 45 },
        { label: 'DRIVELINE', unit: 'Nm', min: 0, max: 900 },
        { label: 'TRACTION', unit: '%', min: 0, max: 100 },
      ],
      { from: { r: 7.2, theta: -0.7, phi: 0.95 }, to: { r: 5.9, theta: -1.2, phi: 0.86 } },
    ),
    sceneFrom(
      4, 'FUEL & WIRING', 0, 0,
      'Plumb It, Wire It, Stop It',
      'Step four. Fuel, wiring, brakes. Big pump, big lines, a stand-alone ECU, and brakes that can actually stop it. Skip this part and it is a fire.',
      [
        { x: 34, y: 56, label: 'FUEL CELL', at: 1.0 },
        { x: 70, y: 38, label: 'ECU LINK', at: 3.6 },
        { x: 52, y: 72, label: '! BRAKES', at: 6.2 },
      ],
      [
        { label: 'FUEL', unit: 'psi', min: 30, max: 90 },
        { label: 'VOLTS', unit: 'V', min: 11, max: 14.5 },
        { label: 'BRAKE', unit: '°C', min: 80, max: 600 },
      ],
      { from: { r: 6.9, theta: 0.75, phi: 0.9 }, to: { r: 5.7, theta: 1.15, phi: 0.82 } },
    ),
    sceneFrom(
      5, 'FIRST START', 0, 0,
      'Send It',
      `Step five. First start. Straight pipes, no hood, and one very short test drive. That is the simple way to build ${name}.`,
      [
        { x: 46, y: 34, label: '! FIRST START', at: 0.7 },
        { x: 70, y: 64, label: 'WHEELSPIN', at: 4.2 },
      ],
      [
        { label: 'RPM', unit: '', min: 800, max: 6800 },
        { label: 'BOOST', unit: 'psi', min: 0, max: 12 },
        { label: 'WHEELSPIN', unit: '%', min: 0, max: 100 },
      ],
      { from: { r: 7.6, theta: 1.1, phi: 0.95 }, to: { r: 5.6, theta: 1.5, phi: 0.8 } },
      { label: 'RPM', unit: '', from: 0, to: 6900 },
    ),
  ];

  scenes.forEach((s) => {
    s.callouts = jitterCallouts(s.callouts, rand);
  });
  layoutScenes(scenes);

  return {
    topic,
    title: name,
    hook: scenes[0].title,
    part5: scenes[4].title,
    motif: 'car',
    mode: 'build',
    scenes,
  };
}

/** The English template writer: a five-act story, or a five-step build guide. */
export function generateScript(topic: string): EpisodeScript {
  if (isBuildTopic(topic)) return generateBuildScript(topic);

  const rand = mulberry32(hashString(topic.toLowerCase()));
  const motif = motifFor(topic);
  const M = MOTIF_META[motif];
  const title = titleFor(topic);
  const specimen = specimenLabel(topic);
  const vals = pickVals(rand);
  const fmt = (v: number) => v.toLocaleString('en-US');

  const scenes: Scene[] = [
    sceneFrom(
      1, 'HOOK', 0, 0,
      title,
      `${title.replace(/\?+$/, '')}. One design. One hidden flaw. And everything depends on where the ${M.energy} gathers.`,
      [
        { x: 50, y: 40, label: `SPECIMEN: ${specimen}`, at: 0.6 },
        { x: 70, y: 62, label: 'ANALYSIS MODE', at: 4.0 },
      ],
      [
        { label: 'SCAN', unit: '%', min: 0, max: 100 },
        { label: 'FOCUS', unit: 'x', min: 1, max: 12 },
      ],
      { from: { r: 7.2, theta: 0.7, phi: 1.25 }, to: { r: 4.6, theta: 1.15, phi: 1.2 } },
    ),
    sceneFrom(
      2, 'EXTREME CONDITIONS', 0, 0,
      'The Envelope Expands',
      `Then the operating envelope expands. ${capital(M.subject)} runs faster, higher, longer than anyone planned. ${M.metric} climbs past ${vals.limitPct} percent of limit. At this scale, small loads stop being small.`,
      [
        { x: 30, y: 30, label: 'GAUGE LINK ▲ LIVE', at: 1.2 },
        { x: 66, y: 70, label: `LIMIT ${vals.limitPct}%`, at: 5.5 },
      ],
      [
        { label: M.metric, unit: M.unit, min: 0, max: 100 },
        { label: 'LOAD', unit: '%', min: 0, max: 100 },
        { label: 'SPEED', unit: 'u/s', min: 0, max: 120 },
      ],
      { from: { r: 7.5, theta: -0.6, phi: 1.3 }, to: { r: 6.2, theta: 0.5, phi: 1.15 } },
    ),
    sceneFrom(
      3, 'FAILURE / MYSTERY', 0, 0,
      'Failure Where It Should Not',
      `Then — failure. Not in the obvious place. In the quiet one. The ${M.part} held the ${M.energy} for ${vals.years} years... until it couldn't. Cracks. ${M.metric} ${vals.metricVal} ${M.unit}. Way past critical.`,
      [
        { x: 50, y: 38, label: '! FAILURE ORIGIN', at: 2.2 },
        { x: 24, y: 64, label: 'INVESTIGATE ▸', at: 5.0 },
        { x: 74, y: 30, label: 'STRESS CONE', at: 7.5 },
      ],
      [
        { label: 'ALERT', unit: '', min: 0, max: 1 },
        { label: M.metric, unit: M.unit, min: 0, max: 120 },
        { label: 'INTEGRITY', unit: '%', min: 0, max: 100 },
      ],
      { from: { r: 7.8, theta: 0.3, phi: 1.35 }, to: { r: 3.6, theta: 1.35, phi: 1.1 } },
    ),
    sceneFrom(
      4, 'LAB TEST & ROOT CAUSE', 0, 0,
      'Rebuilt. Broken On Purpose.',
      `So engineers rebuilt it — and broke it on purpose. The ${M.rig} cycled the ${M.specimen} millions of times. Cycle ${fmt(vals.failCycle)}: crack. Same place, every time. The sharp corner was concentrating the ${M.energy}.`,
      [
        { x: 38, y: 28, label: `RIG: ${M.rig.toUpperCase()}`, at: 1.0 },
        { x: 60, y: 54, label: `CRACK ▸ ${specimen}`, at: 6.5 },
      ],
      [
        { label: 'CYCLES', unit: 'M', min: 0, max: 4 },
        { label: 'LOAD', unit: M.unit, min: 0, max: 100 },
        { label: 'RIG TEMP', unit: '°C', min: 15, max: 90 },
      ],
      { from: { r: 8.0, theta: -0.4, phi: 1.2 }, to: { r: 5.2, theta: 0.9, phi: 1.25 } },
      { label: 'TEST CYCLE', unit: '', from: 0, to: vals.failCycle },
    ),
    sceneFrom(
      5, 'REDESIGN & SOLUTION', 0, 0,
      'Redistribute the Load',
      `The fix wasn't stronger. It was smarter. Redistribute the load, and the failure disappears. That's why ${M.mechanism}.`,
      [
        { x: 50, y: 36, label: 'SOLUTION LOCK', at: 0.8 },
        { x: 70, y: 62, label: 'STRESS: DISTRIBUTED', at: 3.2 },
        { x: 28, y: 56, label: `FOS ${vals.limitPct >= 80 ? '2.4' : '3.1'} ▲`, at: 5.6 },
      ],
      [
        { label: 'STRESS PEAK', unit: '%', min: 0, max: 100 },
        { label: 'DISTRIBUTION', unit: '%', min: 0, max: 100 },
        { label: 'FOS', unit: 'x', min: 1, max: 4 },
      ],
      { from: { r: 8.2, theta: -0.3, phi: 1.3 }, to: { r: 5.8, theta: 0.4, phi: 1.22 } },
    ),
  ];

  scenes.forEach((s) => {
    s.callouts = jitterCallouts(s.callouts, rand);
  });
  layoutScenes(scenes);

  return { topic, title, hook: scenes[0].title, part5: scenes[4].title, motif, mode: 'story', scenes };
}

/** Curated English topic bank: real parts, tests and incidents. */
export const TOPIC_BANK: Record<FieldId, string[]> = {
  any: [
    'Why airplane windows are round',
    'Why the Tacoma Narrows Bridge collapsed',
    'How the F1 Halo survives 12 tons of force',
    'Why manhole covers are round',
    'How Shinkansen trains defeated sonic booms',
    'Why turbofan blades hit a vibration limit',
    'Why steam turbine blades fatigue',
    'Why welded joints crack under cyclic load',
    'Why silicon dies crack under thermal cycling',
    'How a rocket nozzle survives re-entry heat',
    'Why wind turbine blades fatigue at the root',
    'Why suspension bridges sway in wind',
    'How a jet engine fan survives a bird strike',
    'Why brake discs crack at 800°C',
  ],
  mech: [
    'Turbo coupe engine mounts under boost',
    'V8 supercharger belt slip at 700 hp',
    'Brake disc thermal cracking at 800°C',
    'Clutch plate slip under 650 lb-ft',
    'Driveshaft resonance at highway speed',
    'Gear tooth contact fatigue in a 6-speed',
    'Suspension arm fatigue on a rally car',
    'Half-shaft twist under launch torque',
    'Caliper piston seizure after hard laps',
    'Timing chain stretch at 200,000 miles',
  ],
  aero: [
    'Why airplane windows are round',
    'Why the Comet windows cracked',
    'Jet engine fan blade bird strike',
    'Fuselage rivet fatigue at 40,000 cycles',
    'How the F1 Halo survives 12 tons of force',
    'Spacecraft heat shield tile cracking',
    'Rocket nozzle cooling channel burnout',
    'Landing gear shock load on every touchdown',
    'Propeller blade vibration fatigue',
    'Cabin pressure cycles on a short-haul jet',
  ],
  civil: [
    'Why the Tacoma Narrows Bridge collapsed',
    'Why suspension bridges sway in wind',
    'Truss bridge gusset plate fatigue',
    'Why curved dams resist water pressure',
    'Tunnel lining cracks under water pressure',
    'Dam spillway cavitation damage',
    'Earthquake load path in a shear wall',
    'Offshore pier corrosion from salt spray',
    'High-rise sway under wind load',
    'Bridge bearing displacement in a quake',
  ],
  energy: [
    'Steam turbine blade fatigue',
    'Gas turbine combustor thermal cracking',
    'Reactor coolant pipe thermal fatigue',
    'Wind turbine blade root fatigue',
    'Generator rotor vibration unbalance',
    'Boiler tube creep at 600°C',
    'Why cooling towers buckle in wind',
    'Pressure surge in a steam valve',
    'Transformer winding force under short circuit',
    'Turbine casing thermal distortion',
  ],
  mfg: [
    'Why welded joints crack under cyclic load',
    'Crankshaft fatigue after 10 million cycles',
    'Why composite panels delaminate',
    'Why cast aluminum parts get porosity',
    'Bolted flange loosening under vibration',
    'Mold cooling channel thermal cracking',
    'Weld residual stress and distortion',
    'Carbon fiber shaft torsional failure',
    'Press die impact fatigue after 1 million hits',
    'Surface decarburization cracking on heat-treated steel',
  ],
  semi: [
    'Why silicon dies crack under thermal cycling',
    'Why solder joints crack under thermal cycling',
    'Why silicon dies warp at reflow',
    'Chip heat sink contact resistance',
    'Why mold compound delaminates',
    'Circuit board via thermal fatigue',
    'Why packages need underfill',
    'Thermal stress in a 2.5D chip stack',
    'Bond wire open circuit after thermal cycling',
    'Ceramic capacitor cracking under board flex',
  ],
};

export const SAMPLE_TOPICS = [
  'Why airplane windows are round',
  'Why the Tacoma Narrows Bridge collapsed',
  'How the F1 Halo survives 12 tons of force',
  'Why manhole covers are round',
  'How Shinkansen trains defeated sonic booms',
];

export const FIELD_SEED: Record<FieldId, string> = {
  any: 'Why airplane windows are round',
  mech: 'Turbo coupe engine mounts under boost',
  aero: 'Why airplane windows are round',
  civil: 'Why the Tacoma Narrows Bridge collapsed',
  energy: 'Steam turbine blade fatigue',
  mfg: 'Why welded joints crack under cyclic load',
  semi: 'Why silicon dies crack under thermal cycling',
};

export const FIELDS: { id: FieldId; label: string }[] = [
  { id: 'mech', label: 'MECHANICAL' },
  { id: 'aero', label: 'AEROSPACE' },
  { id: 'civil', label: 'CIVIL' },
  { id: 'energy', label: 'ENERGY' },
  { id: 'mfg', label: 'MANUFACTURING' },
  { id: 'semi', label: 'SEMICONDUCTOR' },
];

export const UI: Copy = {
  brandTag: 'ENGINEERING SHORTS · 9:16 · 3D',
  library: 'Library',
  libraryEmpty: 'No saved episodes yet. Build a short, then press save.',
  librarySource: 'LIBRARY',
  deleteOne: (title) => `Delete ${title}`,
  panelTitle: 'MAKE A SHORT',
  format: (acts) => `55s · ${acts} acts`,
  fieldAll: 'ALL',
  busy: 'Writing topic and script',
  generate: 'Make a new short',
  placeholder: 'Your topic: e.g. turbofan blade vibration limit',
  build: 'Make',
  sourceTopic: 'YOUR TOPIC',
  sourceAi: 'AI',
  sourceTemplate: 'TEMPLATE',
  storyboard: 'STORYBOARD',
  storyActs: (acts) => `55s · ${acts} acts`,
  narration: 'NARRATION',
  caption: 'CAPTION',
  play: 'Play',
  pause: 'Pause',
  restart: 'Restart',
  timeline: 'Timeline',
  voice: 'Voice',
  big: 'Big',
  save: 'Save',
  saved: 'Saved',
  music: 'Music',
  script: 'Script',
  video: 'Video',
  hint: 'SPACE play/pause · the video downloads at 1080×1920',
  exported: 'EXPORTED',
  writing: 'Writing the script',
  none: 'No short yet',
  writingSub: 'Picking a topic and writing five acts.',
  noneSub: 'Pick a field and press Make a new short. The 55-second 3D short appears here.',
  rendering: 'Rendering video',
  renderMeta: (music) => `1080×1920 · 30 FPS · ${music ? 'music on' : 'silent'}`,
  cancel: 'Cancel',
  renderNote: 'The browser encodes the 1080×1920 video. The MP4 saves itself when it is done.',
  mute: 'Mute',
  soundOn: 'Sound on',
  exit: 'Exit',
  errorBuild: 'Could not build the short.',
  errorSave: 'Could not save the episode. Try again.',
  errorDelete: 'Could not delete the episode.',
  errorExportCancel: 'Export cancelled.',
  errorExportFail: 'Export failed. Keep this tab in front and try again.',
};

/** Deterministic pick from the topic pool, so a field chip always writes a real episode. */
export function pickTopic(rand: () => number): string {
  return SEEDS[Math.floor(rand() * SEEDS.length)] ?? SEEDS[0];
}

/** Extra topics stay available to any future UI that wants a longer pool. */
export const TOPIC_POOL: string[] = (() => {
  const out: string[] = [...SEEDS];
  for (const s of SUBJECTS) {
    for (const t of TEMPLATES) {
      out.push(t.replace('{s}', s));
    }
  }
  return Array.from(new Set(out));
})();

/** One entry point every caller uses, whatever the language. */
export async function createScript(opts: CreateScriptOptions): Promise<CreateScriptResult> {
  const typed = opts.topic?.trim();
  const recent = [...(opts.recent ?? []), ...(opts.seed ? [opts.seed] : [])];
  const topic =
    typed ||
    pickTopicFromBank(TOPIC_BANK, opts.field, { avoid: recent }) ||
    FIELD_SEED[opts.field] ||
    SAMPLE_TOPICS[0];
  return {
    script: generateScript(topic),
    source: typed ? UI.sourceTopic : UI.sourceTemplate,
  };
}

export const locale = 'en' as const;
