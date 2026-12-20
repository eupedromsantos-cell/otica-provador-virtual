// Vitrine 3D: um óculos controlado pela rolagem (pose, hastes e pontos de detalhe).
import * as THREE from 'three';
import { createTryOn } from './tryon.js';

export async function criarVitrine(canvas, url) {
  const T = createTryOn(canvas, { vitrine: true });
  T.head.matrixAutoUpdate = true;
  T.renderer.toneMappingExposure = 1.05;
  let json = null, W = 1, H = 1;
  async function modelo(u) { json = await fetch(u).then(r => r.json()); await T.setModel('/modelos/', json); return json; }
  await modelo(url);
  function tamanho() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    T.resize(W, H);
  }
  tamanho();
  addEventListener('resize', tamanho);
  // yaw/pitch em radianos; x,y de 0 a 1 na tela; larg = fração da largura; abre = hastes (0 a 1)
  function pose({ yaw = 0, pitch = 0, roll = 0, x = 0.5, y = 0.5, larg = 0.6, abre = 1 }) {
    const s = Math.min(W * larg, H * 1.25) / json.mm;
    T.head.position.set(W * x, -H * y, 0);
    T.head.rotation.set(pitch, yaw, roll, 'YXZ');
    T.head.scale.setScalar(s);
    T.head.visible = true;
    T.abrir(abre);
    T.render();
  }
  // ponto do óculos (em mm) -> posição na tela (px)
  const v = new THREE.Vector3();
  function naTela(p) {
    T.head.updateMatrixWorld(true);
    v.set(p[0], p[1], p[2]).applyMatrix4(T.head.matrixWorld);
    return [v.x, -v.y];
  }
  return { pose, tamanho, naTela, modelo, get json() { return json; } };
}
