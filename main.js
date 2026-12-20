import * as THREE from 'three';
import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import { App } from '@capacitor/app';

let playing = false;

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
const rnd = new Float32Array(count);
let n = 0;
for (let x = -HALF; x <= HALF; x++) {
  for (let z = -HALF; z <= HALF; z++) {
    m.setPosition(x, -0.5, z);
    grass.setMatrixAt(n, m);
    m.setPosition(x, -1.5, z);
    dirt.setMatrixAt(n, m);
    rnd[n] = Math.random();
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

// ---------- Tema dunia / daftar game ----------
const GAMES = [
  { name: 'Pulau Hijau', desc: 'Dunia blok klasik dengan portal', sky: 0x6ec6ff, grass: [0.3, 0.65, 0.38], dirt: [0.07, 0.5, 0.28], leaf: 0x3fbf2f },
  { name: 'Gurun Pasir', desc: 'Pulau pasir di langit senja', sky: 0xffd89b, grass: [0.12, 0.6, 0.62], dirt: [0.08, 0.45, 0.4], leaf: 0x7a9a2f },
  { name: 'Dunia Salju', desc: 'Pulau salju yang dingin', sky: 0xcfe9ff, grass: [0.55, 0.2, 0.92], dirt: [0.6, 0.2, 0.6], leaf: 0x2f7a5a },
];
function applyTheme(t) {
  scene.background.set(t.sky);
  scene.fog.color.set(t.sky);
  leafMat.color.set(t.leaf);
  for (let i = 0; i < count; i++) {
    col.setHSL(t.grass[0], t.grass[1], t.grass[2] + rnd[i] * 0.08);
    grass.setColorAt(i, col);
    col.setHSL(t.dirt[0], t.dirt[1], t.dirt[2] + rnd[i] * 0.07);
    dirt.setColorAt(i, col);
  }
  grass.instanceColor.needsUpdate = true;
  dirt.instanceColor.needsUpdate = true;
}
applyTheme(GAMES[0]);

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

// ---------- Karakter (cowok & cewek) ----------
const player = new THREE.Group();
scene.add(player);
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
function block(parent, w, h, d, color, x, y, z) {
  const me = new THREE.Mesh(box, mat(color));
  me.scale.set(w, h, d);
  me.position.set(x, y, z);
  parent.add(me);
  return me;
}
// Anggota badan: pivot di atas, bagian ditumpuk ke bawah [[w,h,d,warna],...]
function limb(parent, x, y, z, parts) {
  const g = new THREE.Group();
  let off = 0;
  for (const [w, h, d, c] of parts) {
    block(g, w, h, d, c, 0, -off - h / 2, 0);
    off += h;
  }
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function makeChar(g) {
  const root = new THREE.Group();
  const skin = 0xf2d8c0, black = 0x15151c, white = 0xf2f2f2;
  block(root, 0.8, 0.8, 0.8, skin, 0, 2.3, 0); // kepala
  block(root, 0.1, 0.18, 0.05, 0x000000, -0.18, 2.28, 0.41); // mata
  block(root, 0.1, 0.18, 0.05, 0x000000, 0.18, 2.28, 0.41);
  let c;
  if (g === 'cowok') {
    const hair = 0x2b1b14;
    block(root, 0.9, 0.35, 0.9, hair, 0, 2.62, -0.02);
    block(root, 0.9, 0.28, 0.2, hair, 0, 2.45, 0.4);
    block(root, 0.2, 0.5, 0.7, hair, -0.43, 2.4, -0.05);
    block(root, 0.2, 0.5, 0.7, hair, 0.43, 2.4, -0.05);
    block(root, 1.05, 1.0, 0.6, black, 0, 1.4, 0); // hoodie
    block(root, 0.28, 0.28, 0.05, 0xdddddd, 0, 1.55, 0.31);
    block(root, 1.07, 0.1, 0.62, white, 0, 0.95, 0);
    c = {
      armL: limb(root, -0.75, 1.85, 0, [[0.45, 0.75, 0.45, black], [0.46, 0.1, 0.46, white], [0.36, 0.15, 0.36, skin]]),
      armR: limb(root, 0.75, 1.85, 0, [[0.45, 0.75, 0.45, black], [0.46, 0.1, 0.46, white], [0.36, 0.15, 0.36, skin]]),
      legL: limb(root, -0.27, 0.9, 0, [[0.55, 0.75, 0.55, black], [0.58, 0.15, 0.62, white]]),
      legR: limb(root, 0.27, 0.9, 0, [[0.55, 0.75, 0.55, black], [0.58, 0.15, 0.62, white]]),
    };
  } else {
    const hair = 0x241a1c;
    block(root, 0.95, 0.4, 0.95, hair, 0, 2.62, -0.02);
    block(root, 0.95, 0.3, 0.2, hair, 0, 2.45, 0.42);
    block(root, 0.95, 1.7, 0.3, hair, 0, 1.75, -0.45); // rambut panjang
    block(root, 0.18, 1.1, 0.5, hair, -0.5, 1.95, -0.1);
    block(root, 0.18, 1.1, 0.5, hair, 0.5, 1.95, -0.1);
    block(root, 0.22, 0.22, 0.05, white, 0.3, 2.6, 0.47); // jepit bintang
    block(root, 1.0, 0.9, 0.6, black, 0, 1.45, 0); // hoodie MAPS
    block(root, 0.55, 0.1, 0.05, white, 0, 1.55, 0.31);
    block(root, 1.1, 0.3, 0.7, 0x3a3a44, 0, 0.98, 0); // rok
    block(root, 1.12, 0.06, 0.72, white, 0, 0.84, 0);
    c = {
      armL: limb(root, -0.75, 1.85, 0, [[0.5, 0.85, 0.5, black], [0.52, 0.1, 0.52, white], [0.34, 0.1, 0.34, skin]]),
      armR: limb(root, 0.75, 1.85, 0, [[0.5, 0.85, 0.5, black], [0.52, 0.1, 0.52, white], [0.34, 0.1, 0.34, skin]]),
      legL: limb(root, -0.25, 0.83, 0, [[0.38, 0.25, 0.38, skin], [0.6, 0.45, 0.6, black], [0.58, 0.13, 0.64, white]]),
      legR: limb(root, 0.25, 0.83, 0, [[0.38, 0.25, 0.38, skin], [0.6, 0.45, 0.6, black], [0.58, 0.13, 0.64, white]]),
    };
  }
  player.add(root);
  root.visible = false;
  return { root, ...c };
}
const chars = { cowok: makeChar('cowok'), cewek: makeChar('cewek') };
let cur = chars.cowok;
function setGender(g) {
  cur = chars[g] || chars.cowok;
  chars.cowok.root.visible = cur === chars.cowok;
  chars.cewek.root.visible = cur === chars.cewek;
}
setGender('cowok');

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
  cur.armL.rotation.x = sw; cur.armR.rotation.x = -sw;
  cur.legL.rotation.x = -sw; cur.legR.rotation.x = sw;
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

// ---------- Akun, lobby, chat (data disimpan di HP) ----------
const $ = (id) => document.getElementById(id);
const screens = ['auth', 'login', 'signup', 'lobby'];
function show(name) {
  menu_.classList.remove('hidden');
  hud.classList.add('hidden');
  playing = false;
  screens.forEach((n) => $(n).classList.toggle('hidden', n !== name));
}
const menu_ = $('menu'), hud = $('hud');
const users = () => JSON.parse(localStorage.getItem('maps_users') || '{}');
async function hash(t) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { return btoa(unescape(encodeURIComponent(t))); }
}
let me = null; // {name, gender}

function goLobby() {
  $('meName').textContent = me.name;
  $('meImg').src = me.gender === 'cewek' ? './cewek.jpg' : './cowok.jpg';
  $('meImg').src = document.querySelector(me.gender === 'cewek' ? '#gCewek img' : '#gCowok img').src;
  show('lobby');
}

$('btnLogin').onclick = () => { $('lErr').textContent = ''; show('login'); };
$('btnSignin').onclick = () => { $('sErr').textContent = ''; show('signup'); };
$('lBack').onclick = $('sBack').onclick = () => show('auth');

let pick = null;
function pickGender(g) {
  pick = g;
  $('gCowok').classList.toggle('sel', g === 'cowok');
  $('gCewek').classList.toggle('sel', g === 'cewek');
}
$('gCowok').onclick = () => pickGender('cowok');
$('gCewek').onclick = () => pickGender('cewek');

$('sGo').onclick = async () => {
  const name = $('sUser').value.trim(), pass = $('sPass').value;
  const err = (t) => ($('sErr').textContent = t);
  if (name.length < 3) return err('Username minimal 3 huruf');
  if (pass.length < 4) return err('Password minimal 4 karakter');
  if (!pick) return err('Pilih gender: Cowok atau Cewek');
  const u = users();
  if (u[name.toLowerCase()]) return err('Username sudah dipakai');
  u[name.toLowerCase()] = { name, pass: await hash(pass), gender: pick };
  localStorage.setItem('maps_users', JSON.stringify(u));
  localStorage.setItem('maps_session', name.toLowerCase());
  me = { name, gender: pick };
  goLobby();
};

$('lGo').onclick = async () => {
  const key = $('lUser').value.trim().toLowerCase();
  const u = users()[key];
  if (!u || u.pass !== (await hash($('lPass').value))) return ($('lErr').textContent = 'Username atau password salah');
  localStorage.setItem('maps_session', key);
  me = { name: u.name, gender: u.gender };
  goLobby();
};

$('logoutBtn').onclick = () => { localStorage.removeItem('maps_session'); me = null; show('auth'); };
$('quitBtn').onclick = () => { try { App.exitApp(); } catch (e) { window.close(); } };

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const hsl = (c) => 'hsl(' + c[0] * 360 + ' ' + c[1] * 100 + '% ' + (c[2] + 0.04) * 100 + '%)';
GAMES.forEach((g, i) => {
  const b = document.createElement('button');
  b.className = 'gc';
  b.innerHTML = '<div class="thumb" style="background:linear-gradient(' + hex(g.sky) + ' 62%,' + hsl(g.grass) + ' 62%)"></div><span class="gname">' + g.name.toUpperCase() + '</span><small>' + g.desc + '</small>';
  b.onclick = () => startGame(i);
  $('gameList').appendChild(b);
});

// Tombol mata: lihat / sembunyikan sandi
document.querySelectorAll('.eye').forEach((btn) => {
  btn.onclick = () => {
    const input = $(btn.dataset.for);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? '🙈' : '👁';
  };
});

function startGame(i) {
  applyTheme(GAMES[i]);
  setGender(me.gender);
  respawn();
  $('chatLog').innerHTML = '';
  $('chat').classList.add('hidden');
  addMsg(null, 'Kamu masuk ke ' + GAMES[i].name + ' sebagai ' + me.name);
  addMsg(null, 'Catatan: chat online antar pemain butuh server. Saat ini chat masih lokal.');
  menu_.classList.add('hidden');
  hud.classList.remove('hidden');
  playing = true;
}
$('menuBtn').onclick = () => show('lobby');

function addMsg(name, text) {
  const d = document.createElement('div');
  if (name) { const b = document.createElement('b'); b.textContent = name + ': '; d.append(b, text); }
  else { d.className = 'sys'; d.textContent = text; }
  $('chatLog').appendChild(d);
  $('chatLog').scrollTop = 1e6;
}
$('chatBtn').onclick = () => $('chat').classList.toggle('hidden');
function sendChat() {
  const t = $('chatIn').value.trim();
  if (!t) return;
  addMsg(me.name, t);
  $('chatIn').value = '';
}
$('chatSend').onclick = sendChat;
$('chatIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
// Cegah tombol keyboard WASD/spasi terbaca saat mengetik chat
$('chatIn').addEventListener('keydown', (e) => e.stopPropagation());

// Mulai: auto login kalau sudah pernah punya akun di HP ini
const sess = localStorage.getItem('maps_session');
const saved = sess && users()[sess];
if (saved) { me = { name: saved.name, gender: saved.gender }; goLobby(); } else show('auth');
