"use strict";

// A complete, softly glowing heart, with light travelling along its outline.
(() => {
  const canvas = document.querySelector('#canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.hidden = true; return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = document.querySelector('#scene');
  let width = 0, height = 0, frame = 0, last = 0, time = 0;
  let particles = [], ripples = [], sparks = [];
  const pointer = { active: false, down: false, x: 0, y: 0 };
  const offset = { x: 0, y: 0 };
  let lastTrail = -1, pulseBorn = -10;
  let heartShape = [];
  function emitSparks(x, y, count, burst = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (burst ? 35 : 8) + Math.random() * (burst ? 90 : 25);
      sparks.push({ x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed,
        born: time, life: .5 + Math.random()*.7, radius: 4 + Math.random()*7 });
    }
    if (sparks.length > 120) sparks.splice(0, sparks.length - 120);
  }
  function trackPointer(event) {
    if (reduced.matches || !event.isPrimary) return;
    pointer.active = true; pointer.x = event.clientX; pointer.y = event.clientY;
    if (time - lastTrail > .035) {
      emitSparks(pointer.x, pointer.y, 2);
      lastTrail = time;
    }
  }
  function releasePointer(event) {
    if (!event.isPrimary) return;
    pointer.down = false;
    if (event.pointerType !== 'mouse' || event.type !== 'pointerup') pointer.active = false;
  }
  // Rounded lobes and a short, softened tip; sample by distance for even light.
  const curves = [
    [[0, -.5], [.34, -.99], [.96, -.94], [.96, -.34]],
    [[.96, -.34], [.96, .12], [.43, .53], [.08, .86]],
    [[.08, .86], [.035, .9], [.025, .92], [0, .92]],
    [[0, .92], [-.025, .92], [-.035, .9], [-.08, .86]],
    [[-.08, .86], [-.43, .53], [-.96, .12], [-.96, -.34]],
    [[-.96, -.34], [-.96, -.94], [-.34, -.99], [0, -.5]]
  ];
  const raw = [];
  for (const [a, b, c, d] of curves) {
    for (let i = 0; i < 100; i++) {
      const t = i / 100, u = 1 - t;
      raw.push({
        x: u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0],
        y: u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]
      });
    }
  }
  raw.push(raw[0]);
  const lengths = [0];
  for (let i = 1; i < raw.length; i++) lengths.push(lengths[i-1] + Math.hypot(raw[i].x-raw[i-1].x, raw[i].y-raw[i-1].y));
  let cursor = 1;
  const points = Array.from({ length: 240 }, (_, i) => {
    const distance = i / 240 * lengths[lengths.length-1];
    while (lengths[cursor] < distance) cursor++;
    const t = (distance-lengths[cursor-1]) / (lengths[cursor]-lengths[cursor-1]);
    return { x: raw[cursor-1].x*(1-t)+raw[cursor].x*t, y: raw[cursor-1].y*(1-t)+raw[cursor].y*t };
  });
  const deformation = points.map(() => ({ x: 0, y: 0 }));
  function updateHeart(size, dt) {
    const reach = Math.min(190, width*.4);
    const follow = 1 - Math.exp(-dt*9);
    const age = time-pulseBorn;
    const pulse = age < 1.6 ? Math.sin(Math.min(1, age/.45)*Math.PI)*Math.exp(-age*1.5)*.12 : 0;
    heartShape = points.map((p, i) => {
      const x = width/2+p.x*size, y = height/2+(p.y-.06)*size;
      const dx = pointer.x-offset.x-x, dy = pointer.y-offset.y-y;
      const distance = Math.hypot(dx, dy);
      const influence = pointer.active ? Math.pow(Math.max(0, 1-distance/reach), 2) : 0;
      // Hover draws the nearby edge inward; holding stretches it more clearly.
      const strength = pointer.down ? 1.2 : .65;
      const targetX = Math.max(-65, Math.min(65, dx*influence*strength));
      const targetY = Math.max(-65, Math.min(65, dy*influence*strength));
      const d = deformation[i];
      d.x += (targetX-d.x)*follow; d.y += (targetY-d.y)*follow;
      // A fading wave travels around the heart after a press.
      const wave = age < 1.6 ? Math.sin(i/points.length*Math.PI*4-age*9)*Math.exp(-age*2)*8 : 0;
      return { x: x+d.x+p.x*(size*pulse+wave), y: y+d.y+(p.y-.06)*(size*pulse+wave) };
    });
  }
  const dust = Array.from({ length: 480 }, () => ({
    position: Math.random() * 240,
    spread: (Math.random() - .5) * 30,
    radius: .35 + Math.random() * 1.05,
    phase: Math.random() * Math.PI * 2
  }));

  // Cache the glow once; drawing sprites is cheaper than blurring every particle.
  const glow = document.createElement('canvas');
  glow.width = glow.height = 64;
  const glowContext = glow.getContext('2d');
  if (glowContext) {
    const light = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, '#fff4e9');
    light.addColorStop(.08, '#ffd9e8');
    light.addColorStop(.25, '#f39aca88');
    light.addColorStop(1, '#dc7cb000');
    glowContext.fillStyle = light;
    glowContext.fillRect(0, 0, 64, 64);
  }
  function sparkle(x, y, radius, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(glow, x-radius, y-radius, radius*2, radius*2);
  }

  function resize() {
    width = innerWidth; height = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: width < 600 ? 55 : 100 }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      radius: .5 + Math.random() * 1.5,
      speed: 5 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2
    }));
    restart();
  }

  function draw(now) {
    frame = 0;
    if (document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    if (!reduced.matches) time += dt;
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width * .42, height * .40, 340) * (1 + .018 * Math.sin(time * 1.8));
    ctx.globalCompositeOperation = 'lighter';
    // Low-contrast rose and lilac bloom behind the photographs.
    const aura = ctx.createRadialGradient(width/2, height/2, size*.15, width/2, height/2, size*1.5);
    aura.addColorStop(0, '#f66ca010');
    aura.addColorStop(.55, '#a263dc0b');
    aura.addColorStop(1, '#a263dc00');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, width, height);
    const ease = 1 - Math.exp(-dt * 5);
    offset.x += ((pointer.active ? (pointer.x/width - .5)*24 : 0) - offset.x)*ease;
    offset.y += ((pointer.active ? (pointer.y/height - .5)*18 : 0) - offset.y)*ease;
    updateHeart(size, dt);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    // Build the silhouette entirely from light: no continuous outline.
    ctx.shadowBlur = 0;
    for (let i = 0; i < points.length; i += 3) {
      const p = heartShape[i];
      sparkle(p.x, p.y, 18, .11);
    }
    for (const speck of dust) {
      const position = (speck.position + time * 5) % 240;
      const index = Math.floor(position), blend = position - index;
      const p = heartShape[index], q = heartShape[(index + 1) % 240];
      const spread = speck.spread * (.65 + .35 * Math.sin(speck.phase + time * .6));
      const x = (p.x*(1-blend)+q.x*blend) + Math.cos(speck.phase) * spread;
      const y = (p.y*(1-blend)+q.y*blend) + Math.sin(speck.phase) * spread;
      const shimmer = .5 + .5 * Math.sin(time * 1.4 + speck.phase);
      ctx.globalAlpha = .18 + shimmer * .5;
      ctx.fillStyle = speck.radius > 1 ? '#ffe4ed' : '#f58cb8';
      ctx.beginPath(); ctx.arc(x, y, speck.radius, 0, Math.PI*2); ctx.fill();
      if (speck.radius > 1.1) sparkle(x, y, 7 + shimmer * 6, .25 + shimmer * .45);
    }
    for (let comet = 0; comet < 2; comet++) {
      const head = Math.floor(time * 12 + comet * 120) % 240;
      for (let segment = 0; segment < 18; segment++) {
        const p = heartShape[(head - segment + 240) % 240];
        sparkle(p.x, p.y,
          9, Math.pow(1 - segment / 18, 2) * .55);
      }
    }
    ctx.shadowBlur = 0;
    // Scattered four-point glints bloom slowly along the outline.
    for (let i = 0; i < 9; i++) {
      const p = heartShape[(i * 27 + 11) % 240];
      const brightness = Math.pow(.5 + .5 * Math.sin(time * 1.1 + i * 2.3), 4);
      const x = p.x, y = p.y;
      sparkle(x, y, 15 + brightness*9, .25 + brightness*.65);
      ctx.globalAlpha = brightness * .8;
      ctx.fillStyle = '#fff0f5';
      const length = 3 + brightness*7;
      ctx.beginPath();
      ctx.moveTo(x, y-length); ctx.quadraticCurveTo(x+1, y-1, x+length*.65, y);
      ctx.quadraticCurveTo(x+1, y+1, x, y+length);
      ctx.quadraticCurveTo(x-1, y+1, x-length*.65, y);
      ctx.quadraticCurveTo(x-1, y-1, x, y-length); ctx.fill();
    }
    ctx.restore();
    const nearby = [];
    for (const p of particles) {
      if (!reduced.matches) {
        p.y -= p.speed * dt;
        if (p.y < -8) p.y = height + 8;
      }
      let x = p.x + Math.sin(time * .35 + p.phase) * 14, y = p.y;
      if (pointer.active) {
        const dx = x-pointer.x, dy = y-pointer.y, distance = Math.hypot(dx, dy);
        const force = Math.max(0, 1-distance/140);
        const targetX = dx/Math.max(distance, 1)*force*32;
        const targetY = dy/Math.max(distance, 1)*force*32;
        p.ox = (p.ox || 0) + (targetX-(p.ox || 0))*ease;
        p.oy = (p.oy || 0) + (targetY-(p.oy || 0))*ease;
        if (distance < 150 && nearby.length < 8) nearby.push({ x: x+p.ox, y: y+p.oy });
      } else {
        p.ox = (p.ox || 0)*(1-ease); p.oy = (p.oy || 0)*(1-ease);
      }
      x += p.ox; y += p.oy;
      ctx.globalAlpha = .2 + .4 * (.5 + .5 * Math.sin(time * 1.2 + p.phase));
      ctx.fillStyle = '#fbd3e7';
      ctx.beginPath(); ctx.arc(x, y, p.radius, 0, Math.PI * 2); ctx.fill();
      if (p.radius > 1.6) {
        sparkle(x, y, 9 + p.radius*3, .2 + .15*Math.sin(time+p.phase));
        ctx.globalAlpha = .4;
        ctx.strokeStyle = '#fbd3e7'; ctx.lineWidth = .5;
        ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke();
      }
    }
    // Only connect a small local constellation, never a full-screen mesh.
    ctx.strokeStyle = '#edbddb'; ctx.lineWidth = .6;
    for (let i = 0; i < nearby.length; i++) {
      for (let j = i+1; j < nearby.length; j++) {
        const a = nearby[i], b = nearby[j], distance = Math.hypot(a.x-b.x, a.y-b.y);
        if (distance > 100) continue;
        ctx.globalAlpha = (1-distance/100)*.3;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    sparks = sparks.filter(p => time-p.born < p.life);
    for (const p of sparks) {
      p.x += p.vx*dt; p.y += p.vy*dt;
      const fade = 1-(time-p.born)/p.life;
      sparkle(p.x, p.y, p.radius*fade+2, fade*.7);
    }
    ripples = ripples.filter(r => time - r.born < 1.2);
    for (const r of ripples) {
      const progress = (time - r.born) / 1.2;
      ctx.globalAlpha = (1 - progress) * .45;
      ctx.strokeStyle = '#efb7d4'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, 8 + progress * 65, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function restart() {
    cancelAnimationFrame(frame); last = 0;
    if (reduced.matches || document.hidden) {
      ripples = []; sparks = []; pointer.active = false;
      pointer.down = false; pulseBorn = -10;
      deformation.forEach(d => { d.x = d.y = 0; });
      offset.x = offset.y = 0;
      particles.forEach(p => { p.ox = p.oy = 0; });
    }
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  scene.addEventListener('pointerdown', event => {
    if (reduced.matches || !event.isPrimary || event.button !== 0) return;
    trackPointer(event);
    pointer.down = true;
    pulseBorn = time;
    // Scatter light from the heart itself, not only from the touch position.
    for (let i = 0; i < heartShape.length; i += 20) {
      const p = heartShape[i];
      emitSparks(p.x+offset.x, p.y+offset.y, 4, true);
    }
    emitSparks(event.clientX, event.clientY, 22, true);
    ripples.push({ x: event.clientX, y: event.clientY, born: time });
    if (ripples.length > 8) ripples.shift();
  });
  scene.addEventListener('pointermove', trackPointer);
  for (const name of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
    scene.addEventListener(name, releasePointer);
  }
  window.addEventListener('blur', () => { pointer.active = false; pointer.down = false; });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener('change', restart);
  resize();
})();
