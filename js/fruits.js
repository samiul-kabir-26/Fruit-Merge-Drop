export const FRUIT_TIERS = [
  {
    id: 0,
    name: 'Cherry',
    radius: 16,
    points: 1,
    body: '#e62243',
    light: '#ff6b81',
    dark: '#9e1129',
    outline: '#730a1b',
    accent: '#2ecc71',
    kind: 'cherry'
  },
  {
    id: 1,
    name: 'Strawberry',
    radius: 21,
    points: 3,
    body: '#ff3f52',
    light: '#ff8592',
    dark: '#bd1e31',
    outline: '#85101f',
    accent: '#27ae60',
    kind: 'strawberry'
  },
  {
    id: 2,
    name: 'Grape',
    radius: 27,
    points: 6,
    body: '#8b4dff',
    light: '#b993ff',
    dark: '#5722b8',
    outline: '#3b1482',
    accent: '#7bed9f',
    kind: 'grape'
  },
  {
    id: 3,
    name: 'Tangerine',
    radius: 33,
    points: 10,
    body: '#ff922b',
    light: '#ffc078',
    dark: '#d95b00',
    outline: '#963b00',
    accent: '#2ecc71',
    kind: 'tangerine'
  },
  {
    id: 4,
    name: 'Persimmon',
    radius: 40,
    points: 15,
    body: '#ff6b2b',
    light: '#ffa678',
    dark: '#c93e06',
    outline: '#8c2800',
    accent: '#27ae60',
    kind: 'persimmon'
  },
  {
    id: 5,
    name: 'Apple',
    radius: 48,
    points: 21,
    body: '#e63946',
    light: '#ff7d87',
    dark: '#a31624',
    outline: '#6e0b16',
    accent: '#52b788',
    kind: 'apple'
  },
  {
    id: 6,
    name: 'Pear',
    radius: 55,
    points: 28,
    body: '#c8df3c',
    light: '#eaf78a',
    dark: '#889e12',
    outline: '#5d6e08',
    accent: '#2ecc71',
    kind: 'pear'
  },
  {
    id: 7,
    name: 'Peach',
    radius: 63,
    points: 36,
    body: '#ff8da1',
    light: '#ffc4cf',
    dark: '#d9536f',
    outline: '#992e46',
    accent: '#40c057',
    kind: 'peach'
  },
  {
    id: 8,
    name: 'Pineapple',
    radius: 72,
    points: 45,
    body: '#f4b936',
    light: '#ffe082',
    dark: '#c2810c',
    outline: '#855304',
    accent: '#2b9348',
    kind: 'pineapple'
  },
  {
    id: 9,
    name: 'Melon',
    radius: 82,
    points: 55,
    body: '#7ee081',
    light: '#b8f5b9',
    dark: '#3da84a',
    outline: '#236e2c',
    accent: '#1b4332',
    kind: 'melon'
  },
  {
    id: 10,
    name: 'Watermelon',
    radius: 94,
    points: 66,
    body: '#2bb656',
    light: '#6ee08c',
    dark: '#146b30',
    outline: '#0b421c',
    accent: '#0d3b1e',
    kind: 'watermelon'
  }
];

export const MAX_SPAWN_TIER = 4;

export function drawFruit(ctx, x, y, tierIndex, opts = {}) {
  const tier = FRUIT_TIERS[tierIndex] || FRUIT_TIERS[0];
  const r = (opts.radius || tier.radius) * (opts.scale ?? 1);
  const angle = opts.angle || 0;
  const mood = opts.mood || 'happy'; // 'happy' | 'blink' | 'surprised'

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Drop shadow on jar back/floor
  ctx.fillStyle = 'rgba(84, 48, 18, 0.14)';
  ctx.beginPath();
  ctx.arc(r * 0.06, r * 0.1, r * 1.01, 0, Math.PI * 2);
  ctx.fill();

  // Main shaded sphere
  const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.12, 0, 0, r * 1.02);
  grad.addColorStop(0, tier.light);
  grad.addColorStop(0.55, tier.body);
  grad.addColorStop(1, tier.dark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Texture / pattern inside clip
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  if (tier.kind === 'watermelon') {
    ctx.strokeStyle = 'rgba(11, 66, 28, 0.62)';
    ctx.lineWidth = Math.max(2.5, r * 0.11);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      const ox = i * r * 0.36;
      ctx.moveTo(ox - r * 0.08, -r);
      ctx.quadraticCurveTo(ox + r * 0.16, -r * 0.35, ox - r * 0.1, 0);
      ctx.quadraticCurveTo(ox + r * 0.16, r * 0.35, ox - r * 0.06, r);
      ctx.stroke();
    }
  } else if (tier.kind === 'melon') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(1.4, r * 0.032);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * r * 0.38, 0, r * 0.85, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
  } else if (tier.kind === 'pineapple') {
    ctx.strokeStyle = 'rgba(145, 86, 5, 0.32)';
    ctx.lineWidth = Math.max(1.5, r * 0.035);
    const step = r * 0.36;
    for (let d = -r * 2; d <= r * 2; d += step) {
      ctx.beginPath();
      ctx.moveTo(d, -r);
      ctx.lineTo(d + r * 1.4, r);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(d, -r);
      ctx.lineTo(d - r * 1.4, r);
      ctx.stroke();
    }
  } else if (tier.kind === 'strawberry') {
    ctx.fillStyle = '#ffe58f';
    const pts = [
      [-0.45, -0.25], [0.42, -0.3], [-0.55, 0.2],
      [0.52, 0.25], [-0.2, 0.56], [0.22, 0.54], [0, -0.52]
    ];
    for (const [sx, sy] of pts) {
      ctx.beginPath();
      ctx.ellipse(sx * r, sy * r, r * 0.055, r * 0.085, sx * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tier.kind === 'peach') {
    ctx.fillStyle = 'rgba(255, 232, 236, 0.35)';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.1, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(179, 52, 79, 0.25)';
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 0.6, Math.PI * 0.22, Math.PI * 0.6);
    ctx.stroke();
  } else if (tier.kind === 'grape') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.28, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy specular shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.38, r * 0.26, r * 0.14, -0.58, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.arc(-r * 0.5, -r * 0.14, r * 0.075, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp outer rim
  ctx.strokeStyle = tier.outline;
  ctx.lineWidth = Math.max(1.6, r * 0.055);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Top stems / leaves / crowns
  drawFruitTop(ctx, r, tier);

  // Cute expressive face
  if (!opts.noFace) {
    drawFace(ctx, r, mood);
  }

  ctx.restore();
}

function drawFruitTop(ctx, r, tier) {
  if (tier.kind === 'pineapple') {
    ctx.save();
    ctx.translate(0, -r * 0.9);
    const leaves = [-0.55, -0.25, 0, 0.25, 0.55];
    leaves.forEach((a, idx) => {
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = idx % 2 === 0 ? '#2b9348' : '#55a630';
      ctx.strokeStyle = '#1b4332';
      ctx.lineWidth = Math.max(1.2, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, r * 0.05);
      ctx.quadraticCurveTo(0, -r * 0.48, r * 0.14, r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  if (tier.kind === 'strawberry' || tier.kind === 'persimmon') {
    ctx.save();
    ctx.translate(0, -r * 0.86);
    ctx.fillStyle = tier.accent;
    ctx.strokeStyle = '#145a32';
    ctx.lineWidth = Math.max(1.1, r * 0.04);
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const lx = i * r * 0.18;
      ctx.ellipse(lx, 0, r * 0.16, r * 0.09, i * 0.3, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tier.kind === 'cherry' || tier.kind === 'apple' || tier.kind === 'pear' || tier.kind === 'tangerine' || tier.kind === 'peach') {
    ctx.save();
    ctx.strokeStyle = '#6e3f1d';
    ctx.lineWidth = Math.max(1.6, r * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.88);
    ctx.quadraticCurveTo(r * 0.06, -r * 1.15, r * 0.2, -r * 1.18);
    ctx.stroke();

    ctx.fillStyle = tier.accent;
    ctx.strokeStyle = '#145a32';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath();
    ctx.ellipse(r * 0.24, -r * 1.04, r * 0.22, r * 0.11, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawFace(ctx, r, mood) {
  const eyeY = -r * 0.04;
  const eyeX = r * 0.27;
  const eyeR = Math.max(1.6, r * 0.085);

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 110, 140, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-eyeX * 1.38, eyeY + r * 0.16, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeX * 1.38, eyeY + r * 0.16, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'blink') {
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = Math.max(1.3, r * 0.06);
    ctx.lineCap = 'round';
    [-eyeX, eyeX].forEach(ex => {
      ctx.beginPath();
      ctx.arc(ex, eyeY + eyeR * 0.2, eyeR * 1.15, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    });
  } else {
    ctx.fillStyle = '#2d1c10';
    [-eyeX, eyeX].forEach(ex => {
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d1c10';
    });
  }

  ctx.strokeStyle = '#2d1c10';
  ctx.lineWidth = Math.max(1.3, r * 0.055);
  ctx.lineCap = 'round';
  if (mood === 'surprised') {
    ctx.fillStyle = '#d9485f';
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.2, Math.max(1.8, r * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, eyeY + r * 0.1, r * 0.14, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }
}
