import assert from 'node:assert/strict';
import { FRUIT_TIERS } from '../js/fruits.js';
import { WORLD, FruitWorld } from '../js/physics.js';

let checks = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  checks += 1;
};

// 1. Tier chain monotonic radius and points
for (let i = 1; i < FRUIT_TIERS.length; i++) {
  ok(FRUIT_TIERS[i].radius > FRUIT_TIERS[i - 1].radius, `Tier ${i} radius larger than ${i - 1}`);
  ok(FRUIT_TIERS[i].points > FRUIT_TIERS[i - 1].points, `Tier ${i} points larger than ${i - 1}`);
}

// 2. Dropping clamps to walls and settles on floor
const world = new FruitWorld();
world.currentTier = 0;
const dropped = world.dropFruit(0);
ok(dropped !== null, 'Fruit dropped');
ok(dropped.x >= WORLD.wallPad + dropped.radius, 'Fruit clamped inside left wall');
for (let i = 0; i < 120; i++) world.step(1 / 60);
ok(dropped.y <= WORLD.floorY - dropped.radius + 0.5, 'Fruit rests on floor');

// 3. Same-tier fruits merge into next tier and award score
const mergeWorld = new FruitWorld();
mergeWorld.fruits = [
  { id: 1, tier: 0, x: 200, y: 500, vx: 0, vy: 0, angle: 0, omega: 0, radius: 16, mass: 256, age: 1, popScale: 1, blinkTimer: 2, surprisedTimer: 0, hitSomething: true },
  { id: 2, tier: 0, x: 210, y: 500, vx: 0, vy: 0, angle: 0, omega: 0, radius: 16, mass: 256, age: 1, popScale: 1, blinkTimer: 2, surprisedTimer: 0, hitSomething: true }
];
const ev = mergeWorld.step(1 / 60);
ok(ev.merged.length === 1, 'One merge occurred');
ok(mergeWorld.fruits.length === 1 && mergeWorld.fruits[0].tier === 1, 'Two cherries merged into Strawberry');
ok(mergeWorld.score >= FRUIT_TIERS[1].points, 'Merge awarded Strawberry points');

// 4. Watermelon + Watermelon triggers burst and bonus points
const burstWorld = new FruitWorld();
const rW = FRUIT_TIERS[10].radius;
burstWorld.fruits = [
  { id: 1, tier: 10, x: 180, y: 440, vx: 0, vy: 0, angle: 0, omega: 0, radius: rW, mass: rW * rW, age: 2, popScale: 1, blinkTimer: 2, surprisedTimer: 0, hitSomething: true },
  { id: 2, tier: 10, x: 190, y: 440, vx: 0, vy: 0, angle: 0, omega: 0, radius: rW, mass: rW * rW, age: 2, popScale: 1, blinkTimer: 2, surprisedTimer: 0, hitSomething: true }
];
const bev = burstWorld.step(1 / 60);
ok(bev.watermelonBurst === true, 'Watermelon burst triggered');
ok(burstWorld.fruits.length === 0, 'Both watermelons cleared on burst');
ok(burstWorld.score >= 100, 'Burst awarded bonus points');

console.log(`Fruit Merge Drop physics tests passed (${checks} checks).`);
