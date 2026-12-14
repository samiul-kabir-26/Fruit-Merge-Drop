import { FRUIT_TIERS, drawFruit } from './fruits.js';
import { WORLD, FruitWorld } from './physics.js';

const BEST_STORAGE_KEY = 'fruit-merge-drop.best.v1';

const SOUND = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },
  tone(freq, dur, type = 'sine', vol = 0.08, endFreq = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  },
  drop() {
    this.tone(360, 0.09, 'triangle', 0.06, 220);
  },
  merge(tier, combo) {
    const base = 320 + tier * 42 + Math.min(combo - 1, 5) * 45;
    this.tone(base, 0.14, 'triangle', 0.085, base * 1.45);
  },
  burst() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.tone(f, 0.22, 'triangle', 0.08), idx * 65);
    });
  },
  gameOver() {
    [340, 280, 210].forEach((f, idx) => {
      window.setTimeout(() => this.tone(f, 0.18, 'sawtooth', 0.045), idx * 105);
    });
  }
};

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_STORAGE_KEY, String(score));
  } catch {
    /* ignore in restricted sandboxes */
  }
}

class FruitMergeApp {
  constructor() {
    this.world = new FruitWorld();
    this.bestScore = loadBest();
    this.keys = new Set();
    this.shake = 0;
    this.lastTime = 0;
    this.sdk = null;
    this.sdkStarted = false;
    this.sdkEnded = false;
    this.lastReportedTier = 0;
    this.lastScoreMilestone = 0;

    this.dom = {
      canvas: document.getElementById('gameCanvas'),
      nextCanvas: document.getElementById('nextCanvas'),
      evoCanvas: document.getElementById('evoCanvas'),
      scoreValue: document.getElementById('scoreValue'),
      bestValue: document.getElementById('bestValue'),
      nextName: document.getElementById('nextName'),
      restartBtn: document.getElementById('restartBtn'),
      soundBtn: document.getElementById('soundBtn'),
      gameOverOverlay: document.getElementById('gameOverOverlay'),
      finalScore: document.getElementById('finalScore'),
      finalBestFruit: document.getElementById('finalBestFruit'),
      finalMerges: document.getElementById('finalMerges'),
      playAgainBtn: document.getElementById('playAgainBtn')
    };

    this.ctx = this.dom.canvas.getContext('2d');
    this.nextCtx = this.dom.nextCanvas.getContext('2d');
    this.evoCtx = this.dom.evoCanvas.getContext('2d');

    this.initSDK();
    this.setupCanvases();
    this.drawEvolutionChart();
    this.bindEvents();
    this.syncHUD();
    this.drawNextPreview();

    this.lastTime = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }

  initSDK() {
    if (typeof window.PlatformGameSDK !== 'function' && !window.platformGame) return;
    try {
      this.sdk = window.platformGame || new window.PlatformGameSDK();
      window.platformGame = this.sdk;
      this.sdk.onReady(() => {
        if (!this.sdkStarted) {
          this.sdkStarted = true;
          this.sdk.start({ game: 'fruit-merge' });
        }
      });
    } catch {
      this.sdk = null;
    }
  }

  setupCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.dom.canvas.width = WORLD.width * dpr;
    this.dom.canvas.height = WORLD.height * dpr;

    this.dom.nextCanvas.width = 96 * dpr;
    this.dom.nextCanvas.height = 96 * dpr;

    this.dom.evoCanvas.width = 210 * dpr;
    this.dom.evoCanvas.height = 360 * dpr;
  }

  bindEvents() {
    const getWorldX = clientX => {
      const rect = this.dom.canvas.getBoundingClientRect();
      return ((clientX - rect.left) / rect.width) * WORLD.width;
    };

    this.dom.canvas.addEventListener('pointermove', e => {
      if (this.world.gameOver) return;
      this.world.setAimX(getWorldX(e.clientX));
    });

    this.dom.canvas.addEventListener('pointerdown', e => {
      if (this.world.gameOver) return;
      this.world.setAimX(getWorldX(e.clientX));
      this.tryDrop();
    });

    window.addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === ' ' || k === 'enter' || k === 'arrowdown' || k === 's') {
        if (!this.world.gameOver) {
          e.preventDefault();
          this.tryDrop();
        }
      }
    });

    window.addEventListener('keyup', e => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.dom.restartBtn.addEventListener('click', () => this.restart());
    this.dom.playAgainBtn.addEventListener('click', () => this.restart());

    this.dom.soundBtn.addEventListener('click', () => {
      SOUND.enabled = !SOUND.enabled;
      this.dom.soundBtn.textContent = SOUND.enabled ? '🔊' : '🔇';
    });

    window.addEventListener('resize', () => {
      this.setupCanvases();
      this.drawEvolutionChart();
      this.drawNextPreview();
    });
  }

  tryDrop() {
    if (!this.world.canDrop()) return;
    if (this.sdk && !this.sdkStarted) {
      this.sdkStarted = true;
      this.sdk.start({ game: 'fruit-merge' });
    }
    const dropped = this.world.dropFruit();
    if (dropped) {
      SOUND.drop();
      this.drawNextPreview();
    }
  }

  restart() {
    this.world.reset();
    this.shake = 0;
    this.sdkEnded = false;
    this.lastReportedTier = 0;
    this.lastScoreMilestone = 0;
    this.dom.gameOverOverlay.hidden = true;
    this.syncHUD();
    this.drawNextPreview();
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.04);
    this.lastTime = now;

    if (!this.world.gameOver) {
      let moveDir = 0;
      if (this.keys.has('arrowleft') || this.keys.has('a')) moveDir -= 1;
      if (this.keys.has('arrowright') || this.keys.has('d')) moveDir += 1;
      if (moveDir !== 0) {
        this.world.setAimX(this.world.aimX + moveDir * 290 * dt);
      }
    }

    const events = this.world.step(dt);
    this.handleEvents(events);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    this.render();
    requestAnimationFrame(t => this.loop(t));
  }

  handleEvents(events) {
    if (events.merged.length > 0) {
      for (const m of events.merged) {
        if (m.burst) {
          SOUND.burst();
          this.shake = 10;
        } else {
          SOUND.merge(m.tier, m.combo);
          if (m.tier >= 8) this.shake = Math.max(this.shake, 5);
        }
      }
      this.syncHUD();

      if (this.sdk && !this.sdkEnded) {
        if (this.world.score - this.lastScoreMilestone >= 150) {
          this.lastScoreMilestone = this.world.score;
          this.sdk.submitScore({ score: this.world.score, level: this.world.bestTier + 1 });
        }
        if (events.newBestTier !== null && events.newBestTier >= 8 && events.newBestTier > this.lastReportedTier) {
          this.lastReportedTier = events.newBestTier;
          this.sdk.levelCompleted({ level: events.newBestTier + 1, score: this.world.score });
        }
      }
    }

    if (events.gameOver) {
      SOUND.gameOver();
      this.syncHUD();
      this.dom.finalScore.textContent = String(this.world.score);
      this.dom.finalBestFruit.textContent = FRUIT_TIERS[this.world.bestTier].name;
      this.dom.finalMerges.textContent = String(this.world.merges);
      this.dom.gameOverOverlay.hidden = false;

      if (this.sdk && !this.sdkEnded) {
        this.sdkEnded = true;
        this.sdk.complete({ result: 'completed', score: this.world.score, level: this.world.bestTier + 1 });
      }
    }
  }

  syncHUD() {
    if (this.world.score > this.bestScore) {
      this.bestScore = this.world.score;
      saveBest(this.bestScore);
    }
    this.dom.scoreValue.textContent = this.world.score.toLocaleString('en-US');
    this.dom.bestValue.textContent = this.bestScore.toLocaleString('en-US');
  }

  drawNextPreview() {
    const ctx = this.nextCtx;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 96, 96);
    const tier = this.world.nextTier;
    const spec = FRUIT_TIERS[tier];
    const scale = Math.min(1, 32 / spec.radius);
    drawFruit(ctx, 48, 52, tier, { scale });
    this.dom.nextName.textContent = spec.name;
  }

  drawEvolutionChart() {
    const ctx = this.evoCtx;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 210, 360);

    const cx = 105;
    const cy = 180;
    const ringR = 78;

    // Soft dashed wheel connecting evolution
    ctx.strokeStyle = 'rgba(140, 82, 31, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw small fruits 0..9 around ring, Watermelon (10) proudly in the center!
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (Math.PI * 2 * i) / 10;
      const fx = cx + Math.cos(ang) * ringR;
      const fy = cy + Math.sin(ang) * ringR;
      const iconScale = Math.min(1, 14 / FRUIT_TIERS[i].radius);
      drawFruit(ctx, fx, fy, i, { scale: iconScale, noFace: i < 2 });
    }

    drawFruit(ctx, cx, cy, 10, { scale: 34 / FRUIT_TIERS[10].radius });
    ctx.fillStyle = '#6b3b14';
    ctx.font = '800 11px "Nunito", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Watermelon', cx, cy + 50);
  }

  render() {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const W = WORLD.width;
    const H = WORLD.height;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.save();
    ctx.translate(sx, sy);

    // Jar interior gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fffcf5');
    bg.addColorStop(0.65, '#fff5df');
    bg.addColorStop(1, '#fbe6bd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical glass ribs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(WORLD.wallPad + 6, 16, 12, H - 36);
    ctx.fillRect(W - WORLD.wallPad - 18, 16, 8, H - 36);

    // Wooden inner floor & side walls
    ctx.fillStyle = '#e8b976';
    ctx.fillRect(0, 0, WORLD.wallPad, H);
    ctx.fillRect(W - WORLD.wallPad, 0, WORLD.wallPad, H);
    ctx.fillRect(0, WORLD.floorY, W, H - WORLD.floorY);

    ctx.strokeStyle = '#b97834';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WORLD.wallPad, 0);
    ctx.lineTo(WORLD.wallPad, WORLD.floorY);
    ctx.lineTo(W - WORLD.wallPad, WORLD.floorY);
    ctx.lineTo(W - WORLD.wallPad, 0);
    ctx.stroke();

    // Danger line
    const danger = this.world.dangerRatio;
    const pulse = danger > 0 ? 0.5 + 0.5 * Math.sin(performance.now() * 0.015) : 0;
    ctx.save();
    ctx.strokeStyle = danger > 0.05
      ? `rgba(230, 57, 70, ${0.45 + pulse * 0.5})`
      : 'rgba(185, 120, 52, 0.35)';
    ctx.lineWidth = danger > 0.05 ? 2.5 : 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(WORLD.wallPad + 4, WORLD.dangerY);
    ctx.lineTo(W - WORLD.wallPad - 4, WORLD.dangerY);
    ctx.stroke();
    ctx.setLineDash([]);
    if (danger > 0.05) {
      ctx.fillStyle = `rgba(230, 57, 70, ${0.06 + danger * 0.14})`;
      ctx.fillRect(WORLD.wallPad, 0, W - WORLD.wallPad * 2, WORLD.dangerY);
    }
    ctx.restore();

    // Aim guide & dropper preview
    if (!this.world.gameOver) {
      const aimX = this.world.aimX;
      const ready = this.world.canDrop();
      const tier = this.world.currentTier;
      const spec = FRUIT_TIERS[tier];

      ctx.save();
      ctx.strokeStyle = 'rgba(140, 82, 31, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(aimX, WORLD.spawnY + spec.radius * 0.5);
      ctx.lineTo(aimX, WORLD.floorY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cute dropper cloud
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c99352';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(aimX - 10, 22, 10, 0, Math.PI * 2);
      ctx.arc(aimX + 10, 22, 10, 0, Math.PI * 2);
      ctx.arc(aimX, 16, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (ready) {
        drawFruit(ctx, aimX, WORLD.spawnY, tier, { mood: 'happy' });
      }
      ctx.restore();
    }

    // Active fruits in jar
    for (const f of this.world.fruits) {
      let mood = 'happy';
      if (f.surprisedTimer > 0) mood = 'surprised';
      else if (f.blinkTimer < 0) mood = 'blink';
      drawFruit(ctx, f.x, f.y, f.tier, {
        angle: f.angle,
        scale: f.popScale,
        mood
      });
    }

    // Expanding merge rings
    for (const r of this.world.rings) {
      const t = 1 - r.life / r.maxLife;
      const curR = r.r + (r.maxR - r.r) * t;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Juice particles
    for (const p of this.world.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const pop of this.world.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 16px "Nunito", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__fruitMerge = new FruitMergeApp();
});
