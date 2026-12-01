"use strict";

// A complete, softly glowing heart, with light travelling along its outline.
(() => {
  const canvas = document.querySelector('#canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.hidden = true; return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = document.querySelector('#scene');
  let width = 0, height = 0, frame = 0, last = 0, time = 0;
  let particles = [], ripples = [];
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
    // Build the silhouette entirely from light: no continuous outline.
    ctx.shadowBlur = 0;
    for (let i = 0; i < points.length; i += 3) {
      const p = points[i];
      sparkle(width/2 + p.x*size, height/2 + (p.y-.06)*size, 18, .11);
    }
    for (const speck of dust) {
      const position = (speck.position + time * 5) % 240;
      const index = Math.floor(position), blend = position - index;
      const p = points[index], q = points[(index + 1) % 240];
      const spread = speck.spread * (.65 + .35 * Math.sin(speck.phase + time * .6));
      const x = width / 2 + (p.x*(1-blend)+q.x*blend) * size + Math.cos(speck.phase) * spread;
      const y = height / 2 + (p.y*(1-blend)+q.y*blend-.06) * size + Math.sin(speck.phase) * spread;
      const shimmer = .5 + .5 * Math.sin(time * 1.4 + speck.phase);
      ctx.globalAlpha = .18 + shimmer * .5;
      ctx.fillStyle = speck.radius > 1 ? '#ffe4ed' : '#f58cb8';
      ctx.beginPath(); ctx.arc(x, y, speck.radius, 0, Math.PI*2); ctx.fill();
      if (speck.radius > 1.1) sparkle(x, y, 7 + shimmer * 6, .25 + shimmer * .45);
    }
    for (let comet = 0; comet < 2; comet++) {
      const head = Math.floor(time * 12 + comet * 120) % 240;
      for (let segment = 0; segment < 18; segment++) {
        const p = points[(head - segment + 240) % 240];
        sparkle(width/2 + p.x*size, height/2 + (p.y-.06)*size,
          9, Math.pow(1 - segment / 18, 2) * .55);
      }
    }
    ctx.shadowBlur = 0;
    // Scattered four-point glints bloom slowly along the outline.
    for (let i = 0; i < 9; i++) {
      const p = points[(i * 27 + 11) % 240];
      const brightness = Math.pow(.5 + .5 * Math.sin(time * 1.1 + i * 2.3), 4);
      const x = width/2 + p.x*size, y = height/2 + (p.y-.06)*size;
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
    for (const p of particles) {
      if (!reduced.matches) {
        p.y -= p.speed * dt;
        if (p.y < -8) p.y = height + 8;
      }
      const x = p.x + Math.sin(time * .35 + p.phase) * 14;
      ctx.globalAlpha = .2 + .4 * (.5 + .5 * Math.sin(time * 1.2 + p.phase));
      ctx.fillStyle = '#fbd3e7';
      ctx.beginPath(); ctx.arc(x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      if (p.radius > 1.6) {
        sparkle(x, p.y, 9 + p.radius*3, .2 + .15*Math.sin(time+p.phase));
        ctx.globalAlpha = .4;
        ctx.strokeStyle = '#fbd3e7'; ctx.lineWidth = .5;
        ctx.beginPath(); ctx.moveTo(x - 4, p.y); ctx.lineTo(x + 4, p.y);
        ctx.moveTo(x, p.y - 4); ctx.lineTo(x, p.y + 4); ctx.stroke();
      }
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
    if (reduced.matches) ripples = [];
    if (!document.hidden) frame = requestAnimationFrame(draw);
  }
  scene.addEventListener('pointerdown', event => {
    if (reduced.matches || !event.isPrimary || event.button !== 0) return;
    ripples.push({ x: event.clientX, y: event.clientY, born: time });
    if (ripples.length > 8) ripples.shift();
  });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', restart);
  reduced.addEventListener('change', restart);
  resize();
})();
