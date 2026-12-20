/**
 * Interactive Background Particle Simulation
 *
 * Optimized with flat TypedArrays, O(N) linked-list uniform spatial grids
 * for both force interactions and line rendering, color-bucketed canvas path
 * batching, fast startup pre-warming, and live parameter controls.
 */
(() => {
  const canvas = document.getElementById('simulationCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const PARTICLE_COLORS = ['#FFA07A', '#98FB98', '#ADD8E6', '#FFD700'];
  const PARTICLE_COLOR_NAMES = ['Coral', 'Mint', 'Sky', 'Gold'];
  const NUM_TYPES = 4;

  const MAX_LINE_DISTANCE = 40;
  const MAX_LINE_DIST_SQ = MAX_LINE_DISTANCE * MAX_LINE_DISTANCE;
  const PARTICLE_SIZE = 4;
  const FORCE_THRESHOLD = 200;
  const FORCE_THRESHOLD_SQ = FORCE_THRESHOLD * FORCE_THRESHOLD;
  const MIN_FORCE_DIST = PARTICLE_SIZE * 2;
  const MIN_FORCE_DIST_SQ = MIN_FORCE_DIST * MIN_FORCE_DIST;
  const FORCE_SCALE = 0.0005;
  const MAX_SPEED = 2;
  const MAX_SPEED_SQ = MAX_SPEED * MAX_SPEED;
  const DECELERATION_FACTOR = 0.95;
  const INTER_TYPE_FORCE_STRENGTH = 0.01;
  const INTER_TYPE_MAX_DISTANCE = 120;
  const INV_INTER_TYPE_MAX_DIST = 1 / INTER_TYPE_MAX_DISTANCE;
  const BASIC_REPULSIVE_FORCE_STRENGTH = 0.1;
  const BASIC_REPULSIVE_MAX_DISTANCE = 10;
  const INV_BASIC_REPULSIVE_MAX_DIST = 1 / BASIC_REPULSIVE_MAX_DISTANCE;
  const MAX_MOUSE_FORCE = 200;
  const DEFAULT_MOUSE_FORCE_NORM = -0.7;
  const MOUSE_EFFECT_RADIUS = 120;
  const MOUSE_EFFECT_RADIUS_SQ = MOUSE_EFFECT_RADIUS * MOUSE_EFFECT_RADIUS;
  const TEXT_REPEL_MARGIN = 18;
  const TEXT_REPEL_MARGIN_SQ = TEXT_REPEL_MARGIN * TEXT_REPEL_MARGIN;
  const TEXT_REPEL_STRENGTH = 0.085;
  const TEXT_INNER_STRENGTH = 0.11;
  const PARTICLE_DENSITY = 0.0003;

  const MIN_RANDOM_SCALE = 0.35;
  const MAX_RANDOM_SCALE = 1.0;
  const PREWARM_STEPS = 220;
  const PREWARM_MAX_MS = 32;
  const TWO_PI = Math.PI * 2;

  // Tunable rule state: baseMatrix values in [-1, 1], multiplied by scalingFactor
  const baseMatrix = new Float32Array(NUM_TYPES * NUM_TYPES);
  const effectiveMatrix = new Float32Array(NUM_TYPES * NUM_TYPES);
  let scalingFactor = 0.7;
  let mouseForceNorm = DEFAULT_MOUSE_FORCE_NORM;

  function syncEffectiveMatrix() {
    for (let k = 0; k < 16; k++) {
      effectiveMatrix[k] = baseMatrix[k] * scalingFactor;
    }
  }

  function randomizeRules() {
    scalingFactor =
      MIN_RANDOM_SCALE +
      Math.random() * (MAX_RANDOM_SCALE - MIN_RANDOM_SCALE);
    for (let k = 0; k < 16; k++) {
      baseMatrix[k] = Math.random() * 2 - 1;
    }
    syncEffectiveMatrix();
  }

  randomizeRules();

  // Particle SOA (Structure of Arrays) storage
  let count = 0;
  let capacity = 0;
  let px = new Float32Array(0);
  let py = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let ptype = new Uint8Array(0);
  let gridNext = new Int32Array(0);

  function ensureCapacity(required) {
    if (required <= capacity) return;
    let nextCap = Math.max(256, capacity || 256);
    while (nextCap < required) nextCap *= 2;

    const nextPx = new Float32Array(nextCap);
    const nextPy = new Float32Array(nextCap);
    const nextVx = new Float32Array(nextCap);
    const nextVy = new Float32Array(nextCap);
    const nextType = new Uint8Array(nextCap);

    if (count > 0) {
      nextPx.set(px.subarray(0, count));
      nextPy.set(py.subarray(0, count));
      nextVx.set(vx.subarray(0, count));
      nextVy.set(vy.subarray(0, count));
      nextType.set(ptype.subarray(0, count));
    }

    px = nextPx;
    py = nextPy;
    vx = nextVx;
    vy = nextVy;
    ptype = nextType;
    gridNext = new Int32Array(nextCap);
    capacity = nextCap;
  }

  // Uniform spatial grids for O(N) neighbor queries
  const INV_FORCE_CELL = 1 / FORCE_THRESHOLD;
  const INV_LINE_CELL = 1 / MAX_LINE_DISTANCE;
  let forceCols = 1;
  let forceRows = 1;
  let forceGridHead = new Int32Array(1);
  let lineCols = 1;
  let lineRows = 1;
  let lineGridHead = new Int32Array(1);

  function rebuildGridDimensions() {
    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);

    forceCols = Math.max(1, Math.ceil(w * INV_FORCE_CELL));
    forceRows = Math.max(1, Math.ceil(h * INV_FORCE_CELL));
    if (forceGridHead.length < forceCols * forceRows) {
      forceGridHead = new Int32Array(forceCols * forceRows);
    }

    lineCols = Math.max(1, Math.ceil(w * INV_LINE_CELL));
    lineRows = Math.max(1, Math.ceil(h * INV_LINE_CELL));
    if (lineGridHead.length < lineCols * lineRows) {
      lineGridHead = new Int32Array(lineCols * lineRows);
    }
  }

  // Precomputed color buckets for batched line rendering (64 green + 1 white + 64 red = 129)
  const BUCKET_LEVELS = 64;
  const WHITE_BUCKET = BUCKET_LEVELS;
  const TOTAL_BUCKETS = BUCKET_LEVELS * 2 + 1;
  const BUCKET_COLORS = new Array(TOTAL_BUCKETS);

  for (let l = 0; l < BUCKET_LEVELS; l++) {
    const c = Math.max(0, 251 - l * 4);
    BUCKET_COLORS[l] = `rgb(${c}, 255, ${c})`;
    BUCKET_COLORS[WHITE_BUCKET + 1 + l] = `rgb(255, ${c}, ${c})`;
  }
  BUCKET_COLORS[WHITE_BUCKET] = 'rgb(255, 255, 255)';

  const bucketCounts = new Int32Array(TOTAL_BUCKETS);
  const bucketCoords = new Array(TOTAL_BUCKETS);
  for (let b = 0; b < TOTAL_BUCKETS; b++) {
    bucketCoords[b] = new Float32Array(128);
  }

  function pushLineSegment(bucket, x1, y1, x2, y2) {
    let coords = bucketCoords[bucket];
    const idx = bucketCounts[bucket];
    if (idx + 4 > coords.length) {
      const grown = new Float32Array(coords.length * 2);
      grown.set(coords);
      coords = grown;
      bucketCoords[bucket] = grown;
    }
    coords[idx] = x1;
    coords[idx + 1] = y1;
    coords[idx + 2] = x2;
    coords[idx + 3] = y2;
    bucketCounts[bucket] = idx + 4;
  }

  function bucketForDelta(delta, isPositive) {
    if (delta < 2) return WHITE_BUCKET;
    const clamped = delta > 255 ? 255 : delta;
    const level = Math.min(BUCKET_LEVELS - 1, (clamped - 2) >> 2);
    return isPositive ? level : WHITE_BUCKET + 1 + level;
  }

  const mouse = { x: undefined, y: undefined };

  // Cached document-space glyph bounding boxes for silent title outline repulsion
  const measureRange =
    typeof document.createRange === 'function' ? document.createRange() : null;
  let obstacleRects = new Float32Array(64); // [docCx, docCy, hx, hy, ...]
  let obstacleCount = 0;
  let obsDocMinX = 0;
  let obsDocMinY = 0;
  let obsDocMaxX = 0;
  let obsDocMaxY = 0;
  let obstaclesDirty = true;
  let pageScrollX = window.scrollX || 0;
  let pageScrollY = window.scrollY || 0;

  function pushObstacleRect(cx, cy, hx, hy) {
    const idx = obstacleCount * 4;
    if (idx + 4 > obstacleRects.length) {
      const grown = new Float32Array(obstacleRects.length * 2);
      grown.set(obstacleRects);
      obstacleRects = grown;
    }
    obstacleRects[idx] = cx;
    obstacleRects[idx + 1] = cy;
    obstacleRects[idx + 2] = hx;
    obstacleRects[idx + 3] = hy;
    obstacleCount++;

    const left = cx - hx - TEXT_REPEL_MARGIN;
    const right = cx + hx + TEXT_REPEL_MARGIN;
    const top = cy - hy - TEXT_REPEL_MARGIN;
    const bottom = cy + hy + TEXT_REPEL_MARGIN;
    if (left < obsDocMinX) obsDocMinX = left;
    if (right > obsDocMaxX) obsDocMaxX = right;
    if (top < obsDocMinY) obsDocMinY = top;
    if (bottom > obsDocMaxY) obsDocMaxY = bottom;
  }

  function refreshTextObstacles() {
    obstaclesDirty = false;
    obstacleCount = 0;
    obsDocMinX = Infinity;
    obsDocMinY = Infinity;
    obsDocMaxX = -Infinity;
    obsDocMaxY = -Infinity;

    if (typeof document.querySelectorAll !== 'function') return;

    pageScrollX = window.scrollX || 0;
    pageScrollY = window.scrollY || 0;

    const navEl =
      typeof document.querySelector === 'function'
        ? document.querySelector('nav')
        : null;
    const includeNav =
      !navEl ||
      typeof window.getComputedStyle !== 'function' ||
      window.getComputedStyle(navEl).position !== 'fixed';

    const selector = includeNav
      ? '.header-content h1, .header-content p, nav a, .section-heading'
      : '.header-content h1, .header-content p, .section-heading';

    const elements = document.querySelectorAll(selector);
    for (let e = 0; e < elements.length; e++) {
      const el = elements[e];
      let rects;
      if (measureRange) {
        measureRange.selectNodeContents(el);
        rects = measureRange.getClientRects();
      } else if (typeof el.getBoundingClientRect === 'function') {
        rects = [el.getBoundingClientRect()];
      } else {
        continue;
      }

      for (let r = 0; r < rects.length; r++) {
        const rect = rects[r];
        if (rect.width < 2 || rect.height < 2) continue;
        const cx = (rect.left + rect.right) * 0.5 + pageScrollX;
        const cy = (rect.top + rect.bottom) * 0.5 + pageScrollY;
        // Pad slightly so stacked lines (title + subtitle) fuse with no seam trap
        const hx = rect.width * 0.5 + 4;
        const hy = rect.height * 0.45 + 4;
        pushObstacleRect(cx, cy, hx, hy);
      }
    }
  }

  function isPointInsideAnyObstacleDoc(docX, docY) {
    const rectLen = obstacleCount * 4;
    for (let k = 0; k < rectLen; k += 4) {
      if (
        Math.abs(docX - obstacleRects[k]) <= obstacleRects[k + 2] &&
        Math.abs(docY - obstacleRects[k + 1]) <= obstacleRects[k + 3]
      ) {
        return true;
      }
    }
    return false;
  }

  function escapeDistanceFromUnionDoc(docX, docY, dirX, dirY) {
    let probeX = docX;
    let probeY = docY;
    let total = 0;
    const rectLen = obstacleCount * 4;

    for (let pass = 0; pass < obstacleCount; pass++) {
      let advanced = false;
      for (let k = 0; k < rectLen; k += 4) {
        const cx = obstacleRects[k];
        const cy = obstacleRects[k + 1];
        const hx = obstacleRects[k + 2];
        const hy = obstacleRects[k + 3];
        if (
          Math.abs(probeX - cx) <= hx &&
          Math.abs(probeY - cy) <= hy
        ) {
          let step = 0;
          if (dirX > 0) step = cx + hx - probeX + 0.5;
          else if (dirX < 0) step = probeX - (cx - hx) + 0.5;
          else if (dirY > 0) step = cy + hy - probeY + 0.5;
          else step = probeY - (cy - hy) + 0.5;

          probeX += dirX * step;
          probeY += dirY * step;
          total += step;
          advanced = true;
        }
      }
      if (!advanced) break;
    }
    return total;
  }

  function applyTextRepulsion() {
    if (obstaclesDirty) {
      refreshTextObstacles();
    }
    if (obstacleCount === 0) return;

    const sx = pageScrollX;
    const sy = pageScrollY;
    const minX = obsDocMinX - sx;
    const maxX = obsDocMaxX - sx;
    const minY = obsDocMinY - sy;
    const maxY = obsDocMaxY - sy;
    const w = canvas.width;
    const h = canvas.height;

    if (maxX < 0 || minX > w || maxY < 0 || minY > h) return;

    const invMargin = 1 / TEXT_REPEL_MARGIN;
    const rectLen = obstacleCount * 4;

    for (let i = 0; i < count; i++) {
      const x = px[i];
      const y = py[i];
      if (y > maxY || y < minY || x < minX || x > maxX) continue;

      const docX = x + sx;
      const docY = y + sy;

      if (isPointInsideAnyObstacleDoc(docX, docY)) {
        // Escape out of the union of stacked title/subtitle boxes along shortest exit ray
        const dLeft = escapeDistanceFromUnionDoc(docX, docY, -1, 0);
        const dRight = escapeDistanceFromUnionDoc(docX, docY, 1, 0);
        const dUp = escapeDistanceFromUnionDoc(docX, docY, 0, -1);
        const dDown = escapeDistanceFromUnionDoc(docX, docY, 0, 1);
        const best = Math.min(dLeft, dRight, dUp, dDown);

        if (best === dUp) vy[i] -= TEXT_INNER_STRENGTH;
        else if (best === dDown) vy[i] += TEXT_INNER_STRENGTH;
        else if (best === dLeft) vx[i] -= TEXT_INNER_STRENGTH;
        else vx[i] += TEXT_INNER_STRENGTH;
        continue;
      }

      let pushX = 0;
      let pushY = 0;

      for (let k = 0; k < rectLen; k += 4) {
        const ox = docX - obstacleRects[k];
        const oy = docY - obstacleRects[k + 1];
        const hx = obstacleRects[k + 2];
        const hy = obstacleRects[k + 3];

        if (
          Math.abs(ox) >= hx + TEXT_REPEL_MARGIN ||
          Math.abs(oy) >= hy + TEXT_REPEL_MARGIN
        ) {
          continue;
        }

        const clampedX = ox < -hx ? -hx : ox > hx ? hx : ox;
        const clampedY = oy < -hy ? -hy : oy > hy ? hy : oy;
        const dx = ox - clampedX;
        const dy = oy - clampedY;
        const distSq = dx * dx + dy * dy;

        if (distSq < TEXT_REPEL_MARGIN_SQ && distSq > 1e-4) {
          const dist = Math.sqrt(distSq);
          const mag =
            (TEXT_REPEL_STRENGTH * (TEXT_REPEL_MARGIN - dist) * invMargin) /
            dist;
          pushX += dx * mag;
          pushY += dy * mag;
        }
      }

      vx[i] += pushX;
      vy[i] += pushY;
    }
  }

  function calculateDesiredParticleCount() {
    return Math.max(
      16,
      Math.round(window.innerWidth * window.innerHeight * PARTICLE_DENSITY)
    );
  }

  function spawnParticle(index, width, height) {
    ptype[index] = (Math.random() * NUM_TYPES) | 0;
    let x = Math.random() * width;
    let y = Math.random() * height;
    if (obstacleCount > 0) {
      for (let attempt = 0; attempt < 5; attempt++) {
        if (!isPointInsideAnyObstacleDoc(x + pageScrollX, y + pageScrollY)) {
          break;
        }
        x = Math.random() * width;
        y = Math.random() * height;
      }
    }
    px[index] = x;
    py[index] = y;
    vx[index] = 0;
    vy[index] = 0;
  }

  function initParticles(resetAll = false) {
    if (obstaclesDirty) {
      refreshTextObstacles();
    }
    const desiredCount = calculateDesiredParticleCount();
    ensureCapacity(desiredCount);
    const w = canvas.width;
    const h = canvas.height;

    if (resetAll) {
      for (let i = 0; i < desiredCount; i++) {
        spawnParticle(i, w, h);
      }
      count = desiredCount;
      return;
    }

    if (count < desiredCount) {
      for (let i = count; i < desiredCount; i++) {
        spawnParticle(i, w, h);
      }
    } else if (desiredCount < count) {
      for (let i = 0; i < desiredCount; i++) {
        if (px[i] >= w) px[i] = px[i] % w;
        if (py[i] >= h) py[i] = py[i] % h;
      }
    }
    count = desiredCount;
  }

  function populateGrid(head, cols, rows, invCell) {
    const totalCells = cols * rows;
    head.fill(-1, 0, totalCells);
    const maxCol = cols - 1;
    const maxRow = rows - 1;

    for (let i = 0; i < count; i++) {
      let cx = (px[i] * invCell) | 0;
      let cy = (py[i] * invCell) | 0;
      if (cx < 0) cx = 0;
      else if (cx > maxCol) cx = maxCol;
      if (cy < 0) cy = 0;
      else if (cy > maxRow) cy = maxRow;

      const cell = cy * cols + cx;
      gridNext[i] = head[cell];
      head[cell] = i;
    }
  }

  function applyForcePair(a, b) {
    const i = a < b ? a : b;
    const j = a < b ? b : a;
    const dx = px[j] - px[i];
    const dy = py[j] - py[i];
    const distSq = dx * dx + dy * dy;

    if (distSq < FORCE_THRESHOLD_SQ && distSq > MIN_FORCE_DIST_SQ) {
      const f =
        (effectiveMatrix[(ptype[i] << 2) | ptype[j]] * FORCE_SCALE) /
        Math.sqrt(distSq);
      const fx = dx * f;
      const fy = dy * f;
      vx[i] += fx;
      vy[i] += fy;
      vx[j] -= fx;
      vy[j] -= fy;
    }
  }

  function applyCellCrossForces(headA, headB) {
    for (let p = headA; p !== -1; p = gridNext[p]) {
      for (let q = headB; q !== -1; q = gridNext[q]) {
        applyForcePair(p, q);
      }
    }
  }

  function applyForces(includeMouse) {
    populateGrid(forceGridHead, forceCols, forceRows, INV_FORCE_CELL);

    const cols = forceCols;
    const rows = forceRows;
    const head = forceGridHead;

    for (let cy = 0; cy < rows; cy++) {
      const rowOffset = cy * cols;
      const hasNextRow = cy + 1 < rows;

      for (let cx = 0; cx < cols; cx++) {
        const cellIdx = rowOffset + cx;
        const first = head[cellIdx];
        if (first === -1) continue;

        for (let p = first; p !== -1; p = gridNext[p]) {
          for (let q = gridNext[p]; q !== -1; q = gridNext[q]) {
            applyForcePair(p, q);
          }
        }

        if (cx + 1 < cols) {
          const rightHead = head[cellIdx + 1];
          if (rightHead !== -1) applyCellCrossForces(first, rightHead);
        }

        if (hasNextRow) {
          if (cx > 0) {
            const blHead = head[cellIdx + cols - 1];
            if (blHead !== -1) applyCellCrossForces(first, blHead);
          }
          const bHead = head[cellIdx + cols];
          if (bHead !== -1) applyCellCrossForces(first, bHead);

          if (cx + 1 < cols) {
            const brHead = head[cellIdx + cols + 1];
            if (brHead !== -1) applyCellCrossForces(first, brHead);
          }
        }
      }
    }

    applyTextRepulsion();

    if (
      includeMouse &&
      mouse.x !== undefined &&
      mouse.y !== undefined &&
      Math.abs(mouseForceNorm) >= 0.005
    ) {
      const mx = mouse.x;
      const my = mouse.y;
      // Negative mouseForceNorm repels (+mdx), positive attracts (-mdx)
      const mouseScale = -mouseForceNorm * MAX_MOUSE_FORCE * FORCE_SCALE;

      for (let i = 0; i < count; i++) {
        const mdx = px[i] - mx;
        const mdy = py[i] - my;
        const mDistSq = mdx * mdx + mdy * mdy;

        if (mDistSq < MOUSE_EFFECT_RADIUS_SQ && mDistSq > 1) {
          const factor = mouseScale / Math.sqrt(mDistSq);
          vx[i] += mdx * factor;
          vy[i] += mdy * factor;
        }
      }
    }
  }

  function updateSimulation() {
    const w = canvas.width;
    const h = canvas.height;
    if (w <= 0 || h <= 0) return;

    for (let i = 0; i < count; i++) {
      let svx = vx[i];
      let svy = vy[i];
      if (svx * svx + svy * svy > MAX_SPEED_SQ) {
        svx *= DECELERATION_FACTOR;
        svy *= DECELERATION_FACTOR;
        vx[i] = svx;
        vy[i] = svy;
      }

      let x = px[i] + svx;
      let y = py[i] + svy;

      if (x < 0) x += w;
      else if (x > w) x -= w;
      if (y < 0) y += h;
      else if (y > h) y -= h;

      px[i] = x;
      py[i] = y;
    }
  }

  function prewarmSimulation() {
    const deadline = performance.now() + PREWARM_MAX_MS;
    for (let step = 0; step < PREWARM_STEPS; step++) {
      applyForces(false);
      updateSimulation();
      if ((step & 15) === 15 && performance.now() >= deadline) {
        break;
      }
    }
  }

  function collectLinePair(a, b) {
    const i = a < b ? a : b;
    const j = a < b ? b : a;
    const x1 = px[i];
    const y1 = py[i];
    const x2 = px[j];
    const y2 = py[j];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distSq = dx * dx + dy * dy;

    if (distSq < MAX_LINE_DIST_SQ) {
      const distance = Math.sqrt(distSq);
      let forceValue =
        (INTER_TYPE_MAX_DISTANCE - distance) *
        INV_INTER_TYPE_MAX_DIST *
        effectiveMatrix[(ptype[i] << 2) | ptype[j]] *
        INTER_TYPE_FORCE_STRENGTH;

      if (distance < BASIC_REPULSIVE_MAX_DISTANCE) {
        forceValue -=
          (BASIC_REPULSIVE_MAX_DISTANCE - distance) *
          INV_BASIC_REPULSIVE_MAX_DIST *
          BASIC_REPULSIVE_FORCE_STRENGTH;
      }

      const normalized =
        forceValue < -1 ? -1 : forceValue > 1 ? 1 : forceValue;
      const scaled = normalized * 144;
      const delta = Math.round(255 * Math.abs(scaled));
      const bucket = bucketForDelta(delta, scaled >= 0);
      pushLineSegment(bucket, x1, y1, x2, y2);
    }
  }

  function collectCellCrossLines(headA, headB) {
    for (let p = headA; p !== -1; p = gridNext[p]) {
      for (let q = headB; q !== -1; q = gridNext[q]) {
        collectLinePair(p, q);
      }
    }
  }

  function renderParticles() {
    bucketCounts.fill(0);
    populateGrid(lineGridHead, lineCols, lineRows, INV_LINE_CELL);

    const cols = lineCols;
    const rows = lineRows;
    const head = lineGridHead;

    for (let cy = 0; cy < rows; cy++) {
      const rowOffset = cy * cols;
      const hasNextRow = cy + 1 < rows;

      for (let cx = 0; cx < cols; cx++) {
        const cellIdx = rowOffset + cx;
        const first = head[cellIdx];
        if (first === -1) continue;

        for (let p = first; p !== -1; p = gridNext[p]) {
          for (let q = gridNext[p]; q !== -1; q = gridNext[q]) {
            collectLinePair(p, q);
          }
        }

        if (cx + 1 < cols) {
          const rightHead = head[cellIdx + 1];
          if (rightHead !== -1) collectCellCrossLines(first, rightHead);
        }

        if (hasNextRow) {
          if (cx > 0) {
            const blHead = head[cellIdx + cols - 1];
            if (blHead !== -1) collectCellCrossLines(first, blHead);
          }
          const bHead = head[cellIdx + cols];
          if (bHead !== -1) collectCellCrossLines(first, bHead);

          if (cx + 1 < cols) {
            const brHead = head[cellIdx + cols + 1];
            if (brHead !== -1) collectCellCrossLines(first, brHead);
          }
        }
      }
    }

    if (
      mouse.x !== undefined &&
      mouse.y !== undefined &&
      Math.abs(mouseForceNorm) >= 0.005
    ) {
      const mx = mouse.x;
      const my = mouse.y;
      const isMouseAttract = mouseForceNorm > 0;
      const lineStrength = (2550 * Math.abs(mouseForceNorm)) / 0.7;

      for (let i = 0; i < count; i++) {
        const x = px[i];
        const y = py[i];
        const dx = x - mx;
        const dy = y - my;
        const distSq = dx * dx + dy * dy;

        if (distSq < MOUSE_EFFECT_RADIUS_SQ) {
          const dist = Math.sqrt(distSq);
          const delta = dist > 0 ? Math.round(lineStrength / dist) : 255;
          const bucket = bucketForDelta(delta, isMouseAttract);
          pushLineSegment(bucket, mx, my, x, y);
        }
      }
    }

    // Draw all connection & mouse lines grouped by quantized color bucket
    for (let b = 0; b < TOTAL_BUCKETS; b++) {
      const len = bucketCounts[b];
      if (len === 0) continue;
      const coords = bucketCoords[b];
      ctx.strokeStyle = BUCKET_COLORS[b];
      ctx.beginPath();
      for (let k = 0; k < len; k += 4) {
        ctx.moveTo(coords[k], coords[k + 1]);
        ctx.lineTo(coords[k + 2], coords[k + 3]);
      }
      ctx.stroke();
    }

    // Draw all particles in 4 batched path fills (one per color type)
    for (let t = 0; t < NUM_TYPES; t++) {
      ctx.fillStyle = PARTICLE_COLORS[t];
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        if (ptype[i] !== t) continue;
        const x = px[i];
        const y = py[i];
        ctx.moveTo(x + PARTICLE_SIZE, y);
        ctx.arc(x, y, PARTICLE_SIZE, 0, TWO_PI);
      }
      ctx.fill();
    }
  }

  // Pointer tracking without layout thrashing
  window.addEventListener(
    'mousemove',
    (event) => {
      if (
        event.target &&
        event.target.closest &&
        event.target.closest('#simDrawer')
      ) {
        mouse.x = undefined;
        mouse.y = undefined;
        return;
      }
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    mouse.x = undefined;
    mouse.y = undefined;
  });

  function resizeCanvas(isInitial = false) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    obstaclesDirty = true;
    rebuildGridDimensions();
    initParticles(isInitial);
    if (isInitial) {
      prewarmSimulation();
    }
  }

  window.addEventListener('resize', () => resizeCanvas(false));

  window.addEventListener(
    'scroll',
    () => {
      pageScrollX = window.scrollX || 0;
      pageScrollY = window.scrollY || 0;
    },
    { passive: true }
  );

  document.addEventListener('DOMContentLoaded', () => {
    obstaclesDirty = true;
    const pageContentEl = document.getElementById('pageContent');
    if (pageContentEl && typeof MutationObserver === 'function') {
      const observer = new MutationObserver(() => {
        obstaclesDirty = true;
      });
      observer.observe(pageContentEl, { childList: true });
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      obstaclesDirty = true;
    });
  }

  // Right-side pop-out parameter panel setup
  function initControlDrawer() {
    const drawer = document.getElementById('simDrawer');
    const toggleBtn = document.getElementById('simDrawerToggle');
    const matrixContainer = document.getElementById('simMatrixGrid');
    const scaleInput = document.getElementById('simForceScale');
    const scaleValue = document.getElementById('simForceScaleValue');
    const mouseForceInput = document.getElementById('simMouseForce');
    const mouseForceValue = document.getElementById('simMouseForceValue');
    const randomizeBtn = document.getElementById('simRandomizeBtn');
    const respawnBtn = document.getElementById('simRespawnBtn');

    if (!drawer || !toggleBtn || !matrixContainer) return;

    const cellElements = new Array(16);
    const cellValueSpans = new Array(16);

    function formatSignedValue(val) {
      if (Math.abs(val) < 0.005) return '0.00';
      return (val > 0 ? '+' : '') + val.toFixed(2);
    }

    function applyCellVisual(index, val) {
      const cellEl = cellElements[index];
      const valSpan = cellValueSpans[index];
      if (!cellEl || !valSpan) return;

      const clamped = Math.max(-1, Math.min(1, val));
      const mag = Math.abs(clamped);
      valSpan.textContent = formatSignedValue(clamped);
      cellEl.setAttribute('aria-valuenow', clamped.toFixed(2));

      if (mag < 0.03) {
        cellEl.style.backgroundColor = 'rgba(255, 255, 255, 0.82)';
        cellEl.style.borderColor = 'rgba(0, 0, 0, 0.12)';
        cellEl.style.color = '#555555';
      } else if (clamped > 0) {
        const alpha = (0.1 + mag * 0.42).toFixed(3);
        const borderAlpha = (0.2 + mag * 0.45).toFixed(3);
        cellEl.style.backgroundColor = `rgba(46, 184, 87, ${alpha})`;
        cellEl.style.borderColor = `rgba(30, 140, 62, ${borderAlpha})`;
        cellEl.style.color = '#124a22';
      } else {
        const alpha = (0.1 + mag * 0.42).toFixed(3);
        const borderAlpha = (0.2 + mag * 0.45).toFixed(3);
        cellEl.style.backgroundColor = `rgba(235, 77, 75, ${alpha})`;
        cellEl.style.borderColor = `rgba(196, 52, 50, ${borderAlpha})`;
        cellEl.style.color = '#611615';
      }
    }

    function syncControlsFromState() {
      for (let k = 0; k < 16; k++) {
        applyCellVisual(k, baseMatrix[k]);
      }
      if (scaleInput) {
        scaleInput.value = scalingFactor.toFixed(2);
      }
      if (scaleValue) {
        scaleValue.textContent = scalingFactor.toFixed(2);
      }
      if (mouseForceInput) {
        mouseForceInput.value = mouseForceNorm.toFixed(2);
      }
      if (mouseForceValue) {
        mouseForceValue.textContent = formatSignedValue(mouseForceNorm);
      }
    }

    function updateMatrixEntry(index, nextValue) {
      const clamped = Math.max(-1, Math.min(1, nextValue));
      baseMatrix[index] = clamped;
      effectiveMatrix[index] = clamped * scalingFactor;
      applyCellVisual(index, clamped);
    }

    function bindStepButton(btn, index, delta) {
      let holdTimeout = null;
      let holdInterval = null;

      const clearHold = () => {
        if (holdTimeout !== null) {
          clearTimeout(holdTimeout);
          holdTimeout = null;
        }
        if (holdInterval !== null) {
          clearInterval(holdInterval);
          holdInterval = null;
        }
      };

      const stepOnce = () => {
        const stepped = Math.round((baseMatrix[index] + delta) * 100) / 100;
        updateMatrixEntry(index, stepped);
      };

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        e.stopPropagation();
        stepOnce();
        clearHold();
        holdTimeout = setTimeout(() => {
          holdInterval = setInterval(stepOnce, 85);
        }, 320);
      });

      btn.addEventListener('pointerup', clearHold);
      btn.addEventListener('pointercancel', clearHold);
      btn.addEventListener('pointerleave', clearHold);
      btn.addEventListener('blur', clearHold);
      btn.addEventListener('dblclick', (e) => e.stopPropagation());
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          stepOnce();
        }
      });
    }

    // Build 5x5 grid (corner + 4 column headers + 4 rows of [row header + 4 cells])
    matrixContainer.innerHTML = '';

    const corner = document.createElement('div');
    corner.className = 'sim-matrix-corner';
    corner.title = 'Row color interacts with column color';
    corner.textContent = '→';
    matrixContainer.appendChild(corner);

    for (let col = 0; col < NUM_TYPES; col++) {
      const colHeader = document.createElement('div');
      colHeader.className = 'sim-matrix-header';
      const dot = document.createElement('span');
      dot.className = 'sim-color-dot';
      dot.style.backgroundColor = PARTICLE_COLORS[col];
      dot.title = PARTICLE_COLOR_NAMES[col];
      colHeader.appendChild(dot);
      matrixContainer.appendChild(colHeader);
    }

    for (let row = 0; row < NUM_TYPES; row++) {
      const rowHeader = document.createElement('div');
      rowHeader.className = 'sim-matrix-header';
      const dot = document.createElement('span');
      dot.className = 'sim-color-dot';
      dot.style.backgroundColor = PARTICLE_COLORS[row];
      dot.title = PARTICLE_COLOR_NAMES[row];
      rowHeader.appendChild(dot);
      matrixContainer.appendChild(rowHeader);

      for (let col = 0; col < NUM_TYPES; col++) {
        const idx = row * NUM_TYPES + col;
        const pairLabel = `${PARTICLE_COLOR_NAMES[row]} to ${PARTICLE_COLOR_NAMES[col]}`;

        const cell = document.createElement('div');
        cell.className = 'sim-matrix-cell';
        cell.tabIndex = 0;
        cell.setAttribute('role', 'spinbutton');
        cell.setAttribute('aria-valuemin', '-1');
        cell.setAttribute('aria-valuemax', '1');
        cell.setAttribute('aria-label', `${pairLabel} force`);
        cell.title = `${PARTICLE_COLOR_NAMES[row]} → ${PARTICLE_COLOR_NAMES[col]}`;

        const valSpan = document.createElement('span');
        valSpan.className = 'sim-cell-val';
        cell.appendChild(valSpan);

        const controls = document.createElement('div');
        controls.className = 'sim-cell-controls';

        const minusBtn = document.createElement('button');
        minusBtn.type = 'button';
        minusBtn.className = 'sim-cell-step';
        minusBtn.tabIndex = -1;
        minusBtn.textContent = '−';
        minusBtn.setAttribute('aria-label', `Decrease ${pairLabel} force`);
        bindStepButton(minusBtn, idx, -0.1);

        const plusBtn = document.createElement('button');
        plusBtn.type = 'button';
        plusBtn.className = 'sim-cell-step';
        plusBtn.tabIndex = -1;
        plusBtn.textContent = '+';
        plusBtn.setAttribute('aria-label', `Increase ${pairLabel} force`);
        bindStepButton(plusBtn, idx, 0.1);

        controls.appendChild(minusBtn);
        controls.appendChild(plusBtn);
        cell.appendChild(controls);

        let dragStartX = 0;
        let dragStartY = 0;
        let startVal = 0;
        let dragging = false;

        cell.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          e.preventDefault();
          dragging = true;
          dragStartX = e.clientX;
          dragStartY = e.clientY;
          startVal = baseMatrix[idx];
          cell.classList.add('dragging');
          cell.setPointerCapture(e.pointerId);
        });

        cell.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const dx = e.clientX - dragStartX;
          const dy = dragStartY - e.clientY;
          const delta = (dx + dy) * 0.01;
          updateMatrixEntry(idx, startVal + delta);
        });

        const endDrag = (e) => {
          if (!dragging) return;
          dragging = false;
          cell.classList.remove('dragging');
          if (cell.hasPointerCapture(e.pointerId)) {
            cell.releasePointerCapture(e.pointerId);
          }
        };

        cell.addEventListener('pointerup', endDrag);
        cell.addEventListener('pointercancel', endDrag);

        cell.addEventListener('dblclick', (e) => {
          e.preventDefault();
          updateMatrixEntry(idx, 0);
        });

        cell.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            updateMatrixEntry(idx, baseMatrix[idx] + (e.shiftKey ? 0.2 : 0.05));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            updateMatrixEntry(idx, baseMatrix[idx] - (e.shiftKey ? 0.2 : 0.05));
          } else if (e.key === '0') {
            e.preventDefault();
            updateMatrixEntry(idx, 0);
          }
        });

        cellElements[idx] = cell;
        cellValueSpans[idx] = valSpan;
        matrixContainer.appendChild(cell);
      }
    }

    function setDrawerOpen(open) {
      drawer.classList.toggle('open', open);
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    toggleBtn.addEventListener('click', () => {
      setDrawerOpen(!drawer.classList.contains('open'));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        setDrawerOpen(false);
      }
    });

    if (scaleInput) {
      scaleInput.addEventListener('input', () => {
        const nextScale = parseFloat(scaleInput.value);
        if (!Number.isNaN(nextScale)) {
          scalingFactor = Math.max(0.1, Math.min(1.0, nextScale));
          syncEffectiveMatrix();
          if (scaleValue) {
            scaleValue.textContent = scalingFactor.toFixed(2);
          }
        }
      });
    }

    if (mouseForceInput) {
      mouseForceInput.addEventListener('input', () => {
        const nextMouseForce = parseFloat(mouseForceInput.value);
        if (!Number.isNaN(nextMouseForce)) {
          mouseForceNorm = Math.max(-1.0, Math.min(1.0, nextMouseForce));
          if (mouseForceValue) {
            mouseForceValue.textContent = formatSignedValue(mouseForceNorm);
          }
        }
      });
    }

    if (randomizeBtn) {
      randomizeBtn.addEventListener('click', () => {
        randomizeRules();
        syncControlsFromState();
      });
    }

    if (respawnBtn) {
      respawnBtn.addEventListener('click', () => {
        initParticles(true);
        prewarmSimulation();
      });
    }

    syncControlsFromState();
  }

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    applyForces(true);
    updateSimulation();
    renderParticles();
  }

  resizeCanvas(true);
  initControlDrawer();
  animate();
})();
