// Lente 3D da página de lentes: gira com a rolagem e se separa em camadas.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function criarLente(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.6));
  const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(2, 3, 4); scene.add(luz);
  const luz2 = new THREE.PointLight(0xd0141f, 18, 0, 1.5); luz2.position.set(-3, -2, 2); scene.add(luz2);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const grupo = new THREE.Group(); scene.add(grupo);
  // lente: menisco (frente convexa, verso côncavo) feito por revolução
  function menisco(raio, esp, curva) {
    const pts = [], n = 40;
    for (let i = 0; i <= n; i++) { const r = raio * i / n; pts.push(new THREE.Vector2(r, esp / 2 + curva * (1 - (r / raio) ** 2))); }
    for (let i = n; i >= 0; i--) { const r = raio * i / n; pts.push(new THREE.Vector2(r, -esp / 2 + curva * 0.8 * (1 - (r / raio) ** 2))); }
    const g = new THREE.LatheGeometry(pts, 96); g.rotateX(Math.PI / 2); return g;
  }
  const camadas = [];
  const base = new THREE.Mesh(menisco(1.6, 0.16, 0.22), new THREE.MeshPhysicalMaterial({
    color: 0xb9dcff, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.45, iridescenceThicknessRange: [180, 520], envMapIntensity: 1.3, specularIntensity: 1,
  }));
  grupo.add(base); camadas.push(base);
  // películas finas por cima (antirrisco, antirreflexo, filtro azul)
  const filme = (cor, irid, op) => new THREE.Mesh(menisco(1.6, 0.012, 0.22), new THREE.MeshPhysicalMaterial({
    color: cor, metalness: 0.1, roughness: 0.08, transparent: true, opacity: op, iridescence: irid, iridescenceThicknessRange: [250, 700], envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false,
  }));
  for (const [cor, irid, op] of [[0x9fd6ff, 0.6, 0.35], [0xb48cff, 1, 0.3], [0x8fffd0, 1, 0.28]]) { const f = filme(cor, irid, op); grupo.add(f); camadas.push(f); }
  // aro de corte (borda lapidada)
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.03, 16, 120), new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.1, metalness: 0.3, envMapIntensity: 2 }));
  grupo.add(aro);

  let W = 1, H = 1;
  function tamanho() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  tamanho(); addEventListener('resize', tamanho);

  // sep: 0 junta, 1 camadas afastadas; x,y deslocamento (unidades de cena); esc = escala
  function pose({ yaw = 0, pitch = 0, sep = 0, x = 0, y = 0, esc = 1 }) {
    grupo.rotation.set(pitch, yaw, 0, 'YXZ'); grupo.position.set(x, y, 0); grupo.scale.setScalar(esc * (W < H ? 0.72 : 1));
    camadas.forEach((c, i) => { c.position.z = (i === 0 ? 0 : 0.14 + i * 0.012) + sep * i * 0.62; });
    aro.position.z = 0.1; aro.visible = sep < 0.05;
    renderer.render(scene, camera);
  }
  const v = new THREE.Vector3();
  function camadaNaTela(i) {
    grupo.updateMatrixWorld(true);
    const a = (70 - i * 28) * Math.PI / 180;
    v.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0).applyMatrix4(camadas[i].matrixWorld).project(camera);
    return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
  }
  return { pose, tamanho, camadaNaTela };
}
