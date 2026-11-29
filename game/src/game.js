// TUMBLEWORKS main game: engine, build/play modes, input, levels, scoring.
// Matter.js does the physics; this file owns the rules, the tools and the fun.

const { Engine, Bodies, Body, Composite, Constraint, Events, Mouse, MouseConstraint } = Matter;

const TumbleGame = {
  engine: null,
  canvas: null,
  ctx: null,
  mode: 'build',          // 'build' | 'play'
  paused: false,
  levelIndex: 0,
  levelState: null,       // scenery handles returned by the level's setup()
  selectedPart: 'plank',
  ghostAngle: 0,
  ghostPos: null,
  placements: [],         // player parts, re-placed on reset: {type,x,y,angle}
  playerBodies: [],       // live Matter bodies for the placements
  sceneryBodies: [],      // level bodies that go dynamic on play
  staticBodies: [],       // ground, walls, platforms
  constraints: [],        // weld joints between player bodies
  particles: [],
  selectedBody: null,
  dragging: null,
  weldOn: true,
  gridOn: true,
  wind: 0,
  gravity: 1,
  score: 0,
  levelStars: {},
  won: false,
  time: 0,
  nextGroup: 0,
  mouseConstraint: null,

  // ---------------------------------------------------------- setup
  init() {
    this.canvas = document.getElementById('tumbleCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.engine = Engine.create({ enableSleeping: false });
    this.engine.gravity.y = 1;
    // More solver iterations keep stiff weld joints stable under thrust.
    this.engine.positionIterations = 8;
    this.engine.velocityIterations = 6;
    this.engine.constraintIterations = 6;
    this.buildPalette();
    this.buildLevelList();
    this.bindControls();
    this.bindInput();
    this.loadLevel(0);

    Events.on(this.engine, 'beforeUpdate', () => this.applyForces());
    Events.on(this.engine, 'collisionStart', (e) => this.onCollisions(e));

    const mouse = Mouse.create(this.canvas);
    this.mouseConstraint = MouseConstraint.create(this.engine, {
      mouse,
      constraint: { stiffness: 0.15, angularStiffness: 0.05, render: { visible: false } },
    });

    const loop = () => {
      this.time += 16;
      if (this.mode === 'play' && !this.paused) {
        Engine.update(this.engine, 1000 / 60);
        this.checkWin();
      }
      this.updateParticles();
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.TUMBLE = this.debugApi();
    this.setStatus('Ready. Pick a part and start building.');
  },

  // ---------------------------------------------------------- levels
  loadLevel(i) {
    this.levelIndex = i;
    const level = LEVELS[i];
    Composite.clear(this.engine.world, false, true);
    this.playerBodies = [];
    this.sceneryBodies = [];
    this.staticBodies = [];
    this.constraints = [];
    this.placements = [];
    this.particles = [];
    this.selectedBody = null;
    this.dragging = null;
    this.won = false;
    this.mode = 'build';
    this.paused = false;
    this.hideBanner();

    // World bounds: ground slab + side walls + a ceiling-free sky.
    const ground = Bodies.rectangle(WORLD_W / 2, GROUND_Y + 30, WORLD_W + 80, 60, { isStatic: true, friction: 0.9 });
    const wallL = Bodies.rectangle(-20, WORLD_H / 2, 40, WORLD_H * 2, { isStatic: true });
    const wallR = Bodies.rectangle(WORLD_W + 20, WORLD_H / 2, 40, WORLD_H * 2, { isStatic: true });
    const ceiling = Bodies.rectangle(WORLD_W / 2, -30, WORLD_W + 80, 40, { isStatic: true });
    this.staticBodies.push(ground, wallL, wallR);
    Composite.add(this.engine.world, [ground, wallL, wallR, ceiling]);

    const addStatic = (name, x, y, w, h) => {
      const b = Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.8 });
      b.sceneryName = name;
      this.staticBodies.push(b);
      Composite.add(this.engine.world, b);
      return b;
    };
    const addBody = (type, x, y, angle, isScenery) => {
      const b = this.makeBody(type, x, y, angle);
      if (isScenery) {
        b.isScenery = true;
        Body.setStatic(b, true);
        this.sceneryBodies.push(b);
      }
      Composite.add(this.engine.world, b);
      return b;
    };

    if (level.setup) {
      this.levelState = level.setup(addStatic, addBody);
    } else {
      this.levelState = {};
      this.buildDemoRig();
    }
    this.syncModeButtons();
    this.updateHud();
    this.updateLevelButtons();
    document.getElementById('goalText').textContent = level.goal;
    this.setStatus(level.name + ' — ' + level.desc);
  },

  /** A ready-made cart + a wobbly tower so the sandbox opens alive. */
  buildDemoRig() {
    const rig = [
      ['plank', 300, 512, 0],
      ['wheel', 258, 546, 0],
      ['wheel', 342, 546, 0],
      ['rocket', 300, 474, 0],
      ['balloon', 300, 420, 0],
      ['plank', 640, 556, 0],
      ['plank', 640, 512, 0.12],
      ['plank', 640, 470, -0.08],
      ['boulder', 640, 424, 0],
      ['tnt', 720, 556, 0],
      ['crate', 130, 548, 0.2],
    ];
    for (const [type, x, y, a] of rig) this.placePart(type, x, y, a, true);
  },

  // ---------------------------------------------------------- bodies
  makeBody(type, x, y, angle) {
    const def = PARTS[type];
    let b;
    const opts = { density: def.density, friction: def.friction, restitution: def.restitution, angle: angle || 0, frictionAir: 0.015 };
    if (def.kind === 'wheel' || def.kind === 'balloon' || def.kind === 'boulder') {
      b = Bodies.circle(x, y, def.r, opts);
    } else {
      b = Bodies.rectangle(x, y, def.w, def.h, opts);
    }
    b.partType = type;
    if (type === 'anchor') Body.setStatic(b, true);
    return b;
  },

  /** Place a part, weld it to whatever it touches, record it for reset. */
  placePart(type, x, y, angle, quiet) {
    const b = this.makeBody(type, x, y, angle);
    Body.setStatic(b, true);
    Composite.add(this.engine.world, b);
    this.playerBodies.push(b);
    this.placements.push({ type, x, y, angle });
    if (this.weldOn) this.weldToNeighbors(b);
    if (!quiet) {
      SoundBoard.place();
      this.setStatus(PARTS[type].name + ' placed — ' + this.playerBodies.length + ' parts in the yard.');
    }
    this.updateHud();
    return b;
  },

  /** Weld a new body to the single body it overlaps most (one neighbor only:
   *  welding to several bodies at once over-constrains the solver and the
   *  joint injects spin). The two pins sit inside the overlap region,
   *  spread along its long axis, so the joint holds rotation. */
  weldToNeighbors(b) {
    const pad = 8;
    const neighbors = [...this.playerBodies, ...this.sceneryBodies];
    let best = null;
    let bestArea = 0;
    for (const other of neighbors) {
      if (other === b) continue;
      if (other.partType === 'anchor' && b.partType === 'anchor') continue;
      const ox0 = Math.max(b.bounds.min.x, other.bounds.min.x);
      const ox1 = Math.min(b.bounds.max.x, other.bounds.max.x);
      const oy0 = Math.max(b.bounds.min.y, other.bounds.min.y);
      const oy1 = Math.min(b.bounds.max.y, other.bounds.max.y);
      if (ox1 < ox0 - pad || oy1 < oy0 - pad) continue;
      const area = (ox1 - ox0) * (oy1 - oy0);
      if (area > bestArea) { bestArea = area; best = { other, ox0, ox1, oy0, oy1 }; }
    }
    if (!best) return;
    const { other, ox0, ox1, oy0, oy1 } = best;
    const cx = (ox0 + ox1) / 2;
    const cy = (oy0 + oy1) / 2;
    const ow = ox1 - ox0;
    const oh = oy1 - oy0;
    const horizontal = ow >= oh;
    const spread = Math.max(0, Math.min((horizontal ? ow : oh) / 2 - 2, 28));
    for (const s of [1, -1]) {
      const wx = horizontal ? cx + spread * s : cx;
      const wy = horizontal ? cy : cy + spread * s;
      const c = Constraint.create({
        bodyA: b, bodyB: other,
        pointA: this.toLocal(b, wx, wy),
        pointB: this.toLocal(other, wx, wy),
        stiffness: 1, damping: 0.3, length: 0,
      });
      Composite.add(this.engine.world, c);
      this.constraints.push(c);
    }
    // Welded bodies share one negative collision group, so they never
    // collide with each other: overlapping parts joined by a weld must not
    // explode apart the moment they go dynamic.
    const comp = this.componentBodies(b);
    let gid = 0;
    for (const m of comp) if (m.collisionFilter.group !== 0) { gid = m.collisionFilter.group; break; }
    if (!gid) gid = --this.nextGroup;
    for (const m of comp) m.collisionFilter.group = gid;
    SoundBoard.weld();
  },

  /** Matter constraints store pointA/pointB as the plain offset from the body
   *  centre at creation time (the solver rotates them by later angle deltas
   *  itself), so this is a raw offset — NOT rotated by the body's angle. */
  toLocal(body, wx, wy) {
    return { x: wx - body.position.x, y: wy - body.position.y };
  },

  removeBody(b) {
    if (!b) return;
    for (const c of this.constraints.filter((c) => c.bodyA === b || c.bodyB === b)) {
      Composite.remove(this.engine.world, c);
    }
    this.constraints = this.constraints.filter((c) => c.bodyA !== b && c.bodyB !== b);
    Composite.remove(this.engine.world, b);
    this.playerBodies = this.playerBodies.filter((x) => x !== b);
    const i = this.placements.findIndex((p) =>
      Math.abs(p.x - b.position.x) < 2 && Math.abs(p.y - b.position.y) < 2 && p.type === b.partType);
    if (i >= 0) this.placements.splice(i, 1);
    if (this.selectedBody === b) this.selectedBody = null;
    SoundBoard.remove();
    this.updateHud();
  },

  clearBuild() {
    for (const b of [...this.playerBodies]) this.removeBody(b);
    this.placements = [];
    this.setStatus('Yard cleared. Build something new!');
    this.updateHud();
  },

  // ---------------------------------------------------------- modes
  play() {
    if (this.mode === 'play' && !this.paused) return;
    if (this.mode === 'build') {
      for (const b of this.playerBodies) if (b.partType !== 'anchor') Body.setStatic(b, false);
      for (const b of this.sceneryBodies) Body.setStatic(b, false);
      this.mode = 'play';
      Composite.add(this.engine.world, this.mouseConstraint);
    }
    this.paused = false;
    SoundBoard.click();
    this.syncModeButtons();
    this.setStatus('▶ PLAYING — physics live! Click TNT to detonate, drag parts to shove them.');
    this.updateHud();
  },

  pause() {
    if (this.mode !== 'play') return;
    this.paused = true;
    this.syncModeButtons();
    this.setStatus('Paused. Press PLAY to resume, RESET to rebuild.');
  },

  togglePlay() {
    if (this.mode === 'build') this.play();
    else if (this.paused) this.play();
    else this.pause();
  },

  reset() {
    const saved = [...this.placements];
    const level = this.levelIndex;
    this.loadLevel(level);
    // loadLevel already re-added the level's base rig (e.g. the sandbox demo
    // rig); only re-place the parts the player added on top of it.
    const base = this.placements.length;
    for (let i = base; i < saved.length; i++) {
      const p = saved[i];
      this.placePart(p.type, p.x, p.y, p.angle, true);
    }
    this.setStatus('Reset — back to BUILD mode. Your contraption is restored.');
  },

  // ---------------------------------------------------------- physics hooks
  /** All bodies welded to `start` (through constraints), including itself. */
  componentBodies(start) {
    const seen = new Set([start]);
    const stack = [start];
    while (stack.length) {
      const cur = stack.pop();
      for (const c of this.constraints) {
        const other = c.bodyA === cur ? c.bodyB : c.bodyB === cur ? c.bodyA : null;
        if (other && !seen.has(other)) { seen.add(other); stack.push(other); }
      }
    }
    return [...seen];
  },

  /** Mass-weighted centre of a welded component. */
  componentCenter(bodies) {
    let mx = 0, my = 0, m = 0;
    for (const b of bodies) { mx += b.position.x * b.mass; my += b.position.y * b.mass; m += b.mass; }
    return m > 0 ? { x: mx / m, y: my / m } : bodies[0].position;
  },

  applyForces() {
    if (this.mode !== 'play' || this.paused) return;
    const g = this.engine.gravity.y;
    for (const b of [...this.playerBodies, ...this.sceneryBodies]) {
      if (b.isStatic) continue;
      // Balloon and rocket forces act through the welded component's centre
      // of mass, so a thrusting assembly flies straight instead of spinning.
      if (b.partType === 'balloon') {
        const comp = this.componentBodies(b);
        const com = this.componentCenter(comp);
        // One balloon lifts at most ~4 mass units, and never more than ~15%
        // over its load's weight: light rigs float up, heavy ones sink slowly.
        const loadMass = comp.reduce((s, m) => s + m.mass, 0);
        const liftMass = Math.min(4.0, loadMass * 1.15);
        Body.applyForce(b, com, { x: 0, y: -0.0011 * g * liftMass });
      }
      if (b.partType === 'rocket') {
        if (b.fuel === undefined) b.fuel = 150; // ~2.5 s of burn, then spent
        const dir = { x: Math.sin(b.angle), y: -Math.cos(b.angle) };
        const com = this.componentCenter(this.componentBodies(b));
        if (b.fuel > 0) {
          Body.applyForce(b, com, { x: dir.x * b.mass * 0.0012, y: dir.y * b.mass * 0.0012 });
          b.thrusting = true;
          b.fuel -= 1;
        } else {
          b.thrusting = false;
        }
        if (b.thrusting && Math.random() < 0.6) this.spawnParticle(
          b.position.x - dir.x * 34, b.position.y - dir.y * 34,
          -dir.x * 2 + (Math.random() - 0.5) * 2, -dir.y * 2 + Math.random() * 2,
          22, 5, Math.random() < 0.5 ? '#ff9d2e' : '#ffe66d');
      } else {
        b.thrusting = false;
      }
      if (b.partType === 'wheel') {
        Body.setAngularVelocity(b, Math.max(b.angularVelocity, 0.28));
      }
      if (this.wind !== 0) {
        Body.applyForce(b, b.position, { x: b.mass * 0.00012 * this.wind, y: 0 });
      }
    }
  },

  onCollisions(e) {
    if (this.mode !== 'play') return;
    for (const pair of e.pairs) {
      const speed = Math.hypot(pair.collision.depth, 0) + Math.abs(pair.bodyA.speed - pair.bodyB.speed);
      const impact = Math.abs(pair.bodyA.speed - pair.bodyB.speed);
      if (impact > 3.5) {
        const pt = pair.collision.supports[0] || pair.bodyA.position;
        SoundBoard.thud(impact);
        for (let i = 0; i < 5; i++) {
          this.spawnParticle(pt.x, pt.y, (Math.random() - 0.5) * 3, -Math.random() * 2, 18, 3, '#cbb89a');
        }
      }
      for (const b of [pair.bodyA, pair.bodyB]) {
        if (b.partType === 'tnt' && impact > 6) this.detonate(b);
      }
    }
  },

  detonate(tnt) {
    if (!tnt || tnt._gone) return;
    tnt._gone = true;
    const { x, y } = tnt.position;
    Composite.remove(this.engine.world, tnt);
    this.playerBodies = this.playerBodies.filter((b) => b !== tnt);
    this.sceneryBodies = this.sceneryBodies.filter((b) => b !== tnt);
    for (const c of this.constraints.filter((c) => c.bodyA === tnt || c.bodyB === tnt)) {
      Composite.remove(this.engine.world, c);
    }
    this.constraints = this.constraints.filter((c) => c.bodyA !== tnt && c.bodyB !== tnt);
    const R = 230;
    for (const b of [...this.playerBodies, ...this.sceneryBodies]) {
      if (b.isStatic) continue;
      const dx = b.position.x - x;
      const dy = b.position.y - y;
      const d = Math.hypot(dx, dy);
      if (d < R && d > 1) {
        const f = (1 - d / R) * 0.09 * b.mass;
        Body.applyForce(b, b.position, { x: (dx / d) * f, y: (dy / d) * f - 0.02 * b.mass });
      }
    }
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 7;
      this.spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 2, 30 + Math.random() * 20, 4 + Math.random() * 4,
        ['#ff9d2e', '#ffe66d', '#d9392b', '#5a5a5a'][i % 4]);
    }
    SoundBoard.explosion();
    this.setStatus('💥 BOOM! TNT detonated.');
    this.updateHud();
  },

  detonateAll() {
    for (const b of [...this.playerBodies, ...this.sceneryBodies]) {
      if (b.partType === 'tnt') this.detonate(b);
    }
  },

  // ---------------------------------------------------------- particles
  spawnParticle(x, y, vx, vy, life, size, color) {
    if (this.particles.length > 420) this.particles.shift();
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color });
  },

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.vx *= 0.985;
      p.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < WORLD_H + 40);
  },

  // ---------------------------------------------------------- win / score
  checkWin() {
    if (this.won || this.mode !== 'play') return;
    const level = LEVELS[this.levelIndex];
    if (!level.checkWin || !this.levelState) return;
    const s = { ...this.levelState };
    const res = level.checkWin(s);
    if (!res) return;
    this.won = true;
    const stars = starsFor(this.playerBodies.length, level.par);
    const gained = stars * 100 + Math.max(0, (level.par - this.playerBodies.length)) * 10;
    this.score += gained;
    this.levelStars[this.levelIndex] = Math.max(this.levelStars[this.levelIndex] || 0, stars);
    SoundBoard.fanfare();
    this.showBanner(res.title, res.text + '  +' + gained + ' pts', stars);
    this.updateHud();
    this.updateStarsBox();
    this.updateLevelButtons();
    this.setStatus('🏆 ' + res.title + ' +' + gained + ' pts');
  },

  // ---------------------------------------------------------- render
  render() {
    const ctx = this.ctx;
    RenderWorld.drawBackdrop(ctx, this.time);
    RenderWorld.drawZone(ctx, this.levelState && this.levelState.zone, this.time);
    RenderWorld.drawGround(ctx, this.staticBodies);
    for (const b of this.sceneryBodies) RenderWorld.drawBody(ctx, b, this.time);
    for (const b of this.playerBodies) RenderWorld.drawBody(ctx, b, this.time);
    RenderWorld.drawConstraints(ctx, this.constraints);
    RenderWorld.drawParticles(ctx, this.particles);
    if (this.mode === 'build') {
      RenderWorld.drawOverlay(ctx, this.ghostPos ? { ...this.ghostPos, type: this.selectedPart, angle: this.ghostAngle } : null, this.selectedBody);
    }
  },

  // ---------------------------------------------------------- input
  bindInput() {
    const c = this.canvas;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
    };
    c.addEventListener('pointerdown', (e) => {
      SoundBoard.ensure();
      const p = pos(e);
      if (this.mode === 'build') {
        const hit = this.bodyAt(p.x, p.y, this.playerBodies);
        if (this.ghostPos && !hit) {
          const sx = this.gridOn ? Math.round(p.x / 20) * 20 : p.x;
          const sy = this.gridOn ? Math.round(p.y / 20) * 20 : p.y;
          this.placePart(this.selectedPart, Math.max(20, Math.min(WORLD_W - 20, sx)), Math.max(20, Math.min(GROUND_Y - 10, sy)), this.ghostAngle);
        } else if (hit) {
          this.selectedBody = hit;
          this.dragging = hit;
          this.setStatus(PARTS[hit.partType].name + ' selected — drag to move, R to rotate, Del to remove.');
        } else {
          this.selectedBody = null;
        }
      } else {
        const tnt = this.bodyAt(p.x, p.y, [...this.playerBodies, ...this.sceneryBodies].filter((b) => b.partType === 'tnt'));
        if (tnt) this.detonate(tnt);
      }
    });
    c.addEventListener('pointermove', (e) => {
      const p = pos(e);
      if (this.mode === 'build') {
        this.ghostPos = p;
        if (this.dragging) {
          const sx = this.gridOn ? Math.round(p.x / 20) * 20 : p.x;
          const sy = this.gridOn ? Math.round(p.y / 20) * 20 : p.y;
          Body.setPosition(this.dragging, { x: Math.max(20, Math.min(WORLD_W - 20, sx)), y: Math.max(20, Math.min(GROUND_Y - 10, sy)) });
          const rec = this.placements.find((r) => r.type === this.dragging.partType &&
            Math.abs(r.x - this.dragging.position.x) < 60 && Math.abs(r.y - this.dragging.position.y) < 60);
          if (rec) { rec.x = this.dragging.position.x; rec.y = this.dragging.position.y; }
        }
      }
    });
    c.addEventListener('pointerup', () => { this.dragging = null; });
    c.addEventListener('pointerleave', () => { this.ghostPos = null; });

    document.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const k = e.key;
      if (k === ' ') { e.preventDefault(); this.togglePlay(); }
      else if (k === 'r' || k === 'R') {
        this.ghostAngle += Math.PI / 12;
        if (this.selectedBody) Body.rotate(this.selectedBody, Math.PI / 12);
        SoundBoard.rotate();
      } else if (k === 'Delete' || k === 'Backspace') {
        if (this.selectedBody && this.mode === 'build') this.removeBody(this.selectedBody);
      } else if (k === 'b' || k === 'B') {
        if (this.mode === 'play') this.reset();
      } else if (k === 'g' || k === 'G') {
        const presets = [0.16, 1, 2.5];
        const next = presets[(presets.indexOf(this.gravity) + 1) % presets.length];
        this.setGravity(next);
      } else if (k === 't' || k === 'T') {
        this.detonateAll();
      } else {
        const id = partByKey(k);
        if (id) this.selectPart(id);
      }
    });
  },

  bodyAt(x, y, list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (Matter.Bounds.contains(b.bounds, { x, y }) && Matter.Vertices.contains(b.vertices, { x, y })) return b;
    }
    return null;
  },

  // ---------------------------------------------------------- UI
  buildPalette() {
    const list = document.getElementById('partList');
    for (const id of PART_ORDER) {
      const def = PARTS[id];
      const btn = document.createElement('button');
      btn.className = 'part-btn' + (id === this.selectedPart ? ' selected' : '');
      btn.dataset.part = id;
      btn.innerHTML = '<span class="swatch' + (def.r ? ' round' : '') + '" style="background:' + def.color + '"></span>' +
        '<span>' + def.name + '<br><span style="font-weight:400;font-size:11px;color:#aebfce">' + def.label + '</span></span>' +
        '<span class="key">' + def.key + '</span>';
      btn.addEventListener('click', () => { this.selectPart(id); SoundBoard.click(); });
      list.appendChild(btn);
    }
  },

  selectPart(id) {
    this.selectedPart = id;
    document.querySelectorAll('.part-btn').forEach((b) => b.classList.toggle('selected', b.dataset.part === id));
    this.setStatus(PARTS[id].name + ' selected — click the yard to place it. R rotates.');
  },

  buildLevelList() {
    const list = document.getElementById('levelList');
    for (const lv of LEVELS) {
      const btn = document.createElement('button');
      btn.className = 'level-btn';
      btn.dataset.level = lv.id;
      btn.innerHTML = '<span class="lv-name">' + (lv.id === 0 ? '🛠 ' : '🎯 ') + lv.name + '</span>' +
        '<span class="lv-desc">' + lv.desc + '</span>' +
        '<span class="lv-stars"></span>';
      btn.addEventListener('click', () => { this.loadLevel(lv.id); SoundBoard.click(); });
      list.appendChild(btn);
    }
  },

  updateLevelButtons() {
    document.querySelectorAll('.level-btn').forEach((b) => {
      const id = +b.dataset.level;
      b.classList.toggle('selected', id === this.levelIndex);
      const stars = this.levelStars[id] || 0;
      b.querySelector('.lv-stars').textContent = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : (id === 0 ? '' : '☆☆☆');
    });
  },

  updateStarsBox() {
    const el = document.getElementById('starsBox');
    const done = Object.keys(this.levelStars);
    if (!done.length) { el.textContent = 'No stars yet — finish a challenge!'; return; }
    el.innerHTML = done.map((id) => LEVELS[id].name + ': ' + '★'.repeat(this.levelStars[id]) + '☆'.repeat(3 - this.levelStars[id])).join('<br>');
  },

  bindControls() {
    document.getElementById('btnBuild').addEventListener('click', () => { if (this.mode === 'play') this.reset(); });
    document.getElementById('btnPlay').addEventListener('click', () => this.togglePlay());
    document.getElementById('btnReset').addEventListener('click', () => this.reset());
    document.getElementById('btnClear').addEventListener('click', () => { if (this.mode === 'build') this.clearBuild(); });
    document.getElementById('btnBoom').addEventListener('click', () => this.detonateAll());
    document.getElementById('chkWeld').addEventListener('change', (e) => { this.weldOn = e.target.checked; });
    document.getElementById('chkGrid').addEventListener('change', (e) => { this.gridOn = e.target.checked; });
    document.getElementById('chkSound').addEventListener('change', (e) => { SoundBoard.setEnabled(e.target.checked); });
    document.getElementById('sldGravity').addEventListener('input', (e) => this.setGravity(+e.target.value));
    document.getElementById('sldWind').addEventListener('input', (e) => {
      this.wind = +e.target.value;
      document.getElementById('windVal').textContent = (this.wind > 0 ? '+' : '') + this.wind.toFixed(1);
    });
    document.querySelectorAll('.preset').forEach((b) => b.addEventListener('click', () => this.setGravity(+b.dataset.g)));
  },

  setGravity(v) {
    this.gravity = v;
    this.engine.gravity.y = v;
    document.getElementById('sldGravity').value = v;
    document.getElementById('gravVal').textContent = v.toFixed(2).replace(/0$/, '') + '×';
    this.setStatus('Gravity ' + v + '× — ' + (v < 0.5 ? 'floaty moon physics!' : v > 1.5 ? 'heavy world, things fall hard!' : 'Earth-normal.'));
  },

  syncModeButtons() {
    const playing = this.mode === 'play' && !this.paused;
    document.getElementById('btnBuild').classList.toggle('active', this.mode === 'build');
    document.getElementById('btnPlay').classList.toggle('playing', playing);
    document.getElementById('btnPlay').textContent = playing ? '⏸ PAUSE' : '▶ PLAY';
    document.getElementById('hudMode').textContent = this.mode === 'build' ? 'BUILD MODE' : playing ? '▶ PLAYING' : '⏸ PAUSED';
  },

  updateHud() {
    document.getElementById('hudScore').textContent = this.score;
    document.getElementById('hudParts').textContent = this.playerBodies.length;
    document.getElementById('hudLevel').textContent = LEVELS[this.levelIndex].name;
  },

  setStatus(msg) {
    document.getElementById('statusText').textContent = msg;
  },

  showBanner(title, text, stars) {
    const b = document.getElementById('banner');
    b.innerHTML = '<h1>' + title + '</h1><p>' + text + '</p>' +
      (stars ? '<div class="stars">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</div>' : '') +
      '<p style="margin-top:12px"><button id="bannerOk" style="font:inherit;font-weight:800;padding:8px 18px;border-radius:8px;border:2px solid #ffd166;background:#f2a541;color:#3a2500;cursor:pointer">Keep building →</button></p>';
    b.classList.remove('hidden');
    document.getElementById('bannerOk').addEventListener('click', () => this.hideBanner());
  },

  hideBanner() {
    document.getElementById('banner').classList.add('hidden');
  },

  // ---------------------------------------------------------- debug / screenshot API
  debugApi() {
    const self = this;
    return {
      ready: true,
      spawn(type, x, y, angle) { return self.placePart(type, x, y, angle || 0, true); },
      play() { self.play(); },
      pause() { self.pause(); },
      reset() { self.reset(); },
      clearBuild() { self.clearBuild(); },
      setLevel(i) { self.loadLevel(i); },
      detonateAll() { self.detonateAll(); },
      setGravity(v) { self.setGravity(v); },
      setWind(v) { self.wind = v; },
      state() {
        return {
          mode: self.mode, level: self.levelIndex,
          parts: self.playerBodies.length, score: self.score,
          won: self.won, bodies: Composite.allBodies(self.engine.world).length,
        };
      },
    };
  },
};

window.addEventListener('DOMContentLoaded', () => TumbleGame.init());
