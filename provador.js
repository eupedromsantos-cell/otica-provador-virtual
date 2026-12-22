// Provador virtual: câmera ou foto. A imagem é processada só no aparelho.
let mod = null;
export function montarProvador(raiz, modelos, { link, WA, nome }) {
  let cur = modelos[0], T = null, lm = null, stream = null, raf = 0, sm = null, modo = null, n = 0; const cache = {};
  raiz.innerHTML = `<div class="palco"><video playsinline muted hidden></video><img class="ft-u" alt="Sua foto" hidden><canvas></canvas>
    <div class="capa"><img alt=""><div class="acoes"><button class="bt" type="button" data-l>Ligar câmera</button><button class="bt linha" type="button" data-f>Usar uma foto</button></div><input type="file" accept="image/*" hidden aria-label="Escolher foto"><p class="msg" role="status"></p></div>
    <div class="barra" hidden><span></span><span class="acoes" style="gap:8px"><button class="bt claro" type="button" data-t>Tirar foto</button><button class="bt claro" type="button" data-d>Fechar</button></span></div></div>
    <div class="esc" role="group" aria-label="Escolher armação">${modelos.map(m => `<button type="button" data-m="${m.id}"><img src="${m.fotos[0]}" alt="" loading="lazy">${nome(m)}</button>`).join('')}</div>
    <p style="margin-top:12px"><a class="lk" target="_blank" rel="noopener" data-g></a></p>`;
  const $ = s => raiz.querySelector(s), palco = $('.palco'), vid = $('video'), foto = $('.ft-u'), gl = $('canvas'), capa = $('.capa'), msg = $('.msg'), barra = $('.barra'), arq = $('input');
  async function escolher(id) {
    cur = modelos.find(m => m.id === id) || cur;
    raiz.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === cur.id));
    $('.capa img').src = cur.fotos[0]; $('.barra span').textContent = nome(cur);
    const g = $('[data-g]'); g.textContent = `Gostei do ${nome(cur)}, falar com a loja`; g.href = link(`Olá! Provei no site o ${nome(cur)} (${cur.cor}) e gostei. Vocês têm na loja?`);
    if (!modo) return;
    await modelo(); if (modo === 'foto') desenhar();
  }
  async function modelo() { const id = cur.id; cache[id] ??= await fetch(`modelos/${id}.json`).then(r => r.json()); if (id === cur.id) await T.setModel('modelos/', cache[id]); }
  async function preparar(tipo) {
    msg.textContent = 'Preparando o provador…';
    mod ??= await import('./tryon.js'); T ??= mod.createTryOn(gl);
    if (!lm) {
      const { FaceLandmarker, FilesetResolver } = await import('./vendor/mp/vision_bundle.mjs');
      const base = new URL('vendor/mp', document.baseURI).href, fs = await FilesetResolver.forVisionTasks(base);
      const bin = new Uint8Array(await fetch(base + '/face_landmarker.task').then(r => { if (!r.ok) throw new Error('modelo'); return r.arrayBuffer(); }));
      const o = d => ({ baseOptions: { modelAssetBuffer: bin.slice(), delegate: d }, runningMode: tipo, numFaces: 1 });
      try { lm = await FaceLandmarker.createFromOptions(fs, o('GPU')); } catch { lm = await FaceLandmarker.createFromOptions(fs, o('CPU')); }
    } else await lm.setOptions({ runningMode: tipo });
    await modelo(); msg.textContent = '';
  }
  function mostrar(m) { modo = m; palco.classList.toggle('esp', m === 'camera'); vid.hidden = m !== 'camera'; foto.hidden = m !== 'foto'; capa.hidden = true; barra.hidden = false; }
  async function ligar() {
    const b = $('[data-l]'); b.disabled = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('x');
      msg.textContent = 'Permita o uso da câmera.';
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      vid.srcObject = stream; await vid.play(); await preparar('VIDEO'); T.resize(vid.videoWidth, vid.videoHeight); mostrar('camera'); laco();
    } catch (e) { desligar(); msg.textContent = e.name === 'NotAllowedError' ? 'A câmera está bloqueada aqui. Libere a permissão do navegador ou use uma foto.' : 'Não deu para abrir a câmera aqui. Tente com uma foto.'; console.error(e); }
    b.disabled = false;
  }
  function desligar() { cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); stream = sm = modo = null; if (T) { T.hide(); T.render(); } capa.hidden = false; barra.hidden = true; vid.hidden = foto.hidden = true; }
  async function usarFoto(f) {
    if (!f) return; desligar();
    try { foto.src = URL.createObjectURL(f); await foto.decode(); await preparar('IMAGE'); T.resize(foto.naturalWidth, foto.naturalHeight); mostrar('foto'); desenhar(); }
    catch (e) { desligar(); msg.textContent = 'Não deu para ler essa foto. Tente outra.'; console.error(e); }
  }
  function desenhar() {
    const f = lm.detect(foto).faceLandmarks?.[0];
    if (!f) { desligar(); msg.textContent = 'Não achei um rosto nessa foto. Tente uma de frente.'; return; }
    const p = pose(f, foto.naturalWidth, foto.naturalHeight); T.setPose(p, p.w * 1.08 / 143); T.render();
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), nr = a => mul(a, 1 / (len(a) || 1));
  function pose(f, w, h) { const v = i => [f[i].x * w, f[i].y * h, f[i].z * w], C = mul([33, 133, 362, 263].map(v).reduce(add), .25); let R = sub(v(263), v(33)), F = nr(cr(R, sub(v(152), v(10)))); if (F[2] > 0) F = mul(F, -1); R = nr(R); return { C, R, D: nr(cr(R, F)), F, w: len(sub(v(356), v(127))) * 1.02 }; }
  const mini = Object.assign(document.createElement('canvas'), { width: 16, height: 12 }), mx = mini.getContext('2d', { willReadFrequently: true });
  function laco() {
    raf = requestAnimationFrame(laco); if (!stream || vid.readyState < 2) return;
    const f = lm.detectForVideo(vid, performance.now()).faceLandmarks?.[0];
    if (f) { const p = pose(f, vid.videoWidth, vid.videoHeight); if (!sm) sm = p; else { for (const k of ['C', 'R', 'D', 'F']) sm[k] = add(sm[k], mul(sub(p[k], sm[k]), .55)); sm.w += (p.w - sm.w) * .55; sm.R = nr(sm.R); sm.F = nr(sm.F); sm.D = nr(cr(sm.R, sm.F)); } T.setPose(sm, sm.w * 1.08 / 143); } else { sm = null; T.hide(); }
    if (++n % 15 === 1) { mx.drawImage(vid, 0, 0, 16, 12); const d = mx.getImageData(0, 0, 16, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; T.setLight(s / 192 / 255); }
    T.render();
  }
  function tirar() {
    const s = modo === 'foto' ? foto : vid, w = s.naturalWidth || s.videoWidth, h = s.naturalHeight || s.videoHeight, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
    x.save(); if (modo === 'camera') { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(s, 0, 0, w, h); x.drawImage(gl, 0, 0, w, h); x.restore();
    x.font = `600 ${Math.round(w * .028)}px Onest,sans-serif`; x.fillStyle = '#fff'; x.shadowColor = '#000a'; x.shadowBlur = 8; x.fillText('Ótica Kairós, ' + nome(cur), w * .03, h - w * .03);
    c.toBlob(async b => {
      const f = new File([b], 'kairos-' + cur.id + '.jpg', { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], text: 'O que você acha deste óculos da Ótica Kairós?' }); return; } catch (e) { if (e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
    }, 'image/jpeg', .92);
  }
  raiz.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) escolher(b.dataset.m); else if ('l' in b.dataset) ligar(); else if ('f' in b.dataset) arq.click(); else if ('t' in b.dataset) tirar(); else if ('d' in b.dataset) desligar(); });
  arq.addEventListener('change', () => { usarFoto(arq.files[0]); arq.value = ''; });
  addEventListener('pagehide', desligar); escolher(cur.id);
  return { escolher, desligar };
}
