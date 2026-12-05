import {
  WIDTH, HEIGHT, FLOOR, BIRD_X, PIPE_WIDTH, POINTS_PER_PHASE, TREAT_WIDTH, TREAT_HEIGHT, treatY,
  FUEL_TANK_WIDTH, FUEL_TANK_HEIGHT,
} from './flight.mjs';

export const MOTHERSHIP_FIRST_PASS = 7;
export const MOTHERSHIP_INTERVAL = 24;
export const SLIPSPACE_INTERVAL = 14;
export const CAMEO_COMPANION_DELAY = .55;
export const TRAFFIC_INTERVAL = 28;
export const POLICE_FIRST_PASS = 5.2;
export const BUS_FIRST_PASS = 11.4;
const FLEET_FIRST_PASS = 19;
const FLEET_INTERVAL = 32;
const CHARACTER_FLYBY_INTERVAL = 36;
const WARP_VISUAL_DURATION = 1.6;
const DOG_SPRITE_X = BIRD_X - 8;
const DOG_SPRITE_TOP = 8;
const DOG_SPRITE_WIDTH = 18;
const DOG_SPRITE_HEIGHT = 14;
const WARP_GLOW_X = 178;
const WARP_GLOW_Y = 72;
export const ASTRONAUT_FIRST_PASS = 1.8;
export const ASTRONAUT_INTERVAL = 11;
const SCOUT_START_OFFSET = 1.25;
const SCOUT_JUMP_AGE = 3.75;
export const SLIPSPACE_FIRST_JUMP = SCOUT_JUMP_AGE - SCOUT_START_OFFSET;
const MOTHERSHIP_DURATION = 2.6;
const PLANET_SHAPE = [
  [13, 0, 20, 3], [7, 3, 32, 4], [3, 7, 40, 6], [0, 13, 46, 20],
  [3, 33, 40, 6], [7, 39, 32, 4], [13, 43, 20, 3],
];
const DISTANT_PLANETS = [
  { start: 115, speed: .16, y: 143, scale: .55, base: '#916678', band: '#be8f83' },
  { start: 425, speed: .24, y: 102, scale: .38, base: '#46758a', band: '#70a7a6' },
];
const HIGHWAY_SIGNS = [
  { start: 240, y: 182, label: 'SPACE HIGHWAY', route: '01' },
  { start: 557, y: 161, label: 'LILY ORBIT', route: '07' },
];
const SOLAR_PLANETS = [
  { name: 'MERCURY', size: 17, y: 33, base: '#9d9597', detail: '#6e6575' },
  { name: 'VENUS', size: 26, y: 73, base: '#d8a260', detail: '#f1c781' },
  { name: 'EARTH', size: 28, y: 40, base: '#548fd4', detail: '#7bbc80' },
  { name: 'MARS', size: 21, y: 86, base: '#cf755e', detail: '#9d524f' },
  { name: 'JUPITER', size: 49, y: 31, base: '#c99a7b', detail: '#9f6266' },
  { name: 'SATURN', size: 42, y: 73, base: '#d3b974', detail: '#aa8d62' },
  { name: 'URANUS', size: 31, y: 34, base: '#88bbbd', detail: '#add6d1' },
  { name: 'NEPTUNE', size: 30, y: 76, base: '#547cc5', detail: '#8ba1df' },
];
const RAINBOW = ['#ff615e', '#fda452', '#ffe371', '#70de93', '#68c5ff', '#b997f8'];
const TREAT_COLORS = ['#39d9cf', '#ffcf47', '#c35b8b'];
const TREAT_EFFECT_DURATION = .85;
const DOG_HELMET = [
  '...LLLLLL...',
  '..LHGGGGGL..',
  '.LHGGGGGGGL.',
  '.LGGGGGGGGGL',
  'LGGGGGGGGGGL',
  'LGGGGGGGGGGS',
  'LGGGGGGGGGGS',
  'LGGGGGGGGGGS',
  '.LGGGGGGGGGS',
  '.SGGGGGGGGS.',
  '..SGGGGGGS..',
  '...RRRRRR...',
  '...SSSSSS...',
];
const GLASS_COLORS = {
  L: '#f3b7d5',
  H: '#fff5fb',
  G: '#f28ebd32',
  S: '#a46590',
  R: '#f0cedf',
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  function driftFields(distance) {
    const beltOffset = (distance * .13) % 560;
    for (let i = 0; i < 20; i++) {
      const x = (i * 29 + (i * 13) % 17 - beltOffset + 560) % 560 - 40;
      if (x < -8 || x >= WIDTH) continue;
      const size = 3 + (i * 7) % 5;
      const y = 149 + Math.sin(i * .63) * 15 + (i * 9) % 21;
      rect('#4d496a', x + 1, y, size - 1, size - 1);
      rect('#5f5979', x, y + 1, size, size - 2);
      if (size > 4) rect('#79718a', x + 1, y + 1, 2, 1);
    }

    const debrisOffset = (distance * .29) % 510;
    for (let i = 0; i < 12; i++) {
      const x = (i * 47 - debrisOffset + 510) % 510 - 30;
      if (x < -9 || x >= WIDTH) continue;
      const y = 27 + (i * 31) % 174;
      if (i % 3 === 0) {
        rect('#53677e', x, y, 7, 2);
        rect('#698792', x + 1, y - 1, 3, 1);
      } else if (i % 3 === 1) {
        rect('#555978', x, y, 4, 2);
        rect('#737890', x + 3, y + 1, 3, 1);
      } else {
        rect('#6b6275', x, y, 2, 2);
      }
    }
  }

  let ringWindow = -1;
  let ring;
  function orbitalRing(time) {
    const windowLength = 19;
    const currentWindow = Math.floor(time / windowLength);
    if (currentWindow !== ringWindow) {
      ringWindow = currentWindow;
      ring = {
        start: 3 + Math.random() * 5,
        width: 34 + Math.random() * 24,
        y: 32 + Math.random() * 77,
        tilt: -.55 + Math.random() * .9,
        accent: Math.random() < .5 ? '#69b0b0' : '#a19bc3',
      };
    }
    const age = time - currentWindow * windowLength - ring.start;
    const duration = 6;
    if (age < 0 || age >= duration) return;
    const x = WIDTH + ring.width * 2 - (age / duration) * (WIDTH + ring.width * 4);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(ring.y));
    ctx.rotate(ring.tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.width, ring.width * .29, 0, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#424e6d';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, ring.width - 1, ring.width * .29 - 1, 0, .12, Math.PI - .12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = ring.accent;
    ctx.setLineDash([15, 3, 5, 3]);
    ctx.stroke();
    ctx.restore();
  }

  function signThruster(x, y, time, phase) {
    const flame = 3 + Math.round((1 + Math.sin(time * 35 + phase)) * 1.5);
    rect('#687b85', x + 2, y, 2, 3);
    rect('#52647f', x, y + 3, 7, 3);
    rect('#549fc1', x + 2, y + 6, 3, flame);
    rect('#b0e5ef', x + 3, y + 6, 1, flame - 1);
  }

  function highwaySigns(distance, time, milkyWay = false) {
    // Use total flight distance so a warp only changes the sign's appearance.
    const travel = distance * .48;
    const repeatDistance = 720;
    for (const [index, { start, y, label, route }] of HIGHWAY_SIGNS.entries()) {
      const cycle = Math.ceil((travel - start) / repeatDistance);
      const x = Math.round(start - travel + cycle * repeatDistance - 110);
      if (x >= WIDTH || x + 106 <= 0) continue;
      const mile = cycle * HIGHWAY_SIGNS.length + index;
      signThruster(x + 14, y + 22, time, 14);
      signThruster(x + 86, y + 22, time, 86);
      rect(milkyWay ? '#333d50' : '#c9ded4', x, y, 106, 23);
      rect(milkyWay ? '#f2f4f7' : '#25644f', x + 1, y + 1, 104, 21);
      rect(milkyWay ? '#ffffff' : '#287b5f', x + 2, y + 2, 102, 2);
      rect(milkyWay ? '#d3d9e3' : '#dfe9eb', x + 5, y + 6, 15, 8);
      rect(milkyWay ? '#d3d9e3' : '#dfe9eb', x + 7, y + 14, 11, 3);
      ctx.save();
      ctx.font = 'bold 8px system-ui, sans-serif';
      ctx.fillStyle = milkyWay ? '#10131a' : '#263c4a';
      ctx.fillText(route, x + 7, y + 14);
      ctx.fillStyle = milkyWay ? '#10131a' : '#f2f8f1';
      ctx.fillText(milkyWay ? 'MILKY WAY HIGHWAY' : label, x + 25, y + 10, 76);
      ctx.font = 'bold 7px system-ui, sans-serif';
      ctx.fillText(`MILE ${mile}`, x + 25, y + 19);
      ctx.restore();
    }
  }

  function starfield(starDistance, milkyWay = false) {
    for (let i = 0; i < 48; i++) {
      const near = i % 4 === 0;
      const x = ((i * 109 - starDistance * (near ? .26 : .09)) % WIDTH + WIDTH) % WIDTH;
      const y = 8 + (i * 71 % 212);
      rect(near ? '#c6d8ff' : '#63729b', x, y, near ? 2 : 1, near ? 2 : 1);
    }
    if (milkyWay) {
      for (let i = 0; i < 22; i++) {
        const x = ((i * 47 - starDistance * .045) % WIDTH + WIDTH) % WIDTH;
        const y = 24 + x * .34 + i * 17 % 38;
        rect(i % 4 ? '#8786a9' : '#c7afd2', x, y, 1, 1);
      }
    }
  }

  function scoutFlyby(time) {
    const elapsed = time + SCOUT_START_OFFSET;
    const age = elapsed % SLIPSPACE_INTERVAL;
    const sinceJump = age - SCOUT_JUMP_AGE;
    if (sinceJump >= .48) return;
    const fromLeft = Math.floor(elapsed / SLIPSPACE_INTERVAL) % 2 === 1;
    const startX = fromLeft ? -18 : WIDTH + 4;
    const speed = fromLeft ? 76 : -76;
    const baseY = fromLeft ? 59 : 113;
    const x = startX + age * speed;
    const y = baseY + Math.sin(age * 3) * 4;

    if (sinceJump >= -.4) {
      const jumpX = startX + SCOUT_JUMP_AGE * speed + 8;
      const jumpY = baseY + Math.sin(SCOUT_JUMP_AGE * 3) * 4 + 5;
      const opening = 1 - Math.abs(sinceJump) / (sinceJump < 0 ? .4 : .48);
      const height = 4 + Math.round(opening * 20);
      rect('#483974', jumpX - 4, jumpY - height / 2, 8, height);
      rect('#7c6dc3', jumpX - 2, jumpY - (height - 2) / 2, 4, height - 2);
      rect('#a6e3f6', jumpX - 1, jumpY - (height - 4) / 2, 2, height - 4);
      const streak = Math.round(opening * 22);
      rect('#6ba8d0', fromLeft ? jumpX - streak : jumpX, jumpY, streak, 1);
    }

    if (sinceJump >= 0) return;
    rect('#687dae', x + 5, y, 6, 4);
    rect('#91bfd0', x + 6, y + 1, 4, 2);
    rect('#838db5', x + 2, y + 4, 12, 1);
    rect('#576387', x, y + 5, 16, 2);
    rect('#404968', x + 3, y + 7, 10, 1);
    rect('#b5d9d3', x + (Math.floor(age * 6) % 3) * 4 + 3, y + 6, 2, 1);
  }

  function space(distance, score, time, starDistance) {
    const alternate = Math.floor(score / POINTS_PER_PHASE) % 2 === 1;
    rect(alternate ? '#17112f' : '#0b142c', 0, 0, WIDTH, HEIGHT);
    rect(alternate ? '#22173b' : '#101b36', 0, 138, WIDTH, HEIGHT - 138);

    starfield(starDistance);

    const planetX = ((330 - distance * .05) % 470 + 470) % 470 - 55;
    for (const [x, y, w, h] of PLANET_SHAPE) {
      rect(alternate ? '#ad75a7' : '#737fb9', planetX + x, 45 + y, w, h);
    }
    rect(alternate ? '#cf9fbf' : '#99a6d6', planetX + 5, 60, 34, 4);
    rect(alternate ? '#825d91' : '#515d96', planetX + 3, 73, 40, 6);
    rect('#c9b6e0', planetX - 8, 77, 62, 2);
    rect('#a498c4', planetX - 4, 79, 54, 2);

    for (const { start, speed, y, scale, base, band } of DISTANT_PLANETS) {
      const x = ((start - distance * speed) % 480 + 480) % 480 - 35;
      if (x >= WIDTH || x + 46 * scale <= 0) continue;
      for (const [dx, dy, w, h] of PLANET_SHAPE) {
        rect(base, x + dx * scale, y + dy * scale, Math.ceil(w * scale), Math.ceil(h * scale));
      }
      rect(band, x + 4 * scale, y + 19 * scale, Math.round(38 * scale), 2);
    }

    orbitalRing(time);
    driftFields(distance);

    const meteorTime = (time + 9.4) % 11;
    if (meteorTime < 1.1) {
      const pass = Math.floor((time + 9.4) / 11);
      const x = 65 + (pass % 3) * 55 + meteorTime * 145;
      const y = 23 + (pass % 2) * 31 + meteorTime * 60;
      for (let segment = 1; segment <= 6; segment++) {
        rect(segment <= 3 ? '#acbde2' : '#586993', x - segment * 3, y - segment, 3, 1);
      }
      rect('#e9f4ff', x, y, 2, 2);
    }

    scoutFlyby(time);
    highwaySigns(distance, time);
  }

  function greySaucer(centerX, y, time) {
    const x = centerX - 11;
    rect('#4890a5', x + 5, y, 12, 8);
    rect('#76b8cc', x + 7, y - 1, 8, 2);
    for (const seat of [6, 12]) {
      rect('#b9c2c5', x + seat + 1, y + 1, 4, 2);
      rect('#a4aeb4', x + seat, y + 3, 5, 3);
      rect('#212936', x + seat + 1, y + 3, 1, 1);
      rect('#212936', x + seat + 3, y + 3, 1, 1);
    }
    rect('#636c88', x + 2, y + 6, 18, 5);
    rect('#a1abc1', x, y + 7, 22, 3);
    rect('#525c7a', x + 5, y + 10, 12, 2);
    rect('#a3edcd', x + 4 + Math.floor(time * 5) % 3 * 6, y + 8, 2, 1);
  }

  function solarPlanets(time) {
    const interval = 2.7;
    const cycle = SOLAR_PLANETS.length * interval;
    let destination;
    let nearestCenter = Infinity;
    for (const [index, planet] of SOLAR_PLANETS.entries()) {
      const elapsed = time - index * interval;
      if (elapsed < 0) continue;
      const { name, size, y, base, detail } = planet;
      const x = Math.round(WIDTH + 36 - (elapsed % cycle) * 78);
      if (x - 22 >= WIDTH || x + size + 22 <= 0) continue;
      const center = x + size / 2;
      const distanceFromCenter = Math.abs(WIDTH / 2 - center);
      if (center >= 0 && center <= WIDTH && distanceFromCenter < nearestCenter) {
        destination = { name, orbit: index + 1, x: center, y: y + size / 2 };
        nearestCenter = distanceFromCenter;
      }
      const scale = size / 46;
      for (const [dx, dy, w, h] of PLANET_SHAPE) {
        rect(base, x + dx * scale, y + dy * scale, Math.ceil(w * scale), Math.ceil(h * scale));
      }
      if (name === 'EARTH') {
        rect(detail, x + 5, y + 7, 10, 4);
        rect(detail, x + 9, y + 11, 5, 7);
        rect(detail, x + 19, y + 14, 5, 7);
        rect('#dde5eb', x + 14, y + 6, 7, 2);
        const moonX = x + size + 9 + Math.sin(time * .8) * 4;
        const moonY = y + 7 + Math.sin(time * 1.1) * 4;
        rect('#c5bfd4', moonX + 1, moonY, 6, 9);
        rect('#c5bfd4', moonX, moonY + 2, 8, 5);
        rect('#998fae', moonX + 2, moonY + 2, 2, 2);
        greySaucer(moonX + 4 + Math.cos(time * 2) * 16, moonY + 5 + Math.sin(time * 2) * 11, time);
      } else if (name === 'MERCURY' || name === 'MARS') {
        rect(detail, x + size * .22, y + size * .29, 4, 3);
        rect(detail, x + size * .52, y + size * .57, 5, 3);
        if (name === 'MARS') {
          greySaucer(center + Math.cos(time * 1.8) * 24, y + 12 + Math.sin(time * 1.8) * 17, time);
        }
      } else {
        rect(detail, x + size * .13, y + size * .32, Math.round(size * .72), 2);
        rect(detail, x + size * .10, y + size * .56, Math.round(size * .80), 3);
        if (name === 'JUPITER') rect('#c46d5d', x + 28, y + 33, 10, 4);
      }
      if (name === 'SATURN') {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x + size / 2, y + size / 2, size * .81, size * .23, -.24, 0, Math.PI);
        ctx.strokeStyle = '#e0d2a0';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }
    return destination;
  }

  function planetDirectionSign(planet, time) {
    const x = WIDTH - 121;
    const y = 7;
    signThruster(x + 11, y + 24, time, 11);
    signThruster(x + 91, y + 24, time, 91);
    rect('#303b50', x, y, 113, 25);
    rect('#f2f4f7', x + 1, y + 1, 111, 23);
    rect('#d3d9e3', x + 4, y + 4, 21, 17);
    ctx.save();
    ctx.fillStyle = '#11151d';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText(planet.name, x + 30, y + 11);
    const suffix = ['ST', 'ND', 'RD'][planet.orbit - 1] ?? 'TH';
    ctx.font = 'bold 7px system-ui, sans-serif';
    ctx.fillText(`${planet.orbit}${suffix} FROM SUN`, x + 30, y + 20);

    const arrowX = x + 14;
    const arrowY = y + 12;
    const angle = Math.atan2(planet.y - arrowY, planet.x - arrowX);
    ctx.translate(arrowX, arrowY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(2, -3);
    ctx.lineTo(6, 0);
    ctx.lineTo(2, 3);
    ctx.strokeStyle = '#11151d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function milkyWayTraffic(time) {
    const shipAge = time % 10;
    if (shipAge < 5) {
      const x = -76 + shipAge * 94;
      const y = 103 + Math.sin(shipAge * 2) * 3;
      rect('#8192a8', x + 7, y + 2, 64, 11);
      rect('#c1ccd9', x + 19, y, 34, 6);
      rect('#dce3ea', x + 12, y + 5, 60, 4);
      rect('#354e74', x + 53, y + 3, 12, 3);
      rect('#566887', x + 12, y + 10, 39, 5);
      rect('#d28c65', x + 31, y + 5, 5, 8);
      rect('#80b9df', x + 1, y + 7, 8, 3);
    }

    const shuttleAge = (time + 10) % 15;
    if (shuttleAge < 6) {
      const x = -67 + shuttleAge * 77;
      const y = 117 + Math.sin(shuttleAge * 2.3) * 4;
      rect('#71839d', x + 5, y + 4, 12, 10);
      rect('#a4b4c9', x + 7, y, 8, 13);
      rect('#323d55', x + 6, y + 14, 55, 5);
      rect('#edf2f6', x + 6, y + 8, 49, 8);
      rect('#e1e7ed', x + 53, y + 10, 9, 5);
      rect('#30394f', x + 49, y + 9, 7, 3);
      rect('#bccada', x + 20, y + 12, 24, 6);
      rect('#d5dfe9', x + 18, y + 17, 16, 4);
      rect('#aab9cb', x + 12, y + 21, 15, 3);
      rect('#53667f', x + 1, y + 10, 6, 8);
      const plume = 3 + Math.floor(shuttleAge * 14) % 4;
      rect('#7aaad0', x + 1 - plume, y + 12, plume, 4);
      rect('#c8e1ee', x - 3, y + 13, 5, 2);
    }

    const satelliteAge = (time + 3) % 12;
    if (satelliteAge < 6) {
      const x = WIDTH + 8 - satelliteAge * 73;
      const y = 137 + Math.sin(satelliteAge * 2) * 4;
      rect('#6a7798', x + 3, y + 6, 39, 2);
      for (const offset of [0, 25]) {
        rect('#5777ac', x + offset, y + 4, 17, 7);
        rect('#8ea6cc', x + offset + 5, y + 4, 1, 7);
        rect('#8ea6cc', x + offset + 11, y + 4, 1, 7);
      }
      rect('#cbd1de', x + 18, y + 2, 7, 12);
      rect('#97a1b8', x + 21, y, 2, 4);
      rect('#e6e9ef', x + 19, y, 6, 2);
    }

    const astronautAge = (time - ASTRONAUT_FIRST_PASS) % ASTRONAUT_INTERVAL;
    if (astronautAge >= 0 && astronautAge < 7.4) {
      for (let i = 0; i < 2; i++) {
        const x = WIDTH + 5 + i * 19 - astronautAge * 54;
        const y = 158 + i * 8 + Math.sin(astronautAge * 2 + i) * 4;
        if (x >= WIDTH || x + 14 <= 0) continue;
        rect('#7e899f', x + 9, y + 6, 5, 8);
        const plume = 2 + (Math.floor(astronautAge * 16) + i) % 4;
        rect('#6da1ce', x + 14, y + 9, plume, 3);
        rect('#c1deef', x + 14, y + 10, plume - 1, 1);
        rect('#d6dce7', x + 4, y + 1, 7, 7);
        rect('#c4a87d', x + 3, y + 3, 6, 3);
        rect('#e6e8ee', x + 4, y + 8, 7, 7);
        rect('#a57f88', x + 7, y + 9, 3, 1);
        rect('#c5cde0', x + 1, y + 9, 3, 4);
        rect('#bcc7d9', x + 5, y + 15, 2, 4);
        rect('#d7dce8', x + 9, y + 15, 2, 5);
      }
    }
  }

  let warpGlow;
  function createWarpGlow() {
    const glow = canvas.ownerDocument.createElement('canvas');
    glow.width = 256;
    glow.height = WARP_GLOW_Y * 2;
    const paint = glow.getContext('2d');

    function bloom(x, radius, stretchX, stretchY, stops) {
      paint.save();
      paint.translate(x, WARP_GLOW_Y);
      paint.scale(stretchX, stretchY);
      const gradient = paint.createRadialGradient(0, 0, 0, 0, 0, radius);
      for (const [offset, color] of stops) gradient.addColorStop(offset, color);
      paint.fillStyle = gradient;
      paint.fillRect(-radius, -radius, radius * 2, radius * 2);
      paint.restore();
    }

    bloom(117, 65, 1.65, 1.03, [
      [0, '#f174dfff'], [.46, '#a34bdfb8'], [1, '#39206600'],
    ]);
    bloom(143, 63, 1.42, 1, [
      [0, '#b5d1ffed'], [.39, '#548cffad'], [.68, '#665cc457'], [1, '#363e8e00'],
    ]);
    bloom(WARP_GLOW_X - 9, 36, 1.35, .9, [
      [0, '#ffffff'], [.25, '#f1f8fff5'], [.59, '#91d0ffd6'], [1, '#669dff00'],
    ]);
    return glow;
  }

  function warpTunnel(age, y, destination) {
    if (age >= WARP_VISUAL_DURATION) return;
    const swell = Math.sin(Math.PI * age / WARP_VISUAL_DURATION);
    const flash = Math.max(0, 1 - Math.abs(age - .76) / .42) ** 2;
    const originX = DOG_SPRITE_X + DOG_SPRITE_WIDTH / 2;
    const originY = Math.round(y) - DOG_SPRITE_TOP + DOG_SPRITE_HEIGHT / 2;
    ctx.save();
    ctx.globalAlpha = swell * .72;
    rect('#0d153e', 0, 0, WIDTH, FLOOR);
    ctx.globalAlpha = flash * .18;
    rect('#cadbff', 0, 0, WIDTH, FLOOR);

    warpGlow ??= createWarpGlow();
    const stretch = .66 + swell * .5 + flash * .22;
    ctx.globalAlpha = swell * .8 + flash * .2;
    ctx.drawImage(warpGlow, originX - WARP_GLOW_X * stretch, originY - WARP_GLOW_Y * stretch,
      warpGlow.width * stretch, warpGlow.height * stretch);

    ctx.save();
    ctx.translate(originX, originY);
    for (let layer = 0; layer < 2; layer++) {
      ctx.globalAlpha = (layer ? .66 : .44) * swell;
      ctx.lineWidth = layer ? 1 : 2;
      ctx.strokeStyle = layer ? '#c8eaff' : '#d687f1';
      ctx.beginPath();
      for (let i = layer; i < 32; i += 2) {
        const offsetY = (i * 53 % 177) - 88;
        const startX = ((i * 73 - age * (190 + i % 4 * 65)) % 410 + 410) % 410 - originX;
        const length = 20 + swell * (30 + i % 5 * 13);
        ctx.moveTo(startX, offsetY * .8);
        ctx.lineTo(startX - length, offsetY);
      }
      ctx.stroke();
    }

    for (let ring = 0; ring < 3; ring++) {
      const phase = (age * 1.8 + ring / 3) % 1;
      const radius = 12 + phase * phase * 112;
      const angle = age * 2 + ring * 1.6;
      ctx.globalAlpha = swell * (1 - phase) * .85;
      ctx.strokeStyle = ring === 1 ? '#f1a9e7' : '#a8d7ff';
      ctx.lineWidth = 1.5 + flash * 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius, angle, angle + Math.PI * 1.52);
      ctx.stroke();
    }
    ctx.restore();

    if (age > .55) {
      ctx.globalAlpha = swell;
      ctx.fillStyle = '#f0f5ff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(destination, WIDTH / 2, 32);
    }
    ctx.restore();
  }

  function milkyWaySpace(distance, time, starDistance, age) {
    rect('#10172d', 0, 0, WIDTH, HEIGHT);
    rect('#1c203e', 0, 32, WIDTH, 124);
    rect('#211d3d', 0, 96, WIDTH, 45);
    starfield(starDistance, true);
    const destination = solarPlanets(age);
    driftFields(distance);
    milkyWayTraffic(age);
    highwaySigns(distance, time, true);
    if (destination && age >= WARP_VISUAL_DURATION) planetDirectionSign(destination, time);
  }

  function stationSection(x, y, h, capY) {
    rect('#232942', x, y, PIPE_WIDTH, h);
    rect('#4d5879', x + 2, y, 30, h);
    rect('#818eaf', x + 5, y, 3, h);
    rect('#353d5d', x + 26, y, 4, h);
    for (let panelY = y + 5; panelY + 4 <= y + h; panelY += 14) {
      rect('#303950', x + 12, panelY, 12, 4);
      rect('#6edbde', x + 14, panelY + 1, 2, 2);
      rect('#a3aece', x + 19, panelY + 1, 3, 2);
    }
    rect('#282d45', x - 2, capY, 38, 8);
    rect('#7784a5', x, capY + 1, 34, 5);
    for (let stripe = 2; stripe < 32; stripe += 6) {
      rect('#eeb577', x + stripe, capY + 2, 3, 3);
    }
  }

  let lunarRock;
  let lunarGround;

  function paintCrater(rock, x, y, width, height) {
    for (let row = 0; row < height; row++) {
      const curve = (row + .5 - height / 2) / (height / 2);
      const inset = Math.floor(width * (1 - Math.sqrt(1 - curve * curve)) / 2);
      rock(row < height / 2 ? '#65616e' : '#aaa5ad', x + inset, y + row, width - inset * 2, 1);
      if (row > 0 && row < height - 1) {
        rock(row < height * .6 ? '#514e5c' : '#706b77', x + inset + 1, y + row, width - inset * 2 - 2, 1);
      }
    }
  }

  function createLunarRock() {
    const texture = canvas.ownerDocument.createElement('canvas');
    texture.width = PIPE_WIDTH;
    texture.height = 72;
    const paint = texture.getContext('2d');
    const rock = (color, x, y, width, height) => {
      paint.fillStyle = color;
      paint.fillRect(x, y, width, height);
    };
    rock('#7b7783', 0, 0, PIPE_WIDTH, texture.height);
    for (const [x, y, width, height] of [[0, 1, 7, 11], [1, 12, 4, 17], [0, 29, 9, 12], [2, 41, 4, 16], [0, 57, 7, 15]]) {
      rock('#918b97', x, y, width, height);
    }
    for (const [x, y, width, height] of [[28, 0, 6, 13], [25, 13, 9, 10], [30, 23, 4, 21], [26, 44, 8, 13], [29, 57, 5, 15]]) {
      rock('#64616f', x, y, width, height);
    }
    for (const [x, y, w, h] of [[3, 6, 16, 8], [17, 21, 13, 7], [7, 34, 11, 6], [13, 50, 17, 10], [3, 64, 9, 5]]) {
      paintCrater(rock, x, y, w, h);
    }
    for (const [x, y, width] of [[14, 16, 8], [22, 17, 4], [26, 18, 3], [2, 44, 7], [9, 43, 6], [15, 42, 6], [22, 65, 6], [28, 64, 4]]) {
      rock('#565361', x, y, width, 1);
    }
    for (const [x, y] of [[6, 3], [26, 6], [11, 21], [5, 25], [22, 33], [29, 38], [8, 49], [5, 54], [7, 57], [23, 62], [17, 69]]) {
      rock('#a39eaa', x, y, 2, 1);
    }
    return texture;
  }

  const lunarGroundPeriod = 112;
  function createLunarGround() {
    const texture = canvas.ownerDocument.createElement('canvas');
    texture.width = WIDTH + lunarGroundPeriod;
    texture.height = HEIGHT - FLOOR;
    const paint = texture.getContext('2d');
    const rock = (color, x, y, width, height) => {
      paint.fillStyle = color;
      paint.fillRect(x, y, width, height);
    };
    rock('#777480', 0, 0, texture.width, texture.height);
    rock('#615d6b', 0, 15, texture.width, 4);
    rock('#aaa5af', 0, 0, texture.width, 2);
    for (let offset = 0; offset < texture.width; offset += lunarGroundPeriod) {
      for (const [x, y, width, height] of [[3, 2, 15, 2], [21, 0, 9, 3], [38, 2, 17, 2], [65, 1, 10, 2], [90, 2, 16, 2]]) {
        rock('#918c9a', offset + x, y, width, height);
      }
      for (const [x, y, width, height] of [[8, 5, 23, 8], [39, 10, 14, 6], [69, 4, 20, 7], [94, 8, 12, 5]]) {
        paintCrater(rock, offset + x, y, width, height);
      }
      for (const [x, y] of [[2, 9], [13, 15], [31, 6], [45, 5], [57, 12], [66, 13], [79, 16], [91, 6], [106, 15]]) {
        rock('#ada7b3', offset + x, y, 2, 1);
      }
    }
    return texture;
  }

  function drawGround(distance, milkyWay) {
    if (milkyWay) {
      lunarGround ??= createLunarGround();
      ctx.drawImage(lunarGround, Math.round(-(distance % lunarGroundPeriod)), FLOOR);
      return;
    }
    rect('#161b30', 0, FLOOR, WIDTH, HEIGHT - FLOOR);
    rect('#939fc0', 0, FLOOR, WIDTH, 2);
    rect('#484f70', 0, FLOOR + 2, WIDTH, 4);
    for (let x = -(distance % 24); x < WIDTH; x += 24) {
      rect('#303955', x + 2, FLOOR + 8, 20, 8);
      rect('#6edbde', x + 5, FLOOR + 11, 4, 2);
    }
  }

  function lunarPillar(x, y, height, capY, index) {
    lunarRock ??= createLunarRock();
    const left = Math.round(x);
    let offset = (index * 13 + (y === 0 ? 0 : 33)) % lunarRock.height;
    for (let painted = 0; painted < height;) {
      const rows = Math.min(lunarRock.height - offset, height - painted);
      ctx.drawImage(lunarRock, 0, offset, PIPE_WIDTH, rows, left, y + painted, PIPE_WIDTH, rows);
      painted += rows;
      offset = 0;
    }

    rect('#55515f', left - 2, capY, PIPE_WIDTH + 4, 8);
    rect('#89848f', left - 1, capY + 1, PIPE_WIDTH + 2, 6);
    const rimY = y === 0 ? capY + 5 : capY + 1;
    rect('#b4afb8', left, rimY + 1, 9, 2);
    rect('#b4afb8', left + 9, rimY, 8, 2);
    rect('#a7a1ad', left + 17, rimY + 1, 11, 1);
    rect('#aaa5b0', left + 28, rimY, 6, 2);
    rect('#605b69', left + 5, capY + 2, 4, 2);
    rect('#696472', left + 21, capY + 3, 7, 2);
  }

  function mothership(time, startsLeft) {
    if (time < MOTHERSHIP_FIRST_PASS) return;
    const elapsed = time - MOTHERSHIP_FIRST_PASS;
    const age = elapsed % MOTHERSHIP_INTERVAL;
    if (age >= MOTHERSHIP_DURATION) return;
    const fromLeft = (Math.floor(elapsed / MOTHERSHIP_INTERVAL) % 2 === 0) === startsLeft;
    const progress = age / MOTHERSHIP_DURATION;
    const x = Math.round(WIDTH + 6 - progress * (WIDTH + 226));
    const y = 39 + progress * 24;
    ctx.save();
    ctx.translate(fromLeft ? WIDTH - x : x, Math.round(y));
    if (fromLeft) ctx.scale(-1, 1);
    rect('#333c61', 75, 0, 54, 9);
    rect('#51617d', 85, 3, 34, 3);
    rect('#26314e', 41, 9, 123, 13);
    rect('#465570', 54, 13, 94, 3);
    rect('#2e3958', 17, 22, 178, 23);
    rect('#51607d', 28, 22, 151, 4);
    rect('#1b233b', 0, 36, 214, 10);
    rect('#35415f', 28, 46, 157, 13);
    rect('#232b44', 55, 59, 106, 8);
    rect('#6d82a0', 42, 49, 126, 1);
    for (let light = 0; light < 7; light++) {
      rect('#9fc6ce', 37 + light * 23, 39, 6, 2);
    }
    rect('#796ba4', 193, 30, 15, 4);
    rect('#9a8ac4', 198, 31, 10, 2);
    ctx.restore();
  }

  function shipCameo(age) {
    const duration = 3.3;
    if (age < duration) {
      const x = WIDTH + 8 - age * 132;
      const y = 72 + Math.sin(age * 2) * 5;
      // The Falcon leads with its split mandibles and offset cockpit.
      rect('#676f88', x + 12, y + 2, 27, 17);
      rect('#b1b8c5', x + 18, y, 16, 20);
      rect('#939bad', x + 10, y + 5, 32, 10);
      rect('#c1c8d1', x + 2, y + 6, 16, 3);
      rect('#b5bfcc', x, y + 12, 17, 3);
      rect('#6c778c', x + 14, y + 16, 10, 4);
      rect('#b5bfcc', x + 6, y + 18, 12, 4);
      rect('#45536c', x + 6, y + 19, 4, 2);
      rect('#8f5a64', x + 24, y + 6, 5, 3);
      rect('#9ee5ff', x + 40, y + 6, 3, 8);

      const vaderX = -42 + age * 132;
      const vaderY = 107 + Math.sin(age * 2) * 4;
      // Swept panels flank the round cockpit of Vader's fighter.
      rect('#59617d', vaderX + 4, vaderY, 9, 4);
      rect('#353d58', vaderX + 1, vaderY + 4, 14, 4);
      rect('#626a85', vaderX + 1, vaderY + 8, 12, 2);
      rect('#626a85', vaderX + 1, vaderY + 15, 12, 2);
      rect('#353d58', vaderX + 1, vaderY + 17, 14, 4);
      rect('#59617d', vaderX + 4, vaderY + 21, 9, 4);
      rect('#737c98', vaderX + 9, vaderY + 9, 16, 7);
      rect('#a2aac2', vaderX + 21, vaderY + 6, 11, 13);
      rect('#797f99', vaderX + 19, vaderY + 8, 15, 9);
      rect('#292c44', vaderX + 27, vaderY + 9, 6, 7);
      rect('#bd687d', vaderX + 19, vaderY + 10, 2, 5);
    }

    const companionAge = age - CAMEO_COMPANION_DELAY;
    if (companionAge < 0 || companionAge >= duration) return;
    const x = WIDTH + 8 - companionAge * 132;
    const y = 148 + Math.sin(companionAge * 2) * 4;
    // The Enterprise-style ship has a saucer, secondary hull, and twin nacelles.
    rect('#8c9bb4', x + 4, y + 2, 24, 8);
    rect('#c8d3df', x + 8, y, 16, 11);
    rect('#b7c7d8', x, y + 4, 31, 4);
    rect('#71849d', x + 17, y + 8, 5, 10);
    rect('#a1b5cc', x + 15, y + 16, 23, 6);
    rect('#6c839f', x + 29, y + 11, 5, 8);
    rect('#6c839f', x + 33, y + 18, 5, 8);
    rect('#bccbdc', x + 27, y + 10, 23, 4);
    rect('#a5bbd2', x + 31, y + 24, 23, 4);
    rect('#dc7d76', x + 26, y + 11, 3, 2);
    rect('#dc7d76', x + 30, y + 25, 3, 2);
    rect('#80c5e8', x + 43, y + 12, 6, 1);
    rect('#80c5e8', x + 47, y + 26, 6, 1);
  }

  function policeChase(age) {
    if (age < 0 || age >= 3) return;
    const lead = WIDTH + 5 - age * 180;
    for (let i = 0; i < 2; i++) {
      const x = lead + i * 28;
      const y = 85 + i * 15 + Math.sin(age * 8 + i) * 5;
      if (x >= WIDTH || x + 19 <= 0) continue;
      rect('#444e69', x + 2, y, 16, 3);
      rect('#444e69', x + 2, y + 10, 16, 3);
      rect('#697794', x + 3, y + 3, 3, 7);
      rect('#697794', x + 14, y + 3, 3, 7);
      rect('#9daac0', x + 6, y + 4, 8, 5);
      rect('#263247', x + 8, y + 5, 4, 3);
    }
    const lights = Math.floor(age * 8) % 2 === 0;
    for (let i = 0; i < 2; i++) {
      const x = lead + 62 + i * 27 - age * 7;
      const y = 94 + i * 14 + Math.sin(age * 7 + i) * 4;
      if (x >= WIDTH || x + 25 <= 0) continue;
      rect('#7994b7', x + 11, y, 12, 3);
      rect('#adbed5', x + 7, y + 3, 13, 3);
      rect('#e2e9f4', x, y + 6, 23, 4);
      rect('#a5bdd5', x + 7, y + 10, 13, 3);
      rect('#7994b7', x + 11, y + 13, 12, 3);
      rect('#426188', x + 8, y + 6, 5, 3);
      rect(lights ? '#ff6179' : '#91475e', x + 20, y + 1, 4, 2);
      rect(lights ? '#4472aa' : '#69caff', x + 20, y + 13, 4, 2);
    }
  }

  function spaceBus(age) {
    if (age < 0 || age >= 5) return;
    const x = WIDTH + 4 - age * 92;
    const y = 143 + Math.sin(age * 2) * 3;
    rect('#776152', x + 3, y + 3, 62, 18);
    rect('#e8ae65', x + 9, y, 50, 4);
    rect('#bf854e', x, y + 7, 67, 12);
    rect('#eac17f', x + 2, y + 17, 63, 3);
    rect('#43516f', x + 5, y + 6, 9, 9);
    for (let passenger = 0; passenger < 4; passenger++) {
      const windowX = x + 18 + passenger * 11;
      const color = passenger % 2 ? '#ba9ad9' : '#a6d18b';
      rect('#354769', windowX, y + 6, 9, 9);
      rect(color, windowX + 2, y + 8, 5, 6);
      rect(color, windowX + 3, y + 7, 3, 1);
      rect('#263047', windowX + 3, y + 10, 1, 1);
      rect('#263047', windowX + 5, y + 10, 1, 1);
    }
    rect('#fff4b4', x, y + 13, 2, 3);
    rect('#6da1c8', x + 65, y + 12, 5, 4);
    rect('#a1d3e1', x + 68, y + 13, 2 + Math.floor(age * 14) % 3, 2);
  }

  function fleetFlyby(time) {
    const age = (time - FLEET_FIRST_PASS) % FLEET_INTERVAL;
    if (age < 0 || age >= 6) return;

    const cruiserX = -112 + age * 82;
    const cruiserY = 47 + Math.sin(age) * 3;
    if (cruiserX < WIDTH && cruiserX + 106 > 0) {
      rect('#475461', cruiserX + 9, cruiserY + 6, 83, 18);
      rect('#6b7c7e', cruiserX + 21, cruiserY + 2, 57, 8);
      rect('#87969a', cruiserX + 27, cruiserY, 44, 3);
      rect('#65767c', cruiserX + 18, cruiserY + 10, 79, 4);
      rect('#394851', cruiserX + 8, cruiserY + 20, 75, 7);
      rect('#5b737e', cruiserX + 83, cruiserY + 10, 16, 13);
      rect('#465b68', cruiserX + 97, cruiserY + 13, 9, 6);
      rect('#465c79', cruiserX + 2, cruiserY + 8, 10, 6);
      rect('#465c79', cruiserX + 2, cruiserY + 19, 10, 6);
      rect('#9bccf3', cruiserX, cruiserY + 10, 5, 2);
      rect('#9bccf3', cruiserX, cruiserY + 21, 5, 2);
      for (let bay = 0; bay < 4; bay++) {
        rect('#263944', cruiserX + 28 + bay * 13, cruiserY + 16, 7, 3);
        rect('#d5ba81', cruiserX + 30 + bay * 13, cruiserY + 16, 2, 1);
      }
    }

    for (let i = 0; i < 3; i++) {
      const x = WIDTH + 22 + i * 35 - age * 103;
      const y = 116 + i * 18 + Math.sin(age * 2.5 + i) * 4;
      if (x >= WIDTH || x + 49 <= 0) continue;
      rect('#554875', x + 11, y + 1, 24, 3);
      rect('#8171a1', x + 7, y + 4, 35, 4);
      rect('#67578c', x + 1, y + 7, 47, 4);
      rect('#584477', x + 6, y + 11, 37, 4);
      rect('#44395e', x + 15, y + 15, 19, 2);
      rect('#baa6e3', x + 13, y + 7, 17, 1);
      rect('#80d5cb', x + 40, y + 8, 9, 2);
    }
  }

  function wingedMech(age) {
    if (age < 0 || age >= 3.4) return;
    const x = WIDTH + 7 - age * 135;
    const y = 67 + Math.sin(age * 3) * 6;
    rect('#354a8c', x + 10, y + 1, 8, 9);
    rect('#354a8c', x + 34, y + 1, 8, 9);
    rect('#547ac7', x + 4, y + 7, 12, 7);
    rect('#547ac7', x + 37, y + 7, 12, 7);
    rect('#7094dc', x + 4, y + 13, 18, 5);
    rect('#7094dc', x + 33, y + 13, 16, 5);
    rect('#c3a665', x + 10, y + 12, 10, 2);
    rect('#c3a665', x + 34, y + 12, 10, 2);
    rect('#a3adc7', x + 20, y + 5, 13, 10);
    rect('#e2e7f1', x + 21, y + 7, 10, 8);
    rect('#e5c575', x + 19, y + 5, 3, 3);
    rect('#e5c575', x + 30, y + 5, 3, 3);
    rect('#435576', x + 23, y + 10, 5, 2);
    rect('#e2e7f1', x + 16, y + 16, 22, 8);
    rect('#5775aa', x + 21, y + 16, 11, 12);
    rect('#b56a73', x + 24, y + 22, 7, 3);
    rect('#d0dbe9', x + 20, y + 27, 6, 12);
    rect('#a6b6d3', x + 28, y + 27, 6, 11);
    const exhaust = 3 + Math.floor(age * 22) % 4;
    rect('#83c7f2', x + 21, y + 39, 3, exhaust);
    rect('#83c7f2', x + 30, y + 38, 3, exhaust);
  }

  function floatingTrooper(age) {
    if (age < 0 || age >= 6) return;
    const x = -24 + age * 68;
    const y = 112 + Math.sin(age * 2) * 5;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(Math.sin(age * 1.6) * .22);
    rect('#36475a', 1, 7, 6, 13);
    rect('#56674d', 7, 0, 10, 8);
    rect('#83976a', 8, 1, 8, 3);
    rect('#d6aa57', 12, 3, 7, 3);
    rect('#f0cd7a', 15, 3, 4, 1);
    rect('#5c7053', 6, 8, 13, 11);
    rect('#748762', 8, 9, 8, 5);
    rect('#4b5d47', 3, 9, 4, 8);
    rect('#8b9d73', 17, 10, 4, 6);
    rect('#526350', 7, 19, 4, 8);
    rect('#798d69', 13, 19, 5, 7);
    ctx.restore();
  }

  function n7Frigate(age) {
    if (age < 0 || age >= 4.4) return;
    const x = Math.round(WIDTH + 8 - age * 106);
    const y = Math.round(31 + Math.sin(age * 2) * 4);
    if (x >= WIDTH || x + 92 <= 0) return;
    rect('#465774', x + 30, y, 42, 5);
    rect('#718397', x + 24, y + 3, 55, 5);
    rect('#36445f', x + 9, y + 8, 78, 11);
    rect('#adbaca', x + 16, y + 7, 64, 4);
    rect('#77899f', x + 5, y + 11, 61, 3);
    rect('#65778e', x + 23, y + 17, 55, 5);
    rect('#4a5e7b', x + 34, y + 21, 43, 4);
    rect('#e37e81', x + 48, y + 17, 3, 5);
    rect('#d9e0e8', x + 51, y + 17, 2, 5);
    rect('#334258', x + 46, y + 8, 18, 9);
    rect('#7abddd', x + 83, y + 9, 6, 3);
    rect('#7abddd', x + 83, y + 15, 6, 3);
    rect('#c4edfd', x + 88, y + 10, 4, 1);
    rect('#c4edfd', x + 88, y + 16, 4, 1);
    ctx.save();
    ctx.font = 'bold 8px system-ui, sans-serif';
    ctx.fillStyle = '#f2f6fb';
    ctx.fillText('N7', x + 48, y + 15);
    ctx.restore();
  }

  function retroAirship(age) {
    if (age < 0 || age >= 5.2) return;
    const x = -72 + age * 86;
    const y = 170 + Math.sin(age * 2.5) * 5;
    if (x >= WIDTH || x + 66 <= 0) return;
    rect('#915563', x + 4, y + 5, 11, 21);
    rect('#c28479', x + 2, y + 9, 13, 13);
    rect('#977445', x + 11, y + 8, 45, 18);
    rect('#ce9f56', x + 19, y + 3, 30, 22);
    rect('#f1cc7b', x + 24, y, 20, 9);
    rect('#e5b967', x + 15, y + 8, 42, 11);
    rect('#f2d394', x + 52, y + 10, 10, 9);
    rect('#587d94', x + 49, y + 10, 10, 5);
    rect('#a8d7dd', x + 53, y + 10, 4, 2);
    rect('#a35a59', x + 19, y + 22, 32, 5);
    rect('#c87968', x + 26, y + 27, 16, 3);
    for (let window = 0; window < 3; window++) {
      rect('#6a655d', x + 23 + window * 8, y + 11, 4, 5);
      rect('#bfc8ba', x + 24 + window * 8, y + 12, 2, 2);
    }
    rect('#756677', x + 31, y + 20, 12, 5);
    rect('#ac9d9b', x + 38, y + 19, 5, 7);
    rect('#b6a9bf', x + 44, y + 20, 4, 4);
    const blade = 3 + Math.round(Math.abs(Math.sin(age * 36)) * 4);
    rect('#d3c5d2', x + 48, y + 22 - blade, 2, blade * 2);
    rect('#e8d8de', x + 48, y + 22, 2, 1);
  }

  function treatBag(centerX, centerY, flavor) {
    const x = centerX - TREAT_WIDTH / 2;
    const y = centerY - TREAT_HEIGHT / 2;
    rect('#29243a', x, y + 1, TREAT_WIDTH, TREAT_HEIGHT - 2);
    rect('#fff7ec', x + 1, y, TREAT_WIDTH - 2, 7);
    rect(TREAT_COLORS[flavor], x + 1, y + 7, TREAT_WIDTH - 2, TREAT_HEIGHT - 7);
    rect('#827580', x + 4, y + 1, 2, 1);
    rect('#514653', x + 3, y + 4, 4, 1);
    rect('#6a443c', x + 3, y + 9, 4, 3);
    rect('#c59374', x + 4, y + 9, 1, 3);
    rect('#c59374', x + 6, y + 9, 1, 3);
  }

  function fuelTank(centerX, centerY) {
    const x = centerX - FUEL_TANK_WIDTH / 2;
    const y = centerY - FUEL_TANK_HEIGHT / 2;
    rect('#e6bcad', x + 2, y, 5, 3);
    rect('#35263c', x + 3, y + 1, 3, 1);
    rect('#8f344c', x, y + 3, FUEL_TANK_WIDTH, FUEL_TANK_HEIGHT - 3);
    rect('#ee515e', x + 1, y + 3, FUEL_TANK_WIDTH - 2, FUEL_TANK_HEIGHT - 4);
    rect('#ffe3a3', x + 5, y + 4, 2, 2);
    rect('#ffe3a3', x + 3, y + 6, 4, 1);
    rect('#ffe3a3', x + 3, y + 7, 2, 2);
  }

  function treatMessage(time, notice) {
    const progress = (time - notice.time) / TREAT_EFFECT_DURATION;
    if (progress >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(BIRD_X + 12 - progress * 18, Math.max(20, notice.y - 14 - progress * 21));
    ctx.rotate(-Math.PI / 10);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffe6a5';
    ctx.fillText('Treat Treat!', 0, 0);
    ctx.restore();
  }

  let dogSprite;
  let heartDogSprite;
  function createDogSprite(heartEye) {
    const sprite = canvas.ownerDocument.createElement('canvas');
    sprite.width = DOG_SPRITE_WIDTH;
    sprite.height = DOG_SPRITE_HEIGHT;
    const spriteContext = sprite.getContext('2d');
    const x = 0;
    const y = DOG_SPRITE_TOP;
    const rect = (color, x, y, width, height) => {
      spriteContext.fillStyle = color;
      spriteContext.fillRect(x, y, width, height);
    };
    rect('#d8d6e8', x, y - 4, 3, 4);
    rect('#fffdf8', x + 1, y - 4, 2, 2);
    rect('#d8d6e8', x + 2, y - 2, 9, 7);
    rect('#fffdf8', x + 3, y - 2, 7, 5);
    rect('#ece6ed', x + 3, y + 4, 3, 2);
    rect('#ece6ed', x + 9, y + 4, 3, 2);
    rect('#fffdf8', x + 8, y - 5, 6, 8);
    rect('#fffdf8', x + 9, y - 6, 4, 2);
    rect('#d8d6e8', x + 7, y - 4, 2, 6);
    rect('#d8d6e8', x + 13, y - 4, 2, 5);
    rect('#fffdf8', x + 12, y, 4, 3);
    if (heartEye) {
      rect('#d93573', x + 9, y - 4, 2, 1);
      rect('#d93573', x + 12, y - 4, 2, 1);
      rect('#d93573', x + 9, y - 3, 5, 1);
      rect('#d93573', x + 10, y - 2, 3, 1);
      rect('#d93573', x + 11, y - 1, 1, 1);
    } else {
      rect('#343047', x + 11, y - 2, 1, 1);
    }
    rect('#343047', x + 14, y + 1, 2, 1);
    rect('#2f3655', x, y - 5, 8, 8);
    rect('#8495bc', x + 1, y - 4, 6, 5);
    rect('#d1e2ff', x + 2, y - 4, 4, 1);
    rect('#596587', x + 5, y - 1, 2, 4);
    rect('#eaefff', x, y - 3, 2, 4);
    for (const [row, pixels] of DOG_HELMET.entries()) {
      for (const [col, pixel] of [...pixels].entries()) {
        if (GLASS_COLORS[pixel]) rect(GLASS_COLORS[pixel], x + 6 + col, y - 8 + row, 1, 1);
      }
    }
    return sprite;
  }

  function drawDog(y, time, heartEye, hasFuel) {
    const x = DOG_SPRITE_X;
    if (hasFuel) {
      const flameLength = 7 + Math.round((1 + Math.sin(time * 42)) * 3);
      for (const [band, color] of RAINBOW.entries()) {
        const length = flameLength - Math.abs(band - 2);
        rect(color, x + 1 - length, y - 4 + band, length, 1);
      }
    }
    if (heartEye) heartDogSprite ??= createDogSprite(true);
    else dogSprite ??= createDogSprite(false);
    ctx.drawImage(heartEye ? heartDogSprite : dogSprite, x, Math.round(y) - DOG_SPRITE_TOP);
  }

  return function render(flight, distance, time, idle, y = flight.y, treatNotice, starDistance = distance,
    mothershipStartsLeft = false, cameoAge = Infinity, warpAge = Infinity) {
    const milkyWay = flight.inMilkyWay;
    const mapTime = Number.isFinite(warpAge) ? warpAge : time;
    if (milkyWay) milkyWaySpace(distance, time, starDistance, mapTime);
    else space(distance, flight.score, mapTime, starDistance);
    const treatEffect = !idle && treatNotice && time - treatNotice.time < TREAT_EFFECT_DURATION;
    if (!idle && !milkyWay) {
      retroAirship((mapTime - 8.8) % 31);
      n7Frigate((mapTime - 13) % 34);
      wingedMech((mapTime - 16) % CHARACTER_FLYBY_INTERVAL);
      floatingTrooper((mapTime - 25) % CHARACTER_FLYBY_INTERVAL);
      fleetFlyby(mapTime);
      policeChase((mapTime - POLICE_FIRST_PASS) % TRAFFIC_INTERVAL);
      spaceBus((mapTime - BUS_FIRST_PASS) % TRAFFIC_INTERVAL);
      shipCameo(cameoAge);
      mothership(mapTime, mothershipStartsLeft);
    }
    if (!idle) {
      warpTunnel(warpAge, y, milkyWay ? 'MILKY WAY' : 'SPACE HIGHWAY');
      if (treatEffect) treatMessage(time, treatNotice);
      const scrollOffset = flight.distance - distance;
      const drawPillar = milkyWay ? lunarPillar : stationSection;
      for (const tank of flight.warpFuelTanks) fuelTank(tank.x + scrollOffset, tank.y);
      for (const pipe of flight.pipes) {
        const x = pipe.x + scrollOffset;
        if (x + PIPE_WIDTH + 2 <= 0 || x - 2 >= WIDTH) continue;
        const top = Math.round(pipe.center - pipe.gap / 2);
        const bottom = Math.round(pipe.center + pipe.gap / 2);
        drawPillar(x, 0, top, top - 8, pipe.index);
        drawPillar(x, bottom, FLOOR - bottom, bottom, pipe.index);
        if (pipe.treat !== null) treatBag(x + PIPE_WIDTH / 2, treatY(pipe), pipe.treat);
        if (pipe.fuelTankY !== null) fuelTank(x + PIPE_WIDTH / 2, pipe.fuelTankY);
      }
    }
    drawDog(idle ? y + Math.sin(time * 5) * 4 : y, time, treatEffect, flight.fuel > 0);
    drawGround(distance, milkyWay);
  };
}
