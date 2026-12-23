// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Everything is drawn with canvas
// shapes: the market stalls, the road, the karts, the items and the HUD.
// Text that holds a number is rebuilt only when the number changes, so a
// frame allocates nothing.

import { ALLEY_HALF, FIELD, FONT, ITEM_COLORS, ITEM_NAMES, LAPS, PALETTE, ROAD_HALF } from './config.js';
import { CRATE_RADIUS, HAZARD_RADIUS } from './items.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Market stalls around the circuit: x, y, width, height, roof colour. */
const STALLS = [
  [60, 60, 120, 70, 0], [560, 40, 130, 64, 1], [900, 40, 130, 64, 2],
  [1140, 120, 80, 120, 3], [1140, 430, 80, 120, 4], [880, 640, 140, 56, 5],
  [420, 650, 140, 56, 0], [60, 430, 80, 120, 1], [300, 300, 90, 60, 2],
  [880, 300, 90, 60, 3], [560, 250, 90, 60, 4], [980, 640, 140, 56, 1],
];

/** Crates and baskets scattered on the market floor. */
const PROPS = [
  [120, 260, 14], [150, 280, 10], [700, 80, 12], [740, 92, 10], [1050, 120, 12],
  [1200, 300, 12], [1200, 600, 10], [90, 620, 12], [640, 640, 10], [330, 90, 10],
  [860, 120, 10], [420, 300, 10], [950, 430, 12], [250, 640, 10],
];

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function formatMs(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const lapLabel = cachedLabel('LAP ');
  const posLabel = cachedLabel('');
  const timeLabel = { value: -1, text: '' };
  const particles = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function polyline(points, close) {
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) context.lineTo(points[i].x, points[i].y);
    if (close) context.closePath();
  }

  function drawMarket(track) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Worn patches on the market floor.
    context.fillStyle = PALETTE.groundDark;
    for (const [x, y, r] of PROPS) {
      context.beginPath();
      context.arc(x, y, r + 14, 0, Math.PI * 2);
      context.fill();
    }
    // Infield grass in the middle of the circuit.
    context.fillStyle = PALETTE.grass;
    context.beginPath();
    context.ellipse(640, 380, 150, 90, 0, 0, Math.PI * 2);
    context.fill();
    // The stalls: a counter, a striped awning, goods on top.
    for (const [x, y, w, h, roof] of STALLS) {
      context.fillStyle = '#7a5a34';
      context.fillRect(x, y, w, h);
      context.fillStyle = PALETTE.stallRoof[roof];
      context.fillRect(x - 6, y - 18, w + 12, 20);
      context.fillStyle = 'rgba(255,255,255,0.35)';
      for (let stripe = 0; stripe < w + 12; stripe += 24) context.fillRect(x - 6 + stripe, y - 18, 12, 20);
      context.fillStyle = '#f2b705';
      context.beginPath();
      context.arc(x + w * 0.3, y + h * 0.45, 7, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#e23b2e';
      context.beginPath();
      context.arc(x + w * 0.6, y + h * 0.45, 7, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#37a83c';
      context.beginPath();
      context.arc(x + w * 0.85, y + h * 0.45, 6, 0, Math.PI * 2);
      context.fill();
    }
    // Crates and baskets.
    context.fillStyle = '#8a6a3c';
    for (const [x, y, r] of PROPS) context.fillRect(x - r / 2, y - r / 2, r, r);
  }

  function drawRoad(track) {
    const main = track.main;
    // Road bed with pale edges.
    context.lineJoin = 'round';
    context.lineCap = 'round';
    polyline(main, true);
    context.strokeStyle = PALETTE.roadEdge;
    context.lineWidth = ROAD_HALF * 2 + 8;
    context.stroke();
    polyline(main, true);
    context.strokeStyle = PALETTE.road;
    context.lineWidth = ROAD_HALF * 2;
    context.stroke();
    // Dashed centre line.
    context.setLineDash([18, 22]);
    polyline(main, true);
    context.strokeStyle = PALETTE.roadLine;
    context.lineWidth = 3;
    context.globalAlpha = 0.7;
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
    // Gang Rempah: a narrower brick alley.
    polyline(track.alleySamples, false);
    context.strokeStyle = PALETTE.alleyEdge;
    context.lineWidth = ALLEY_HALF * 2 + 6;
    context.stroke();
    polyline(track.alleySamples, false);
    context.strokeStyle = PALETTE.alley;
    context.lineWidth = ALLEY_HALF * 2;
    context.stroke();
    // The start/finish line: checkers across the road.
    const start = main[track.startIndex];
    const sin = Math.sin(start.angle);
    const cos = Math.cos(start.angle);
    const square = 11;
    for (let row = -4; row < 4; row += 1) {
      for (let col = -1; col < 2; col += 1) {
        const across = row * square;
        const along = col * square;
        const px = start.x + cos * along - sin * across;
        const py = start.y + sin * along + cos * across;
        context.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#ffffff';
        context.fillRect(px - square / 2, py - square / 2, square, square);
      }
    }
    // A sign over the alley mouth so the shortcut reads before you reach it.
    const mouth = track.alleySamples[0];
    context.fillStyle = PALETTE.panel;
    context.fillRect(mouth.x - 52, mouth.y - 58, 104, 26);
    context.fillStyle = PALETTE.gold;
    context.fillRect(mouth.x - 52, mouth.y - 58, 104, 26);
    context.fillStyle = PALETTE.panel;
    context.fillRect(mouth.x - 50, mouth.y - 56, 100, 22);
    context.textBaseline = 'alphabetic';
    text('GANG REMPAH', mouth.x, mouth.y - 40, 13, PALETTE.gold, 'center');
  }

  function drawCrate(crate, time) {
    const bob = Math.sin(time * 3 + crate.spot * 20) * 4;
    const y = crate.y + bob - 14;
    context.save();
    context.translate(crate.x, y);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(0, 18 - bob, 16, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a5a2b';
    context.fillRect(-15, -15, 30, 30);
    context.fillStyle = '#a9743c';
    context.fillRect(-15, -15, 30, 8);
    context.strokeStyle = '#5d3c17';
    context.lineWidth = 2;
    context.strokeRect(-15, -15, 30, 30);
    context.textBaseline = 'alphabetic';
    text('?', 0, 8, 22, '#fff6e0', 'center');
    context.restore();
  }

  function drawHazard(hazard, time) {
    const pulse = 1 + Math.sin(time * 6) * 0.08;
    context.save();
    context.translate(hazard.x, hazard.y);
    context.scale(pulse, pulse);
    context.fillStyle = '#5d7a2a';
    for (let spike = 0; spike < 8; spike += 1) {
      const a = (spike / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      context.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
      context.lineTo(Math.cos(a + 0.4) * 8, Math.sin(a + 0.4) * 8);
      context.fill();
    }
    context.fillStyle = '#7a9a3a';
    context.beginPath();
    context.arc(0, 0, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4a5d1e';
    context.beginPath();
    context.arc(-4, -4, 4, 0, Math.PI * 2);
    context.arc(5, 3, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawMissile(missile) {
    context.save();
    context.translate(missile.x, missile.y);
    context.rotate(missile.angle);
    context.fillStyle = '#f27a1a';
    context.beginPath();
    context.moveTo(14, 0);
    context.lineTo(-8, -7);
    context.lineTo(-8, 7);
    context.closePath();
    context.fill();
    context.fillStyle = '#e23b2e';
    context.fillRect(-12, -4, 6, 8);
    context.fillStyle = '#ffd23e';
    context.beginPath();
    context.moveTo(-12, 0);
    context.lineTo(-20 - Math.random() * 6, -4);
    context.lineTo(-20 - Math.random() * 6, 4);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawKart(kart, isPlayer, time) {
    context.save();
    context.translate(kart.x, kart.y);
    if (kart.wobble > 0) context.translate((Math.random() - 0.5) * kart.wobble * 4, (Math.random() - 0.5) * kart.wobble * 4);
    context.rotate(kart.angle);
    const w = 22;
    const l = 34;
    // Wheels.
    context.fillStyle = '#151312';
    context.fillRect(-l / 2 + 2, -w / 2 - 4, 10, 6);
    context.fillRect(-l / 2 + 2, w / 2 - 2, 10, 6);
    context.fillRect(l / 2 - 12, -w / 2 - 4, 10, 6);
    context.fillRect(l / 2 - 12, w / 2 - 2, 10, 6);
    // Body.
    context.fillStyle = kart.color;
    context.strokeStyle = kart.dark;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(-l / 2, -w / 2, l, w, 7);
    context.fill();
    context.stroke();
    // Nose stripe and seat.
    context.fillStyle = kart.accent;
    context.fillRect(l / 2 - 10, -w / 2 + 4, 6, w - 8);
    context.fillStyle = kart.dark;
    context.beginPath();
    context.roundRect(-6, -7, 12, 14, 4);
    context.fill();
    // Helmet.
    context.fillStyle = kart.accent;
    context.beginPath();
    context.arc(-1, 0, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = kart.dark;
    context.beginPath();
    context.arc(2, 0, 3, 0, Math.PI * 2);
    context.fill();
    // Shield ring.
    if (kart.shieldTimer > 0) {
      context.strokeStyle = `rgba(242,183,5,${0.55 + Math.sin(time * 8) * 0.25})`;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, 0, 26, 0, Math.PI * 2);
      context.stroke();
    }
    // Spin: the kart is drawn blurred by its rotation already; add stars.
    if (kart.spinTimer > 0) {
      context.fillStyle = '#ffd23e';
      for (let i = 0; i < 3; i += 1) {
        const a = time * 9 + (i * Math.PI * 2) / 3;
        context.beginPath();
        context.arc(Math.cos(a) * 24, Math.sin(a) * 24, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();
    // Player marker and name.
    if (isPlayer) {
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.moveTo(kart.x, kart.y - 30);
      context.lineTo(kart.x - 7, kart.y - 42);
      context.lineTo(kart.x + 7, kart.y - 42);
      context.closePath();
      context.fill();
      context.textBaseline = 'alphabetic';
      text('KAMU', kart.x, kart.y - 46, 13, '#ffffff', 'center');
    }
    // Boost flames and drift smoke, as particles.
    if (kart.boostTimer > 0 || kart.miniBoostTimer > 0) {
      for (let i = 0; i < 2; i += 1) {
        particles.push({
          x: kart.x - Math.cos(kart.angle) * 20 + (Math.random() - 0.5) * 8,
          y: kart.y - Math.sin(kart.angle) * 20 + (Math.random() - 0.5) * 8,
          vx: -Math.cos(kart.angle) * 60,
          vy: -Math.sin(kart.angle) * 60,
          life: 0.3,
          max: 0.3,
          color: i === 0 ? '#ffd23e' : '#e23b2e',
          size: 5,
        });
      }
    }
    if (kart.drifting) {
      particles.push({
        x: kart.x - Math.cos(kart.angle) * 14,
        y: kart.y - Math.sin(kart.angle) * 14,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        life: 0.5,
        max: 0.5,
        color: 'rgba(255,255,255,0.7)',
        size: 7,
      });
    }
    if (kart.offRoad && kart.speed > 60) {
      particles.push({
        x: kart.x + (Math.random() - 0.5) * 20,
        y: kart.y + (Math.random() - 0.5) * 20,
        vx: 0,
        vy: -20,
        life: 0.4,
        max: 0.4,
        color: 'rgba(201,168,106,0.8)',
        size: 6,
      });
    }
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      context.globalAlpha = p.life / p.max;
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size * (p.life / p.max), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawHud(state, screen) {
    const player = state.player;
    context.textBaseline = 'top';
    // Lap and position, top left.
    context.fillStyle = 'rgba(29,19,12,0.85)';
    context.fillRect(14, 12, 210, 64);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(14, 12, 210, 64);
    text(lapLabel(player.lap) + `/ ${LAPS}`, 28, 20, 26, PALETTE.text, 'left');
    const place = player.place;
    const suffix = place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th';
    text(`POS ${place}${suffix} / 8`, 28, 48, 22, place === 1 ? PALETTE.gold : PALETTE.text, 'left');
    // Time, top centre.
    const ms = Math.round(state.time * 1000);
    if (timeLabel.value !== ms) {
      timeLabel.value = ms;
      timeLabel.text = formatMs(ms);
    }
    context.fillStyle = 'rgba(29,19,12,0.85)';
    context.fillRect(FIELD.width / 2 - 90, 12, 180, 40);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(FIELD.width / 2 - 90, 12, 180, 40);
    text(timeLabel.text, FIELD.width / 2, 20, 26, PALETTE.text, 'center');
    // Item slot, top right.
    context.fillStyle = 'rgba(29,19,12,0.85)';
    context.fillRect(FIELD.width - 224, 12, 210, 64);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(FIELD.width - 224, 12, 210, 64);
    if (player.item !== null) {
      context.fillStyle = ITEM_COLORS[player.item];
      context.beginPath();
      context.arc(FIELD.width - 196, 44, 16, 0, Math.PI * 2);
      context.fill();
      text('?', FIELD.width - 196, 32, 22, '#ffffff', 'center');
      text(ITEM_NAMES[player.item], FIELD.width - 168, 24, 18, PALETTE.text, 'left');
      text('Spasi / E: pakai', FIELD.width - 168, 48, 14, PALETTE.muted, 'left');
    } else {
      text('ITEM: kosong', FIELD.width - 210, 24, 18, PALETTE.muted, 'left');
      text('lewati peti "?" di jalan', FIELD.width - 210, 48, 14, PALETTE.muted, 'left');
    }
    drawMinimap(state);
  }

  function drawMinimap(state) {
    const track = state.track;
    const box = { x: FIELD.width - 224, y: FIELD.height - 132, w: 210, h: 118 };
    context.fillStyle = 'rgba(29,19,12,0.85)';
    context.fillRect(box.x, box.y, box.w, box.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(box.x, box.y, box.w, box.h);
    const scale = Math.min((box.w - 20) / FIELD.width, (box.h - 20) / FIELD.height);
    const ox = box.x + 10;
    const oy = box.y + 10;
    context.strokeStyle = '#8a8a92';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(ox + track.main[0].x * scale, oy + track.main[0].y * scale);
    for (const s of track.main) context.lineTo(ox + s.x * scale, oy + s.y * scale);
    context.closePath();
    context.stroke();
    context.strokeStyle = '#c98a4a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(ox + track.alleySamples[0].x * scale, oy + track.alleySamples[0].y * scale);
    for (const s of track.alleySamples) context.lineTo(ox + s.x * scale, oy + s.y * scale);
    context.stroke();
    for (const kart of state.karts) {
      context.fillStyle = kart === state.player ? '#ffffff' : kart.color;
      context.beginPath();
      context.arc(ox + kart.x * scale, oy + kart.y * scale, kart === state.player ? 5 : 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const lineHeight = 32;
    const height = 150 + lines.length * lineHeight + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,12,6,0.88)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 52, accent ?? PALETTE.gold, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * lineHeight, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.text, 'center');
  }

  function drawCountdown(state) {
    const shown = state.countdownShown;
    if (shown <= 0 || state.phase !== 'countdown') return;
    context.textBaseline = 'alphabetic';
    text(String(shown), FIELD.width / 2, FIELD.height / 2 + 40, 150, PALETTE.gold, 'center');
    text('Siap-siap...', FIELD.width / 2, FIELD.height / 2 + 110, 26, PALETTE.text, 'center');
  }

  /** Paint one frame: the market, the road, the karts and the HUD or a panel. */
  function draw(state, screen, bestMs) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawMarket(state.track);
    drawRoad(state.track);
    const dt = 1 / 60;
    for (const crate of state.items.crates) if (crate.active) drawCrate(crate, state.elapsed);
    for (const hazard of state.items.hazards) drawHazard(hazard, state.elapsed);
    for (const missile of state.items.missiles) drawMissile(missile);
    const order = [...state.karts].sort((a, b) => a.y - b.y);
    for (const kart of order) drawKart(kart, kart === state.player, state.elapsed);
    drawParticles(dt);

    if (screen === SCREEN_TITLE) {
      const bestLine = bestMs > 0 ? `Waktu terbaik: ${formatMs(bestMs)}` : 'Belum ada waktu terbaik — jadilah yang pertama!';
      drawPanel('SPICE RUSH KART', [
        'Balap kart pasar pagi: 3 lap di Pasar Pagi Circuit.',
        'Lewati peti "?" untuk item: Sambal Boost, Perisai Kerupuk,',
        'Bom Durian dan Cabai Rudal. Cari jalan pintas Gang Rempah!',
        'Atas/Bawah atau W/S: gas & rem  •  Kiri/Kanan atau A/D: belok',
        'Shift / Spasi (tahan sambil belok): drift isi mini-boost',
        'E / Enter: pakai item  •  P: jeda',
        '',
        bestLine,
      ], 'Tekan Spasi atau klik untuk mulai', PALETTE.gold);
      return;
    }
    drawHud(state, screen);
    if (screen === SCREEN_PLAY) {
      drawCountdown(state);
      if (state.phase === 'countdown') {
        // The grid, seen from above, while the lights count down.
      }
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Istirahat dulu — los pasar menunggu.'], 'Tekan P untuk lanjut', PALETTE.text);
    } else if (screen === SCREEN_OVER && state.results !== null) {
      const results = state.results;
      const win = results.place === 1;
      const lines = [`Waktu: ${formatMs(results.timeMs)}   •   Terbaik: ${bestMs > 0 ? formatMs(bestMs) : '-'}`];
      const shown = results.order.slice(0, 4);
      for (const entry of shown) {
        lines.push(`${entry.place}. ${entry.name}${entry.timeMs === null ? ' — belum finis' : ` — ${formatMs(entry.timeMs)}`}`);
      }
      drawPanel(
        win ? 'JUARA 1! 🏆' : `Finis ke-${results.place}`,
        win
          ? ['Kamu yang pertama melewati garis finis!', ...lines]
          : ['Kamu melewati garis finis. Coba lagi untuk juara!', ...lines],
        'Tekan Spasi atau klik untuk balapan lagi',
        win ? PALETTE.gold : PALETTE.text,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, formatMs };
}
