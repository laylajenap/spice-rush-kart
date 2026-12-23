// The track: Pasar Pagi Circuit as a smooth closed loop, plus the narrow
// Gang Rempah shortcut that cuts across the infield. The loop and the alley
// are both sampled into dense points with arc lengths, so a kart's place on
// the road is one number (its distance along the loop) and its lap is just
// how many times that number wrapped around.
//
// A kart on the alley measures its progress from the alley's entry: entry
// arc + distance down the alley, so the shortcut really does move it
// forward, and leaving the alley drops it back on the loop at the exit arc.

import { ALLEY_HALF, ALLEY_POINTS, ROAD_HALF, TRACK_POINTS } from './config.js';

/** How far apart, in pixels, two neighbouring samples sit. */
const SAMPLE_STEP = 4;

/** One Catmull-Rom point between p1 and p2, pulled by p0 and p3. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

/** Sample a closed loop of control points into {x, y, angle, arc} entries. */
function sampleLoop(points) {
  const raw = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const steps = 16;
    for (let k = 0; k < steps; k += 1) raw.push(catmullRom(p0, p1, p2, p3, k / steps));
  }
  return finishSamples(raw, true);
}

/** Sample an open polyline of control points the same way. */
function sampleOpen(points) {
  const raw = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    const steps = 16;
    for (let k = 0; k < steps; k += 1) raw.push(catmullRom(p0, p1, p2, p3, k / steps));
  }
  raw.push(points[n - 1]);
  return finishSamples(raw, false);
}

/** Thin raw points to one per SAMPLE_STEP pixels and add tangents and arcs. */
function finishSamples(raw, closed) {
  const kept = [raw[0]];
  let acc = 0;
  for (let i = 1; i < raw.length; i += 1) {
    const dx = raw[i][0] - raw[i - 1][0];
    const dy = raw[i][1] - raw[i - 1][1];
    acc += Math.hypot(dx, dy);
    if (acc >= SAMPLE_STEP) {
      kept.push(raw[i]);
      acc = 0;
    }
  }
  const samples = kept.map(([x, y]) => ({ x, y, angle: 0, arc: 0 }));
  const count = samples.length;
  let arc = 0;
  for (let i = 0; i < count; i += 1) {
    const next = samples[(i + 1) % count];
    const prev = samples[(i - 1 + count) % count];
    samples[i].angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    if (i > 0) arc += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
    samples[i].arc = arc;
  }
  const total = closed
    ? arc + Math.hypot(samples[0].x - samples[count - 1].x, samples[0].y - samples[count - 1].y)
    : arc;
  return { samples, total };
}

/** The nearest sample index to (x, y) in `samples`, searching a window
 *  around `hint` first and the whole line when the window misses. */
function nearestIndex(samples, x, y, hint) {
  const n = samples.length;
  let best = hint;
  let bestDist = Infinity;
  const scan = (from, to) => {
    for (let i = from; i <= to; i += 1) {
      const idx = ((i % n) + n) % n;
      const s = samples[idx];
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    }
  };
  scan(hint - 48, hint + 48);
  if (bestDist > 70 * 70) scan(0, n - 1);
  return { index: best, dist: Math.sqrt(bestDist) };
}

export function createTrack() {
  const loop = sampleLoop(TRACK_POINTS);
  const alley = sampleOpen(ALLEY_POINTS);
  const main = loop.samples;
  const alleySamples = alley.samples;

  // Where the alley meets the loop: the loop sample nearest each alley end.
  let entryIndex = 0;
  let exitIndex = 0;
  let entryDist = Infinity;
  let exitDist = Infinity;
  for (let i = 0; i < main.length; i += 1) {
    const d0 = Math.hypot(main[i].x - alleySamples[0].x, main[i].y - alleySamples[0].y);
    if (d0 < entryDist) {
      entryDist = d0;
      entryIndex = i;
    }
    const d1 = Math.hypot(main[i].x - alleySamples[alleySamples.length - 1].x, main[i].y - alleySamples[alleySamples.length - 1].y);
    if (d1 < exitDist) {
      exitDist = d1;
      exitIndex = i;
    }
  }
  const entryArc = main[entryIndex].arc;
  const exitArc = main[exitIndex].arc;

  /** The loop sample nearest the start point: the start/finish line. */
  let startIndex = 0;
  let startDist = Infinity;
  for (let i = 0; i < main.length; i += 1) {
    const d = Math.hypot(main[i].x - TRACK_POINTS[0][0], main[i].y - TRACK_POINTS[0][1]);
    if (d < startDist) {
      startDist = d;
      startIndex = i;
    }
  }

  /** Locate a kart: its nearest loop sample, its alley sample when close,
   *  and whether it is off the road. `hint` is its last loop index. */
  function locate(x, y, hint) {
    const near = nearestIndex(main, x, y, hint);
    const sample = main[near.index];
    let onAlley = false;
    let alleyIndex = -1;
    let alleyDist = Infinity;
    for (let i = 0; i < alleySamples.length; i += 1) {
      const s = alleySamples[i];
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < alleyDist) {
        alleyDist = d;
        alleyIndex = i;
      }
    }
    if (alleyDist < ALLEY_HALF + 6) onAlley = true;
    const half = onAlley ? ALLEY_HALF : ROAD_HALF;
    return {
      index: near.index,
      sample,
      dist: near.dist,
      offRoad: near.dist > half && !(onAlley && alleyDist <= ALLEY_HALF),
      alleyIndex,
      alleyDist,
      nearAlley: alleyDist < ALLEY_HALF + 26,
    };
  }

  /** A kart's forward progress along the loop, counting the alley as a
   *  jump from its entry arc to its exit arc. */
  function effectiveArc(onAlley, loopArc, alleyArc) {
    if (!onAlley) return loopArc;
    return entryArc + alleyArc;
  }

  /** The grid slot for kart `slot` (0-7): two columns behind the line. */
  function gridSlot(slot) {
    const row = Math.floor(slot / 2);
    const col = slot % 2;
    const base = main[startIndex];
    const back = 36 + row * 46;
    // Column 0 sits on the inside of the first bend, so the pole kart
    // (slot 0, the player) starts on the racing line, not the long way round.
    const side = col === 0 ? 26 : -26;
    const sin = Math.sin(base.angle);
    const cos = Math.cos(base.angle);
    return {
      x: base.x - cos * back - sin * side,
      y: base.y - sin * back + cos * side,
      angle: base.angle,
    };
  }

  /** The loop sample `ahead` pixels past arc `arc` (wrapping the lap). */
  function sampleAhead(arc, ahead) {
    const target = (arc + ahead) % loop.total;
    let lo = 0;
    let hi = main.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (main[mid].arc < target) lo = mid + 1;
      else hi = mid;
    }
    return main[lo % main.length];
  }

  /** How sharp the road ahead is: the turn between now and `ahead` pixels on. */
  function turnAhead(arc, ahead) {
    const a = sampleAhead(arc, 0).angle;
    const b = sampleAhead(arc, ahead).angle;
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  return {
    main,
    alleySamples,
    total: loop.total,
    alleyTotal: alley.total,
    entryIndex,
    exitIndex,
    entryArc,
    exitArc,
    startIndex,
    startArc: main[startIndex].arc,
    locate,
    effectiveArc,
    gridSlot,
    sampleAhead,
    turnAhead,
  };
}
