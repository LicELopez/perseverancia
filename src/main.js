// Paisaje de Marte "de película" (Pedido 1) con el rover Perseverance de la NASA (Pedido 2).
// Dunas, rocas, cielo caramelo con polvo, sol de tarde, sombras suaves y las dos lunas.
// El rover se maneja con WASD, deja huellas y la cámara lo sigue.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// ---------------------------------------------------------------------------
// Ruido: números "aleatorios suaves" para dar forma natural a dunas y rocas
// ---------------------------------------------------------------------------
function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function ruido(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; // 0..1
}
function fbm(x, y, capas = 5) {
  let suma = 0, amp = 0.5, f = 1;
  for (let i = 0; i < capas; i++) {
    suma += amp * ruido(x * f, y * f);
    f *= 2; amp *= 0.5;
  }
  return suma; // ~0..1
}
// Generador aleatorio con semilla, para que el paisaje salga igual cada vez
let semilla = 7;
function azar() {
  semilla = (semilla * 16807) % 2147483647;
  return (semilla - 1) / 2147483646;
}

// ---------------------------------------------------------------------------
// Altura del terreno: colinas suaves + dunas con cresta + granito fino
// ---------------------------------------------------------------------------
function altura(x, z) {
  const colinas = (fbm(x * 0.004 + 10, z * 0.004 + 3, 4) - 0.5) * 40;
  // Dunas: ondas con la cresta afilada, torcidas por el ruido para que no sean rectas
  const giro = fbm(x * 0.01, z * 0.01, 3) * 6;
  const onda = Math.sin(x * 0.045 + z * 0.02 + giro);
  const cresta = Math.pow(1 - Math.abs(onda), 2.2);
  // Al frente el suelo es más plano; las dunas crecen hacia el fondo
  const lejos = THREE.MathUtils.smoothstep(-z, -10, 120);
  const dunas = cresta * (2 + 9 * lejos);
  const fino = (fbm(x * 0.15, z * 0.15, 3) - 0.5) * 0.6;
  return colinas * (0.3 + 0.7 * lejos) + dunas + fino;
}

// ---------------------------------------------------------------------------
// Escena, cámara y renderizador
// ---------------------------------------------------------------------------
const escena = new THREE.Scene();
const colorPolvo = new THREE.Color('#d9a571');
escena.fog = new THREE.FogExp2(colorPolvo, 0.0042);

const camara = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 3000);

const render = new THREE.WebGLRenderer({ antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.setSize(innerWidth, innerHeight);
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.05;
document.body.appendChild(render.domElement);

// Dirección del sol: bajo, a la izquierda y al fondo (luz de tarde)
const dirSol = new THREE.Vector3(-0.62, 0.13, -0.77).normalize();

// ---------------------------------------------------------------------------
// Cielo: degradado caramelo con resplandor alrededor del sol
// ---------------------------------------------------------------------------
const cielo = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { dirSol: { value: dirSol } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w; // siempre al fondo
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 dirSol;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 horizonte = vec3(0.90, 0.71, 0.51);  // polvo claro
        vec3 medio     = vec3(0.80, 0.55, 0.35);  // caramelo
        vec3 cenit     = vec3(0.55, 0.36, 0.26);  // caramelo oscuro
        vec3 col = mix(horizonte, medio, smoothstep(0.0, 0.25, h));
        col = mix(col, cenit, smoothstep(0.25, 1.0, h));
        float s = max(dot(d, dirSol), 0.0);
        col += vec3(1.0, 0.78, 0.50) * pow(s, 8.0) * 0.28;   // halo amplio
        col += vec3(1.0, 0.85, 0.65) * pow(s, 120.0) * 0.30; // halo cercano
        col = min(col, vec3(0.97, 0.90, 0.80));               // el halo nunca llega al blanco
        col = mix(col, vec3(1.0), smoothstep(0.9993, 0.9996, s)); // disco: lo más brillante
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
cielo.renderOrder = -1; // se dibuja primero, detrás de todo
escena.add(cielo);

// Reflejos del cielo para las partes metálicas del rover
const escenaReflejo = new THREE.Scene();
escenaReflejo.add(new THREE.Mesh(cielo.geometry, cielo.material));
const pmrem = new THREE.PMREMGenerator(render);
escena.environment = pmrem.fromScene(escenaReflejo, 0.04).texture;
escena.environmentIntensity = 0.5;

// ---------------------------------------------------------------------------
// Luces: sol cálido con sombras suaves + luz de relleno del cielo
// ---------------------------------------------------------------------------
const sol = new THREE.DirectionalLight('#ffcf9a', 3.2);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.radius = 5;
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.04;
const cs = sol.shadow.camera;
cs.left = -90; cs.right = 90; cs.top = 90; cs.bottom = -90;
cs.near = 1; cs.far = 500;
escena.add(sol, sol.target);

escena.add(new THREE.HemisphereLight('#f2c995', '#5a2a16', 0.9));
// Relleno frío y suave desde el lado contrario, para que las sombras no queden negras
const relleno = new THREE.DirectionalLight('#9fb4d6', 0.25);
relleno.position.set(60, 40, 50);
escena.add(relleno);

// ---------------------------------------------------------------------------
// Terreno con dunas
// ---------------------------------------------------------------------------
const TAM = 1400, SEG = 320;
const geoSuelo = new THREE.PlaneGeometry(TAM, TAM, SEG, SEG);
geoSuelo.rotateX(-Math.PI / 2);
const pos = geoSuelo.attributes.position;
const colores = new Float32Array(pos.count * 3);
const cBajo = new THREE.Color('#8f3f1f');
const cMedio = new THREE.Color('#b85a2e');
const cAlto = new THREE.Color('#d9925c');
const tmp = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const y = altura(x, z);
  pos.setY(i, y);
  // Color según la altura relativa y un poco de ruido: crestas claras, valles oscuros
  const t = THREE.MathUtils.clamp((y + 8) / 22 + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 0.3, 0, 1);
  if (t < 0.5) tmp.copy(cBajo).lerp(cMedio, t * 2);
  else tmp.copy(cMedio).lerp(cAlto, (t - 0.5) * 2);
  colores.set([tmp.r, tmp.g, tmp.b], i * 3);
}
geoSuelo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
geoSuelo.computeVertexNormals();
const suelo = new THREE.Mesh(
  geoSuelo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 })
);
suelo.receiveShadow = true;
escena.add(suelo);

// ---------------------------------------------------------------------------
// Rocas: 5 formas deformadas, repetidas con InstancedMesh (rápido)
// ---------------------------------------------------------------------------
function formaRoca(sem) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.7 + sem, v.y * 1.7 + v.z * 1.3 + sem, 3);
    v.multiplyScalar(0.7 + n * 0.7);
    v.y *= 0.65; // más planas que redondas
    if (v.y < -0.2) v.y = -0.2; // base aplanada
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// Blanco: el color real de cada roca viene de setColorAt (se multiplica con este)
const matRoca = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
const TOTAL_ROCAS = 160, FORMAS = 5;
const porForma = Math.ceil(TOTAL_ROCAS / FORMAS);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
const p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
const colorRoca = new THREE.Color();
for (let f = 0; f < FORMAS; f++) {
  const rocas = new THREE.InstancedMesh(formaRoca(f * 13.7), matRoca, porForma);
  rocas.castShadow = true;
  rocas.receiveShadow = true;
  for (let i = 0; i < porForma; i++) {
    // Más rocas cerca de la cámara, menos al fondo
    let x, z;
    do {
      z = 32 - Math.pow(azar(), 2.2) * 220;
      // Cerca de la cámara se reparten en una franja más angosta, para que se vean en cuadro
      const ancho = 40 + (32 - z) * 1.2;
      x = (azar() - 0.5) * ancho;
      // Despejar la zona donde empieza el rover y donde está la cámara al inicio
    } while (Math.hypot(x, z - 26) < 13 || (Math.abs(x) < 5 && z > 4));
    const tam = 0.25 + Math.pow(azar(), 3) * 3.2;
    p3.set(x, altura(x, z) + tam * 0.05, z);
    e.set((azar() - 0.5) * 0.4, azar() * Math.PI * 2, (azar() - 0.5) * 0.4);
    q.setFromEuler(e);
    s3.set(tam * (0.8 + azar() * 0.5), tam * (0.7 + azar() * 0.6), tam * (0.8 + azar() * 0.5));
    m4.compose(p3, q, s3);
    rocas.setMatrixAt(i, m4);
    colorRoca.setHSL(0.035 + azar() * 0.025, 0.4, 0.2 + azar() * 0.12);
    rocas.setColorAt(i, colorRoca);
  }
  escena.add(rocas);
}

// ---------------------------------------------------------------------------
// Las dos lunas: Fobos (más grande, irregular) y Deimos (pequeña)
// ---------------------------------------------------------------------------
function luna(radio, sem, dir) {
  const g = new THREE.IcosahedronGeometry(1, 4);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.9 + fbm(v.x * 2 + sem, v.y * 2 + v.z * 2, 4) * 0.2);
    v.x *= 1.3; // alargada como una papa
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // Claras y algo transparentes: se ven a través del polvo del cielo, no como rocas
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: '#f3dcc4', roughness: 1, fog: false,
      emissive: '#c9a383', emissiveIntensity: 0.45,
      transparent: true, opacity: 0.8, depthWrite: false,
    })
  );
  m.scale.setScalar(radio);
  m.position.copy(dir).normalize().multiplyScalar(1100);
  m.rotation.set(sem, sem * 2, 0.3);
  escena.add(m);
  return m;
}
const fobos = luna(18, 1.3, new THREE.Vector3(0.16, 0.24, -0.96));
const deimos = luna(7.5, 4.1, new THREE.Vector3(0.30, 0.32, -0.90));

// ---------------------------------------------------------------------------
// Polvo flotando en el aire
// ---------------------------------------------------------------------------
function texturaPunto() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const N_POLVO = 4000;
const caja = { x: 160, y: 30, z: 160 };
const posPolvo = new Float32Array(N_POLVO * 3);
for (let i = 0; i < N_POLVO; i++) {
  posPolvo[i * 3] = (azar() - 0.5) * caja.x;
  posPolvo[i * 3 + 1] = azar() * caja.y;
  posPolvo[i * 3 + 2] = 40 - azar() * caja.z;
}
const geoPolvo = new THREE.BufferGeometry();
geoPolvo.setAttribute('position', new THREE.BufferAttribute(posPolvo, 3));
const polvo = new THREE.Points(
  geoPolvo,
  new THREE.PointsMaterial({
    color: '#f0c592', size: 0.35, map: texturaPunto(),
    transparent: true, opacity: 0.55, depthWrite: false,
  })
);
escena.add(polvo);

// ---------------------------------------------------------------------------
// Rover Perseverance (modelo oficial de la NASA, con compresión Draco)
// ---------------------------------------------------------------------------
// Perseverance mide unos 3 m de largo y 2,7 m de ancho. Escalamos por el ancho,
// que es la medida más clara del modelo (el brazo y el mástil cambian largo y alto).
const ANCHO_REAL = 2.7;
const rover = new THREE.Group();   // se mueve y gira sobre el terreno
rover.position.set(0, altura(0, 22), 22);
rover.rotation.order = 'YXZ';
rover.rotation.y = Math.PI;        // el modelo mira a +Z; así mira hacia el fondo (-Z)
escena.add(rover);
let anchoHuella = 1.1;             // distancia del centro a cada fila de ruedas (se ajusta al cargar)

const estado = document.getElementById('estado');
const draco = new DRACOLoader().setDecoderPath('/draco/');
new GLTFLoader().setDRACOLoader(draco).load(
  '/models/perseverance.glb',
  (gltf) => {
    const modelo = gltf.scene;
    const caja = new THREE.Box3().setFromObject(modelo);
    const tam = caja.getSize(new THREE.Vector3());
    const escala = ANCHO_REAL / tam.x;
    modelo.scale.setScalar(escala);
    // Centrar en X/Z y apoyar las ruedas en el suelo (y = 0)
    caja.setFromObject(modelo);
    const centro = caja.getCenter(new THREE.Vector3());
    modelo.position.set(-centro.x, -caja.min.y, -centro.z);
    caja.setFromObject(modelo).getSize(tam);
    anchoHuella = tam.x * 0.4;
    console.log(`Rover a tamaño real: ${tam.x.toFixed(2)} m ancho × ${tam.z.toFixed(2)} m largo × ${tam.y.toFixed(2)} m alto (escala ${escala.toFixed(3)})`);

    const camaras = [];
    modelo.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
      // Piezas que son cámaras: Mastcam-Z, NavCams, Hazcams, WATSON y las de descenso.
      // Se omiten tapas y cables, y las subpiezas internas de una cámara ya anotada.
      const esCamara = (n) => /cam|camera|watson/i.test(n) && !/cover|wiring/i.test(n);
      if (o.name && esCamara(o.name) && !(o.parent && camaras.includes(o.parent.name))) camaras.push(o.name);
    });
    console.log('Piezas que son cámaras:', camaras);

    rover.add(modelo);
    estado.textContent = 'W / S: avanzar y retroceder · A / D: girar';
  },
  undefined,
  (err) => {
    console.error('No se pudo cargar el rover:', err);
    estado.textContent = 'Error al cargar el rover (ver consola)';
  }
);

// ---------------------------------------------------------------------------
// Manejo con el teclado (WASD o flechas)
// ---------------------------------------------------------------------------
const teclas = new Set();
addEventListener('keydown', (e) => teclas.add(e.code));
addEventListener('keyup', (e) => teclas.delete(e.code));
addEventListener('blur', () => teclas.clear());
const pulsada = (...codigos) => codigos.some((c) => teclas.has(c));

const VEL_MAX = 3;   // m/s (el real va a ~4 cm/s; aquí lo aceleramos para que sea divertido)
const GIRO = 0.9;    // rad/s
let velocidad = 0;

function inclinarSobreTerreno() {
  // Mide la altura bajo el frente, atrás, izquierda y derecha para inclinar el rover
  const { x, z } = rover.position;
  const yaw = rover.rotation.y;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);   // hacia adelante
  const L = 1.4, A = 1.2;
  const hF = altura(x + fx * L, z + fz * L), hB = altura(x - fx * L, z - fz * L);
  const hI = altura(x + fz * A, z - fx * A), hD = altura(x - fz * A, z + fx * A);
  rover.position.y = (hF + hB + hI + hD) / 4;
  rover.rotation.x = -Math.atan2(hF - hB, 2 * L);
  rover.rotation.z = Math.atan2(hI - hD, 2 * A);
}

function manejar(dt) {
  const avance = (pulsada('KeyW', 'ArrowUp') ? 1 : 0) - (pulsada('KeyS', 'ArrowDown') ? 1 : 0);
  const giro = (pulsada('KeyA', 'ArrowLeft') ? 1 : 0) - (pulsada('KeyD', 'ArrowRight') ? 1 : 0);
  // Acelera y frena con suavidad
  velocidad = THREE.MathUtils.damp(velocidad, avance * VEL_MAX, avance ? 2 : 4, dt);
  // Gira sobre su eje (como el rover real); en reversa el giro se invierte, como un coche
  rover.rotation.y += giro * GIRO * dt * (velocidad < -0.1 ? -1 : 1);
  const paso = velocidad * dt;
  rover.position.x += Math.sin(rover.rotation.y) * paso;
  rover.position.z += Math.cos(rover.rotation.y) * paso;
  inclinarSobreTerreno();
  return Math.abs(paso) + (giro ? Math.abs(GIRO * dt) * anchoHuella : 0);
}

// ---------------------------------------------------------------------------
// Huellas: marcas oscuras sobre la arena bajo las ruedas izquierdas y derechas
// ---------------------------------------------------------------------------
// Dibujo de la banda de rodadura: rayas transversales con bordes suaves
function texturaRodada() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const ctx = c.getContext('2d');
  const borde = ctx.createLinearGradient(0, 0, 64, 0);
  borde.addColorStop(0, 'rgba(255,255,255,0)');
  borde.addColorStop(0.15, 'rgba(255,255,255,0.6)');
  borde.addColorStop(0.85, 'rgba(255,255,255,0.6)');
  borde.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = borde;
  ctx.fillRect(0, 0, 64, 32);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 4, 64, 8);   // dos surcos por huella
  ctx.fillRect(0, 20, 64, 8);
  return new THREE.CanvasTexture(c);
}
const PASO_HUELLA = 0.25; // metros entre huellas = largo de cada una, para que la rodada sea continua
const MAX_HUELLAS = 6000;
const huellas = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.42, PASO_HUELLA).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({
    color: '#4a1d0c', roughness: 1, map: texturaRodada(), transparent: true, opacity: 0.7, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }),
  MAX_HUELLAS
);
huellas.count = 0;
huellas.receiveShadow = true;
huellas.frustumCulled = false;
escena.add(huellas);
let siguienteHuella = 0, recorrido = 0;
const qGiro = new THREE.Quaternion(), qInclina = new THREE.Quaternion();
const arriba = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3();
const escalaHuella = new THREE.Vector3(1, 1, 1), posHuella = new THREE.Vector3(), mHuella = new THREE.Matrix4();

function normalTerreno(x, z) {
  const e = 0.3;
  return normal.set(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize();
}
function dejarHuellas(distancia) {
  recorrido += distancia;
  if (recorrido < PASO_HUELLA) return;
  recorrido -= PASO_HUELLA;
  const yaw = rover.rotation.y;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  qGiro.setFromAxisAngle(arriba, yaw);
  for (const lado of [1, -1]) {
    // Bajo las ruedas traseras de cada lado
    const x = rover.position.x + fz * anchoHuella * lado - fx * 1.0;
    const z = rover.position.z - fx * anchoHuella * lado - fz * 1.0;
    posHuella.set(x, altura(x, z) + 0.02, z);
    qInclina.setFromUnitVectors(arriba, normalTerreno(x, z)).multiply(qGiro);
    mHuella.compose(posHuella, qInclina, escalaHuella);
    huellas.setMatrixAt(siguienteHuella, mHuella);
    siguienteHuella = (siguienteHuella + 1) % MAX_HUELLAS; // las más viejas se reciclan
    huellas.count = Math.min(huellas.count + 1, MAX_HUELLAS);
  }
  huellas.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Cámara que sigue al rover desde atrás, con suavidad
// ---------------------------------------------------------------------------
const posCamara = new THREE.Vector3(), mirar = new THREE.Vector3(), mirarSuave = new THREE.Vector3();
function seguirRover(dt, inmediato = false) {
  const yaw = rover.rotation.y;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const cx = rover.position.x - fx * 8, cz = rover.position.z - fz * 8;
  posCamara.set(cx, Math.max(rover.position.y + 3.2, altura(cx, cz) + 1.5), cz);
  mirar.set(rover.position.x + fx * 4, rover.position.y + 1.6, rover.position.z + fz * 4);
  const k = inmediato ? 1 : 1 - Math.exp(-3 * dt);
  camara.position.lerp(posCamara, k);
  mirarSuave.lerp(mirar, k);
  camara.lookAt(mirarSuave);
}
inclinarSobreTerreno();
seguirRover(0, true);

// El sol y su sombra siguen al rover para que las sombras siempre se vean nítidas
function moverSol() {
  sol.target.position.set(rover.position.x, rover.position.y, rover.position.z);
  sol.position.copy(sol.target.position).addScaledVector(dirSol, 250);
}

addEventListener('resize', () => {
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  render.setSize(innerWidth, innerHeight);
});

const reloj = new THREE.Timer();
const pp = geoPolvo.attributes.position;

render.setAnimationLoop((ms) => {
  reloj.update(ms);
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.getElapsed();

  dejarHuellas(manejar(dt));
  seguirRover(dt);
  moverSol();
  cielo.position.copy(camara.position);
  // La caja de polvo acompaña al rover
  polvo.position.set(rover.position.x, 0, rover.position.z - 22);

  // El viento arrastra el polvo; al salir de la caja vuelve a entrar por el otro lado
  for (let i = 0; i < N_POLVO; i++) {
    let x = pp.getX(i) + dt * (2.2 + (i % 7) * 0.3);
    let y = pp.getY(i) + Math.sin(t * 0.7 + i) * dt * 0.3;
    if (x > caja.x / 2) x -= caja.x;
    pp.setXY(i, x, y);
  }
  pp.needsUpdate = true;

  fobos.rotation.y += dt * 0.02;
  deimos.rotation.y += dt * 0.03;

  render.render(escena, camara);
});
