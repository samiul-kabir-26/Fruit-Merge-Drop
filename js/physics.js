import { FRUIT_TIERS, MAX_SPAWN_TIER } from './fruits.js';

export const WORLD = {
  width: 420,
  height: 560,
  wallPad: 12,
  floorY: 548,
  spawnY: 56,
  dangerY: 110,
  gravity: 1380,
  substeps: 8,
  restitution: 0.16,
  friction: 0.24
};

export class FruitWorld {
  constructor() {
    this.reset();
  }

  reset() {
    this.nextId = 1;
    this.fruits = [];
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.score = 0;
    this.bestTier = 0;
    this.merges = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.dangerTimer = 0;
    this.dangerRatio = 0;
    this.gameOver = false;
    this.dropCooldown = 0;
    this.currentTier = this.randomSpawnTier();
    this.nextTier = this.randomSpawnTier();
    this.aimX = WORLD.width / 2;
  }

  randomSpawnTier() {
    return Math.floor(Math.random() * (MAX_SPAWN_TIER + 1));
  }

  clampAimX(x, tier = this.currentTier) {
    const r = FRUIT_TIERS[tier].radius;
    const minX = WORLD.wallPad + r + 2;
    const maxX = WORLD.width - WORLD.wallPad - r - 2;
    return Math.max(minX, Math.min(maxX, x));
  }

  setAimX(x) {
    this.aimX = this.clampAimX(x, this.currentTier);
  }

  canDrop() {
    return !this.gameOver && this.dropCooldown <= 0;
  }

  dropFruit(x = this.aimX) {
    if (!this.canDrop()) return null;
    const tier = this.currentTier;
    const spec = FRUIT_TIERS[tier];
    const spawnX = this.clampAimX(x, tier);
    const fruit = {
      id: this.nextId++,
      tier,
      x: spawnX,
      y: WORLD.spawnY,
      vx: 0,
      vy: 45,
      angle: (Math.random() - 0.5) * 0.24,
      omega: 0,
      radius: spec.radius,
      mass: spec.radius * spec.radius,
      age: 0,
      popScale: 0.9,
      blinkTimer: 1.5 + Math.random() * 3.5,
      surprisedTimer: 0.45,
      hitSomething: false
    };
    this.fruits.push(fruit);
    this.currentTier = this.nextTier;
    this.nextTier = this.randomSpawnTier();
    this.aimX = this.clampAimX(spawnX, this.currentTier);
    this.dropCooldown = 0.48;
    return fruit;
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.035);
    if (this.dropCooldown > 0) {
      this.dropCooldown = Math.max(0, this.dropCooldown - clampedDt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - clampedDt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    const events = {
      merged: [],
      watermelonBurst: false,
      newBestTier: null,
      gameOver: false
    };

    if (!this.gameOver) {
      const subDt = clampedDt / WORLD.substeps;
      for (let s = 0; s < WORLD.substeps; s++) {
        this.integrate(subDt);
        this.resolveCollisions(events);
        this.constrainWalls();
      }
      this.updateDangerState(clampedDt, events);
    }

    this.updateTimersAndVfx(clampedDt);
    return events;
  }

  integrate(dt) {
    for (const f of this.fruits) {
      f.vy += WORLD.gravity * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += f.omega * dt;
      f.vx *= 0.9985;
      f.vy *= 0.9985;
      f.omega *= 0.988;
    }
  }

  constrainWalls() {
    const left = WORLD.wallPad;
    const right = WORLD.width - WORLD.wallPad;
    const floor = WORLD.floorY;

    for (const f of this.fruits) {
      if (f.x - f.radius < left) {
        f.x = left + f.radius;
        if (f.vx < 0) f.vx = -f.vx * WORLD.restitution;
        f.omega += f.vy * 0.002;
      } else if (f.x + f.radius > right) {
        f.x = right - f.radius;
        if (f.vx > 0) f.vx = -f.vx * WORLD.restitution;
        f.omega -= f.vy * 0.002;
      }

      if (f.y + f.radius > floor) {
        f.y = floor - f.radius;
        if (f.vy > 0) f.vy = -f.vy * WORLD.restitution;
        f.vx *= 0.92;
        f.omega = f.vx / Math.max(12, f.radius);
        f.hitSomething = true;
      }
    }
  }

  resolveCollisions(events) {
    const removed = new Set();
    const spawned = [];

    for (let i = 0; i < this.fruits.length; i++) {
      const a = this.fruits[i];
      if (removed.has(a.id)) continue;

      for (let j = i + 1; j < this.fruits.length; j++) {
        const b = this.fruits[j];
        if (removed.has(b.id)) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;

        if (a.tier === b.tier && distSq <= (minDist + 0.8) * (minDist + 0.8)) {
          removed.add(a.id);
          removed.add(b.id);
          a.hitSomething = true;
          b.hitSomething = true;
          this.handleMerge(a, b, spawned, events);
          break;
        }

        if (distSq >= minDist * minDist || distSq === 0) continue;

        a.hitSomething = true;
        b.hitSomething = true;

        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;

        const invMassA = 1 / a.mass;
        const invMassB = 1 / b.mass;
        const invMassSum = invMassA + invMassB;

        // Positional correction
        const slop = 0.04;
        const corr = Math.max(0, overlap - slop) * 0.84 / invMassSum;
        a.x -= nx * corr * invMassA;
        a.y -= ny * corr * invMassA;
        b.x += nx * corr * invMassB;
        b.y += ny * corr * invMassB;

        // Normal impulse
        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal > 0) continue;

        const jImpulse = -(1 + WORLD.restitution) * velAlongNormal / invMassSum;
        const ix = jImpulse * nx;
        const iy = jImpulse * ny;
        a.vx -= ix * invMassA;
        a.vy -= iy * invMassA;
        b.vx += ix * invMassB;
        b.vy += iy * invMassB;

        // Tangential friction + spin
        const tx = -ny;
        const ty = nx;
        const vt = rvx * tx + rvy * ty;
        const jt = -vt * WORLD.friction / invMassSum;
        a.vx -= jt * tx * invMassA;
        a.vy -= jt * ty * invMassA;
        b.vx += jt * tx * invMassB;
        b.vy += jt * ty * invMassB;
        a.omega -= (jt * invMassA) * 0.18;
        b.omega += (jt * invMassB) * 0.18;
      }
    }

    if (removed.size > 0) {
      this.fruits = this.fruits.filter(f => !removed.has(f.id));
      for (const nf of spawned) {
        this.fruits.push(nf);
      }
    }
  }

  handleMerge(a, b, spawned, events) {
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;

    this.combo = this.comboTimer > 0 ? this.combo + 1 : 1;
    this.comboTimer = 1.25;
    this.merges += 1;

    const comboMult = 1 + Math.min(4, this.combo - 1) * 0.25;

    if (a.tier >= FRUIT_TIERS.length - 1) {
      // Watermelon + Watermelon celebratory burst!
      const gained = Math.round(100 * comboMult);
      this.score += gained;
      events.watermelonBurst = true;
      events.merged.push({ tier: a.tier, burst: true, points: gained, x: mx, y: my, combo: this.combo });
      this.spawnMergeVfx(mx, my, a.tier, gained, this.combo, true);
      return;
    }

    const nextTier = a.tier + 1;
    const spec = FRUIT_TIERS[nextTier];
    const gained = Math.round(spec.points * comboMult);
    this.score += gained;

    if (nextTier > this.bestTier) {
      this.bestTier = nextTier;
      events.newBestTier = nextTier;
    }

    const clampedX = Math.max(WORLD.wallPad + spec.radius, Math.min(WORLD.width - WORLD.wallPad - spec.radius, mx));
    const clampedY = Math.min(WORLD.floorY - spec.radius, my);

    const mergedFruit = {
      id: this.nextId++,
      tier: nextTier,
      x: clampedX,
      y: clampedY,
      vx: (a.vx + b.vx) * 0.35,
      vy: Math.min(-65, (a.vy + b.vy) * 0.35 - 75),
      angle: 0,
      omega: (a.omega + b.omega) * 0.4,
      radius: spec.radius,
      mass: spec.radius * spec.radius,
      age: 0.45,
      popScale: 0.42,
      blinkTimer: 2 + Math.random() * 3,
      surprisedTimer: 0.55,
      hitSomething: true
    };
    spawned.push(mergedFruit);

    // Gentle outward pop on nearby fruits
    for (const f of this.fruits) {
      if (f.id === a.id || f.id === b.id) continue;
      const dx = f.x - clampedX;
      const dy = f.y - clampedY;
      const d = Math.hypot(dx, dy);
      if (d > 1 && d < spec.radius * 2.4) {
        const push = (1 - d / (spec.radius * 2.4)) * 130;
        f.vx += (dx / d) * push;
        f.vy += (dy / d) * push - 20;
      }
    }

    events.merged.push({ tier: nextTier, burst: false, points: gained, x: clampedX, y: clampedY, combo: this.combo });
    this.spawnMergeVfx(clampedX, clampedY, nextTier, gained, this.combo, false);
  }

  spawnMergeVfx(x, y, tierIndex, points, combo, burst) {
    const spec = FRUIT_TIERS[tierIndex];
    const count = burst ? 26 : 12 + tierIndex;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = (burst ? 180 : 90) + Math.random() * (burst ? 220 : 140);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: (burst ? 4.5 : 3) + Math.random() * 4,
        color: i % 3 === 0 ? spec.light : spec.body,
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.72
      });
    }

    this.rings.push({
      x,
      y,
      r: spec.radius * 0.65,
      maxR: spec.radius * (burst ? 2.4 : 1.75),
      color: spec.light,
      life: 0.38,
      maxLife: 0.38
    });

    const label = combo >= 2 ? `+${points} x${combo}!` : `+${points}`;
    this.popups.push({
      x,
      y: y - spec.radius * 0.45,
      text: label,
      color: combo >= 2 ? '#ff6b35' : '#73370c',
      life: 0.85,
      maxLife: 0.85
    });
  }

  updateDangerState(dt, events) {
    let breaching = false;
    for (const f of this.fruits) {
      if (f.age < 1.0 && !f.hitSomething) continue;
      if (f.age < 0.75) continue;
      const speed = Math.hypot(f.vx, f.vy);
      if (f.y - f.radius < WORLD.dangerY && speed < 140) {
        breaching = true;
        break;
      }
    }

    if (breaching) {
      this.dangerTimer += dt;
      this.dangerRatio = Math.min(1, this.dangerTimer / 2.1);
      if (this.dangerTimer >= 2.1) {
        this.gameOver = true;
        events.gameOver = true;
      }
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - dt * 1.8);
      this.dangerRatio = Math.min(1, this.dangerTimer / 2.1);
    }
  }

  updateTimersAndVfx(dt) {
    for (const f of this.fruits) {
      f.age += dt;
      if (f.popScale < 1) {
        f.popScale = Math.min(1, f.popScale + dt * 4.2);
      }
      if (f.surprisedTimer > 0) f.surprisedTimer = Math.max(0, f.surprisedTimer - dt);
      f.blinkTimer -= dt;
      if (f.blinkTimer < -0.13) {
        f.blinkTimer = 2.4 + Math.random() * 4;
      }
    }

    for (const p of this.particles) {
      p.life -= dt;
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);

    for (const r of this.rings) {
      r.life -= dt;
    }
    this.rings = this.rings.filter(r => r.life > 0);

    for (const pop of this.popups) {
      pop.life -= dt;
      pop.y -= 36 * dt;
    }
    this.popups = this.popups.filter(p => p.life > 0);
  }
}
