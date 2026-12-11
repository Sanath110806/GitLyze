import { useEffect, useRef } from 'react';

const TAU = Math.PI * 2;
const LEVELS = 5;
const DEPTHS = [2.7, 3.9, 5.6, 8.1, 11.6];
const SHARE = [0.26, 0.23, 0.2, 0.17, 0.14];
const GROWTH = [1, 1.28, 1.65, 2.15, 2.75];
const FADE = [0.95, 0.72, 0.48, 0.3, 0.18];
const SLOPES = [
  [0.2, -0.74],
  [-0.68, 0.04],
  [0.54, -0.06],
  [-0.22, 0.58],
  [0.74, 0.26],
];

function createRng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function smoother(x) {
  const t = clamp(x, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function ribbonPos(level, s, aspect) {
  const u = -1.28 + 2.56 * s;
  const slope = SLOPES[level];
  const v =
    slope[0] +
    (slope[1] - slope[0]) * s +
    0.1 * Math.sin(s * TAU * 0.7 + level * 2.3) +
    0.045 * Math.sin(s * TAU * 1.9 + level);
  const d = DEPTHS[level] + 0.35 * Math.sin(s * Math.PI * 1.4 + level * 1.9);
  return {
    x: (u * aspect * d) / 4,
    y: (v * d) / 4,
    d,
  };
}

function createShards(totalCount) {
  const next = createRng(1337);
  const shards = [];
  let made = 0;

  for (let level = 0; level < LEVELS; level += 1) {
    const count = level === LEVELS - 1 ? totalCount - made : Math.round(totalCount * SHARE[level]);
    made += count;

    for (let i = 0; i < count; i += 1) {
      const flat = next() * 2 - 1;
      const family = next();
      const poly = [];

      if (family < 0.58) {
        const sp = 0.2 + next() * 0.16;
        poly.push([1, (next() - 0.5) * 0.08]);
        poly.push([-0.55 - next() * 0.25, sp * (0.8 + next() * 0.4)]);
        poly.push([-0.55 - next() * 0.25, -sp * (0.8 + next() * 0.4)]);
      } else {
        const sp = 0.22 + next() * 0.16;
        poly.push([1, 0]);
        poly.push([(next() - 0.3) * 0.5, sp]);
        poly.push([-0.6 - next() * 0.2, (next() - 0.5) * 0.1]);
        poly.push([(next() - 0.3) * 0.5, -sp * (0.8 + next() * 0.4)]);
      }

      shards.push({
        level,
        phase: (i + next()) / Math.max(count, 1),
        lane: Math.sign(flat) * Math.pow(Math.abs(flat), 0.85),
        size: 0.65 + next() * next() * 1.25,
        poly,
        tint: next(),
        bank: (next() - 0.5) * 0.7,
        flutterPhase: next() * TAU,
        flutterSpeed: 0.5 + next() * 0.7,
        driftPhase: [next() * TAU, next() * TAU],
        driftRate: [0.3 + next() * 0.35, 0.25 + next() * 0.35],
        arrive: next(),
        sign: next() < 0.5 ? -1 : 1,
        offsetX: 0,
        offsetY: 0,
        velX: 0,
        velY: 0,
        flash: 0,
        spin: 0,
        spinVel: 0,
        joined: false,
        slotAngle: next() * TAU,
        slotRadius: 45 + 140 * Math.sqrt(next()),
        slotDir: next() < 0.85 ? 1 : -1,
        screenX: 0,
        screenY: 0,
      });
    }
  }
  return shards;
}

function createMarkers() {
  const next = createRng(4242);
  const markers = [];
  for (let level = 0; level < 3; level += 1) {
    const count = level === 0 ? 14 : level === 1 ? 12 : 10;
    for (let i = 0; i < count; i += 1) {
      markers.push({
        level,
        nx: next(),
        ny: next(),
        blinkSeed: next(),
        blinkSpeed: 1.2 + next() * 2.0,
        driftSpeed: 0.006 + next() * 0.008,
      });
    }
  }
  return markers;
}

export function FallbackAeroShards({ subtle = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const shards = createShards(subtle ? 260 : 380);
    const markers = createMarkers();

    let width = 1;
    let height = 1;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let markerDrift = 0;

    const pointer = { x: 0.5, y: 0.5, inside: false, presence: 0 };
    const camera = { yaw: 0, pitch: 0 };
    const rings = [];
    let pressAt = -1;
    let pressPoint = null;
    let holding = false;
    let holdStrength = 0;
    let gatherCenter = { x: 0, y: 0 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    window.addEventListener('resize', resize);

    const onMove = (e) => {
      pointer.x = e.clientX / Math.max(width, 1);
      pointer.y = e.clientY / Math.max(height, 1);
      pointer.inside =
        e.clientX >= 0 && e.clientX <= width && e.clientY >= 0 && e.clientY <= height;
    };

    const onLeave = () => {
      pointer.inside = false;
    };

    const onDown = (e) => {
      if (e.button !== 0) return;
      if (
        e.target instanceof Element &&
        e.target.closest('a, button, input, textarea, select, label, [role="button"]')
      ) {
        return;
      }
      pointer.x = e.clientX / Math.max(width, 1);
      pointer.y = e.clientY / Math.max(height, 1);
      pressAt = clock;
      pressPoint = { x: e.clientX, y: e.clientY };
    };

    const onUp = () => {
      if (pressAt < 0) return;
      if (!holding && pressPoint) {
        rings.push({ x: pressPoint.x, y: pressPoint.y, age: 0 });
        if (rings.length > 4) rings.shift();
      }
      if (holding) {
        for (const shard of shards) {
          if (shard.joined) shard.spinVel += 10 * shard.sign;
        }
      }
      pressAt = -1;
      holding = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);

    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) {
        last = now;
        return;
      }

      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      clock += dt;
      markerDrift += dt * 0.012;

      const aspect = width / Math.max(height, 1);
      const halfH = height * 0.5;
      const focal = halfH * 4;

      pointer.presence += ((pointer.inside ? 1 : 0) - pointer.presence) * (1 - Math.exp(-dt / 0.25));
      const targetYaw = pointer.inside ? (pointer.x - 0.5) * 44 : 0;
      const targetPitch = pointer.inside ? (pointer.y - 0.5) * 26 : 0;
      camera.yaw += (targetYaw - camera.yaw) * (1 - Math.exp(-dt / 0.22));
      camera.pitch += (targetPitch - camera.pitch) * (1 - Math.exp(-dt / 0.22));

      if (pressAt >= 0 && pressPoint && clock - pressAt > 0.18) {
        if (!holding) {
          holding = true;
          gatherCenter = { x: pointer.x * width, y: pointer.y * height };
        }
        holdStrength = Math.min(1, holdStrength + dt / 0.45);
        for (const shard of shards) {
          if (shard.joined || shard.level > 2) continue;
          const dx = shard.screenX - gatherCenter.x;
          const dy = shard.screenY - gatherCenter.y;
          if (dx * dx + dy * dy < 220 * 220) shard.joined = true;
        }
      } else if (holdStrength > 0) {
        holdStrength = Math.max(0, holdStrength - dt / 0.3);
        if (holdStrength === 0) {
          for (const shard of shards) shard.joined = false;
        }
      }

      for (const ring of rings) ring.age += dt;
      while (rings.length && rings[0].age > 2.4) rings.shift();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const mx = pointer.x * width;
      const my = pointer.y * height;

      // Render back-to-front by depth level
      for (let level = LEVELS - 1; level >= 0; level -= 1) {
        const levelFade = FADE[level] * (subtle ? 0.55 : 1);

        // Survey '+' markers for foreground/mid levels
        if (level <= 2) {
          for (const m of markers) {
            if (m.level !== level) continue;
            const px = (((m.nx - markerDrift * (1 + (2 - level) * 0.25)) % 1 + 1) % 1) * width;
            const py = m.ny * height;
            const blink =
              m.blinkSeed < 0.14
                ? 0.45 + 0.55 * Math.sin(clock * m.blinkSpeed + m.blinkSeed * 30)
                : 0.35;
            const dist = Math.hypot(px - mx, py - my);
            const target = pointer.inside && dist < 85 ? 1 - smoother((dist - 24) / 60) : 0;

            const alpha = clamp((0.18 + blink * 0.25 + target * 0.5) * levelFade, 0, 0.85);
            const arm = 3.5 + (2 - level) * 0.7;

            ctx.strokeStyle = `rgba(228, 228, 231, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px - arm, py);
            ctx.lineTo(px + arm, py);
            ctx.moveTo(px, py - arm);
            ctx.lineTo(px, py + arm);
            ctx.stroke();

            if (target > 0.05) {
              const b = arm * 2.4;
              const seg = b * 0.45;
              ctx.strokeStyle = `rgba(255, 255, 255, ${(target * 0.7).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(px - b, py - b + seg);
              ctx.lineTo(px - b, py - b);
              ctx.lineTo(px - b + seg, py - b);

              ctx.moveTo(px + b - seg, py - b);
              ctx.lineTo(px + b, py - b);
              ctx.lineTo(px + b, py - b + seg);

              ctx.moveTo(px - b, py + b - seg);
              ctx.lineTo(px - b, py + b);
              ctx.lineTo(px - b + seg, py + b);

              ctx.moveTo(px + b - seg, py + b);
              ctx.lineTo(px + b, py + b);
              ctx.lineTo(px + b, py + b - seg);
              ctx.stroke();
            }
          }
        }

        // Draw shards at this depth level
        for (const shard of shards) {
          if (shard.level !== level) continue;

          const flowSpeed = 0.024 / (1 + level * 0.22);
          const s0 = (shard.phase + clock * flowSpeed) % 1;
          const p0 = ribbonPos(level, s0, aspect);
          const p1 = ribbonPos(level, Math.min(1, s0 + 0.01), aspect);

          const taper = smoother(s0 / 0.12) * smoother((1 - s0) / 0.12);
          const introLocal = clamp((clock - (level * 0.16 + s0 * 0.9 + shard.arrive * 0.12)) / 0.75, 0, 1);
          const appear = smoother(introLocal);
          if (appear <= 0.01 || taper <= 0.01) continue;

          const scaleFactor = focal / p0.d;
          const baseX = width * 0.5 + p0.x * scaleFactor - camera.yaw * (1.2 / (level + 1));
          const baseY = height * 0.5 - p0.y * scaleFactor - camera.pitch * (1.2 / (level + 1));

          // Tangent & normal on screen
          const tx = (p1.x - p0.x) * scaleFactor;
          const ty = -(p1.y - p0.y) * scaleFactor;
          const tl = Math.hypot(tx, ty) || 1;
          const dirX = tx / tl;
          const dirY = ty / tl;
          const perpX = -dirY;
          const perpY = dirX;

          const ribbonWidth = (0.14 + 0.03 * p0.d) * scaleFactor * 0.55;
          const billow =
            Math.sin(s0 * TAU * 1.3 - clock * 0.5 + level * 1.1) *
            0.09 *
            scaleFactor *
            (0.4 + 0.6 * taper);
          const driftX = Math.sin(clock * shard.driftRate[0] + shard.driftPhase[0]) * 6;
          const driftY = Math.sin(clock * shard.driftRate[1] + shard.driftPhase[1]) * 6;

          const homeX = baseX + perpX * (shard.lane * ribbonWidth + billow) + driftX;
          const homeY = baseY + perpY * (shard.lane * ribbonWidth + billow) + driftY;

          let fx = 0;
          let fy = 0;

          if (pointer.presence > 0.01) {
            const dx = homeX + shard.offsetX - mx;
            const dy = homeY + shard.offsetY - my;
            const dist = Math.hypot(dx, dy);
            const reach = 135 / (1 + level * 0.18);
            if (dist < reach && dist > 1) {
              const push = Math.exp(-(dist * dist) / (reach * reach * 0.45)) * pointer.presence * 520;
              fx += (dx / dist) * push;
              fy += (dy / dist) * push;
            }
          }

          if (holdStrength > 0.01 && shard.joined) {
            const orbit = shard.slotAngle + clock * (1.8 / (0.35 + shard.slotRadius / 150)) * shard.slotDir;
            const gx = gatherCenter.x + Math.cos(orbit) * shard.slotRadius;
            const gy = gatherCenter.y + Math.sin(orbit) * shard.slotRadius * 0.72;
            const pull = holdStrength * 26;
            fx += (gx - (homeX + shard.offsetX)) * pull;
            fy += (gy - (homeY + shard.offsetY)) * pull;
          }

          for (const ring of rings) {
            const radius = Math.max(0, ring.age - level * 0.07) * 520;
            const dx = homeX + shard.offsetX - ring.x;
            const dy = homeY + shard.offsetY - ring.y;
            const dist = Math.hypot(dx, dy);
            const life = ring.age / 2.4;
            const band =
              Math.exp(-((dist - radius) * (dist - radius)) / 3600) *
              (1 - life) *
              (1 - life);
            if (band > 0.02 && dist > 1) {
              shard.flash = Math.max(shard.flash, band * 0.9);
              shard.spinVel += band * 12 * shard.sign * dt;
              fx += (dx / dist) * band * 700;
              fy += (dy / dist) * band * 700;
            }
          }

          const stiffness = holdStrength > 0.01 && shard.joined ? 4 : 22;
          shard.velX += (fx - stiffness * shard.offsetX - 7.5 * shard.velX) * dt;
          shard.velY += (fy - stiffness * shard.offsetY - 7.5 * shard.velY) * dt;
          shard.offsetX += shard.velX * dt;
          shard.offsetY += shard.velY * dt;
          shard.spinVel += (-18 * shard.spin - 5 * shard.spinVel) * dt;
          shard.spin += shard.spinVel * dt;
          shard.flash *= Math.exp(-dt / 0.45);

          const cx = homeX + shard.offsetX;
          const cy = homeY + shard.offsetY;
          shard.screenX = cx;
          shard.screenY = cy;

          if (cx < -80 || cx > width + 80 || cy < -80 || cy > height + 80) continue;

          const core = 1 - 0.38 * shard.lane * shard.lane;
          const r = 17 * shard.size * GROWTH[level] * appear * Math.sqrt(taper) * core;
          if (r < 2) continue;

          const angle =
            Math.atan2(dirY, dirX) +
            shard.bank * 0.35 +
            0.22 * Math.sin(s0 * TAU * 1.5 - clock * 0.8 + level) +
            0.08 * Math.sin(clock * shard.flutterSpeed + shard.flutterPhase) +
            shard.spin;

          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const tiltScale = 0.55 + 0.45 * Math.abs(Math.cos(clock * 0.7 + shard.flutterPhase + s0 * 6));

          const shimmer = 0.5 + 0.5 * Math.sin(s0 * TAU * 2.0 + clock * 0.9 + shard.tint * 6);
          const alpha = clamp((0.18 + shimmer * 0.24 + shard.flash * 0.45) * levelFade, 0.04, 0.85);
          const bright = Math.round(170 + shimmer * 65 + shard.flash * 40);
          const mid = Math.round(95 + shard.tint * 45);

          ctx.beginPath();
          for (let k = 0; k < shard.poly.length; k += 1) {
            const lx = shard.poly[k][0] * r;
            const ly = shard.poly[k][1] * r * tiltScale;
            const wx = cx + lx * cosA - ly * sinA;
            const wy = cy + lx * sinA + ly * cosA;
            if (k === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.closePath();

          const grad = ctx.createLinearGradient(
            cx - cosA * r,
            cy - sinA * r,
            cx + cosA * r,
            cy + sinA * r
          );
          grad.addColorStop(0, `rgba(${mid}, ${mid}, ${mid + 8}, ${(alpha * 0.45).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(${bright}, ${bright}, ${Math.min(255, bright + 6)}, ${(alpha * 0.78).toFixed(3)})`);
          grad.addColorStop(1, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);

          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = `rgba(244, 244, 245, ${(alpha * 0.65).toFixed(3)})`;
          ctx.lineWidth = level === 0 ? 1 : 0.75;
          ctx.stroke();
        }
      }

      // Draw expanding pulse rings on click
      for (const ring of rings) {
        const life = ring.age / 2.4;
        const radius = ring.age * 520;
        const alpha = (1 - life) * (1 - life) * 0.28;
        ctx.strokeStyle = `rgba(244, 244, 245, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, radius, 0, TAU);
        ctx.stroke();
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [subtle]);

  return <canvas ref={canvasRef} className="block h-full w-full" />;
}
