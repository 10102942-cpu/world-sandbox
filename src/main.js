const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");
const statusEl = document.querySelector("#engine-status");
const toastEl = document.querySelector("#toast");
const P = window.planck;

let world = null;
let activeWorld = "city";
let paused = false;
let speed = 1;
let lastFrame = 0;
let accumulator = 0;
let selected = null;
let entries = [];
let buildingGroups = [];
let pendingImpacts = [];
let toastTimer = 0;
let view = { x: 0, y: 5.1, scale: 34 };
let viewWidth = 0;
let viewHeight = 0;
let dpr = 1;
let pointerState = null;

const V = (x, y) => P.Vec2(x, y);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2100);
}

function updateCount() {
  document.querySelector("#object-count").textContent = entries.length;
}

function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  return {
    x: (px - viewWidth / 2) / view.scale + view.x,
    y: (viewHeight / 2 - py) / view.scale + view.y
  };
}

function worldToScreen(x, y) {
  return {
    x: viewWidth / 2 + (x - view.x) * view.scale,
    y: viewHeight / 2 - (y - view.y) * view.scale
  };
}

function addEntry(body, data) {
  const entry = Object.assign({ body, removed: false }, data);
  body.setUserData(entry);
  entries.push(entry);
  updateCount();
  return entry;
}

function makeGround(y) {
  const body = world.createBody({ position: V(0, y - 0.5) });
  body.createFixture(new P.Box(100, 0.5), { friction: 0.85 });
}

function makeBuilding(x = 8.5, floors = 7, columns = 6) {
  const group = { label: "Edificio", parts: [], x, floors, columns };
  const brickW = 0.86;
  const brickH = 0.86;
  const palette = ["#b9c3c8", "#9eafb8", "#c6b7a4", "#9aaab0"];
  for (let row = 0; row < floors; row++) {
    for (let col = 0; col < columns; col++) {
      const px = x + col * (brickW + 0.035);
      const py = brickH / 2 + row * (brickH + 0.035);
      const body = world.createBody({ position: V(px, py) });
      body.createFixture(new P.Box(brickW / 2, brickH / 2), {
        density: 1,
        friction: 0.75,
        restitution: 0.02
      });
      const entry = addEntry(body, {
        kind: "buildingPart",
        label: "Edificio",
        color: palette[(row + col) % palette.length],
        width: brickW,
        height: brickH,
        group,
        original: { x: px, y: py, angle: 0 }
      });
      group.parts.push(entry);
    }
  }
  buildingGroups.push(group);
  return group;
}

function makePlane(x = -10, y = 7.5) {
  const body = world.createDynamicBody({ position: V(x, y), linearDamping: 0.08, angularDamping: 0.16 });
  body.createFixture(new P.Box(2.0, 0.19), { density: 0.48, friction: 0.42, restitution: 0.08 });
  body.createFixture({ shape: new P.Box(0.62, 0.065, V(0.05, 0.17)), density: 0.18, friction: 0.4 });
  return addEntry(body, { kind: "plane", label: "Avión", color: "#e7edf0", width: 4.3, height: 0.82 });
}

function makeShip(x = 0, y = 2.3) {
  const body = world.createDynamicBody({ position: V(x, y), linearDamping: 0.55, angularDamping: 0.9 });
  body.createFixture(new P.Box(2.65, 0.38), { density: 0.55, friction: 0.65, restitution: 0.02 });
  body.createFixture({ shape: new P.Box(0.95, 0.42, V(-0.35, 0.63)), density: 0.25, friction: 0.6 });
  body.createFixture({ shape: new P.Box(0.42, 0.32, V(-1.25, 1.28)), density: 0.18, friction: 0.5 });
  return addEntry(body, { kind: "ship", label: "Barco", color: "#456d88", width: 5.3, height: 2.1 });
}

function makeCrate(x = 0, y = 9) {
  const body = world.createDynamicBody({ position: V(x, y), angularDamping: 0.08 });
  body.createFixture(new P.Box(0.65, 0.65), { density: 1.2, friction: 0.55, restitution: 0.08 });
  return addEntry(body, { kind: "crate", label: "Caja física", color: "#c88c4b", width: 1.3, height: 1.3 });
}

function makeNPC(x = 1, y = 1.2) {
  const body = world.createDynamicBody({ position: V(x, y), fixedRotation: true, linearDamping: 1.5 });
  body.createFixture(new P.Circle(0.27), { density: 0.8, friction: 0.5 });
  return addEntry(body, { kind: "npc", label: "Persona", color: "#e6b77d", width: 0.65, height: 1.2, walkDirection: Math.random() < 0.5 ? -1 : 1, walkTimer: 1 + Math.random() * 3 });
}

function buildCity() {
  makeGround(0);
  makeBuilding(7.2, 7, 6);
  makeBuilding(15.1, 4, 5);
  makeCrate(-3.5, 4.5);
}

function buildOcean() {
  makeGround(-8);
  makeShip(-1.5, 2.1);
  makeShip(7, 2.8);
}

function clearWorld() {
  if (world) {
    let body = world.getBodyList();
    while (body) {
      const next = body.getNext();
      world.destroyBody(body);
      body = next;
    }
  }
  entries = [];
  buildingGroups = [];
  pendingImpacts = [];
  selected = null;
  showSelection(null);
  updateCount();
}

function switchWorld(type) {
  activeWorld = type;
  clearWorld();
  world = new P.World({ gravity: V(0, -10) });
  world.on("begin-contact", contact => {
    const a = contact.getFixtureA().getBody().getUserData();
    const b = contact.getFixtureB().getBody().getUserData();
    if (a && b && a.kind === "plane" && b.kind === "buildingPart") pendingImpacts.push({ group: b.group, hit: b });
    if (b && a && b.kind === "plane" && a.kind === "buildingPart") pendingImpacts.push({ group: a.group, hit: a });
  });
  if (type === "city") {
    buildCity();
    document.querySelector("#scene-name").textContent = "CIUDAD / ESCENARIO 01";
    toast("Escenario de ciudad 2D cargado");
  } else {
    buildOcean();
    document.querySelector("#scene-name").textContent = "MAR / ESCENARIO 01";
    toast("Escenario marítimo 2D cargado");
  }
  document.querySelectorAll("[data-world]").forEach(button => button.classList.toggle("active", button.dataset.world === type));
  document.querySelector("#physics-status").textContent = "Planck.js";
}

function damageBuilding(group, hit) {
  if (!group || !hit || hit.removed) return;
  const impact = hit.body.getPosition();
  let broken = 0;
  for (const part of group.parts) {
    if (part.removed || part.body.isDynamic()) continue;
    const p = part.body.getPosition();
    const dx = p.x - impact.x;
    const dy = p.y - impact.y;
    if (dx * dx + dy * dy > 2.7 * 2.7) continue;
    part.body.setType("dynamic");
    part.body.setAwake(true);
    const direction = dx >= 0 ? 1 : -1;
    part.body.applyLinearImpulse(V(direction * 0.7, 0.35), part.body.getWorldCenter(), true);
    broken++;
  }
  if (broken) toast("Daño estructural: " + broken + " piezas liberadas");
}

function processImpacts() {
  if (!pendingImpacts.length) return;
  const unique = new Map();
  for (const hit of pendingImpacts) unique.set(hit.group, hit);
  pendingImpacts = [];
  for (const hit of unique.values()) damageBuilding(hit.group, hit.hit);
}

function repairBuildings() {
  let repaired = 0;
  for (const group of buildingGroups) {
    for (const part of group.parts) {
      if (part.removed) continue;
      part.body.setType("static");
      part.body.setTransform(V(part.original.x, part.original.y), part.original.angle);
      part.body.setLinearVelocity(V(0, 0));
      part.body.setAngularVelocity(0);
      part.body.setAwake(true);
      repaired++;
    }
  }
  toast(repaired ? "Edificios restaurados" : "No hay edificios que reparar");
}

function showSelection(entry) {
  const empty = document.querySelector("#inspector-empty");
  const content = document.querySelector("#inspector-content");
  empty.hidden = !!entry;
  content.hidden = !entry;
  document.querySelector("#selection-name").textContent = entry ? entry.label : "Ninguno";
  document.querySelector("#selection-detail").textContent = entry ? "Tipo: " + entry.kind : "Selecciona un objeto del mundo";
  if (entry) {
    document.querySelector("#inspect-name").textContent = entry.label;
    updateInspector();
  }
}

function updateInspector() {
  if (!selected || selected.removed) return;
  const p = selected.body.getPosition();
  document.querySelector("#pos-x").textContent = p.x.toFixed(2);
  document.querySelector("#pos-y").textContent = p.y.toFixed(2);
  const v = selected.body.getLinearVelocity();
  const moving = Math.hypot(v.x, v.y) > 0.25;
  const state = document.querySelector("#object-state");
  state.textContent = moving ? "En movimiento" : "En reposo";
  state.className = moving ? "" : "good";
  document.querySelector("#coordinates").textContent = "X: " + p.x.toFixed(1) + " · Y: " + p.y.toFixed(1);
}

function pointInside(entry, point) {
  const p = entry.body.getPosition();
  const angle = entry.body.getAngle();
  const dx = point.x - p.x;
  const dy = point.y - p.y;
  const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
  const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(localX) <= entry.width / 2 + 0.12 && Math.abs(localY) <= entry.height / 2 + 0.12;
}

function pickEntry(point) {
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    if (!entry.removed && pointInside(entry, point)) return entry;
  }
  return null;
}

function removeSelected() {
  if (!selected) return;
  const entry = selected;
  entry.removed = true;
  world.destroyBody(entry.body);
  entries = entries.filter(item => item !== entry);
  if (entry.group) entry.group.parts = entry.group.parts.filter(item => item !== entry);
  selected = null;
  showSelection(null);
  updateCount();
  toast("Elemento eliminado");
}

function spawn(type) {
  let entry;
  if (type === "building") {
    const group = makeBuilding(view.x + 5, 5, 5);
    entry = group.parts[Math.floor(group.parts.length / 2)];
  } else if (type === "plane") {
    entry = makePlane(view.x - 8, view.y + 2.5);
  } else if (type === "ship") {
    entry = makeShip(view.x, activeWorld === "ocean" ? 2.5 : 4.5);
  } else if (type === "npc") {
    entry = makeNPC(view.x, 1.2);
  } else {
    entry = makeCrate(view.x, view.y + 3.5);
  }
  selected = entry;
  showSelection(selected);
  toast("Añadido: " + entry.label);
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewWidth = rect.width;
  viewHeight = rect.height;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
  if (activeWorld === "ocean") {
    gradient.addColorStop(0, "#94c5d8");
    gradient.addColorStop(1, "#d4e7e8");
  } else {
    gradient.addColorStop(0, "#92bfd0");
    gradient.addColorStop(1, "#d4e1df");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, viewWidth, viewHeight);
  ctx.strokeStyle = "rgba(35,75,91,0.10)";
  ctx.lineWidth = 1;
  const spacing = view.scale;
  const firstX = ((viewWidth / 2 - view.x * spacing) % spacing + spacing) % spacing;
  for (let x = firstX; x < viewWidth; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, viewHeight);
    ctx.stroke();
  }
}

function drawGround() {
  const groundY = activeWorld === "ocean" ? -8 : 0;
  const p = worldToScreen(0, groundY);
  ctx.fillStyle = activeWorld === "ocean" ? "#786d59" : "#63745e";
  ctx.fillRect(0, p.y, viewWidth, viewHeight - p.y + 2);
  ctx.fillStyle = activeWorld === "ocean" ? "#9a8c70" : "#82916f";
  ctx.fillRect(0, p.y, viewWidth, 5);
}

function drawWater(time) {
  if (activeWorld !== "ocean") return;
  const waterY = worldToScreen(0, 0).y;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= viewWidth + 10; x += 10) {
    const wave = Math.sin(x * 0.018 + time * 0.0012) * 3 + Math.sin(x * 0.009 - time * 0.0007) * 2;
    ctx.lineTo(x, waterY + wave);
  }
  ctx.lineTo(viewWidth, viewHeight);
  ctx.lineTo(0, viewHeight);
  ctx.closePath();
  ctx.fillStyle = "rgba(35,142,184,0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(215,246,250,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawEntry(entry) {
  if (entry.removed) return;
  const p = entry.body.getPosition();
  const screen = worldToScreen(p.x, p.y);
  const angle = entry.body.getAngle();
  const w = entry.width * view.scale;
  const h = entry.height * view.scale;
  ctx.save();
  ctx.translate(screen.x, screen.y);
  ctx.rotate(-angle);
  if (entry.kind === "plane") {
    ctx.fillStyle = "#f2f4f1";
    ctx.strokeStyle = "#42596b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.49, 0);
    ctx.lineTo(-w * 0.38, -h * 0.18);
    ctx.lineTo(w * 0.38, -h * 0.18);
    ctx.lineTo(w * 0.49, 0);
    ctx.lineTo(w * 0.37, h * 0.18);
    ctx.lineTo(-w * 0.4, h * 0.18);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#4c91b5";
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, -h * 0.08);
    ctx.lineTo(w * 0.08, -h * 0.95);
    ctx.lineTo(w * 0.2, -h * 0.95);
    ctx.lineTo(w * 0.12, -h * 0.06);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, -h * 0.12);
    ctx.lineTo(-w * 0.43, -h * 0.65);
    ctx.lineTo(-w * 0.32, -h * 0.65);
    ctx.lineTo(-w * 0.17, -h * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#314b5d";
    ctx.beginPath(); ctx.arc(w * 0.27, 0, h * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (entry.kind === "ship") {
    ctx.fillStyle = "#314d63";
    ctx.strokeStyle = "#e5eef0";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.03);
    ctx.lineTo(w * 0.5, -h * 0.03);
    ctx.lineTo(w * 0.38, h * 0.28);
    ctx.lineTo(-w * 0.36, h * 0.28);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e7e3d8";
    ctx.fillRect(-w * 0.24, -h * 0.58, w * 0.49, h * 0.53);
    ctx.fillStyle = "#7db1c5";
    ctx.fillRect(-w * 0.13, -h * 0.48, w * 0.1, h * 0.16);
    ctx.fillRect(w * 0.02, -h * 0.48, w * 0.1, h * 0.16);
    ctx.fillStyle = "#d4d9d8";
    ctx.fillRect(-w * 0.34, -h * 0.3, w * 0.15, h * 0.27);
  } else if (entry.kind === "npc") {
    ctx.fillStyle = "#354b5e";
    ctx.beginPath();
    ctx.roundRect(-w * 0.22, -h * 0.05, w * 0.44, h * 0.48, w * 0.1);
    ctx.fill();
    ctx.fillStyle = "#e8b985";
    ctx.beginPath(); ctx.arc(0, -h * 0.34, w * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#263a4c"; ctx.lineWidth = Math.max(2, w * 0.07);
    ctx.beginPath(); ctx.moveTo(-w * 0.1, h * 0.42); ctx.lineTo(-w * 0.16, h * 0.5); ctx.moveTo(w * 0.1, h * 0.42); ctx.lineTo(w * 0.16, h * 0.5); ctx.stroke();
  } else {
    ctx.fillStyle = entry.color || "#c68d50";
    ctx.strokeStyle = entry.kind === "buildingPart" ? "#72838a" : "#5d4935";
    ctx.lineWidth = entry.kind === "buildingPart" ? 0.8 : 1.5;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    if (entry.kind === "crate") {
      ctx.strokeStyle = "#8a5a2e";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-w * 0.42, -h * 0.42); ctx.lineTo(w * 0.42, h * 0.42); ctx.moveTo(w * 0.42, -h * 0.42); ctx.lineTo(-w * 0.42, h * 0.42); ctx.stroke();
    }
  }
  if (entry === selected) {
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function draw(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBackground();
  drawGround();
  drawWater(time);
  for (const entry of entries) drawEntry(entry);
}

function updateNPCs(dt) {
  for (const entry of entries) {
    if (entry.kind !== "npc" || entry.removed || entry === selected) continue;
    entry.walkTimer -= dt;
    if (entry.walkTimer <= 0) {
      entry.walkDirection *= -1;
      entry.walkTimer = 1.5 + Math.random() * 3.5;
    }
    const v = entry.body.getLinearVelocity();
    if (Math.abs(v.x) < 1.2) entry.body.setLinearVelocity(V(entry.walkDirection * 0.6, v.y));
  }
}

function applyBuoyancy() {
  if (activeWorld !== "ocean") return;
  for (const entry of entries) {
    if (entry.kind !== "ship" || entry.removed) continue;
    const p = entry.body.getPosition();
    const submerged = clamp((0.9 - p.y) / 1.2, 0, 1.4);
    if (submerged > 0) {
      entry.body.applyForceToCenter(V(0, submerged * 42), true);
      const v = entry.body.getLinearVelocity();
      entry.body.setLinearVelocity(V(v.x * 0.995, v.y * 0.98));
    }
  }
}

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min((time - (lastFrame || time)) / 1000, 0.04);
  lastFrame = time;
  if (world && !paused && speed > 0) {
    accumulator += dt * speed;
    while (accumulator >= 1 / 60) {
      updateNPCs(1 / 60);
      applyBuoyancy();
      world.step(1 / 60);
      processImpacts();
      accumulator -= 1 / 60;
    }
  }
  if (selected) updateInspector();
  draw(time);
}

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  const point = screenToWorld(event.clientX, event.clientY);
  const hit = pickEntry(point);
  if (hit) {
    selected = hit;
    showSelection(hit);
    if (hit.body.isDynamic()) {
      pointerState = {
        type: "object",
        entry: hit,
        start: point,
        offsetX: hit.body.getPosition().x - point.x,
        offsetY: hit.body.getPosition().y - point.y,
        last: point
      };
    } else {
      pointerState = { type: "select", start: point, last: point };
    }
  } else {
    selected = null;
    showSelection(null);
    pointerState = { type: "pan", startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY };
  }
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!pointerState) return;
  if (pointerState.type === "pan") {
    const dx = event.clientX - pointerState.lastX;
    const dy = event.clientY - pointerState.lastY;
    view.x -= dx / view.scale;
    view.y += dy / view.scale;
    pointerState.lastX = event.clientX;
    pointerState.lastY = event.clientY;
  } else if (pointerState.type === "object") {
    const point = screenToWorld(event.clientX, event.clientY);
    const entry = pointerState.entry;
    if (entry && !entry.removed) {
      entry.body.setTransform(V(point.x + pointerState.offsetX, point.y + pointerState.offsetY), entry.body.getAngle());
      entry.body.setLinearVelocity(V(0, 0));
      entry.body.setAngularVelocity(0);
      pointerState.last = point;
    }
  }
});

function finishPointer(event) {
  if (!pointerState) return;
  if (pointerState.type === "object") {
    const end = screenToWorld(event.clientX, event.clientY);
    const dx = end.x - pointerState.start.x;
    const dy = end.y - pointerState.start.y;
    if (Math.hypot(dx, dy) > 0.25 && pointerState.entry && !pointerState.entry.removed) {
      pointerState.entry.body.setLinearVelocity(V(clamp(dx * 2.2, -18, 18), clamp(dy * 2.2, -14, 14)));
      pointerState.entry.body.setAwake(true);
    }
  }
  pointerState = null;
}
canvas.addEventListener("pointerup", finishPointer);
canvas.addEventListener("pointercancel", () => pointerState = null);
canvas.addEventListener("wheel", event => {
  event.preventDefault();
  const before = screenToWorld(event.clientX, event.clientY);
  view.scale = clamp(view.scale * (event.deltaY < 0 ? 1.1 : 0.9), 14, 85);
  const after = screenToWorld(event.clientX, event.clientY);
  view.x += before.x - after.x;
  view.y += before.y - after.y;
}, { passive: false });

document.querySelectorAll("[data-world]").forEach(button => button.addEventListener("click", () => switchWorld(button.dataset.world)));
document.querySelectorAll("[data-object]").forEach(button => button.addEventListener("click", () => spawn(button.dataset.object)));
document.querySelector("#pause-btn").addEventListener("click", event => {
  paused = !paused;
  event.currentTarget.textContent = paused ? "▶ Continuar" : "Ⅱ Pausar";
  toast(paused ? "Simulación pausada" : "Simulación reanudada");
});
document.querySelector("#reset-btn").addEventListener("click", () => switchWorld(activeWorld));
document.querySelector("#delete-btn").addEventListener("click", removeSelected);
document.querySelector("#repair-btn").addEventListener("click", repairBuildings);
document.querySelector("#speed").addEventListener("input", event => {
  speed = Number(event.target.value);
  document.querySelector("#speed-value").textContent = speed.toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "×";
});

window.addEventListener("resize", resize);

function init() {
  if (!P || !ctx) {
    document.querySelector("#canvas-error").hidden = false;
    statusEl.innerHTML = "<i></i> Error en el motor 2D";
    return;
  }
  resize();
  switchWorld("city");
  statusEl.classList.add("ready");
  statusEl.innerHTML = "<i></i> Motor 2D listo";
  document.querySelector("#physics-status").textContent = "Planck.js";
  document.querySelector("#pause-btn").disabled = false;
  document.querySelector("#reset-btn").disabled = false;
  requestAnimationFrame(frame);
}
init();