// Provador 3D: monta o óculos em 3D a partir das fotos (contornos em mm),
// encaixa no rosto com a pose da cabeça e esconde o que fica atrás da cabeça.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export function createTryOn(canvas, { vitrine = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 0.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(0.3, 1, 1); scene.add(sun);

  // câmera ortográfica em pixels do vídeo: x = px, y = -py
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10000, 10000);

  const head = new THREE.Group(); head.matrixAutoUpdate = false; scene.add(head);
  const glasses = new THREE.Group(); head.add(glasses);

  // cabeça invisível: só grava profundidade, escondendo o que fica atrás dela
  const occMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  if (!vitrine) {
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), occMat);
  skull.scale.set(64, 98, 96); skull.position.set(0, 12, -92); skull.renderOrder = -1; head.add(skull);
  const face = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), occMat);
  face.scale.set(58, 80, 40); face.position.set(0, -14, -37); face.renderOrder = -1; head.add(face);
  for (const s of [-1, 1]) {   // orelhas: escondem a ponta da haste atrás delas
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), occMat);
    ear.scale.set(9, 20, 15); ear.position.set(s * 70, -22, -94); ear.renderOrder = -1; head.add(ear);
  }
  }

  const loader = new THREE.TextureLoader();
  let model = null;
  let hastes = [];

  function shapeFrom(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s; }
  function pathFrom(pts) { const s = new THREE.Path(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s; }
  // curva a frente pra trás nas laterais (wrap) e dá uma leve curvatura
  function bend(geo, wrap, half, front) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = Math.min(1, Math.abs(x) / half);
      p.setZ(i, p.getZ(i) + front - wrap * Math.pow(t, 2.5));
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  }
  // mapeia a textura da foto pela posição (mm -> pixel da foto)
  function uvFrame(geo, f) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) / f.mmpp + f.cx, py = -(p.getY(i) - f.dy) / f.mmpp + f.cy;
      uv.setXY(i, px / f.W, 1 - py / f.H);
    }
    uv.needsUpdate = true;
  }
  function uvTemple(geo, t) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / t.mmpp) / t.W, 1 - (-p.getY(i) / t.mmpp + t.hy) / t.H);
    uv.needsUpdate = true;
  }

  async function setModel(base, json) {
    const d = json;
    glasses.clear(); hastes = [];
    const tex = await loader.loadAsync(base + d.frame.tex); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const ttex = await loader.loadAsync(base + d.temple.tex); ttex.colorSpace = THREE.SRGBColorSpace; ttex.anisotropy = 8;
    const half = Math.max(...d.frame.outer.map(p => Math.abs(p[0])));

    // frente da armação: contorno externo com os buracos das lentes, com espessura
    const fs = shapeFrom(d.frame.outer); d.frame.holes.forEach(h => fs.holes.push(pathFrom(h)));
    const fg = new THREE.ExtrudeGeometry(fs, { depth: d.frame.depth, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.6, bevelSegments: 2, curveSegments: 1 });
    fg.translate(0, 0, -d.frame.depth); uvFrame(fg, d.frame); bend(fg, d.wrap, half, d.front);
    // metal (fino e brilhante) ou acetato; opacity < 1 = acetato transparente
    const metal = !!d.frame.metal, op = d.frame.opacity ?? 1;
    const look = { roughness: metal ? 0.28 : 0.75, metalness: metal ? 0.95 : 0.0, envMapIntensity: metal ? 1.0 : 0.3, transparent: op < 1, opacity: op };
    const capMat = new THREE.MeshStandardMaterial({ map: tex, ...look });
    const sideMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.frame.side).multiplyScalar(metal ? 0.9 : 0.7), ...look, roughness: look.roughness + 0.05 });
    glasses.add(new THREE.Mesh(fg, [capMat, sideMat]));

    // lentes: espelhadas, refletem o ambiente
    // lente de grau (incolor, quase invisível, só reflexo) ou lente de sol
    const lensMat = d.lensClear
      ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({ color: d.lensColor, metalness: 0.85, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1, transparent: true, opacity: 0.97, side: THREE.DoubleSide });
    d.lenses.forEach(l => {
      const lg = new THREE.ShapeGeometry(shapeFrom(l), 1);
      lg.translate(0, 0, -1.2);
      bend(lg, d.wrap, half, d.front);
      const p = lg.attributes.position; // curvatura de lente (base 6)
      const cx = l.reduce((a, q) => a + q[0], 0) / l.length, cy = l.reduce((a, q) => a + q[1], 0) / l.length;
      for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - cx, dy = p.getY(i) - cy; p.setZ(i, p.getZ(i) - (dx * dx + dy * dy) / (2 * 88)); }
      p.needsUpdate = true; lg.computeVertexNormals();
      glasses.add(new THREE.Mesh(lg, lensMat));
    });

    // hastes: o contorno da foto de lado vira uma peça com espessura, saindo da dobradiça pra trás
    const t = d.temple;
    const tg = new THREE.ExtrudeGeometry(shapeFrom(t.shape), { depth: t.thick, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.4, bevelSegments: 2, curveSegments: 1 });
    uvTemple(tg, t);
    const tMat = new THREE.MeshStandardMaterial({ map: ttex, ...look, side: THREE.DoubleSide });
    const hingeZ = d.front - d.wrap - d.frame.depth * 0.5;
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      const m = new THREE.Mesh(tg, tMat);
      m.rotation.y = Math.PI / 2;            // comprimento -> pra trás (-z), espessura -> pra fora (+x)
      m.position.x = -t.thick;               // face externa na linha da dobradiça
      g.add(m);
      g.position.set(s * t.hinge[0], t.hinge[1], hingeZ);
      g.rotation.y = -s * 0.06;              // abre um pouco pra fora, como na cabeça
      g.rotation.x = -0.17;                  // desce um pouco até a orelha
      if (s < 0) g.scale.x = -1;
      glasses.add(g); hastes.push({ g, s, y: t.hinge[1] });
    }
    model = d;
  }

  // t = 1 hastes abertas, 0 dobradas para dentro (a esquerda fica por cima)
  function abrir(t) {
    for (const { g, s, y } of hastes) {
      const dobra = s > 0 ? 1.5 : 1.42;
      g.rotation.y = -s * 0.06 * t + s * dobra * (1 - t);
      g.rotation.x = -0.17 * t;
      g.position.y = y + (s > 0 ? -1.6 : 1.2) * (1 - t);
    }
  }
  let w = 1, h = 1;
  function resize(vw, vh) {
    w = vw; h = vh;
    renderer.setSize(vw, vh, false);
    camera.left = 0; camera.right = vw; camera.top = 0; camera.bottom = -vh; camera.updateProjectionMatrix();
  }

  // pose: C (centro dos olhos), R (direita), D (baixo), F (pra câmera) em px do vídeo; s = px por mm
  const m4 = new THREE.Matrix4();
  function setPose(p, s) {
    const toW = a => V3([a[0], -a[1], -a[2]]);
    const X = toW(p.R).normalize(), Y = toW([-p.D[0], -p.D[1], -p.D[2]]).normalize(), Z = toW(p.F).normalize();
    m4.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s));
    const c = toW(p.C); m4.setPosition(c.x, c.y, c.z);
    head.matrix.copy(m4); head.matrixWorldNeedsUpdate = true; head.visible = true;
  }
  function hide() { head.visible = false; }
  function setLight(lum) { renderer.toneMappingExposure = Math.max(0.6, Math.min(1.1, 0.45 + lum * 0.8)); }
  function render() { renderer.render(scene, camera); }
  return { setModel, resize, setPose, hide, render, setLight, head, renderer, abrir, camera, get model() { return model; } };
}
