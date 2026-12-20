// Vitrine 3D da página inicial: um óculos girando conforme a rolagem.
import { createTryOn } from './tryon.js';

export async function criarVitrine(canvas, url) {
  const T = createTryOn(canvas, { vitrine: true });
  T.head.matrixAutoUpdate = true;
  T.renderer.toneMappingExposure = 1.05;
  const json = await fetch(url).then(r => r.json());
  await T.setModel('/modelos/', json);
  let W = 1, H = 1;
  function tamanho() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    T.resize(W, H);
  }
  tamanho();
  addEventListener('resize', tamanho);
  // yaw/pitch em radianos; x,y de 0 a 1 na tela; larg = fração da largura ocupada pelo óculos
  function pose({ yaw = 0, pitch = 0, roll = 0, x = 0.5, y = 0.5, larg = 0.6 }) {
    const s = Math.min(W * larg, H * 1.25) / json.mm;
    T.head.position.set(W * x, -H * y, 0);
    T.head.rotation.set(pitch, yaw, roll, 'YXZ');
    T.head.scale.setScalar(s);
    T.head.visible = true;
    T.render();
  }
  return { pose, tamanho };
}
