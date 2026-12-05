export const WIDTH = 360;
export const HEIGHT = 246;
export const FLOOR = 227;
export const BIRD_X = 83;
export const PIPE_WIDTH = 34;
export const POINTS_PER_PHASE = 25;
export const PIPE_SPACING = 116;
export const TREAT_WIDTH = 10;
export const TREAT_HEIGHT = 14;
export const TREAT_POINTS = 1;
export const WARP_TREAT_COST = 5;
export const FUEL_CAPACITY = 100;
export const FUEL_TANK_WIDTH = 10;
export const FUEL_TANK_HEIGHT = 12;
const WARP_CLEAR_TIME = 3;
const WARP_CLEAR_FALLOFF = .8;
const FUEL_PER_FLAP = 2;
const FUEL_REFILL = 40;
const HALF_BIRD_WIDTH = 8;
const HALF_BIRD_HEIGHT = 6;
const GRAVITY = 450;
const FLAP_SPEED = -148;
const BASE_SPEED = 78;

export function difficulty(score) {
  return { speed: Math.min(155, BASE_SPEED + score * 3), gap: Math.max(59, 92 - score * 1.2) };
}

export function treatY(pipe) {
  const placement = (pipe.index / 3) % 5;
  if (placement === 4) return Math.round(pipe.center);
  const side = placement % 2 === 0 ? -1 : 1;
  const edge = Math.round(pipe.center + side * pipe.gap / 2);
  return edge - side * (TREAT_HEIGHT / 2 + 3);
}

export class Flight {
  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.y = 108;
    this.velocity = 0;
    this.distance = 0;
    this.starDistance = 0;
    this.score = 0;
    this.bonusPoints = 0;
    this.fuel = FUEL_CAPACITY;
    this.inMilkyWay = false;
    this.warpClearTime = 0;
    this.nextWarpClearTime = WARP_CLEAR_TIME;
    this.warpNextPipeIndex = 0;
    this.warpFuelTanks = [];
    this.pipes = [this.makePipe(273)];
  }

  makePipe(x, previousCenter = FLOOR / 2, index = 0) {
    const { gap } = difficulty(this.score);
    const low = Math.max(gap / 2 + 20, previousCenter - 46);
    const high = Math.min(FLOOR - gap / 2 - 20, previousCenter + 46);
    const center = low + this.random() * (high - low);
    const treat = index % 3 === 0 ? (index / 3) % 3 : null;
    const fuelTankY = treat === null && this.random() < .14
      ? Math.round(center + (this.random() - .5) * 24)
      : null;
    return {
      x, center, gap, passed: false, index, treat, fuelTankY,
    };
  }

  flap() {
    if (this.fuel === 0) return false;
    this.fuel = Math.max(0, this.fuel - FUEL_PER_FLAP);
    this.velocity = FLAP_SPEED;
    return true;
  }

  get canWarp() {
    return this.bonusPoints >= WARP_TREAT_COST;
  }

  warp() {
    if (!this.canWarp) return false;
    this.bonusPoints -= WARP_TREAT_COST;
    this.inMilkyWay = !this.inMilkyWay;
    this.warpClearTime = this.nextWarpClearTime;
    this.nextWarpClearTime *= WARP_CLEAR_FALLOFF;
    const last = this.pipes.at(-1);
    if (last) this.warpNextPipeIndex = last.index + 1;
    this.pipes.length = 0;
    const distanceAhead = Math.min(44, 26 + difficulty(this.score).speed * this.warpClearTime * .25);
    const centerY = Math.max(20, Math.min(FLOOR - 20, this.y));
    this.warpFuelTanks = Array.from({ length: 4 }, (_, i) => ({
      x: BIRD_X + distanceAhead + (i % 2) * 17,
      y: centerY + (i < 2 ? -9 : 9),
    }));
    return true;
  }

  step(dt) {
    const { speed } = difficulty(this.score);
    this.velocity += GRAVITY * dt;
    this.y += this.velocity * dt;
    if (this.y <= HALF_BIRD_HEIGHT) {
      this.y = HALF_BIRD_HEIGHT;
      this.velocity = Math.max(0, this.velocity);
    }
    const travel = speed * dt;
    this.distance += travel;
    this.starDistance += travel * (speed / BASE_SPEED);

    for (const pipe of this.pipes) pipe.x -= travel;

    if (this.y + HALF_BIRD_HEIGHT >= FLOOR ||
        this.pipes.some(pipe => this.hitsPipe(pipe))) return 'collision';

    if (this.warpFuelTanks.length) {
      this.warpFuelTanks = this.warpFuelTanks.filter(tank => {
        tank.x -= travel;
        return tank.x + FUEL_TANK_WIDTH / 2 > 0 &&
          !this.collectFuel(tank.x, tank.y, FUEL_TANK_WIDTH, FUEL_TANK_HEIGHT);
      });
    }
    if (this.warpClearTime > 0) {
      this.warpClearTime = Math.max(0, this.warpClearTime - dt);
      if (this.warpClearTime === 0) {
        this.pipes.push(this.makePipe(WIDTH + 4, FLOOR / 2, this.warpNextPipeIndex));
      }
      return null;
    }

    let scored = false;
    let collectedTreat = false;
    for (const pipe of this.pipes) {
      const pickupX = pipe.x + PIPE_WIDTH / 2;
      if (pipe.treat !== null &&
          this.touchesPickup(pickupX, treatY(pipe), TREAT_WIDTH, TREAT_HEIGHT)) {
        pipe.treat = null;
        this.bonusPoints += TREAT_POINTS;
        collectedTreat = true;
      }
      if (pipe.fuelTankY !== null && this.collectFuel(pickupX, pipe.fuelTankY, FUEL_TANK_WIDTH, FUEL_TANK_HEIGHT)) {
        pipe.fuelTankY = null;
      }
      if (!pipe.passed && pipe.x + PIPE_WIDTH + 2 < BIRD_X - HALF_BIRD_WIDTH) {
        pipe.passed = true;
        this.score++;
        scored = true;
      }
    }

    const last = this.pipes.at(-1);
    if (last.x <= WIDTH + 4 - PIPE_SPACING) {
      this.pipes.push(this.makePipe(last.x + PIPE_SPACING, last.center, last.index + 1));
    }
    if (this.pipes[0].x + PIPE_WIDTH + 2 < 0) this.pipes.shift();
    if (collectedTreat) return 'bonus';
    return scored ? 'score' : null;
  }

  touchesPickup(x, y, width, height) {
    return Math.abs(x - BIRD_X) <= HALF_BIRD_WIDTH + width / 2 &&
      Math.abs(y - this.y) <= HALF_BIRD_HEIGHT + height / 2;
  }

  collectFuel(x, y, width, height) {
    if (this.fuel === FUEL_CAPACITY || !this.touchesPickup(x, y, width, height)) return false;
    this.fuel = Math.min(FUEL_CAPACITY, this.fuel + FUEL_REFILL);
    return true;
  }

  hitsPipe(pipe) {
    const top = Math.round(pipe.center - pipe.gap / 2);
    const bottom = Math.round(pipe.center + pipe.gap / 2);
    const intersects = (left, y, width, height) =>
      BIRD_X + HALF_BIRD_WIDTH >= left && BIRD_X - HALF_BIRD_WIDTH <= left + width &&
      this.y + HALF_BIRD_HEIGHT >= y && this.y - HALF_BIRD_HEIGHT <= y + height;
    return intersects(pipe.x, 0, PIPE_WIDTH, top - 8) ||
      intersects(pipe.x - 2, top - 8, PIPE_WIDTH + 4, 8) ||
      intersects(pipe.x - 2, bottom, PIPE_WIDTH + 4, 8) ||
      intersects(pipe.x, bottom + 8, PIPE_WIDTH, FLOOR - bottom - 8);
  }
}
