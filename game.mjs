import { Flight, FUEL_CAPACITY, WARP_TREAT_COST, TREAT_POINTS } from './flight.mjs';
import {
  createRenderer, MOTHERSHIP_FIRST_PASS, MOTHERSHIP_INTERVAL, SLIPSPACE_FIRST_JUMP, SLIPSPACE_INTERVAL,
  CAMEO_COMPANION_DELAY, TRAFFIC_INTERVAL, POLICE_FIRST_PASS, BUS_FIRST_PASS,
  ASTRONAUT_FIRST_PASS, ASTRONAUT_INTERVAL,
} from './art.mjs';
import { offerRun, hideRunForm } from './roster.mjs';

const flight = new Flight();
const get = id => document.getElementById(id);
const render = createRenderer(get('game'));
const overlay = get('overlay');
const playfield = get('playfield');
const action = get('action');
const warpButton = get('warp');
warpButton.textContent = `Warp · ${WARP_TREAT_COST} treats`;
const pause = get('pause');
const mute = get('mute');
const arcade = get('arcade');
const fullscreen = get('fullscreen');
const score = get('score');
const treatScore = get('treat-score');
const best = get('best');
const bestTreatScore = get('best-treat-score');
const fuelGauge = get('fuel');
const fuelWarning = get('fuel-warning');
const lowFuelThreshold = FUEL_CAPACITY * .2;
fuelGauge.max = FUEL_CAPACITY;
fuelGauge.value = flight.fuel;
// Older best scores may include treat bonuses.
const storageKey = 'lily-in-space-gap-best';
const treatStorageKey = 'lily-in-space-treat-best';
const step = 1 / 120;
const sounds = {
  flap: [[1260, 730, 0, .075, 'triangle'], [820, 410, .008, .09, 'sawtooth']],
  score: [[610, 610, 0, .075, 'square'], [815, 815, .075, .105, 'triangle']],
  bonus: [[740, 740, 0, .08, 'triangle'], [988, 988, .06, .09, 'triangle'], [1319, 1319, .12, .12, 'triangle']],
  refuel: [[410, 620, 0, .12, 'triangle', .09], [620, 825, .1, .13, 'sine', .08]],
  collision: [[165, 50, 0, .22, 'sawtooth']],
  mothership: [
    [360, 165, 0, 1.95, 'triangle', .22, .5],
    [620, 230, .14, 1.7, 'sine', .18, .45],
    [240, 110, .28, 1.35, 'sawtooth', .065, .3],
  ],
  slipspace: [[365, 1250, 0, .4, 'triangle', .08, .08], [970, 280, .11, .44, 'sine', .08, .04]],
  falcon: [[295, 115, 0, 1.3, 'triangle', .14, .28], [185, 88, .12, 1.15, 'sawtooth', .04, .25]],
  enterprise: [[475, 245, 0, 1.3, 'sine', .15, .28], [720, 405, .09, 1.12, 'triangle', .075, .23]],
  vader: [[214, 355, .24, 1.36, 'sawtooth', .06, .32]],
  vaderRadio: [[740, 740, .02, .065, 'square', .035], [415, 415, .98, .055, 'triangle', .04]],
  police: [
    [250, 135, 0, 1.15, 'triangle', .085, .22],
    [510, 850, .29, .35, 'triangle', .095, .1],
    [850, 510, .64, .35, 'triangle', .095, .07],
    [510, 850, .99, .35, 'triangle', .08, .07],
    [850, 510, 1.34, .35, 'triangle', .08, .07],
  ],
  bus: [[180, 120, 0, 1.15, 'sine', .12, .22], [275, 210, .13, .62, 'triangle', .055, .16]],
  warp: [
    [180, 940, 0, .9, 'triangle', .15, .18],
    [440, 1480, .12, .7, 'sine', .11, .2],
    [270, 115, .68, .75, 'triangle', .2, .045],
    [660, 310, .72, .62, 'sawtooth', .05, .05],
  ],
  astronautRadio: [[2525, 2525, 0, .25, 'sine', .055, .015], [2475, 2475, .9, .25, 'sine', .055, .015]],
};
const vaderRadioNoise = [
  [0, .12, 1900, 1300, .11, .015],
  [.14, .82, 470, 760, .26, .28],
  [.96, .11, 1400, 2000, .085, .014],
];
const dogMusic = get('dog-music');
dogMusic.volume = .5;

function readSavedNumber(key) {
  try {
    const saved = Number(localStorage.getItem(key));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function saveNumber(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Scores and settings remain available for this tab.
  }
}

let high = readSavedNumber(storageKey);
let highTreats = readSavedNumber(treatStorageKey);
best.textContent = high;
bestTreatScore.textContent = highTreats;

let audio;
let fuelAlarm;
let fuelBarkBuffer;
let radioNoiseBuffer;
const muteStorageKey = 'lily-in-space-io-muted';
let muted = readSavedNumber(muteStorageKey) === 1;
syncMuteButton();
let state = 'ready';
let flightTime = 0;
let warpStartedAt = -Infinity;
let nextAstronautRadio = ASTRONAUT_FIRST_PASS + .85;
let nextMothership = MOTHERSHIP_FIRST_PASS;
let nextSlipspace = SLIPSPACE_FIRST_JUMP;
let nextPolice = POLICE_FIRST_PASS;
let nextBus = BUS_FIRST_PASS;
let mothershipStartsLeft = false;
let nextCameo = Infinity;
let cameoStartedAt = -Infinity;
let companionSoundAt = Infinity;
let vaderRadioAt = Infinity;
let treatNotice;
let lastY = flight.y;
let lastDistance = flight.distance;
let lastStarDistance = flight.starDistance;
let idleTime = 0;
let accumulator = 0;
let previous;
let needsRender = true;
let startPointer;

function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (muted || !Audio) return;
  try {
    audio ??= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch {
    // Sound is optional if the browser cannot initialize audio.
  }
}

function playNotes(notes) {
  if (muted || !audio || audio.state === 'closed') return;
  for (const [start, end, delay, duration, type, peak = .14, attack = 0] of notes) {
    const now = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(attack ? .001 : peak, now);
    if (attack) {
      gain.gain.exponentialRampToValueAtTime(peak, now + attack);
      gain.gain.setValueAtTime(peak, now + duration * .58);
    }
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}

function makeFuelBark() {
  const sampleRate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.ceil(sampleRate * 1.08), sampleRate);
  const samples = buffer.getChannelData(0);
  let noiseSeed = 9137;
  for (const [offset, pitch, volume] of [[.02, 122, 1], [.22, 147, .86]]) {
    const duration = .17;
    const first = Math.round(offset * sampleRate);
    for (let i = 0; i < duration * sampleRate; i++) {
      const t = i / sampleRate;
      const phase = 2 * Math.PI * (pitch * t + 8 * (1 - Math.exp(-18 * t)));
      const voice = .45 * Math.sin(phase) + .27 * Math.sin(phase * 3) + .15 * Math.sin(phase * 5);
      noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
      const rasp = (noiseSeed / 2147483648 - 1) * (.1 + .26 * Math.exp(-40 * t));
      const envelope = Math.min(t / .012, (duration - t) / .035, 1) * Math.exp(-t * 10);
      samples[first + i] = volume * envelope * (voice + rasp);
    }
  }
  return buffer;
}

function syncFuelAlarm() {
  const shouldSound = audio && audio.state !== 'closed' && !muted &&
    state === 'playing' && flight.fuel <= lowFuelThreshold;
  if (!shouldSound) {
    if (fuelAlarm) {
      const { tone, bark, output } = fuelAlarm;
      const now = audio.currentTime;
      output.gain.cancelScheduledValues(now);
      output.gain.setTargetAtTime(0, now, .015);
      tone.stop(now + .08);
      bark.stop(now + .08);
      fuelAlarm = undefined;
    }
    return;
  }

  const now = audio.currentTime;
  const urgency = 1 - flight.fuel / lowFuelThreshold;
  const empty = flight.fuel === 0;
  if (!fuelAlarm) {
    fuelBarkBuffer ??= makeFuelBark();
    const bark = audio.createBufferSource();
    bark.buffer = fuelBarkBuffer;
    bark.loop = true;
    const tone = audio.createOscillator();
    const barkGain = audio.createGain();
    const toneGain = audio.createGain();
    const output = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.value = 810;
    barkGain.gain.value = empty ? 0 : 1;
    toneGain.gain.value = empty ? 1 : 0;
    output.gain.value = 0;
    bark.connect(barkGain).connect(output);
    tone.connect(toneGain).connect(output);
    output.connect(audio.destination);
    tone.addEventListener('ended', () => {
      bark.disconnect();
      tone.disconnect();
      barkGain.disconnect();
      toneGain.disconnect();
      output.disconnect();
    }, { once: true });
    bark.start(now);
    tone.start(now);
    fuelAlarm = { tone, bark, barkGain, toneGain, output };
  }
  fuelAlarm.bark.loopEnd = 1.08 - urgency * .63;
  fuelAlarm.barkGain.gain.setTargetAtTime(empty ? 0 : 1, now, .025);
  fuelAlarm.toneGain.gain.setTargetAtTime(empty ? 1 : 0, now, .025);
  fuelAlarm.output.gain.setTargetAtTime(.14 + urgency * .16, now, .04);
}

function playVaderRadio() {
  if (muted || !audio || audio.state !== 'running') return;
  if (!radioNoiseBuffer) {
    radioNoiseBuffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .27), audio.sampleRate);
    const samples = radioNoiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const now = audio.currentTime;
  for (const [delay, duration, startFrequency, endFrequency, volume, attack] of vaderRadioNoise) {
    const start = now + delay;
    const end = start + duration;
    const noise = audio.createBufferSource();
    noise.buffer = radioNoiseBuffer;
    noise.loop = true;
    const radio = audio.createBiquadFilter();
    radio.type = 'bandpass';
    radio.Q.value = .65;
    radio.frequency.setValueAtTime(startFrequency, start);
    radio.frequency.exponentialRampToValueAtTime(endFrequency, end);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(.001, end);
    noise.connect(radio).connect(gain).connect(audio.destination);
    noise.start(start);
    noise.stop(end);
  }
  playNotes(sounds.vaderRadio);
}

function syncMusic() {
  if (state === 'playing' && !muted) {
    dogMusic.play().catch(() => {});
  } else {
    dogMusic.pause();
  }
}

function setState(next) {
  state = next;
  needsRender = true;
  syncMusic();
  syncFuelGauge();
  accumulator = 0;
  overlay.hidden = next === 'playing';
  syncWarpButton();
  pause.disabled = next === 'ready' || next === 'over';
  pause.textContent = next === 'paused' ? 'Resume' : 'Pause';
  const status = get('status');
  if (next === 'playing') {
    hideRunForm();
    playfield.focus({ preventScroll: true });
    status.textContent = flight.fuel === 0 ? 'Fuel empty. Fly into a fuel tank to refill.' : 'Flight in progress.';
    return;
  }
  const paused = next === 'paused';
  get('screen-title').textContent = paused ? 'Flight paused' : 'Game over';
  const summary = `Total ${flight.score + flight.bonusPoints} · Best ${high}`;
  get('screen-detail').textContent = paused ? 'Resume when you’re ready.' : summary;
  action.textContent = paused ? 'Resume flight' : 'Play again';
  status.textContent = paused ? 'Flight paused.' : `Game over. ${summary}.`;
  if (next === 'over') offerRun(flight.score, flight.bonusPoints);
  action.focus({ preventScroll: true });
}

function syncWarpButton() {
  warpButton.hidden = state !== 'playing' || !flight.canWarp;
  warpButton.setAttribute('aria-label', `Warp to ${nextWarpDestination()} for ${WARP_TREAT_COST} treats`);
}

function nextWarpDestination() {
  return flight.inMilkyWay ? 'Space Highway' : 'Milky Way Highway';
}

warpButton.addEventListener('click', () => {
  const destination = nextWarpDestination();
  if (state !== 'playing' || !flight.warp()) return;
  warpStartedAt = flightTime;
  if (flight.inMilkyWay) nextAstronautRadio = ASTRONAUT_FIRST_PASS + .85;
  else resetSpaceTraffic();
  treatScore.textContent = flight.bonusPoints;
  syncWarpButton();
  playfield.focus({ preventScroll: true });
  unlockAudio();
  playNotes(sounds.warp);
  get('status').textContent = `Entering ${destination}. ${WARP_TREAT_COST} treats spent.`;
});

function syncFuelGauge() {
  const low = flight.fuel <= lowFuelThreshold;
  const empty = flight.fuel === 0;
  fuelGauge.value = flight.fuel;
  fuelGauge.classList.toggle('low-fuel', low);
  fuelWarning.hidden = state !== 'playing' || !low;
  fuelWarning.classList.toggle('empty-fuel', empty);
  const message = empty ? 'EMPTY' : 'Low Fuel!';
  if (fuelWarning.textContent !== message) fuelWarning.textContent = message;
  syncFuelAlarm();
}

function flap() {
  const previousFuel = flight.fuel;
  if (!flight.flap()) {
    get('status').textContent = 'Out of fuel. Fly into a fuel tank to refill.';
    return;
  }
  unlockAudio();
  syncFuelGauge();
  playNotes(sounds.flap);
  if (flight.fuel === 0) {
    get('status').textContent = 'Fuel empty. Fly into a fuel tank to refill.';
  } else if (previousFuel > lowFuelThreshold && flight.fuel <= lowFuelThreshold) {
    get('status').textContent = `Low fuel. ${flight.fuel} percent remaining.`;
  }
}

function primaryAction() {
  if (state === 'playing') {
    flap();
    return;
  }
  if (state === 'paused') {
    unlockAudio();
    setState('playing');
    return;
  }
  flight.reset();
  lastY = flight.y;
  lastDistance = flight.distance;
  lastStarDistance = flight.starDistance;
  score.textContent = 0;
  treatScore.textContent = 0;
  syncFuelGauge();
  flightTime = 0;
  warpStartedAt = -Infinity;
  resetSpaceTraffic();
  treatNotice = undefined;
  dogMusic.currentTime = 0;
  flap();
  setState('playing');
}

function resetSpaceTraffic() {
  nextMothership = MOTHERSHIP_FIRST_PASS;
  nextSlipspace = SLIPSPACE_FIRST_JUMP;
  nextPolice = POLICE_FIRST_PASS;
  nextBus = BUS_FIRST_PASS;
  mothershipStartsLeft = Math.random() < .5;
  nextCameo = 10 + Math.random() * 7;
  cameoStartedAt = -Infinity;
  companionSoundAt = Infinity;
  vaderRadioAt = Infinity;
}

function togglePause() {
  if (state === 'playing') {
    setState('paused');
  } else if (state === 'paused') {
    primaryAction();
  }
}

function syncMuteButton() {
  mute.setAttribute('aria-pressed', String(muted));
  mute.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  mute.textContent = muted ? 'Unmute' : 'Mute';
}

mute.addEventListener('click', () => {
  muted = !muted;
  saveNumber(muteStorageKey, Number(muted));
  syncMuteButton();
  if (!muted) unlockAudio();
  syncMusic();
  syncFuelAlarm();
});

function syncFullscreen() {
  const active = document.fullscreenElement === arcade || arcade.classList.contains('expanded');
  fullscreen.setAttribute('aria-pressed', String(active));
  fullscreen.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
}

fullscreen.addEventListener('click', async () => {
  if (document.fullscreenElement === arcade) {
    await document.exitFullscreen();
    return;
  }
  if (arcade.classList.contains('expanded')) {
    arcade.classList.remove('expanded');
  } else {
    try {
      if (!document.fullscreenEnabled) {
        arcade.classList.add('expanded');
      } else {
        await arcade.requestFullscreen();
      }
    } catch {
      arcade.classList.add('expanded');
    }
  }
  syncFullscreen();
});
document.addEventListener('fullscreenchange', syncFullscreen);
pause.addEventListener('click', togglePause);
action.addEventListener('click', primaryAction);
playfield.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button, form')) return;
  // Active flights respond immediately. Starting audio on touch requires release.
  if (event.pointerType === 'mouse' || state === 'playing') {
    primaryAction();
  } else {
    startPointer = event.pointerId;
  }
});
playfield.addEventListener('pointerup', event => {
  if (event.pointerId !== startPointer) return;
  startPointer = undefined;
  primaryAction();
});
playfield.addEventListener('pointercancel', event => {
  if (event.pointerId === startPointer) startPointer = undefined;
});
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('form')) return;
  if (event.code === 'Escape' && arcade.classList.contains('expanded')) {
    arcade.classList.remove('expanded');
    syncFullscreen();
    return;
  }
  if (event.code === 'ArrowUp' ||
      (event.code === 'Space' && (!event.target.closest?.('button') || event.target === action))) {
    event.preventDefault();
    if (!event.repeat) primaryAction();
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (!event.repeat) togglePause();
  }
});
document.addEventListener('visibilitychange', () => {
  previous = undefined;
  if (document.hidden && state === 'playing') togglePause();
});

function playSpaceTraffic(time) {
  if (time >= nextMothership) {
    nextMothership += MOTHERSHIP_INTERVAL;
    playNotes(sounds.mothership);
  }
  if (time >= nextSlipspace) {
    nextSlipspace += SLIPSPACE_INTERVAL;
    playNotes(sounds.slipspace);
  }
  if (time >= nextPolice) {
    nextPolice += TRAFFIC_INTERVAL;
    playNotes(sounds.police);
  }
  if (time >= nextBus) {
    nextBus += TRAFFIC_INTERVAL;
    playNotes(sounds.bus);
  }
  if (time >= nextCameo) {
    cameoStartedAt = time;
    companionSoundAt = time + CAMEO_COMPANION_DELAY;
    vaderRadioAt = time + .76;
    nextCameo = time + 19 + Math.random() * 10;
    playNotes(sounds.falcon);
    playNotes(sounds.vader);
  }
  if (time >= companionSoundAt) {
    companionSoundAt = Infinity;
    playNotes(sounds.enterprise);
  }
  if (time >= vaderRadioAt) {
    vaderRadioAt = Infinity;
    playVaderRadio();
  }
}

function frame(now) {
  // Catch up after a short stall while keeping longer interruptions bounded.
  const elapsed = previous === undefined ? 0 : Math.min((now - previous) / 1000, .1);
  previous = now;
  if (state === 'ready') idleTime += elapsed;
  if (state === 'playing') {
    accumulator += elapsed;
    while (accumulator >= step) {
      accumulator -= step;
      flightTime += step;
      lastY = flight.y;
      lastDistance = flight.distance;
      lastStarDistance = flight.starDistance;
      const previousFuel = flight.fuel;
      const result = flight.step(step);
      if (result === 'collision') {
        playNotes(sounds.collision);
        setState('over');
        break;
      }
      if (result === 'score' || result === 'bonus') {
        score.textContent = flight.score;
        if (flight.score > high) {
          high = flight.score;
          best.textContent = high;
          saveNumber(storageKey, high);
        }
        if (result === 'bonus') {
          treatScore.textContent = flight.bonusPoints;
          syncWarpButton();
          if (flight.bonusPoints > highTreats) {
            highTreats = flight.bonusPoints;
            bestTreatScore.textContent = highTreats;
            saveNumber(treatStorageKey, highTreats);
          }
          treatNotice = { time: flightTime, y: flight.y };
          get('status').textContent = `Treat Treat! Plus ${TREAT_POINTS} treat point. Treat total ${flight.bonusPoints}.`;
        }
        playNotes(sounds[result]);
      }
      if (flight.fuel > previousFuel) {
        syncFuelGauge();
        playNotes(sounds.refuel);
        get('status').textContent = `Fuel tank collected. Fuel at ${flight.fuel} percent.`;
      }
      const mapTime = flightTime - Math.max(0, warpStartedAt);
      if (!flight.inMilkyWay) {
        playSpaceTraffic(mapTime);
      } else if (mapTime >= nextAstronautRadio) {
        nextAstronautRadio += ASTRONAUT_INTERVAL;
        playNotes(sounds.astronautRadio);
      }
    }
  }
  const idle = state === 'ready';
  if (idle || state === 'playing' || needsRender) {
    const blend = state === 'playing' ? accumulator / step : 1;
    const distance = lastDistance + (flight.distance - lastDistance) * blend;
    const starDistance = lastStarDistance + (flight.starDistance - lastStarDistance) * blend;
    const y = lastY + (flight.y - lastY) * blend;
    const mapTime = flightTime - Math.max(0, warpStartedAt);
    render(flight, idle ? idleTime * 28 : distance, idle ? idleTime : flightTime, idle, y, treatNotice,
      idle ? idleTime * 28 : starDistance, mothershipStartsLeft, mapTime - cameoStartedAt, flightTime - warpStartedAt);
    needsRender = false;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
