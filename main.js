"use strict";
(() => {
const scene = document.querySelector('#scene');
const drag = document.querySelector('#drag-container');
const spin = document.querySelector('#spin-container');
const audio = document.querySelector('audio');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const photos = [...spin.querySelectorAll('img')];
let introPending = !reduced.matches;
let introStartTimer, introEndTimer;
function finishIntro() {
 clearTimeout(introStartTimer);
 clearTimeout(introEndTimer);
 introPending = false;
 spin.classList.remove('is-opening');
 layout();
}
function startIntro() {
 if (!introPending) return;
 introPending = false;
 spin.classList.add('is-opening');
 photos.forEach((photo, i) => photo.style.setProperty('--intro-delay', `${(photos.length - i) / 4}s`));
 layout();
 introEndTimer = setTimeout(finishIntro, 1000 + photos.length * 250);
}
let paused = reduced.matches, x = 0, y = 10, zoom = 1, pointer = null;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function layout() {
 if (introPending) return;
 const radius = Math.min(240, innerWidth * .32) * zoom;
 photos.forEach((photo, i) => photo.style.transform = `rotateY(${i * 360 / photos.length}deg) translateZ(${radius}px)`);
}
function orient() { drag.style.transform = `rotateX(${-y}deg) rotateY(${x}deg)`; }
function sync() {
 document.body.classList.toggle("is-hidden", document.hidden);
 spin.style.animationPlayState = paused || pointer || document.hidden ? 'paused' : 'running';
}
reduced.addEventListener('change', () => { paused = reduced.matches; if (reduced.matches) finishIntro(); sync(); });
document.addEventListener('visibilitychange', sync);
scene.addEventListener('pointerdown', e => {
 if (pointer || !e.isPrimary || e.button !== 0) return;
 finishIntro();
 pointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
 scene.setPointerCapture(e.pointerId); sync();
});
scene.addEventListener('pointermove', e => {
 if (!pointer || pointer.id !== e.pointerId) return;
 x += (e.clientX - pointer.x) * .25;
 y = clamp(y + (e.clientY - pointer.y) * .15, -25, 60);
 pointer.x = e.clientX; pointer.y = e.clientY; orient();
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) scene.addEventListener(name, e => {
 if (!pointer || pointer.id !== e.pointerId) return;
 pointer = null; sync();
});
function changeZoom(delta) { finishIntro(); zoom = clamp(zoom + delta, .7, 1.25); layout(); }
scene.addEventListener('wheel', e => {
 if (e.ctrlKey) return;
 e.preventDefault(); changeZoom(e.deltaY > 0 ? -.05 : .05);
}, { passive: false });
scene.addEventListener('keydown', e => {
 if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
 e.preventDefault();
 finishIntro();
 if (e.key === 'ArrowLeft') x -= 15;
 if (e.key === 'ArrowRight') x += 15;
 if (e.key === 'ArrowUp') y = clamp(y - 5, -25, 60);
 if (e.key === 'ArrowDown') y = clamp(y + 5, -25, 60);
 orient();
});
// Browsers require an interaction before playing sound.
let musicStarting = false;
async function startMusic() {
 if (musicStarting) return;
 musicStarting = true;
 try {
  await audio.play();
  scene.removeEventListener('pointerdown', startMusic);
  scene.removeEventListener('keydown', startMusic);
 } catch {
  // Retry on the next interaction if playback is blocked.
 } finally { musicStarting = false; }
}
scene.addEventListener('pointerdown', startMusic);
scene.addEventListener('keydown', startMusic);
window.addEventListener('resize', layout);
layout(); orient(); sync();
if (introPending) introStartTimer = setTimeout(startIntro, 1000);
})();
