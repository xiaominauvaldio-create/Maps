import * as THREE from 'three';
import { App } from '@capacitor/app';

// ---------- UI ----------
const menu = document.getElementById('menu');
const hud = document.getElementById('hud');
let playing = false;

document.getElementById('playBtn').onclick = () => {
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true;
};
document.getElementById('menuBtn').onclick = () => {
  menu.classList.remove('hidden');
  hud.classList.add('hidden');
  playing = false;
};
document.getElementById('quitBtn').onclick = () => {
  try { App.exitApp(); } catch (e) { window.close(); }
};

// ---------- Scene ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6ec6ff);
scene.fog = new THREE.Fog(0x6ec6ff, 40, 110);
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xffffff, 0x88aa66, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(20, 40, 10);
scene.add(sun);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- Pulau blok ----------
const HALF = 20; // pulau 41 x 41 blok
const box = new THREE.BoxGeometry(1, 1, 1);
const count = (HALF * 2 + 1) ** 2;
const grass = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
const dirt = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
const m = new THREE.Matrix4();
const col = new THREE.Color();
let n = 0;
for (let x = -HALF; x <= HALF; x++) {
  for (let z = -HALF; z <= HALF; z++) {
    m.setPosition(x, -0.5, z);
    grass.setMatrixAt(n, m);
    col.setHSL(0.3, 0.65, 0.38 + Math.random() * 0.08);
    grass.setColorAt(n, col);
    m.setPosition(x, -1.5, z);
    dirt.setMatrixAt(n, m);
    col.setHSL(0.07, 0.5, 0.28 + Math.random() * 0.07);
    dirt.setColorAt(n, col);
    n++;
  }
}
scene.add(grass, dirt);

// ---------- Pohon ----------
const solids = []; // {x, z, r}
const trunkMat = new THREE.MeshLambertMaterial({ color: 0x7a4a26 });
const leafMat = new THREE.MeshLambertMaterial({ color: 0x3fbf2f });
function addTree(x, z) {
  const t = new THREE.Mesh(box, trunkMat);
  t.scale.set(1, 3, 1);
  t.position.set(x, 1.5, z);
  const l1 = new THREE.Mesh(box, leafMat);
  l1.scale.set(3, 2, 3);
  l1.position.set(x, 4, z);
  const l2 = new THREE.Mesh(box, leafMat);
  l2.scale.set(2, 1, 2);
  l2.position.set(x, 5.5, z);
  scene.add(t, l1, l2);
  solids.push({ x, z, r: 0.9 });
}
for (let i = 0; i < 40; i++) {
  const x = Math.round((Math.random() * 2 - 1) * (HALF - 2));
  const z = Math.round((Math.random() * 2 - 1) * (HALF - 2));
  if (Math.hypot(x, z) < 6) continue; // area spawn & portal tetap kosong
  addTree(x, z);
}

// ---------- Portal ----------
const frameMat = new THREE.MeshLambertMaterial({ color: 0x6a74a0 });
function frame(w, h, d, x, y, z) {
  const b = new THREE.Mesh(box, frameMat);
  b.scale.set(w, h, d);
  b.position.set(x, y, z);
  scene.add(b);
}
frame(1, 5, 1, -2, 2.5, -8);
frame(1, 5, 1, 2, 2.5, -8);
frame(5, 1, 1, 0, 5.5, -8);
const portal = new THREE.Mesh(
  new THREE.PlaneGeometry(3, 5),
  new THREE.MeshBasicMaterial({ color: 0x9be9ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
);
portal.position.set(0, 2.5, -8);
scene.add(portal);

// ---------- Awan ----------
const clouds = [];
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
for (let i = 0; i < 14; i++) {
  const c = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const p = new THREE.Mesh(box, cloudMat);
    p.scale.set(4 + Math.random() * 3, 1.5, 3 + Math.random() * 2);
    p.position.set(k * 3 - 3, Math.random(), Math.random() * 2);
    c.add(p);
  }
  c.position.set((Math.random() * 2 - 1) * 70, 14 + Math.random() * 10, (Math.random() * 2 - 1) * 70);
  scene.add(c);
  clouds.push(c);
}

// ---------- Karakter ----------
const player = new THREE.Group();
function part(w, h, d, color, x, y, z, pivotTop = false) {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color }));
  mesh.scale.set(w, h, d);
  if (pivotTop) mesh.position.y = -h / 2;
  g.add(mesh);
  g.position.set(x, y, z);
  player.add(g);
  return g;
}
part(0.8, 0.8, 0.8, 0xf2c9a0, 0, 1.9, 0);          // kepala
part(0.9, 1.0, 0.5, 0x2f7bff, 0, 1.0, 0);           // badan
const armL = part(0.35, 1.0, 0.35, 0xf2c9a0, -0.65, 1.5, 0, true);
const armR = part(0.35, 1.0, 0.35, 0xf2c9a0, 0.65, 1.5, 0, true);
const legL = part(0.4, 1.0, 0.4, 0x2a2f6a, -0.22, 0.5, 0, true);
const legR = part(0.4, 1.0, 0.4, 0x2a2f6a, 0.22, 0.5, 0, true);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
for (const ex of [-0.18, 0.18]) {
  const e = new THREE.Mesh(box, eyeMat);
  e.scale.set(0.1, 0.1, 0.05);
  e.position.set(ex, 1.95, 0.41);
  player.add(e);
}
scene.add(player);

// ---------- Input ----------
const keys = {};
window.addEventListener('keydown', (e) => (keys[e.code] = true));
window.addEventListener('keyup', (e) => (keys[e.code] = false));

// Joystick
const joyEl = document.getElementById('joy');
const stick = document.getElementById('stick');
const joy = { x: 0, y: 0 };
let joyId = null;
function joyMove(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const max = r.width / 2;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
  joy.x = dx / max;
  joy.y = dy / max;
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
}
joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(joyId); joyMove(e); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null; joy.x = joy.y = 0;
  stick.style.transform = '';
};
joyEl.addEventListener('pointerup', joyEnd);
joyEl.addEventListener('pointercancel', joyEnd);

// Tombol lompat
let jumpQueued = false;
document.getElementById('jumpBtn').addEventListener('pointerdown', () => (jumpQueued = true));

// Geser layar untuk memutar kamera
let camYaw = 0;
let camPitch = 0.45;
let lookId = null, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId) return;
  camYaw -= (e.clientX - lastX) * 0.006;
  camPitch = Math.min(1.2, Math.max(0.1, camPitch + (e.clientY - lastY) * 0.004));
  lastX = e.clientX; lastY = e.clientY;
});
const lookEnd = (e) => { if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointerup', lookEnd);
canvas.addEventListener('pointercancel', lookEnd);

// ---------- Loop ----------
const SPEED = 6, GRAVITY = 28, JUMP = 10;
let vy = 0, onGround = true, walkT = 0;
const clock = new THREE.Clock();

function respawn() {
  player.position.set(0, 0, 6);
  vy = 0;
}
respawn();

function update(dt) {
  // Arah input
  let fwd = -joy.y, strafe = joy.x;
  if (keys.KeyW || keys.ArrowUp) fwd += 1;
  if (keys.KeyS || keys.ArrowDown) fwd -= 1;
  if (keys.KeyD || keys.ArrowRight) strafe += 1;
  if (keys.KeyA || keys.ArrowLeft) strafe -= 1;
  const mag = Math.min(1, Math.hypot(fwd, strafe));

  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  let mx = -sy * fwd + cy * strafe;
  let mz = -cy * fwd - sy * strafe;
  const ml = Math.hypot(mx, mz);
  if (ml > 0) { mx /= ml; mz /= ml; }

  if (mag > 0.05) {
    player.position.x += mx * SPEED * mag * dt;
    player.position.z += mz * SPEED * mag * dt;
    const target = Math.atan2(mx, mz);
    let d = target - player.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    player.rotation.y += d * Math.min(1, dt * 12);
    walkT += dt * 10 * mag;
  } else {
    walkT = 0;
  }

  // Tabrakan pohon
  for (const s of solids) {
    const dx = player.position.x - s.x, dz = player.position.z - s.z;
    const dist = Math.hypot(dx, dz), min = s.r + 0.4;
    if (dist < min && dist > 0) {
      player.position.x = s.x + (dx / dist) * min;
      player.position.z = s.z + (dz / dist) * min;
    }
  }

  // Lompat & gravitasi
  const onIsland = Math.abs(player.position.x) <= HALF + 0.5 && Math.abs(player.position.z) <= HALF + 0.5;
  if ((jumpQueued || keys.Space) && onGround) { vy = JUMP; onGround = false; }
  jumpQueued = false;
  vy -= GRAVITY * dt;
  player.position.y += vy * dt;
  if (onIsland && player.position.y <= 0 && vy <= 0) {
    player.position.y = 0; vy = 0; onGround = true;
  } else if (!onIsland || player.position.y > 0) {
    onGround = false;
  }
  if (player.position.y < -30) respawn();

  // Animasi tangan & kaki
  const sw = Math.sin(walkT) * 0.9;
  armL.rotation.x = sw; armR.rotation.x = -sw;
  legL.rotation.x = -sw; legR.rotation.x = sw;
  portal.material.opacity = 0.7 + Math.sin(performance.now() / 300) * 0.15;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (playing) update(dt);

  // Awan bergerak
  for (const c of clouds) {
    c.position.x += dt * 1.2;
    if (c.position.x > 80) c.position.x = -80;
  }

  // Kamera (saat menu, berputar pelan)
  if (!playing) camYaw += dt * 0.15;
  const dist = 9;
  const p = player.position;
  camera.position.set(
    p.x + Math.sin(camYaw) * Math.cos(camPitch) * dist,
    p.y + 1.5 + Math.sin(camPitch) * dist,
    p.z + Math.cos(camYaw) * Math.cos(camPitch) * dist
  );
  camera.lookAt(p.x, p.y + 1.5, p.z);
  renderer.render(scene, camera);
}
animate();
