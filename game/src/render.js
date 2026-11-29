// TUMBLEWORKS renderer: draws the whole yard on one 2D canvas.
// Sky, hills, ground, the green goal zone, every body by its material kind,
// particles, the build ghost and the selection ring. No images — all vector.

const RenderWorld = {
  /** Paint the static backdrop: sky gradient, sun, clouds, far hills. */
  drawBackdrop(ctx, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    sky.addColorStop(0, '#7ec8f2');
    sky.addColorStop(0.55, '#bfe6f7');
    sky.addColorStop(1, '#ffe9b8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Sun with a soft halo.
    ctx.save();
    ctx.fillStyle = '#ffd94d';
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 40;
    ctx.beginPath(); ctx.arc(860, 84, 34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const clouds = [[120, 90, 1], [420, 60, 0.7], [640, 130, 0.9], [300, 170, 0.55]];
    for (const [cx, cy, s] of clouds) {
      const x = ((cx + time * 0.008 * s) % (WORLD_W + 160)) - 80;
      ctx.beginPath();
      ctx.ellipse(x, cy, 46 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 28 * s, cy + 5 * s, 32 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 30 * s, cy + 6 * s, 28 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills.
    ctx.fillStyle = '#8fc98a';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(180, 430, 360, 505);
    ctx.quadraticCurveTo(560, 570, 760, 480);
    ctx.quadraticCurveTo(880, 440, 960, 500);
    ctx.lineTo(960, WORLD_H); ctx.lineTo(0, WORLD_H);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#6db06a';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(240, 500, 480, 550);
    ctx.quadraticCurveTo(720, 590, 960, 540);
    ctx.lineTo(960, WORLD_H); ctx.lineTo(0, WORLD_H);
    ctx.closePath(); ctx.fill();
  },

  /** Paint the ground slab and any static platform bodies. */
  drawGround(ctx, statics) {
    for (const b of statics) {
      const w = b.bounds.max.x - b.bounds.min.x;
      const h = b.bounds.max.y - b.bounds.min.y;
      const x = b.position.x - w / 2;
      const y = b.position.y - h / 2;
      ctx.save();
      ctx.fillStyle = '#8a5a28';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#5da244';
      ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = '#4c8a38';
      for (let gx = x + 8; gx < x + w - 8; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, y + 10); ctx.lineTo(gx + 5, y + 2); ctx.lineTo(gx + 10, y + 10);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x, y + h - 6, w, 6);
      ctx.restore();
    }
  },

  /** Paint the pulsing green goal zone for launch / chasm levels. */
  drawZone(ctx, zone, time) {
    if (!zone) return;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
    ctx.save();
    ctx.globalAlpha = 0.28 + pulse * 0.12;
    ctx.fillStyle = '#2fae5f';
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#2fae5f';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 0.02;
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#1d7a3e';
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ GREEN ZONE ★', zone.x + zone.w / 2, zone.y + 30);
    ctx.restore();
  },

  /** One physics body, drawn by its part kind with wood grain, rivets, spokes. */
  drawBody(ctx, b, time) {
    const def = PARTS[b.partType] || null;
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    if (b.isStatic && !b.partType) {
      ctx.restore();
      return;
    }
    if (!def) { ctx.restore(); return; }

    const isGold = b.isGolden;
    if (def.kind === 'beam') {
      ctx.fillStyle = isGold ? '#ffd94d' : def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 3;
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 5);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-def.w / 2 + 8, 0); ctx.lineTo(def.w / 2 - 8, 0);
      ctx.stroke();
      if (b.partType === 'steel') {
        ctx.fillStyle = def.dark;
        for (const rx of [-def.w / 2 + 12, def.w / 2 - 12]) {
          ctx.beginPath(); ctx.arc(rx, 0, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (def.kind === 'wheel') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#0e0f12';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, def.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c8ccd2';
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * (def.r - 4), Math.sin(a) * (def.r - 4));
        ctx.stroke();
      }
    } else if (def.kind === 'balloon') {
      ctx.strokeStyle = '#8a5a28';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, def.r * 0.9);
      ctx.quadraticCurveTo(6, def.r + 14, 0, def.r + 26);
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, def.r * 0.85, def.r, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-8, -10, 7, 10, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.moveTo(-6, def.r * 0.85); ctx.lineTo(6, def.r * 0.85); ctx.lineTo(0, def.r + 8);
      ctx.closePath(); ctx.fill();
    } else if (def.kind === 'rocket') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9392b';
      ctx.beginPath();
      ctx.moveTo(-def.w / 2, -def.h / 2 + 10);
      ctx.lineTo(def.w / 2, -def.h / 2 + 10);
      ctx.lineTo(0, -def.h / 2 - 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b6cb0';
      ctx.beginPath(); ctx.arc(0, -4, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.moveTo(-def.w / 2, def.h / 2 - 8); ctx.lineTo(-def.w / 2 - 12, def.h / 2 + 6); ctx.lineTo(-def.w / 2, def.h / 2);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(def.w / 2, def.h / 2 - 8); ctx.lineTo(def.w / 2 + 12, def.h / 2 + 6); ctx.lineTo(def.w / 2, def.h / 2);
      ctx.closePath(); ctx.fill();
      if (b.thrusting) {
        const fl = 18 + Math.random() * 22;
        ctx.fillStyle = '#ff9d2e';
        ctx.beginPath();
        ctx.moveTo(-10, def.h / 2);
        ctx.lineTo(0, def.h / 2 + fl);
        ctx.lineTo(10, def.h / 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe66d';
        ctx.beginPath();
        ctx.moveTo(-5, def.h / 2);
        ctx.lineTo(0, def.h / 2 + fl * 0.55);
        ctx.lineTo(5, def.h / 2);
        ctx.closePath(); ctx.fill();
      }
    } else if (def.kind === 'spring') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 6);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const x = -def.w / 2 + 10 + i * ((def.w - 20) / 3);
        ctx.moveTo(x, -def.h / 2 + 4);
        ctx.lineTo(x + 6, def.h / 2 - 4);
      }
      ctx.stroke();
    } else if (def.kind === 'boulder') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = def.r * (0.88 + 0.12 * Math.sin(i * 2.7 + 1));
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(-9, -11, 8, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    } else if (def.kind === 'tnt') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2.5;
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
      ctx.strokeStyle = '#5a3a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -def.h / 2);
      ctx.quadraticCurveTo(8, -def.h / 2 - 10, 14 + Math.sin(time * 0.02) * 3, -def.h / 2 - 12);
      ctx.stroke();
      if (b.fuseLit) {
        ctx.fillStyle = '#ffe66d';
        ctx.beginPath(); ctx.arc(14, -def.h / 2 - 12, 4 + Math.random() * 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (def.kind === 'crate') {
      ctx.fillStyle = isGold ? '#ffd94d' : def.color;
      ctx.strokeStyle = isGold ? '#a67c00' : def.dark;
      ctx.lineWidth = 3;
      roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 3);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = isGold ? '#a67c00' : def.dark;
      ctx.lineWidth = 2;
      ctx.strokeRect(-def.w / 2 + 5, -def.h / 2 + 5, def.w - 10, def.h - 10);
      ctx.beginPath();
      ctx.moveTo(-def.w / 2, -def.h / 2); ctx.lineTo(def.w / 2, def.h / 2);
      ctx.moveTo(def.w / 2, -def.h / 2); ctx.lineTo(-def.w / 2, def.h / 2);
      ctx.stroke();
      if (isGold) {
        ctx.fillStyle = '#7a5c00';
        ctx.font = '900 20px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
      }
    } else if (def.kind === 'anchor') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, -13); ctx.lineTo(13, 13);
      ctx.moveTo(13, -13); ctx.lineTo(-13, 13);
      ctx.stroke();
    }
    ctx.restore();
  },

  /** Weld joints: short steel pins between welded bodies. */
  drawConstraints(ctx, constraints) {
    ctx.save();
    ctx.strokeStyle = '#3a3f46';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const c of constraints) {
      if (!c.bodyA || !c.bodyB) continue;
      const ax = c.bodyA.position.x + (c.pointA ? c.pointA.x : 0);
      const ay = c.bodyA.position.y + (c.pointA ? c.pointA.y : 0);
      const bx = c.bodyB.position.x + (c.pointB ? c.pointB.x : 0);
      const by = c.bodyB.position.y + (c.pointB ? c.pointB.y : 0);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },

  /** Dust, debris and explosion sparks. */
  drawParticles(ctx, particles) {
    ctx.save();
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  /** Ghost preview of the part about to be placed + selection ring. */
  drawOverlay(ctx, ghost, selected) {
    if (ghost) {
      const def = PARTS[ghost.type];
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(ghost.x, ghost.y);
      ctx.rotate(ghost.angle);
      ctx.fillStyle = def.color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      if (def.r) {
        ctx.beginPath(); ctx.arc(0, 0, def.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 5);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= WORLD_W; gx += 40) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, WORLD_H); ctx.stroke();
      }
      for (let gy = 0; gy <= WORLD_H; gy += 40) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(WORLD_W, gy); ctx.stroke();
      }
      ctx.restore();
    }
    if (selected) {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      const r = partRadius(PARTS[selected.partType] || { w: 40, h: 40 }) + 12;
      ctx.beginPath(); ctx.arc(selected.position.x, selected.position.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  },
};

/** Rounded-rect path helper (no Path2D dependency). */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
