import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";

const mount = document.querySelector("#scene");
const statusEl = document.querySelector("#engine-status");
const toastEl = document.querySelector("#toast");
const objects = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let world, scene, camera, renderer, physicsReady = false, paused = false;
let selected = null, speed = 1, activeWorld = "city", lastTime = 0, toastTimer;
const meshBodies = new Map();

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function material(color, roughness = 0.85, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addMesh(mesh, body = null, label = "Objeto", kind = "object") {
  mesh.userData.label = label;
  mesh.userData.kind = kind;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  objects.push(mesh);
  if (body) meshBodies.set(mesh, body);
  updateCount();
  return mesh;
}

function addStaticBox(name, position, size, color, kind = "building") {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material(color));
  mesh.position.set(...position);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...position));
  world.createCollider(RAPIER.ColliderDesc.cuboid(size[0]/2, size[1]/2, size[2]/2), body);
  return addMesh(mesh, body, name, kind);
}

function addDynamicBox(name, position, size, color, kind = "crate") {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material(color));
  mesh.position.set(...position);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...position).setLinearDamping(0.15));
  world.createCollider(RAPIER.ColliderDesc.cuboid(size[0]/2, size[1]/2, size[2]/2).setDensity(1.2), body);
  return addMesh(mesh, body, name, kind);
}

function addBuilding(x, z, floors = 5, width = 5, depth = 5) {
  const height = floors * 2.1;
  const colors = [0x9aa9b4, 0xb8a995, 0x899da8, 0xc0b8a8, 0x718c9b];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const building = addStaticBox("Edificio · " + floors + " pisos", [x, height/2, z], [width, height, depth], color);
  const windows = new THREE.Group();
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x294b60, metalness: 0.25, roughness: 0.25 });
  for (let floor = 0; floor < floors; floor++) {
    for (let side = -1; side <= 1; side++) {
      for (const face of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.95, 0.045), windowMat);
        pane.position.set(side * 1.35, floor * 2.1 - height/2 + 1.25, face * (depth/2 + 0.026));
        windows.add(pane);
      }
    }
  }
  windows.position.copy(building.position);
  scene.add(windows);
  building.userData.decorations = [windows];
  return building;
}

function addPlane(position = [0, 10, 0]) {
  const group = new THREE.Group();
  const bodyMat = material(0xe8edf0, 0.45, 0.15);
  const wingMat = material(0x3d83ad, 0.5, 0.1);
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 7.2, 12), bodyMat);
  fuselage.rotation.z = Math.PI / 2;
  group.add(fuselage);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 10), wingMat);
  group.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 2.5), wingMat);
  tail.position.x = -2.8;
  group.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 1.2), wingMat);
  fin.position.set(-2.9, 0.55, 0);
  group.add(fin);
  group.position.set(...position);
  group.rotation.y = Math.PI / 2;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...position).setLinearDamping(0.08).setAngularDamping(0.3));
  world.createCollider(RAPIER.ColliderDesc.cuboid(3.7, 0.45, 5).setDensity(0.25), body);
  addMesh(group, body, "Avión de prueba", "plane");
  return group;
}

function addShip(position = [0, 1, -8]) {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(11, 1.1, 2.6), material(0x354c60));
  hull.position.y = 0;
  group.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6, 1.3, 2.2), material(0xe0d6c3));
  deck.position.set(-0.4, 1.05, 0);
  group.add(deck);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2, 1.3, 1.8), material(0xf0eee5));
  bridge.position.set(-2.2, 2.35, 0);
  group.add(bridge);
  group.position.set(...position);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...position).setLinearDamping(1.5).setAngularDamping(1.5));
  world.createCollider(RAPIER.ColliderDesc.cuboid(5.5, 0.55, 1.3).setDensity(0.45), body);
  addMesh(group, body, "Barco de prueba", "ship");
  return group;
}

function createGround() {
  const ground = new THREE.Mesh(new THREE.BoxGeometry(180, 1, 180), material(0x71836d));
  ground.position.y = -0.55;
  scene.add(ground);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.55, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(90, 0.5, 90), body);
}

function createOcean() {
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180, 50, 50),
    new THREE.MeshStandardMaterial({ color: 0x167eaa, roughness: 0.28, metalness: 0.12, transparent: true, opacity: 0.88 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.15;
  water.userData.isWater = true;
  scene.add(water);
  const seabed = new THREE.Mesh(new THREE.BoxGeometry(180, 1, 180), material(0x6e806f));
  seabed.position.y = -5;
  scene.add(seabed);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -5, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(90, 0.5, 90), body);
}

function buildCity() {
  createGround();
  const roadMat = material(0x343c43);
  const road = new THREE.Mesh(new THREE.BoxGeometry(100, 0.04, 9), roadMat);
  road.position.set(0, 0.02, 0);
  scene.add(road);
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    addBuilding(i * 10, -10, 3 + Math.floor(Math.random() * 7), 5.5, 5.5);
    addBuilding(i * 10, 12, 2 + Math.floor(Math.random() * 5), 5.5, 5.5);
  }
  for (let i = -45; i <= 45; i += 5) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.025, 0.12), material(0xe5d9a7));
    line.position.set(i, 0.06, 0);
    scene.add(line);
  }
}

function buildOcean() {
  createOcean();
  addShip([0, 1.5, 0]);
  addShip([14, 1.5, -8]);
}

function updateCount() {
  document.querySelector("#object-count").textContent = objects.length;
}

function clearWorld() {
  for (const mesh of objects) {
    scene.remove(mesh);
    if (mesh.userData.decorations) mesh.userData.decorations.forEach(d => scene.remove(d));
    const body = meshBodies.get(mesh);
    if (body && world) world.removeRigidBody(body);
  }
  objects.length = 0;
  meshBodies.clear();
  selected = null;
  showSelection(null);
  for (const child of [...scene.children]) {
    if (child.userData.isWorldDecoration) scene.remove(child);
  }
  updateCount();
}

function switchWorld(type) {
  activeWorld = type;
  clearWorld();
  if (type === "city") {
    buildCity();
    document.querySelector("#scene-name").textContent = "CIUDAD / ESCENARIO 01";
    toast("Escenario de ciudad cargado");
  } else {
    buildOcean();
    document.querySelector("#scene-name").textContent = "MAR / ESCENARIO 01";
    toast("Escenario marítimo cargado");
  }
  document.querySelectorAll("[data-world]").forEach(b => b.classList.toggle("active", b.dataset.world === type));
}

function showSelection(mesh) {
  const empty = document.querySelector("#inspector-empty");
  const content = document.querySelector("#inspector-content");
  empty.hidden = !!mesh;
  content.hidden = !mesh;
  document.querySelector("#selection-name").textContent = mesh ? mesh.userData.label : "Ninguno";
  document.querySelector("#selection-detail").textContent = mesh ? "Tipo: " + mesh.userData.kind : "Haz clic en un objeto del mundo";
  if (!mesh) return;
  document.querySelector("#inspect-name").textContent = mesh.userData.label;
  updateInspector();
}

function updateInspector() {
  if (!selected) return;
  document.querySelector("#pos-x").textContent = selected.position.x.toFixed(1);
  document.querySelector("#pos-y").textContent = selected.position.y.toFixed(1);
  document.querySelector("#pos-z").textContent = selected.position.z.toFixed(1);
  document.querySelector("#coordinates").textContent = "X: " + selected.position.x.toFixed(1) + " · Y: " + selected.position.y.toFixed(1) + " · Z: " + selected.position.z.toFixed(1);
}

function selectAt(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(objects.flatMap(o => [o, ...(o.children || [])]), true);
  const found = hits.find(hit => {
    let node = hit.object;
    while (node && !objects.includes(node)) node = node.parent;
    return node;
  });
  if (!found) {
    selected = null;
    showSelection(null);
    return;
  }
  let node = found.object;
  while (node && !objects.includes(node)) node = node.parent;
  selected = node;
  showSelection(selected);
}

function removeSelected() {
  if (!selected) return;
  const index = objects.indexOf(selected);
  if (index >= 0) objects.splice(index, 1);
  scene.remove(selected);
  if (selected.userData.decorations) selected.userData.decorations.forEach(d => scene.remove(d));
  const body = meshBodies.get(selected);
  if (body) world.removeRigidBody(body);
  meshBodies.delete(selected);
  selected = null;
  showSelection(null);
  updateCount();
  toast("Objeto eliminado");
}

function spawn(type) {
  if (type === "building") {
    const mesh = addBuilding((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 16, 3 + Math.floor(Math.random() * 5), 4.5, 4.5);
    selected = mesh;
  } else if (type === "plane") {
    selected = addPlane([0, 13, 0]);
  } else if (type === "ship") {
    selected = addShip([0, activeWorld === "ocean" ? 1.5 : 1, 5]);
  } else {
    selected = addDynamicBox("Caja física", [0, 14, 0], [1.5, 1.5, 1.5], 0xd99c52);
  }
  showSelection(selected);
  toast("Añadido: " + selected.userData.label);
}

function animate(time) {
  requestAnimationFrame(animate);
  const delta = Math.min((time - (lastTime || time)) / 1000, 0.04);
  lastTime = time;
  if (physicsReady && !paused && speed > 0) {
    world.timestep = 1 / 60;
    const steps = Math.max(1, Math.round(speed));
    for (let i = 0; i < steps; i++) world.step();
    for (const [mesh, body] of meshBodies) {
      const p = body.translation();
      const r = body.rotation();
      mesh.position.set(p.x, p.y, p.z);
      mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
    if (selected) updateInspector();
  }
  renderer.render(scene, camera);
}

async function init() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc4d6);
  scene.fog = new THREE.Fog(0x9bc4d6, 65, 170);
  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
  camera.position.set(34, 29, 38);
  const target = new THREE.Vector3(0, 4, 0);
  camera.lookAt(target);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xd9efff, 0x66705a, 2.0));
  const sun = new THREE.DirectionalLight(0xffedce, 2.2);
  sun.position.set(-35, 55, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  let dragging = false, previous = { x: 0, y: 0 }, spherical = new THREE.Spherical();
  spherical.setFromVector3(camera.position.clone().sub(target));
  renderer.domElement.addEventListener("pointerdown", e => {
    if (e.button === 0) {
      dragging = true;
      previous = { x: e.clientX, y: e.clientY };
      renderer.domElement.setPointerCapture(e.pointerId);
    }
  });
  renderer.domElement.addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx = e.clientX - previous.x, dy = e.clientY - previous.y;
    previous = { x: e.clientX, y: e.clientY };
    spherical.theta -= dx * 0.006;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + dy * 0.006, 0.15, Math.PI * 0.48);
    camera.position.setFromSpherical(spherical).add(target);
    camera.lookAt(target);
  });
  renderer.domElement.addEventListener("pointerup", e => { dragging = false; selectAt(e); });
  renderer.domElement.addEventListener("pointercancel", () => dragging = false);
  renderer.domElement.addEventListener("wheel", e => {
    spherical.radius = THREE.MathUtils.clamp(spherical.radius + e.deltaY * 0.035, 12, 115);
    camera.position.setFromSpherical(spherical).add(target);
    camera.lookAt(target);
  }, { passive: true });

  window.addEventListener("resize", resize);
  resize();

  statusEl.innerHTML = "<i></i> Cargando físicas…";
  try {
    await RAPIER.init();
    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    physicsReady = true;
    document.querySelector("#physics-status").textContent = "Rapier OK";
    document.querySelector("#pause-btn").disabled = false;
    document.querySelector("#reset-btn").disabled = false;
    statusEl.classList.add("ready");
    statusEl.innerHTML = "<i></i> Motor listo";
  } catch (error) {
    console.error(error);
    statusEl.innerHTML = "<i></i> Error en físicas";
    toast("No se pudo iniciar Rapier. Revisa la conexión.");
    return;
  }

  switchWorld("city");
  animate(0);
}

function resize() {
  if (!renderer || !camera) return;
  const width = mount.clientWidth, height = mount.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

document.querySelectorAll("[data-world]").forEach(button => button.addEventListener("click", () => switchWorld(button.dataset.world)));
document.querySelectorAll("[data-object]").forEach(button => button.addEventListener("click", () => spawn(button.dataset.object)));
document.querySelector("#pause-btn").addEventListener("click", event => {
  paused = !paused;
  event.currentTarget.textContent = paused ? "▶ Continuar" : "Ⅱ Pausar";
  toast(paused ? "Simulación pausada" : "Simulación reanudada");
});
document.querySelector("#reset-btn").addEventListener("click", () => switchWorld(activeWorld));
document.querySelector("#delete-btn").addEventListener("click", removeSelected);
document.querySelector("#speed").addEventListener("input", event => {
  speed = Number(event.target.value);
  document.querySelector("#speed-value").textContent = speed.toFixed(2).replace(/0+$/, "").replace(/\.$/, "") + "×";
});

init().catch(error => {
  console.error(error);
  statusEl.innerHTML = "<i></i> Error al iniciar";
  toast("Error iniciando la escena 3D");
});