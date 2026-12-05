import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer } from '../art.mjs';
import {
  Flight, BIRD_X, WIDTH, FLOOR, PIPE_WIDTH, FUEL_CAPACITY, WARP_TREAT_COST, TREAT_POINTS, difficulty, treatY,
} from '../flight.mjs';

const dt = 1 / 120;

test('gravity accelerates the fall and flaps reverse it', () => {
  const flight = new Flight();
  const start = flight.y;
  flight.step(dt);
  assert.ok(flight.y > start);
  flight.flap();
  flight.step(dt);
  assert.ok(flight.y < start);
});

test('the ceiling stops the climb and the ground ends the flight', () => {
  const flight = new Flight();
  flight.y = 6;
  flight.flap();
  assert.equal(flight.step(dt), null);
  assert.equal(flight.y, 6);
  assert.equal(flight.step(dt), null);
  assert.ok(flight.y > 6);
  flight.reset();
  flight.y = FLOOR - 6;
  assert.equal(flight.step(dt), 'collision');
});

test('each flap uses fuel and Lily cannot thrust with an empty tank', () => {
  const flight = new Flight();
  for (let fuel = FUEL_CAPACITY; fuel > 0; fuel -= 2) {
    assert.equal(flight.fuel, fuel);
    assert.equal(flight.flap(), true);
  }
  flight.velocity = 25;
  assert.equal(flight.fuel, 0);
  assert.equal(flight.flap(), false);
  assert.equal(flight.velocity, 25);
  flight.fuel = 1;
  assert.equal(flight.flap(), true);
  assert.equal(flight.fuel, 0);
  flight.reset();
  assert.equal(flight.fuel, FUEL_CAPACITY);
});

test('random tanks refill fuel once up to capacity without adding points', () => {
  const flight = new Flight(() => 0);
  const noTank = new Flight(() => .2);
  assert.equal(flight.pipes[0].fuelTankY, null);
  assert.equal(noTank.makePipe(273, undefined, 1).fuelTankY, null);
  const position = BIRD_X - PIPE_WIDTH / 2;
  const pipe = flight.makePipe(position, undefined, 1);
  assert.equal(pipe.treat, null);
  assert.ok(Number.isFinite(pipe.fuelTankY));
  flight.pipes = [pipe];
  flight.y = pipe.fuelTankY;
  flight.fuel = 0;
  assert.equal(flight.step(dt), null);
  assert.equal(flight.fuel, 40);
  assert.equal(pipe.fuelTankY, null);
  flight.step(dt);
  assert.equal(flight.fuel, 40);
  const second = flight.makePipe(position, undefined, 2);
  flight.pipes = [second];
  flight.y = second.fuelTankY;
  flight.fuel = 90;
  assert.equal(flight.step(dt), null);
  assert.equal(flight.fuel, FUEL_CAPACITY);
  assert.equal(flight.score, 0);
  assert.equal(flight.bonusPoints, 0);
});

test('pipe shafts and lips collide above and below the gap', () => {
  for (const position of [{ x: BIRD_X, y: 30 }, { x: BIRD_X, y: 192 },
    { x: BIRD_X + 9, y: 64 }, { x: BIRD_X + 9, y: 160 }]) {
    const flight = new Flight(() => .5);
    flight.pipes[0].x = position.x;
    flight.y = position.y;
    assert.equal(flight.step(dt), 'collision');
  }
});

test('a safe pass awards exactly one point after the whole bird clears the pipe', () => {
  const flight = new Flight(() => .5);
  const pipe = flight.pipes[0];
  flight.y = pipe.center;
  pipe.x = BIRD_X - 8 - PIPE_WIDTH - 2 + 1;
  assert.equal(flight.step(dt), null);
  assert.equal(flight.step(dt), 'score');
  assert.equal(flight.step(dt), null);
  assert.equal(flight.score, 1);
  flight.reset();
  assert.equal(flight.score, 0);
  assert.equal(flight.pipes.length, 1);
});

test('a treat adds bonus points once, independently of clearing a gap', () => {
  const flight = new Flight(() => .5);
  const pipe = flight.pipes[0];
  pipe.x = BIRD_X - PIPE_WIDTH / 2;
  flight.y = pipe.center;
  assert.equal(flight.step(dt), null);
  assert.equal(pipe.treat, 0);
  flight.y = treatY(pipe);
  assert.equal(flight.step(dt), 'bonus');
  assert.equal(flight.score, 0);
  assert.equal(flight.bonusPoints, TREAT_POINTS);
  assert.equal(pipe.treat, null);
  const distance = flight.distance;
  assert.equal(flight.step(dt), null);
  assert.ok(Math.abs(flight.distance - distance - difficulty(0).speed * dt) < 1e-9);
  pipe.x = BIRD_X - 8 - PIPE_WIDTH - 2;
  assert.equal(flight.step(dt), 'score');
  assert.equal(flight.score, 1);
  assert.equal(flight.bonusPoints, TREAT_POINTS);
  flight.reset();
  assert.equal(flight.score, 0);
  assert.equal(flight.bonusPoints, 0);
  assert.equal(flight.pipes[0].treat, 0);
});

test('treats are reachable at the edges and every fifth bag is centered', () => {
  for (const [index, offset] of [[0, -36], [3, 36], [6, -36], [9, 36], [12, 0], [15, -36]]) {
    const flight = new Flight(() => .5);
    const pipe = flight.makePipe(BIRD_X - PIPE_WIDTH / 2, FLOOR / 2, index);
    const y = treatY(pipe);
    assert.equal(y, Math.round(pipe.center) + offset);
    flight.pipes = [pipe];
    flight.y = y;
    assert.equal(flight.step(dt), 'bonus');
  }
});

test('enough treats unlock a manual warp that spends treats and clears obstacles briefly', () => {
  const flight = new Flight(() => .5);
  flight.bonusPoints = WARP_TREAT_COST - 1;
  assert.equal(flight.warp(), false);
  assert.equal(flight.bonusPoints, WARP_TREAT_COST - 1);
  const pipe = flight.pipes[0];
  pipe.x = BIRD_X - PIPE_WIDTH / 2;
  flight.y = treatY(pipe);
  assert.equal(flight.step(dt), 'bonus');
  assert.equal(flight.bonusPoints, WARP_TREAT_COST);
  assert.equal(flight.canWarp, true);
  assert.equal(flight.inMilkyWay, false);
  assert.ok(flight.pipes.length > 0);
  assert.equal(flight.warp(), true);
  assert.equal(flight.bonusPoints, 0);
  assert.equal(flight.inMilkyWay, true);
  assert.equal(flight.pipes.length, 0);
  for (let i = 0; i < 359; i++) {
    flight.y = 110;
    flight.velocity = 0;
    assert.equal(flight.step(dt), null);
    assert.equal(flight.pipes.length, 0);
  }
  for (let i = 0; i < 2 && flight.pipes.length === 0; i++) flight.step(dt);
  assert.equal(flight.pipes.length, 1);
  assert.ok(flight.pipes[0].x >= WIDTH);
  assert.equal(flight.score, 0);
  flight.reset();
  assert.equal(flight.inMilkyWay, false);
  assert.equal(flight.canWarp, false);
  assert.equal(flight.warpClearTime, 0);
  assert.equal(flight.pipes.length, 1);
});

test('each warp spends treats and cycles the maps, even during a clear stretch', () => {
  const flight = new Flight();
  flight.bonusPoints = WARP_TREAT_COST * 2 + 1;
  assert.equal(flight.warp(), true);
  assert.equal(flight.bonusPoints, WARP_TREAT_COST + 1);
  assert.equal(flight.inMilkyWay, true);
  assert.equal(flight.canWarp, true);
  const nextPipe = flight.warpNextPipeIndex;
  assert.equal(flight.warp(), true);
  assert.equal(flight.bonusPoints, 1);
  assert.equal(flight.inMilkyWay, false);
  assert.equal(flight.warpNextPipeIndex, nextPipe);
  assert.equal(flight.pipes.length, 0);
  assert.equal(flight.canWarp, false);
  assert.equal(flight.warp(), false);
});

test('each warp shortens the obstacle break and replay restores the full break', () => {
  const flight = new Flight();
  flight.bonusPoints = WARP_TREAT_COST * 3;
  assert.equal(flight.warp(), true);
  assert.equal(flight.warpClearTime, 3);
  assert.equal(flight.warp(), true);
  assert.ok(Math.abs(flight.warpClearTime - 2.4) < 1e-9);
  assert.equal(flight.warp(), true);
  assert.ok(Math.abs(flight.warpClearTime - 1.92) < 1e-9);
  flight.reset();
  flight.bonusPoints = WARP_TREAT_COST;
  assert.equal(flight.warp(), true);
  assert.equal(flight.warpClearTime, 3);
});

test('every warp places four fuel tanks ahead and leaves them reachable when obstacles return', () => {
  const flight = new Flight(() => .9);
  flight.bonusPoints = WARP_TREAT_COST * 2;
  flight.fuel = 0;
  assert.equal(flight.warp(), true);
  assert.equal(flight.warpFuelTanks.length, 4);
  assert.equal(flight.warpFuelTanks[0].x, BIRD_X + 44);
  assert.ok(flight.warpFuelTanks.every(tank => tank.x > BIRD_X));
  const tank = flight.warpFuelTanks[0];
  tank.x = BIRD_X;
  flight.y = tank.y;
  assert.equal(flight.step(dt), null);
  assert.equal(flight.fuel, 40);
  assert.equal(flight.warpFuelTanks.length, 3);
  assert.equal(flight.score, 0);
  flight.warpClearTime = dt / 2;
  flight.step(dt);
  assert.equal(flight.warpFuelTanks.length, 3);
  assert.equal(flight.pipes.length, 1);
  assert.equal(flight.warp(), true);
  assert.equal(flight.inMilkyWay, false);
  assert.equal(flight.warpFuelTanks.length, 4);
});

test('highway mile markers continue through both map changes', () => {
  const signs = [];
  const context = { fillRect() {}, drawImage() {}, save() {}, restore() {}, fillText(text) { signs.push(text); } };
  const canvas = { getContext: () => context, ownerDocument: { createElement: () => ({ getContext: () => context }) } };
  const render = createRenderer(canvas);
  const flight = new Flight();
  flight.bonusPoints = WARP_TREAT_COST * 2;

  function readSigns(distance) {
    signs.length = 0;
    flight.distance = distance;
    render(flight, flight.distance, 0, false);
    return signs.filter(text => /[A-Z]/.test(text));
  }

  assert.deepEqual(readSigns(530), ['LILY ORBIT', 'MILE 1']);
  assert.equal(flight.warp(), true);
  assert.equal(flight.distance, 530);
  assert.deepEqual(readSigns(flight.distance), ['MILKY WAY HIGHWAY', 'MILE 1']);
  assert.deepEqual(readSigns(1500), ['MILKY WAY HIGHWAY', 'MILE 2']);
  assert.equal(flight.warp(), true);
  assert.equal(flight.distance, 1500);
  assert.deepEqual(readSigns(flight.distance), ['SPACE HIGHWAY', 'MILE 2']);
  assert.deepEqual(readSigns(2010), ['LILY ORBIT', 'MILE 3']);
});

test('pipes scroll and generate varied, reachable openings as difficulty rises', () => {
  let random = 0;
  const flight = new Flight(() => random);
  flight.score = 25;
  flight.pipes[0].x = 242;
  const previous = flight.pipes[0];
  flight.step(dt);
  const next = flight.pipes[1];
  assert.ok(previous.x < 242);
  assert.ok(Math.abs(next.x - previous.x - 116) < 1e-9);
  assert.equal(next.gap, difficulty(25).gap);
  assert.equal(next.treat, null);
  random = 1;
  const other = flight.makePipe(next.x, previous.center);
  assert.ok(next.center < other.center);
  for (const pipe of [next, other]) {
    assert.ok(pipe.center - pipe.gap / 2 >= 20);
    assert.ok(pipe.center + pipe.gap / 2 <= FLOOR - 20);
    assert.ok(Math.abs(pipe.center - previous.center) <= 46);
  }
  assert.ok(difficulty(25).speed > difficulty(0).speed);
  assert.ok(difficulty(25).gap < difficulty(0).gap);
});
