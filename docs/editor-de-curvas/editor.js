/* editor.js: a tela do Editor de Curvas. A matemática está em curvas.js; aqui só há desenho, mouse e salvamento. */
(() => {
'use strict';
const C = window.Curvas, $ = (id) => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), pv = $('pv'), pctx = pv.getContext('2d'), gw = $('gw');
const MG = { L: 46, T: 24, R: 10, B: 8 };
const COR = { plot: '#1c1c1f', fora: '#161618', grade: '#2e2e33', grade2: '#26262a', eixo: '#55555a', txt: '#a3a3a9', regua: '#161618', faixa: '#161618', // tons dos painéis (20/12/2026)
  curva: '#8bd450', ref: 'rgba(255,255,255,.2)', chave: '#c9c9cc', on: '#ffd24a', cursor: '#3a9bff', sobra: 'rgba(255,196,84,.075)' };
const CORES = ['#6fc3bb', '#a99be0', '#e0a272', '#d98bb0', '#c2bf62', '#7fa6e6', '#93cb9f', '#dcb96f'];
const DIZ = { para: 'para aqui', respira: 'quase para', funde: 'viram um só' };
const COR_ESTADO = { para: '#ff7b6b', respira: '#ffd24a', 'contínua': '#8bd450', funde: '#7fa6e6' };
const MONO = '"Source Code Pro",Menlo,Consolas,monospace', SANS = '"Source Sans 3","Helvetica Neue",Arial,sans-serif';

const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = (n, d = 1) => n.toFixed(d).replace('.', ',');
const sinal = (n, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n), d);
const num = (s) => parseFloat(String(s).trim().replace('−', '-').replace(',', '.'));
const curto = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',').replace('-', '−');

// ---------- estado ----------
let G = C.daBiblioteca('pico'), im = 0, sel = new Set(), mode = 'spd';
let ph = 0, playing = false, umaVez = false, ate = null, // ate: onde a prévia para, quando mostra só um trecho
   loop = true, snap = true, refG = false, autoZ = false, manter = true;
let idAtual = 'pico', editado = false, aba = 'curvas', abaTocada = false;
let jaPuxou = false; try { jaPuxou = localStorage.getItem('puxou') === 'true'; } catch (e) { /* sem memória */ } // até a primeira puxada, as alças têm um halo
let W = 0, H = 0, dpr = 1, view = { t0: 0, t1: 3, val: [-10, 110], spd: [-10, 100], soma: [-5, 100], prog: [-10, 110] };
let puxandoCont = false, drag = null, lastPtr = null, U = [], R = [], spaceHeld = false, spaceUsed = false, tIni = 0, pede = false, medida = null;
const tabs = new WeakMap();

const M = () => (im >= 0 ? G.movs[im] : null);
const multi = () => G.movs.length > 1;
const total = () => Math.max(...G.movs.map((m) => m.t0 + m.D));
const fr = (t) => Math.round(t * G.fps) / G.fps;
const tabela = (m) => { let t = tabs.get(m); if (!t) { t = C.tabelar(m); tabs.set(m, t); } return t; };
const mexeu = (m) => { if (m) tabs.delete(m); medida = null; };
function med() {
  if (!medida) { const g = C.montar(G, G.movs.map(tabela)); medida = { g, m: C.medir(G, g, Math.round(cl(g.duracao * 60, 480, 1200))) }; }
  return medida;
}
const pontos = (m) => tabela(m).q.map((z) => [m.t0 + z[0] * m.D, z[1], z[2] / m.D]); // [t, valor %, velocidade %/s]
const corDe = (i) => CORES[i % CORES.length];
const fxDe = (m) => { // a mola que o painel edita: a do trecho marcado ou a única da curva
  if (!m) return null;
  const s = [...sel].find((i) => m.K[i] && m.K[i].fx);
  const i = s !== undefined ? s : m.K.findIndex((k) => k.fx);
  return i > 0 ? { i, fx: m.K[i].fx, a: m.K[i - 1], b: m.K[i] } : null;
};

// ---------- escala ----------
const eixo = () => (im < 0 ? (mode === 'spd' ? 'soma' : 'prog') : mode);
const alturaLinha = () => (G.movs.length <= 5 ? 22 : 17);
const faixaH = () => (multi() ? (G.movs.length + 1) * alturaLinha() + 12 : 0);
const PB = () => H - MG.B - faixaH();
const pw = () => W - MG.L - MG.R, pH = () => PB() - MG.T;
const xT = (t) => MG.L + ((t - view.t0) / (view.t1 - view.t0)) * pw();
const tX = (x) => view.t0 + ((x - MG.L) / pw()) * (view.t1 - view.t0);
const yR = (r) => { const [lo, hi] = view[eixo()]; return MG.T + ((hi - r) / (hi - lo)) * pH(); };
const rY = (y) => { const [lo, hi] = view[eixo()]; return hi - ((y - MG.T) / pH()) * (hi - lo); };
const linhaY = (i) => PB() + 10 + (i + 1) * alturaLinha(); // i = -1: soma

function extensao(e, idx) {
  let lo = Infinity, hi = -Infinity;
  const add = (x) => { if (isFinite(x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } };
  if (e === 'soma') { add(0); add(med().m.pico); return [lo, hi]; }
  if (e === 'prog') { add(0); add(100); G.movs.forEach((m) => tabela(m).q.forEach((q) => add(q[1]))); return [lo, hi]; }
  const m = M() || G.movs[0], K = m.K, n = K.length, usa = (i) => !idx || idx.has(i);
  const P = pontos(m).filter((q) => !idx || (q[0] >= m.t0 + K[Math.min(...idx)].t - 1e-6 && q[0] <= m.t0 + K[Math.max(...idx)].t + 1e-6));
  if (e === 'val') {
    if (!idx && !P.every((q) => q[1] <= 1e-6)) { add(0); add(100); }
    P.forEach((q) => add(q[1]));
    K.forEach((k, i) => { if (!usa(i)) return; add(k.v); if (temAlca(m, i, 'out')) add(k.v + k.os * k.oi * (K[i + 1].t - k.t)); if (temAlca(m, i, 'in')) add(k.v - k.is * k.ii * (k.t - K[i - 1].t)); });
  } else {
    add(0);
    P.forEach((q) => add(q[2]));
    K.forEach((k, i) => { if (!usa(i)) return; if (temAlca(m, i, 'out')) add(k.os); if (temAlca(m, i, 'in')) add(k.is); });
  }
  if (hi - lo < 1e-6) hi = lo + 1;
  return [lo, hi];
}
function fitY(e = eixo(), idx) {
  const [lo, hi] = extensao(e, idx), d = hi - lo, p = Math.max(e === 'val' || e === 'prog' ? Math.min(6, d * 0.1) : 0.02 * d, d * 0.1);
  const folga = e === 'val' && M() && M().K.some((k) => k.fx) ? d * 0.2 : 0; // espaço para puxar os losangos
  view[e] = [lo - (e === 'soma' ? d * 0.06 : p), hi + p + folga];
}
function fitX() { const T = total(), m = T * 0.02; view.t0 = -m; view.t1 = T + m; }
function fitTudo() { medida = null; fitX(); ['val', 'spd', 'soma', 'prog'].forEach((e) => fitY(e)); req(); }
function fitSel() {
  const m = M();
  if (!m) return fitTudo();
  if (!sel.size) { const g = m.D * 0.06; view.t0 = m.t0 - g; view.t1 = m.t0 + m.D + g; fitY(); return req(); }
  const a = [...sel].sort((x, y) => x - y), i0 = Math.max(0, a[0] - 1), i1 = Math.min(m.K.length - 1, a[a.length - 1] + 1), g = (m.K[i1].t - m.K[i0].t) * 0.04 || 0.1;
  view.t0 = m.t0 + m.K[i0].t - g; view.t1 = m.t0 + m.K[i1].t + g;
  const s = new Set(); for (let i = i0; i <= i1; i++) s.add(i);
  fitY(eixo(), s); req();
}

// ---------- chaves e alças ----------
function temAlca(m, i, lado) {
  const K = m.K;
  if (lado === 'in') return i > 0 && !K[i - 1].hold && K[i].kind !== 'linear' && !K[i].fx;
  return i < K.length - 1 && !K[i].hold && K[i].kind !== 'linear' && !K[i + 1].fx;
}
function posAlca(m, i, lado) {
  const K = m.K, k = K[i], v = mode === 'val';
  if (lado === 'in') { const w = k.t - K[i - 1].t; return [xT(m.t0 + k.t - k.ii * w), yR(v ? k.v - k.is * k.ii * w : k.is)]; }
  const w = K[i + 1].t - k.t;
  return [xT(m.t0 + k.t + k.oi * w), yR(v ? k.v + k.os * k.oi * w : k.os)];
}
const velNaChave = (m, i) => (i < m.K.length - 1 && !(m.K[i + 1].fx && !m.K[i].cont) ? m.K[i].os : m.K[i].is);
const posChave = (m, i) => [xT(m.t0 + m.K[i].t), yR(mode === 'val' ? m.K[i].v : velNaChave(m, i))];
const ancora = (m, i, lado) => [xT(m.t0 + m.K[i].t), yR(mode === 'val' ? m.K[i].v : lado === 'in' ? m.K[i].is : m.K[i].os)];

// alças da mola (só no gráfico de valor): puxar muda os números do efeito
function alcasMola() {
  const m = M(), f = mode === 'val' && fxDe(m);
  if (!f) return [];
  const { fx, a, b } = f, Wt = b.t - a.t, dv = b.v - a.v, L = [], em = (u) => m.t0 + a.t + u * Wt;
  const poe = (id, u, v, txt) => L.push({ id, i: f.i, u, x: xT(em(u)), y: yR(v), y0: yR(C.noLugar(fx) ? b.v : id === 'recua' ? a.v : b.v), txt });
  const pc = (k) => fx[k] / 100;
  if (fx.efeito === 'mola') {
    const bl = C.balanco(fx.balancos, pc('amortece_pct')), c = pc('chega_em_pct'), n = fx.balancos, P = pc('passa_pct'), k = 1 - pc('amortece_pct');
    const u = (z) => c + ((1 - c) * z) / bl.fim;
    poe('passa', u(bl.pico), b.v + dv * P, sinal(fx.passa_pct) + ' %');
    if (n > 1 && P > 0) poe('amortece', u(bl.pico + Math.PI), b.v - dv * P * k, sinal(-fx.passa_pct * k, fx.passa_pct * k < 10 ? 1 : 0) + ' %');
    if (fx.recua_pct > 0) { const p = C.progressoDoEfeito(fx); let mu = 0, mv = 0; for (let i = 0; i <= 200; i++) { const x = p((c * i) / 200); if (x < mv) { mv = x; mu = (c * i) / 200; } } poe('recua', mu, a.v - dv * pc('recua_pct'), '−' + fmt(fx.recua_pct, 0) + ' %'); }
  } else if (fx.efeito === 'quique') {
    const A = C.arcos(fx).A;
    poe('altura', A[0].c, b.v - dv * A[0].h, fmt(A[0].h * 100, 0) + ' %');
    if (A[1]) poe('amortece', A[1].c, b.v - dv * A[1].h, fmt(A[1].h * 100, 1) + ' %');
  } else if (fx.efeito === 'toque') {
    const bl = C.balanco(fx.balancos, pc('amortece_pct')), c = pc('chega_em_pct'), k = 1 - pc('amortece_pct');
    poe('forca', c, b.v + fx.forca_pct, '+' + fmt(fx.forca_pct, 0) + ' %');
    if (fx.balancos > 1) poe('amortece', c + ((1 - c) * Math.PI) / (bl.fim - bl.pico), b.v - fx.forca_pct * k, '−' + fmt(fx.forca_pct * k, 0) + ' %');
  } else if (fx.efeito === 'respiro') poe('forca', 1 / (2 * fx.ciclos), b.v + fx.forca_pct, '+' + fmt(fx.forca_pct, 0) + ' %');
  else {
    const p = C.progressoDoEfeito(fx);
    let mu = 0.1, mv = 0;
    for (let i = 0; i <= 400; i++) if (Math.abs(p(i / 400)) > Math.abs(mv)) { mv = p(i / 400); mu = i / 400; }
    poe('forca', mu, b.v + fx.forca_pct * mv, sinal(fx.forca_pct * mv) + ' %'); L[0].fator = mv;
  }
  return L;
}

// ---------- desenho ----------
function passo(span, cnt) { const raw = span / cnt, m = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * m; }
function req() { if (pede) return; pede = true; requestAnimationFrame(quadro); }
function quadro(agora) {
  pede = false;
  if (playing) anda(agora);
  bordas(); desenha();
  if (drag && drag.started && drag.kind !== 'pan' && drag.kind !== 'scrub' && lastPtr && foraDaBorda(lastPtr)) req();
}
const foraDaBorda = (p) => p.x < MG.L + 6 || p.x > W - MG.R - 6 || (!['barra'].includes(drag.kind) && (p.y < MG.T + 6 || p.y > PB() - 6));
function bordas() { // arrastar além da borda rola o gráfico
  if (!drag || !drag.started || !lastPtr || drag.kind === 'pan' || drag.kind === 'scrub') return;
  const p = lastPtr, e = eixo();
  let mudou = false, ov = 0, ox = 0;
  if (drag.kind !== 'barra') { if (p.y < MG.T + 6) ov = MG.T + 6 - p.y; else if (p.y > PB() - 6) ov = PB() - 6 - p.y; }
  if (ov) { const [lo, hi] = view[e], d = (hi - lo) * Math.min(1, Math.abs(ov) / 40) * 0.05 * Math.sign(ov); view[e] = [lo + d, hi + d]; mudou = true; }
  if (p.x < MG.L + 6) ox = p.x - MG.L - 6; else if (p.x > W - MG.R - 6) ox = p.x - (W - MG.R - 6);
  if (ox) { const s = view.t1 - view.t0, d = s * Math.min(1, Math.abs(ox) / 60) * 0.02 * Math.sign(ox); if (view.t0 + d > -0.15 * s && view.t1 + d < 125) { view.t0 += d; view.t1 += d; mudou = true; } }
  if (mudou) arrasta(p, p.ev);
}
function tracado(c, P, f) { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(xT(p[0]), f(p)) : c.moveTo(xT(p[0]), f(p)))); }
function caixa(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); }

function desenha() {
  const c = ctx, T = total(), e = eixo(), m = M(), pb = PB(), dir = W - MG.R;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = COR.plot; c.fillRect(0, 0, W, H);
  c.fillStyle = COR.fora; const xa = xT(0), xb = xT(T);
  c.fillRect(MG.L, MG.T, cl(xa - MG.L, 0, pw()), pH()); c.fillRect(Math.min(dir, xb), MG.T, Math.max(0, dir - xb), pH());
  // grade e números
  c.font = '11px ' + MONO; c.textBaseline = 'middle';
  const [lo, hi] = view[e], st = passo(hi - lo, Math.max(3, pH() / 90));
  c.textAlign = 'right'; c.lineWidth = 1;
  for (let g = Math.ceil(lo / st) * st; g <= hi; g += st) {
    const y = Math.round(yR(g)) + 0.5;
    if (y < MG.T || y > pb) continue;
    c.strokeStyle = Math.abs(g) < st / 1e3 ? COR.eixo : COR.grade; c.beginPath(); c.moveTo(MG.L, y); c.lineTo(dir, y); c.stroke();
    c.fillStyle = COR.txt; c.fillText(String(Math.round(g * 100) / 100).replace('.', ',').replace('-', '−'), MG.L - 5, y);
  }
  // régua em segundos e quadros
  c.fillStyle = COR.regua; c.fillRect(MG.L, 0, W - MG.L, MG.T);
  const fps = G.fps, pps = pw() / (view.t1 - view.t0), fp = [1, 2, 5, 10, fps / 2, fps, 2 * fps, 5 * fps, 10 * fps, 30 * fps].find((f) => (f / fps) * pps >= 96) || 60 * fps, fs = fp / fps;
  c.textAlign = 'left';
  for (let i = Math.ceil(view.t0 / fs); i * fs <= view.t1; i++) {
    const t = i * fs, x = Math.round(xT(t)) + 0.5;
    if (x < MG.L) continue;
    c.strokeStyle = COR.grade2; c.beginPath(); c.moveTo(x, MG.T); c.lineTo(x, pb); c.stroke();
    c.strokeStyle = '#77777c'; c.beginPath(); c.moveTo(x, MG.T - 7); c.lineTo(x, MG.T); c.stroke();
    if (t < -1e-6) continue;
    const q = Math.round(t * fps), s = Math.floor(q / fps), ff = q - s * fps;
    c.fillStyle = COR.txt; c.fillText(ff ? ff + 'f' : String(s).padStart(2, '0') + 's', x + 3, 9);
  }
  c.fillStyle = COR.txt; c.textAlign = 'right'; c.fillText(e === 'soma' || e === 'spd' ? '%/s' : '%', MG.L - 5, 10);

  c.save(); c.beginPath(); c.rect(MG.L, MG.T, pw(), pH()); c.clip();
  if (multi() && (puxandoCont || (drag && drag.kind === 'barra'))) sobras().forEach((z) => { c.fillStyle = COR.sobra; c.fillRect(xT(z[0]), MG.T, xT(z[1]) - xT(z[0]), pH()); }); // só enquanto mexe
  c.lineJoin = 'round';
  if (im < 0) desenhaSoma(c); else desenhaMovimento(c, m);
  c.restore();

  if (drag && drag.kind === 'marquee' && drag.started) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.setLineDash([3, 3]); c.strokeRect(Math.min(drag.x0, drag.x1) + 0.5, Math.min(drag.y0, drag.y1) + 0.5, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); c.setLineDash([]); }
  if (multi()) desenhaFaixa(c);
  const hx = Math.round(xT(ph)) + 0.5;
  if (hx >= MG.L && hx <= dir) {
    c.strokeStyle = COR.cursor; c.lineWidth = 1; c.beginPath(); c.moveTo(hx, 4); c.lineTo(hx, H - MG.B); c.stroke();
    c.fillStyle = COR.cursor; c.beginPath(); c.moveTo(hx - 5, 1); c.lineTo(hx + 5, 1); c.lineTo(hx + 5, 9); c.lineTo(hx, 15); c.lineTo(hx - 5, 9); c.closePath(); c.fill();
  }
  previa(pctx, pv.clientWidth, pv.clientHeight, ph, dpr); info();
}
// trechos em que um movimento começou antes de o outro acabar
function sobras() {
  const B = C.blocos(G), L = [];
  for (let i = 1; i < B.length; i++) { const a = Math.max(...B[i - 1].map((j) => G.movs[j].t0 + G.movs[j].D)), b = Math.min(...B[i].map((j) => G.movs[j].t0)); if (a > b + 1e-6) L.push([b, a]); }
  return L;
}
function desenhaSoma(c) {
  const { g, m: q } = med();
  G.movs.forEach((mv, i) => {
    c.strokeStyle = corDe(i); c.lineWidth = 1.5; c.globalAlpha = mode === 'val' ? 0.9 : 0.4;
    if (mode === 'val') tracado(c, [[0, mv.K[0].v], ...pontos(mv).map((p) => [p[0], p[1]]), [g.duracao, mv.K[mv.K.length - 1].v]], (p) => yR(p[1]));
    else { const P = []; for (let k = 0; k <= 140; k++) { const t = mv.t0 + (mv.D * k) / 140; P.push([t, g.velocidadeDe(i, t)]); } tracado(c, P, (p) => yR(p[1])); }
    c.stroke();
  });
  c.globalAlpha = 1;
  if (mode === 'val') return;
  const P = []; q.total.forEach((v, i) => P.push([i * q.dt, v]));
  c.fillStyle = 'rgba(139,212,80,.10)'; tracado(c, P, (p) => yR(p[1])); c.lineTo(xT(g.duracao), yR(0)); c.lineTo(xT(0), yR(0)); c.closePath(); c.fill();
  c.strokeStyle = COR.curva; c.lineWidth = 2.5; tracado(c, P, (p) => yR(p[1])); c.stroke();
  // onde um movimento passa para o outro: ponto verde se não para; escrito só quando há o que ver
  c.font = '600 13px ' + SANS; c.textAlign = 'center';
  q.emendas.forEach((s) => {
    const x = xT(s.vale_t), y = yR(s.vale), t = DIZ[s.estado];
    c.fillStyle = COR_ESTADO[s.estado]; c.strokeStyle = COR.plot; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); c.stroke();
    if (!t) return;
    const w = c.measureText(t).width + 16, xx = cl(x, MG.L + w / 2 + 4, W - MG.R - w / 2 - 4), yy = Math.max(MG.T + 14, y - 24);
    c.fillStyle = 'rgba(20,20,21,.9)'; caixa(c, xx - w / 2, yy - 11, w, 22, 4); c.fill();
    c.fillStyle = COR_ESTADO[s.estado]; c.fillText(t, xx, yy + 1);
  });
}
function desenhaMovimento(c, m) {
  const z = mode === 'val', K = m.K, n = K.length, P = pontos(m), T = total(), col = z ? 1 : 2, i0 = im;
  if (multi() && !z) { // a soma ao fundo, na escala deste movimento
    const { m: q } = med(), eu = q.movs[i0], f = eu.sentida > 1e-6 ? eu.pico / eu.sentida : 0, S = [];
    if (f) { q.total.forEach((v, i) => S.push([i * q.dt, v * f])); c.fillStyle = 'rgba(255,255,255,.055)'; tracado(c, S, (p) => yR(p[1])); c.lineTo(xT(T), yR(0)); c.lineTo(xT(0), yR(0)); c.closePath(); c.fill(); }
  }
  if (multi() && z) G.movs.forEach((o, i) => { if (i === i0) return; c.strokeStyle = corDe(i); c.globalAlpha = 0.28; c.lineWidth = 1; tracado(c, pontos(o), (p) => yR(p[1])); c.stroke(); c.globalAlpha = 1; });
  if (refG && !multi()) { // o outro gráfico, apagado
    const o = z ? 2 : 1; let a = Infinity, b = -Infinity;
    P.forEach((p) => { a = Math.min(a, p[o]); b = Math.max(b, p[o]); }); if (b - a < 1e-6) b = a + 1;
    c.strokeStyle = COR.ref; c.lineWidth = 1; tracado(c, P, (p) => PB() - 14 - ((p[o] - a) / (b - a)) * (pH() - 34)); c.stroke();
  }
  const f = fxDe(m);
  if (z && f) { // linha do alvo
    c.strokeStyle = 'rgba(255,210,74,.35)'; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(xT(m.t0 + f.a.t), Math.round(yR(f.b.v)) + 0.5); c.lineTo(xT(m.t0 + f.b.t), Math.round(yR(f.b.v)) + 0.5); c.stroke(); c.setLineDash([]);
  }
  c.strokeStyle = COR.curva; c.lineWidth = 2;
  tracado(c, [[Math.min(0, m.t0), z ? K[0].v : 0, 0], [m.t0, z ? K[0].v : 0, 0], ...P.map((p) => [p[0], p[col]]), [m.t0 + m.D, z ? K[n - 1].v : 0], [T, z ? K[n - 1].v : 0]], (p) => yR(p[1])); c.stroke();
  const ordem = []; for (let i = 0; i < n; i++) if (!sel.has(i)) ordem.push(i); for (let i = 0; i < n; i++) if (sel.has(i)) ordem.push(i);
  ordem.forEach((i) => ['in', 'out'].forEach((lado) => {
    if (!temAlca(m, i, lado)) return;
    const on = sel.has(i), p = posAlca(m, i, lado), a = ancora(m, i, lado);
    c.strokeStyle = c.fillStyle = COR.on; if (!jaPuxou) { c.globalAlpha = 0.16; c.beginPath(); c.arc(p[0], p[1], 13, 0, 7); c.fill(); }
    c.globalAlpha = on ? 1 : 0.8; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(p[0], p[1]); c.stroke(); c.beginPath(); c.arc(p[0], p[1], on ? 6 : 5.5, 0, 7); c.fill(); c.globalAlpha = 1;
  }));
  alcasMola().forEach((h) => {
    c.strokeStyle = c.fillStyle = COR.on; c.lineWidth = 1; c.beginPath(); c.moveTo(h.x, h.y0); c.lineTo(h.x, h.y); c.stroke();
    if (!jaPuxou) { c.globalAlpha = 0.16; c.beginPath(); c.arc(h.x, h.y, 14, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.save(); c.translate(h.x, h.y); c.rotate(Math.PI / 4); c.fillRect(-5.5, -5.5, 11, 11); c.restore();
    c.font = '11px ' + MONO; c.textAlign = 'left'; c.fillText(h.txt, Math.min(h.x + 9, W - MG.R - 46), h.y + (h.y <= h.y0 ? -9 : 10));
  });
  for (let i = 0; i < n; i++) {
    const k = K[i], p = posChave(m, i), on = sel.has(i), s = on ? 4.5 : 3.5;
    if (!z && i > 0 && i < n - 1 && Math.abs(k.is - k.os) > 1e-6) { c.strokeStyle = on ? COR.on : COR.chave; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0], yR(k.is)); c.lineTo(p[0], yR(k.os)); c.stroke(); }
    c.fillStyle = k.hold ? COR.plot : on ? COR.on : COR.chave; c.strokeStyle = k.hold ? (on ? COR.on : COR.chave) : '#111'; c.lineWidth = k.hold ? 1.5 : 1;
    c.beginPath(); c.rect(p[0] - s, p[1] - s, s * 2, s * 2); c.fill(); c.stroke();
  }
}
function desenhaFaixa(c) {
  const h = alturaLinha(), topo = PB() + 6, dir = W - MG.R, { m: q } = med();
  c.fillStyle = COR.faixa; c.fillRect(0, topo, W, H - topo);
  c.save(); c.beginPath(); c.rect(MG.L, topo, pw(), H - topo); c.clip();
  sobras().forEach((z) => { c.fillStyle = puxandoCont || (drag && drag.kind === 'barra') ? 'rgba(255,196,84,.20)' : 'rgba(255,255,255,.045)'; c.fillRect(xT(z[0]), topo, xT(z[1]) - xT(z[0]), H - topo); });
  // linha da soma: a velocidade total em miniatura
  const y0 = linhaY(-1), mx = q.pico || 1;
  c.fillStyle = im < 0 ? 'rgba(139,212,80,.55)' : 'rgba(139,212,80,.28)';
  c.beginPath(); c.moveTo(xT(0), y0 + h - 3); q.total.forEach((v, i) => c.lineTo(xT(i * q.dt), y0 + h - 3 - (Math.pow(v / mx, 0.6)) * (h - 6))); c.lineTo(xT(total()), y0 + h - 3); c.closePath(); c.fill();
  c.textBaseline = 'middle'; c.textAlign = 'left';
  G.movs.forEach((m, i) => {
    const x = xT(m.t0), w = Math.max(4, xT(m.t0 + m.D) - x), y = linhaY(i) + 1, on = i === im, cor = corDe(i);
    c.globalAlpha = on ? 1 : 0.72; c.fillStyle = cor; caixa(c, x, y, w, h - 3, 3); c.fill(); c.globalAlpha = 1;
    c.save(); caixa(c, x, y, w, h - 3, 3); c.clip();
    c.fillStyle = 'rgba(0,0,0,.13)'; c.beginPath(); const P = tabela(m).q, pk = P.reduce((s, p) => Math.max(s, Math.abs(p[2])), 1e-9);
    c.moveTo(x, y + h - 3); P.forEach((p) => c.lineTo(x + p[0] * w, y + h - 3 - (Math.abs(p[2]) / pk) * (h - 5))); c.lineTo(x + w, y + h - 3); c.closePath(); c.fill();
    c.fillStyle = '#141415'; c.font = (on ? '600 ' : '') + '12px ' + SANS; c.fillText(m.nome, Math.max(x, MG.L) + 7, y + (h - 3) / 2 + 0.5);
    c.restore();
    if (on) { c.strokeStyle = '#fff'; c.lineWidth = 1.2; caixa(c, x + 0.6, y + 0.6, w - 1.2, h - 4.2, 3); c.stroke(); }
  });
  c.restore();
  c.font = '11px ' + MONO; c.textAlign = 'right';
  c.fillStyle = im < 0 ? COR.curva : COR.txt; c.fillText('tudo', MG.L - 5, y0 + h / 2);
  G.movs.forEach((m, i) => { c.fillStyle = i === im ? '#fff' : COR.txt; c.fillText(String(i + 1), MG.L - 5, linhaY(i) + h / 2); });
}

// ---------- prévia ----------
const mercY = (la) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360)) / (2 * Math.PI);
const VISTA = { centro: [33, 47], zoom: 4.1, rumo: 0 };
let mapaP = null;
function mapa(c, w, h, s, fraco) { // s: {x, y, zoom, giro, inclinacao}
  const V = G.mapa || VISTA, S0 = 512 * Math.pow(2, V.zoom) * (w / 1920), S = S0 * Math.pow(2, s.zoom || 0);
  const cx = (V.centro[0] + 180) / 360 + ((s.x || 0) / 100) * (w / S0), cy = mercY(V.centro[1]) + ((s.y || 0) / 100) * (h / S0);
  if (!mapaP && window.MAPA) mapaP = window.MAPA.map((p) => ({ iso: p[0], urss: p[1], an: p[2].map((a) => { const o = new Float32Array(a.length); let x0 = 9, x1 = -9; for (let i = 0; i < a.length; i += 2) { o[i] = (a[i] + 180) / 360; o[i + 1] = mercY(cl(a[i + 1], -84, 84)); x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); } return { o, x0, x1 }; }) }));
  c.fillStyle = fraco ? '#20282d' : '#1f3038'; c.fillRect(0, 0, w, h);
  if (!mapaP) return;
  c.save(); c.translate(w / 2, h / 2); c.scale(1, Math.cos(((35 + cl(s.inclinacao || 0, -35, 38)) * Math.PI) / 180) / Math.cos((35 * Math.PI) / 180)); c.rotate((-((V.rumo || 0) + (s.giro || 0)) * Math.PI) / 180);
  const raio = Math.hypot(w, h) / S; c.lineWidth = 0.7; c.lineJoin = 'round';
  const urss = G.id === 'uniao_sovietica' || idAtual === 'uniao_sovietica';
  [-1, 0, 1].forEach((volta) => mapaP.forEach((p) => p.an.forEach((a) => {
    if (a.x1 + volta < cx - raio || a.x0 + volta > cx + raio) return;
    c.beginPath(); for (let i = 0; i < a.o.length; i += 2) { const x = (a.o[i] + volta - cx) * S, y = (a.o[i + 1] - cy) * S; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath();
    c.fillStyle = fraco ? '#2f383d' : urss && p.urss ? '#a8453b' : '#55636a'; c.strokeStyle = fraco ? '#262e33' : '#26343b'; c.fill(); c.stroke();
  })));
  c.restore();
}
function caminhoLivre(w, h) { // A, B, C… a distância de cada passo é o que ele soma; o trilho encolhe para caber o que passa do ponto
  const g = med().g, p0 = g.valor(0).percurso; let lo = p0, hi = p0, soma = 0;
  for (let i = 0; i <= 160; i++) { const v = g.valor((g.duracao * i) / 160).percurso; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  G.movs.forEach((m) => { soma += m.soma.percurso || 0; lo = Math.min(lo, soma); hi = Math.max(hi, soma); });
  const X = (v) => (0.1 + ((v - lo) / (hi - lo || 1)) * 0.8) * w, P = [[X(0), (multi() ? 0.68 : 0.5) * h]]; soma = 0;
  G.movs.forEach((m, i) => { const s = m.soma.percurso || 0; soma += s; P.push([X(soma), P[i][1] + (multi() ? (i % 2 ? 1 : -1) * Math.min(1, Math.abs(s) / 100) * 0.36 * h : 0)]); });
  return P;
}
function previa(c, w, h, t, esc) {
  if (!w || !h) return;
  const g = med().g;
  c.setTransform(esc, 0, 0, esc, 0, 0); c.clearRect(0, 0, w, h);
  if (G.alvo === 'camera') {
    mapa(c, w, h, g.valor(t));
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w / 2 - 6, h / 2); c.lineTo(w / 2 + 6, h / 2); c.moveTo(w / 2, h / 2 - 6); c.lineTo(w / 2, h / 2 + 6); c.stroke();
  } else if (G.alvo === 'objeto') {
    mapa(c, w, h, { zoom: 0 }, true);
    const v = g.valor(t), lado = 0.2 * w, q = G.movs.find((m) => m.soma.y && m.K.some((k) => k.fx && k.fx.efeito === 'quique'));
    if (q) { const y = ((g.base.y + G.movs.reduce((s, m) => s + (m.soma.y || 0), 0)) / 100) * h + lado / 2; c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w * 0.2, y); c.lineTo(w * 0.8, y); c.stroke(); }
    c.save(); c.translate((v.x / 100) * w, (v.y / 100) * h); c.rotate((v.giro * Math.PI) / 180); const s = Math.max(0, v.escala / 100); c.scale(s, s); c.globalAlpha = cl(v.opacidade / 100, 0, 1);
    c.fillStyle = COR.on; caixa(c, -lado / 2, -lado / 2, lado, lado, lado * 0.2); c.fill();
    c.fillStyle = '#2a2108'; c.beginPath(); c.moveTo(0, -lado * 0.26); c.lineTo(lado * 0.24, lado * 0.2); c.lineTo(-lado * 0.24, lado * 0.2); c.closePath(); c.fill(); c.restore();
  } else {
    c.fillStyle = '#18181a'; c.fillRect(0, 0, w, h);
    const P = caminhoLivre(w, h), T = g.duracao, pos = (x) => { const p = g.progresso(x); let a = P[0][0], b = P[0][1]; p.forEach((v, i) => { a += (P[i + 1][0] - P[i][0]) * v; b += (P[i + 1][1] - P[i][1]) * v; }); return [a, b]; };
    c.fillStyle = 'rgba(139,212,80,.55)'; const N = Math.min(400, Math.round(T * G.fps)); for (let i = 0; i <= N; i++) { const q = pos((T * i) / N); c.fillRect(q[0] - 0.75, q[1] - 0.75, 1.5, 1.5); }
    c.font = '11px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle';
    P.forEach((q, i) => { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.arc(q[0], q[1], 3, 0, 7); c.stroke(); if (P.length <= 7) { c.fillStyle = COR.txt; c.fillText(String.fromCharCode(65 + i), q[0], q[1] + (multi() && i % 2 ? -15 : 17)); } });
    const q = pos(t), l = 0.105 * w; c.fillStyle = COR.on; caixa(c, q[0] - l / 2, q[1] - l / 2, l, l, l * 0.22); c.fill();
  }
}

// ---------- painel e textos ----------
const tc = (t) => { const f = Math.round(t * G.fps), s = Math.floor(f / G.fps); return '0:' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ':' + String(f % G.fps).padStart(2, '0'); };
const seg = (x) => fmt(x, 2).replace(/,?0+$/, '') + ' s';
const poeTexto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const liga = (id, v) => $(id).classList.toggle('on', !!v);
let assinatura = '';
function info() {
  const m = M();
  liga('m-spd', mode === 'spd'); liga('m-val', mode === 'val'); liga('ref', refG); liga('snap', snap); liga('az', autoZ); liga('loop', loop);
  $('und').style.opacity = U.length ? 1 : 0.45; $('red').style.opacity = R.length ? 1 : 0.45;
  $('anda').style.transform = 'scaleX(' + cl(ph / total(), 0, 1) + ')'; if ($('play').classList.contains('on') !== playing) { $('play').classList.toggle('on', playing); $('play').setAttribute('aria-label', playing ? 'Parar' : 'Tocar'); }
  const a = JSON.stringify([G, im, [...sel], idAtual, editado, mode, aba]);
  if (a === assinatura) return; // o resto só muda quando o gráfico muda
  assinatura = a;
  const um = m && sel.size ? m.K[[...sel][0]] : null;
  liga('k-hold', um && um.hold); liga('k-lin', um && um.kind === 'linear'); liga('k-auto', um && um.kind === 'auto'); liga('k-split', um && !um.cont);
  if (document.activeElement !== $('dur')) $('dur').value = fmt(m ? m.D : total(), 2);
  $('dur').title = multi() ? (m ? 'Duração deste movimento' : 'Duração de tudo') : 'Duração';
  document.querySelectorAll('.chip[data-id]').forEach((b) => b.classList.toggle('on', marcado(b.dataset.id)));
  const on = document.querySelector('.chip.on'); if (on && on.hidden) cabem(); // a escolhida fica sempre à vista
  painel();
}
const marcado = (id) => (multi() && C.FORMAS[id] ? !!M() && M().forma === id : id === idAtual);
const original = () => (idAtual && idAtual.startsWith('s:') ? salvas.find((c) => 's:' + c.id === idAtual) : item(idAtual)) || null; // de onde saiu o que está aberto
const usoAtual = () => (idAtual && (C.FORMAS[idAtual] || C.CONTINUOS[idAtual] || {}).uso) || (multi() ? G.movs.length + ' movimentos em ' + seg(total()) + '.' : '');

// a frase em cima do gráfico: como ler o que está na tela e onde puxar
function legenda() {
  const m = M(), spd = mode === 'spd', E = med().m.emendas, par = (e) => 'o ' + (e.de + 1) + ' e o ' + (e.para + 1);
  if (im < 0) {
    if (!spd) return ['Cada cor é um movimento: a linha sobe enquanto ele acontece.'];
    const p = E.find((e) => e.estado === 'para'), r = E.find((e) => e.estado === 'respira');
    if (p) return ['Para entre ' + par(p) + '. Puxe uma barra por cima da outra para emendar.', COR_ESTADO.para];
    if (r) return ['Quase para entre ' + par(r) + '. Aumente a Continuidade para emendar melhor.', COR_ESTADO.respira];
    return E.length ? ['Não para em nenhuma passagem. Arraste as barras coloridas para mudar.', COR_ESTADO['contínua']] : ['Linha alta = rápido. Arraste as barras coloridas para mudar.'];
  }
  const f = fxDe(m), so = multi() ? 'Só o movimento ' + (im + 1) + '. ' : '';
  if (f && spd) return [so + 'Linha alta = rápido. Para mexer na mola, clique em Valor.'];
  if (!jaPuxou && !multi() && (f || m.K.length === 2)) return ['Escolha um movimento em cima, puxe ' + (f ? 'os losangos amarelos' : 'as bolinhas amarelas') + ' e copie para a IA.']; // primeira vez: o caminho inteiro
  if (f) return [so + ({ mola: 'Acima de 100 ele passa do ponto e volta.', quique: 'Cada arco é um quique.' }[f.fx.efeito] || 'A linha mostra o balanço.') + ' Puxe os losangos amarelos para mudar.'];
  if (!m.K.some((k, i) => temAlca(m, i, 'in') || temAlca(m, i, 'out'))) return [so + 'Velocidade sempre igual. Para poder puxar: Mais opções, Easy Ease.'];
  return [so + (spd ? 'Linha alta = rápido.' : 'Linha subindo = andando.') + ' Puxe as bolinhas amarelas para mudar.'];
}

const NOME_CANAL = { percurso: 'Percurso', x: 'Para o lado', y: 'Para baixo', escala: 'Tamanho', giro: 'Giro', opacidade: 'Opacidade', zoom: 'Zoom', inclinacao: 'Inclinação' };
const DOSE = { equilibrada: '', solta: 'Balança bastante', exagerada: 'Está exagerado' }, UNIDADE = { zoom: '', giro: '°', inclinacao: '°' };
function painel() {
  const m = M(), f = fxDe(m), { m: q } = med(), mt = multi(), tudo = im < 0, em = q.emendas, uso = usoAtual(), [txt, cor] = legenda();
  poeTexto($('legenda'), txt); $('legCor').hidden = !cor; if (cor) $('legCor').style.background = cor;
  poeTexto($('nome'), tituloAtual()); $('original').hidden = !(editado && original()); poeTexto($('uso'), uso); $('uso').hidden = !uso; $('alvo').value = G.alvo;
  // mola: dois controles à vista, o resto em Ajuste fino
  $('sMola').hidden = $('molaMais').hidden = !f;
  if (f) {
    const ef = C.EFEITOS[f.fx.efeito], tp = C.temperamento(f.fx, m.soma), A = $('molaCampos'), B = $('molaCampos2');
    $('molaAviso').hidden = tp === 'equilibrada'; poeTexto($('molaTemp'), DOSE[tp]); $('molaTemp').dataset.t = tp; // só avisa quando passa da conta
    if (A.dataset.e !== f.fx.efeito) {
      A.dataset.e = f.fx.efeito; A.textContent = B.textContent = '';
      ef.campos.forEach((k, i) => {
        const l = document.createElement('label'), t = document.createElement('span'), r = document.createElement('input'), o = document.createElement('output');
        l.className = 'desl'; t.textContent = k[1]; r.type = 'range'; r.id = 'mola-' + k[0]; r.min = k[2]; r.max = k[3]; r.step = k[4];
        r.addEventListener('pointerdown', guarda); r.addEventListener('keydown', (e) => { if (/Arrow|Page|Home|End/.test(e.key)) guarda(); });
        r.addEventListener('input', () => { const x = fxDe(M()); if (!x) return; x.fx[k[0]] = +r.value; mudou(); }); r.addEventListener('change', mostra);
        l.append(t, r, o); (i < 2 ? A : B).appendChild(l);
      });
    }
    ef.campos.forEach((k) => { const r = $('mola-' + k[0]); if (document.activeElement !== r || +r.value !== f.fx[k[0]]) r.value = f.fx[k[0]]; poeTexto(r.nextSibling, fmt(f.fx[k[0]], 0) + (k[6] ? ' ' + k[6] : '')); });
    const fr0 = C.fraseEfeito(f.fx); poeTexto($('molaNota'), fr0[0].toUpperCase() + fr0.slice(1) + '.');
  }
  // contínuo: aparece com tudo à vista; numa curva só, a aba convida a somar a segunda
  const emenda = mt && tudo && em.length > 0;
  $('sCont').hidden = mt ? !tudo : aba !== 'continuo'; $('contCx').hidden = $('contMais').hidden = !emenda; $('contNada').hidden = emenda;
  if (!emenda) poeTexto($('contNada'), mt ? 'Estes movimentos saem juntos: não há passagem entre eles.' : 'Aqui há um movimento só. Some outro: ele já entra emendado, sem parar.');
  else {
    const pior = em.reduce((a, b) => (b.continuidade < a.continuidade ? b : a));
    if (!puxandoCont) $('contR').value = Math.round(Math.min(80, pior.continuidade));
    poeTexto($('contV'), fmt(pior.continuidade, 0) + ' %');
    const L = $('contLista'); L.textContent = '';
    em.forEach((e) => {
      const b = document.createElement('button'); b.className = 'emenda'; b.title = 'Menor velocidade: ' + fmt(e.vale, 1) + ', aos ' + seg(e.vale_t) + ' (' + fmt(e.continuidade, 0) + ' % do pico menor)';
      const p = document.createElement('i'), n = document.createElement('span'), s = document.createElement('span'), o = document.createElement('span');
      p.style.background = COR_ESTADO[e.estado]; n.textContent = e.de + 1 + ' → ' + (e.para + 1); s.textContent = { para: 'para', respira: 'quase para', 'contínua': 'não para', funde: 'viram um só' }[e.estado]; o.textContent = e.sobrepoe >= 0 ? seg(e.sobrepoe) + ' juntos' : seg(-e.sobrepoe) + ' de espera';
      b.append(p, n, s, o); b.onclick = () => { abreMov(-1); mode = 'spd'; ph = fr(e.vale_t); req(); }; L.appendChild(b);
    });
    $('contFix').checked = manter;
  }
  // quanto cada coisa muda: à vista com uma barra aberta; numa curva só, em Ajuste fino
  const casa = mt && m ? $('casaMov') : $('casaFino'), X = $('movCx'); if (X.parentNode !== casa) casa.appendChild(X);
  $('sMov').hidden = !(mt && m); X.hidden = !(tudo ? G.alvo === 'objeto' : mt || G.alvo !== 'livre');
  if (m && document.activeElement !== $('movNome')) $('movNome').value = m.nome;
  poeTexto($('movTit'), tudo ? 'Como começa' : 'Quanto muda');
  const lista = tudo ? G.base : m.soma, cx = $('movCampos'), ch = G.alvo + tudo;
  if (cx.dataset.e !== ch) {
    cx.dataset.e = ch; cx.textContent = '';
    C.CANAIS[G.alvo].forEach((k) => {
      const l = document.createElement('label'), t = document.createElement('span'), i = document.createElement('input');
      t.textContent = (tudo && { x: 'Lado', y: 'Altura' }[k[0]]) || NOME_CANAL[k[0]]; i.id = 'canal-' + k[0]; i.inputMode = 'decimal'; l.title = k[0] === 'zoom' ? 'Zoom: 1 dobra o tamanho' : NOME_CANAL[k[0]] + ' em ' + k[2]; const un = document.createElement('span'); un.textContent = UNIDADE[k[0]] ?? '%';
      i.addEventListener('change', () => { const v = num(i.value), mv = M(); if (i.value.trim() && !isFinite(v)) { assinatura = ''; req(); return; } guarda(); if (im < 0) G.base[k[0]] = v || 0; else if (!v) delete mv.soma[k[0]]; else mv.soma[k[0]] = v; if (im >= 0 && !Object.keys(mv.soma).length) mv.soma[k[0]] = 0; mudou(); if (im < 0 || multi()) fitY('soma'); });
      l.append(t, i, un); cx.appendChild(l);
    });
  }
  C.CANAIS[G.alvo].forEach((k) => { const i = $('canal-' + k[0]); if (document.activeElement !== i) i.value = lista[k[0]] ? curto(lista[k[0]]) : tudo ? '0' : ''; });
  $('fino').hidden = !(f || emenda || (casa.id === 'casaFino' && !X.hidden));
  poeTexto($('leitura'), 'Gráfico aberto: ' + C.descrever(G, med().g, q));
}
let avisoT;
function avisa(t) { const e = $('aviso'); e.textContent = t; clearTimeout(avisoT); avisoT = setTimeout(() => { if (e.textContent === t) e.textContent = ''; }, 3200); }

// ---------- histórico e mudanças ----------
const foto = () => JSON.stringify({ G, im, sel: [...sel], idAtual, editado });
function guarda() { const s = foto(); if (U[U.length - 1] !== s) { U.push(s); if (U.length > 120) U.shift(); } R = []; }
function repoe(s) { const o = JSON.parse(s); G = o.G; im = Math.min(o.im, G.movs.length - 1); sel = new Set(o.sel); idAtual = o.idAtual; editado = o.editado; ph = Math.min(ph, total()); $('fps').value = String(G.fps); medida = null; req(); salvaLogo(); }
function desfaz() { if (!U.length) return; R.push(foto()); repoe(U.pop()); }
function refaz() { if (!R.length) return; U.push(foto()); repoe(R.pop()); }
function mudou(m = M()) { // algo mudou no movimento m
  editado = true;
  if (m) { C.normalizar(m.K); if (m.forma && !mesmaForma(m)) m.forma = null; mexeu(m); } else medida = null;
  if (autoZ) fitY();
  req(); salvaLogo();
}
function mesmaForma(m) {
  const K = C.normalizar(C.chavesDe(m.forma, m.D));
  return K.length === m.K.length && K.every((k, i) => ['t', 'v', 'is', 'ii', 'os', 'oi'].every((f) => Math.abs(k[f] - m.K[i][f]) < 1e-3 * Math.max(1, Math.abs(k[f])) + (f === 't' ? 0.5 / G.fps : 0)) && JSON.stringify(k.fx || null) === JSON.stringify(m.K[i].fx || null) && !!k.hold === !!m.K[i].hold);
}
function naChave(fn) { // aplica nas chaves marcadas (ou em todas, se não há nenhuma)
  const m = M(); if (!m) return avisa('Abra um movimento na faixa de baixo');
  guarda(); const S = sel.size ? [...sel] : m.K.map((_, i) => i); fn(m, S); mudou();
}
function pontas(m) { // o movimento vai da primeira à última chave
  const a = m.K[0].t; if (Math.abs(a) > 1e-9) { m.t0 += a; m.K.forEach((k) => { k.t -= a; }); }
  m.D = m.K[m.K.length - 1].t;
}
function abreMov(i) { im = i; sel = new Set(); fechaDlg(); ['val', 'spd', 'soma', 'prog'].forEach((e) => fitY(e)); req(); }
function ordena() { const a = M(); G.movs = G.movs.map((m, i) => [m, i]).sort((x, y) => x[0].t0 - y[0].t0 || x[1] - y[1]).map((x) => x[0]); if (a) im = G.movs.indexOf(a); }

// ---------- mouse ----------
function ptr(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, ev: { altKey: e.altKey, shiftKey: e.shiftKey } }; }
function acertaBarra(p) {
  if (!multi() || p.y < PB() + 8) return null;
  const i = Math.floor((p.y - linhaY(-1)) / alturaLinha()) - 1;
  if (i < 0) return { t: 'soma' };
  if (i >= G.movs.length) return { t: 'nada' };
  const m = G.movs[i], x0 = xT(m.t0), x1 = xT(m.t0 + m.D), b = Math.min(7, (x1 - x0) / 4);
  if (p.x < x0 - 5 || p.x > x1 + 5) return { t: 'linha', i };
  return { t: 'barra', i, parte: p.x < x0 + b ? 'ini' : p.x > x1 - b ? 'fim' : 'meio' };
}
function acerta(p) {
  const m = M(); if (!m) return null;
  for (const h of alcasMola()) if (Math.hypot(p.x - h.x, p.y - h.y) < 11) return { t: 'mola', h };
  let k = null, kd = 1e9, h = null, hr = 1e9, hd = 1e9;
  for (let i = 0; i < m.K.length; i++) {
    const q = posChave(m, i), d = Math.hypot(p.x - q[0], p.y - q[1]); if (d < 9 && d < kd) { kd = d; k = { t: 'k', i }; }
    ['in', 'out'].forEach((lado) => { if (!temAlca(m, i, lado)) return; const z = posAlca(m, i, lado), d2 = Math.hypot(p.x - z[0], p.y - z[1]); if (d2 > 12) return; const r = d2 - (sel.has(i) ? 4 : 0); if (r < hr) { hr = r; hd = d2; h = { t: 'h', i, lado }; } });
  }
  if (k && h) { if (kd <= 5 && hd <= 5) return sel.has(k.i) ? h : k; return kd <= hd ? k : h; }
  return k || h;
}
function pertoDaCurva(p, tol) {
  const m = M(); if (!m) return false;
  const t = tX(p.x); if (t < m.t0 || t > m.t0 + m.D) return false;
  const g = C.daTabela(m, tabela(m));
  return [-4, 0, 4].some((dx) => { const x = tX(p.x + dx); return Math.abs(p.y - yR(mode === 'val' ? g.p(x) * 100 : g.dp(x) * 100)) < tol; });
}
function curvaSob(p) { // na soma: que movimento está debaixo do mouse
  const { g } = med(); let best = -1, bd = 9; const t = tX(p.x);
  G.movs.forEach((m, i) => { if (t < m.t0 || t > m.t0 + m.D) return; const d = Math.abs(p.y - yR(mode === 'val' ? C.daTabela(m, tabela(m)).p(t) * 100 : g.velocidadeDe(i, t))); if (d < bd) { bd = d; best = i; } });
  return best;
}
function divide(m, x) { // cria uma chave em x (tempo local) sem mudar o formato
  const K = m.K; let i = 0; while (i < K.length - 2 && x > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], f1 = 0.5 / G.fps; if (x < a.t + f1 || x > b.t - f1) return -1;
  if (b.fx) { avisa('Este trecho tem mola. Tire a mola para criar chaves nele'); return -1; }
  guarda();
  const nk = (t, v, is, ii, os, oi) => ({ t, v, is, ii, os, oi, cont: true, kind: 'bezier', hold: false });
  if (a.hold) { const k = nk(x, a.v, 0, 1 / 6, 0, 1 / 6); k.hold = true; K.splice(i + 1, 0, k); return i + 1; }
  const w = b.t - a.t, P = [[a.t, a.v], [a.t + a.oi * w, a.v + a.os * a.oi * w], [b.t - b.ii * w, b.v - b.is * b.ii * w], [b.t, b.v]];
  const bx = (s) => { const u = 1 - s; return u * u * u * P[0][0] + 3 * u * u * s * P[1][0] + 3 * u * s * s * P[2][0] + s * s * s * P[3][0]; };
  let lo = 0, hi = 1; for (let z = 0; z < 40; z++) { const q = (lo + hi) / 2; if (bx(q) < x) lo = q; else hi = q; }
  const s = (lo + hi) / 2, L = (A, B) => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s], A = L(P[0], P[1]), B = L(P[1], P[2]), Cc = L(P[2], P[3]), Dd = L(A, B), E = L(B, Cc), Q = L(Dd, E);
  const wl = Q[0] - a.t, wr = b.t - Q[0], sp = (y, z, o) => (z > 1e-6 ? y / z : o), lin = a.kind === 'linear' && b.kind === 'linear';
  const k = nk(Q[0], Q[1], sp(Q[1] - Dd[1], Q[0] - Dd[0], 0), Math.max((Q[0] - Dd[0]) / wl, 0.001), 0, Math.max((E[0] - Q[0]) / wr, 0.001)); k.os = k.is; if (lin) k.kind = 'linear';
  if (a.kind === 'auto') a.kind = 'bezier'; if (b.kind === 'auto') b.kind = 'bezier';
  a.os = sp(A[1] - P[0][1], A[0] - P[0][0], a.os); a.oi = Math.max((A[0] - P[0][0]) / wl, 0.001); b.ii = Math.max((P[3][0] - Cc[0]) / wr, 0.001); b.is = sp(P[3][1] - Cc[1], P[3][0] - Cc[0], b.is);
  K.splice(i + 1, 0, k); return i + 1;
}
function criaChave(p) { const m = M(); if (!m || !pertoDaCurva(p, 14)) return false; const i = divide(m, fr(tX(p.x)) - m.t0); if (i < 0) return false; sel = new Set([i]); mudou(); return true; }

cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  cv.focus({ preventScroll: true }); fechaDlg(); para();
  const p = ptr(e); lastPtr = p; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* sem captura */ }
  if (e.button === 1 || spaceHeld) { spaceUsed = true; drag = { kind: 'pan', started: true, x: p.x, y: p.y, t0: view.t0, t1: view.t1, r: [...view[eixo()]] }; cv.style.cursor = 'grabbing'; return; }
  if (p.y < MG.T) { para(); drag = { kind: 'scrub', started: true }; arrasta(p, p.ev); return; }
  const b = acertaBarra(p);
  if (b) {
    if (b.t === 'soma') { abreMov(-1); return; }
    if (b.t === 'nada') return;
    if (b.i !== im) abreMov(b.i); else if (sel.size) { sel = new Set(); req(); }
    if (b.t === 'barra') { const m = M(); drag = { kind: 'barra', parte: b.parte, sx: p.x, sy: p.y, started: false, o: { t0: m.t0, D: m.D, K: C.copiar(m.K) } }; }
    return;
  }
  if (im < 0) { const i = curvaSob(p); if (i >= 0) abreMov(i); return; }
  const h = acerta(p), m = M();
  if (e.metaKey || e.ctrlKey) { if (h && h.t === 'k') { guarda(); const k = m.K[h.i]; k.kind = k.kind === 'linear' ? 'auto' : 'linear'; k.fx = null; sel = new Set([h.i]); mudou(); } else if (!h) criaChave(p); return; }
  if (h && h.t === 'mola') { drag = { kind: 'mola', id: h.h.id, i: h.h.i, fator: h.h.fator, sx: p.x, sy: p.y, ox: h.h.x - p.x, oy: h.h.y - p.y, started: false, o: { ...m.K[h.h.i].fx } }; req(); return; }
  if (h && h.t === 'h') { if (!sel.has(h.i)) { if (!e.shiftKey) sel = new Set(); sel.add(h.i); } const q = posAlca(m, h.i, h.lado), k = m.K[h.i]; drag = { kind: 'handle', i: h.i, lado: h.lado, sx: p.x, sy: p.y, ox: q[0] - p.x, oy: q[1] - p.y, started: false, inf0: h.lado === 'in' ? k.ii : k.oi, sp0: h.lado === 'in' ? k.is : k.os }; req(); return; }
  if (h && h.t === 'k') {
    if (e.shiftKey) { if (sel.has(h.i)) { sel.delete(h.i); req(); return; } sel.add(h.i); } else if (!sel.has(h.i)) sel = new Set([h.i]);
    const q = posChave(m, h.i); drag = { kind: 'keys', grab: h.i, sx: p.x, sy: p.y, ox: q[0] - p.x, oy: q[1] - p.y, started: false, o: { t0: m.t0, D: m.D, K: C.copiar(m.K) }, shiftAtDown: e.shiftKey }; req(); return;
  }
  drag = { kind: 'marquee', x0: p.x, y0: p.y, x1: p.x, y1: p.y, started: false, base: e.shiftKey ? new Set(sel) : new Set() };
});
cv.addEventListener('pointermove', (e) => {
  const p = ptr(e); lastPtr = p;
  if (drag) return arrasta(p, p.ev);
  const b = p.y < MG.T ? null : acertaBarra(p);
  cv.style.cursor = spaceHeld ? 'grab' : p.y < MG.T ? 'ew-resize' : b ? (b.t === 'barra' ? (b.parte === 'meio' ? 'grab' : 'ew-resize') : 'pointer') : im < 0 ? (curvaSob(p) >= 0 ? 'pointer' : 'default') : acerta(p) ? 'grab' : (e.metaKey || e.ctrlKey) && pertoDaCurva(p, 14) ? 'copy' : 'default';
});
function arrasta(p, ev) {
  const d = drag; if (!d) return;
  if (d.kind === 'pan') { const dx = ((p.x - d.x) * (d.t1 - d.t0)) / pw(); view.t0 = d.t0 - dx; view.t1 = d.t1 - dx; const dy = ((p.y - d.y) * (d.r[1] - d.r[0])) / pH(); view[eixo()] = [d.r[0] + dy, d.r[1] + dy]; return req(); }
  if (d.kind === 'scrub') { ph = fr(cl(tX(p.x), 0, total())); const t = $('tip'); t.textContent = seg(ph) + '  ·  quadro ' + Math.round(ph * G.fps); t.hidden = false; t.style.left = cl(xT(ph) + 10, 4, W - t.offsetWidth - 4) + 'px'; t.style.top = MG.T + 4 + 'px'; return req(); }
  if (!d.started) { if (Math.hypot(p.x - (d.sx ?? d.x0), p.y - (d.sy ?? d.y0)) < 3) return; d.started = true; if (d.kind !== 'marquee') guarda(); if (!jaPuxou && (d.kind === 'handle' || d.kind === 'mola')) { jaPuxou = true; local.poe('puxou', true); } }
  const m = M();
  if (d.kind === 'marquee') { d.x1 = p.x; d.y1 = p.y; const xa = Math.min(d.x0, d.x1), xb = Math.max(d.x0, d.x1), ya = Math.min(d.y0, d.y1), yb = Math.max(d.y0, d.y1); sel = new Set(d.base); m.K.forEach((k, i) => { const q = posChave(m, i); if (q[0] >= xa && q[0] <= xb && q[1] >= ya && q[1] <= yb) sel.add(i); }); return req(); }
  cv.style.cursor = d.kind === 'barra' && d.parte !== 'meio' ? 'ew-resize' : 'grabbing';
  if (d.kind === 'handle') puxaAlca(d, p, ev, m); else if (d.kind === 'mola') puxaMola(d, p, ev, m); else if (d.kind === 'barra') puxaBarra(d, p, m); else puxaChaves(d, p, ev, m);
  mudou(m); balao(d, p, m);
}
function puxaAlca(d, p, ev, m) {
  const K = m.K, k = K[d.i], X = p.x + d.ox, Y = p.y + d.oy, w = d.lado === 'out' ? K[d.i + 1].t - k.t : k.t - K[d.i - 1].t, tt = tX(X) - m.t0, hor = Math.abs(p.x - d.sx) >= Math.abs(p.y - d.sy);
  let inf = cl(d.lado === 'out' ? (tt - k.t) / w : (k.t - tt) / w, 0.001, 1), sp;
  if (ev.shiftKey && !hor) inf = d.inf0;
  if (mode === 'spd') sp = rY(Y); else { const v = rY(Y); sp = d.lado === 'out' ? (v - k.v) / (inf * w) : (k.v - v) / (inf * w); }
  if (ev.shiftKey && hor) sp = d.sp0;
  if (snap && Math.abs(Y - yR(mode === 'spd' ? 0 : k.v)) < 5) sp = 0;
  sp = cl(sp, -1e5, 1e5); if (k.kind !== 'bezier') k.kind = 'bezier'; if (ev.altKey) k.cont = false;
  if (d.lado === 'out') { k.oi = inf; k.os = sp; if (k.cont && d.i > 0) k.is = sp; } else { k.ii = inf; k.is = sp; if (k.cont && d.i < K.length - 1) k.os = sp; }
}
function puxaMola(d, p, ev, m) {
  const b = m.K[d.i], a = m.K[d.i - 1], fx = b.fx, dv = b.v - a.v, v = rY(p.y + d.oy), u = (tX(p.x + d.ox) - m.t0 - a.t) / (b.t - a.t), campos = C.EFEITOS[fx.efeito].campos;
  const poe = (k, x) => { const c = campos.find((z) => z[0] === k); fx[k] = cl(Math.round(x), c[2], c[3]); };
  Object.assign(fx, d.o);
  const hor = Math.abs(p.x - d.sx) >= Math.abs(p.y - d.sy), emX = !ev.shiftKey || hor, emY = !ev.shiftKey || !hor;
  const lugar = C.noLugar(fx), am = fx.amortece_pct / 100, bl = lugar || fx.efeito === 'mola' ? C.balanco(fx.balancos || 1, am || 0.5) : null;
  if (d.id === 'passa') { if (emY) poe('passa_pct', ((v - b.v) / dv) * 100); if (emX) { const q = bl.pico / bl.fim; poe('chega_em_pct', ((u - q) / (1 - q)) * 100); } }
  else if (d.id === 'recua') poe('recua_pct', ((a.v - v) / dv) * 100);
  else if (d.id === 'altura') poe('altura_pct', ((b.v - v) / dv) * 100);
  else if (d.id === 'forca') { if (emY) poe('forca_pct', (v - b.v) / (d.fator || 1)); if (emX && fx.efeito === 'toque') poe('chega_em_pct', u * 100); }
  else if (d.id === 'amortece') {
    if (fx.efeito === 'quique') { if (emY) poe('amortece_pct', (1 - (b.v - v) / dv / (fx.altura_pct / 100)) * 100); return; }
    const c = fx.chega_em_pct / 100, r = lugar ? (b.v - v) / fx.forca_pct : (b.v - v) / dv / (fx.passa_pct / 100);
    if (emY) poe('amortece_pct', (1 - r) * 100);
    if (emX && u > c + 0.01) fx.balancos = cl(Math.round((lugar ? ((1 - c) * Math.PI) / (u - c) + bl.pico : ((bl.pico + Math.PI) * (1 - c)) / (u - c)) / Math.PI - 0.5), 2, 10);
  }
}
function puxaBarra(d, p, m) {
  const dt = ((p.x - d.sx) * (view.t1 - view.t0)) / pw(), o = d.o, f1 = 1 / G.fps, ima = (t) => {
    if (!snap) return fr(t);
    const L = [ph, 0]; G.movs.forEach((x) => { if (x !== m) L.push(x.t0, x.t0 + x.D); });
    const z = L.find((x) => Math.abs(xT(x) - xT(t)) < 6); return fr(z === undefined ? t : z);
  };
  m.K = C.copiar(o.K); m.D = o.D; m.t0 = o.t0;
  if (d.parte === 'meio') { let t = ima(o.t0 + dt); if (t === fr(o.t0 + dt)) t = ima(o.t0 + o.D + dt) - o.D; m.t0 = Math.max(0, fr(t)); }
  else if (d.parte === 'ini') { const t = cl(ima(o.t0 + dt), 0, o.t0 + o.D - 3 * f1); C.esticar(m, o.t0 + o.D - t); m.t0 = t; }
  else C.esticar(m, Math.max(3 * f1, ima(o.t0 + o.D + dt) - o.t0));
}
function puxaChaves(d, p, ev, m) {
  m.t0 = d.o.t0; m.D = d.o.D; m.K = C.copiar(d.o.K);
  const K = m.K, S = [...sel], g = K[d.grab], Y = p.y + d.oy, dx = p.x - d.sx, dy = p.y - d.sy, f1 = 1 / G.fps, n = K.length;
  if (mode === 'spd' || ev.shiftKey) { if (!d.axis) { if (Math.hypot(dx, dy) < 4) return; d.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'; } } else d.axis = null;
  if (d.axis !== 'x') {
    if (mode === 'val') { let dv = rY(Y) - g.v; if (snap) [0, 100, ...K.filter((k, j) => !sel.has(j)).map((k) => k.v)].forEach((v) => { if (Math.abs(yR(v) - yR(g.v + dv)) < 5) dv = v - g.v; }); S.forEach((i) => { K[i].v += dv; }); }
    else { const s0 = velNaChave(m, d.grab); let ds = rY(Y) - s0; if (snap && Math.abs(Y - yR(0)) < 5) ds = -s0; S.forEach((i) => { const k = K[i]; k.kind = 'bezier'; k.is += ds; k.os += ds; }); }
  }
  if (d.axis !== 'y') {
    let tg = fr(tX(p.x + d.ox)); if (snap && Math.abs(xT(tg) - xT(ph)) < 6) tg = fr(ph);
    let dt = tg - (m.t0 + g.t), lo = -Infinity, hi = Infinity;
    S.forEach((i) => { let a = i - 1; while (a >= 0 && sel.has(a)) a--; let b = i + 1; while (b < n && sel.has(b)) b++; lo = Math.max(lo, (a >= 0 ? K[a].t + f1 : -m.t0) - K[i].t); hi = Math.min(hi, (b < n ? K[b].t - f1 : 120) - K[i].t); });
    dt = cl(dt, lo, hi); S.forEach((i) => { K[i].t = fr(m.t0 + K[i].t + dt) - m.t0; }); pontas(m);
  }
}
function balao(d, p, m) {
  const t = $('tip'); let s = '';
  if (d.kind === 'handle') { const k = m.K[d.i], e = d.lado === 'in'; s = (e ? 'Entrada  ' : 'Saída  ') + fmt(e ? k.is : k.os) + ' %/s  ·  ' + fmt((e ? k.ii : k.oi) * 100) + ' %'; }
  else if (d.kind === 'mola') { const f = m.K[d.i].fx; s = C.EFEITOS[f.efeito].campos.filter((c) => c[0] !== 'semente' && f[c[0]] !== 0).slice(0, 4).map((c) => c[1].toLowerCase() + ' ' + fmt(f[c[0]], 0) + (c[6] ? ' %' : '')).join('  ·  '); }
  else if (d.kind === 'barra') { const e = med().m.emendas.find((x) => x.de === im || x.para === im); s = 'de ' + seg(m.t0) + ' a ' + seg(m.t0 + m.D) + (e ? '  ·  ' + (e.sobrepoe >= 0 ? 'sobrepõe ' + seg(e.sobrepoe) : 'buraco de ' + seg(-e.sobrepoe)) + ', ' + e.estado : ''); }
  else { const i = cl(d.grab, 0, m.K.length - 1), k = m.K[i]; s = tc(m.t0 + k.t) + '  ·  ' + (mode === 'val' ? fmt(k.v) + ' %' : fmt(velNaChave(m, i)) + ' %/s'); }
  t.textContent = s; t.hidden = false; t.style.left = cl(p.x + 14, 4, W - t.offsetWidth - 4) + 'px'; t.style.top = Math.max(p.y - 28, 2) + 'px';
}
function solta() {
  const d = drag; if (!d) return; drag = null; $('tip').hidden = true; cv.style.cursor = 'default';
  if (d.kind === 'keys' && !d.started && !d.shiftAtDown) sel = new Set([d.grab]);
  if (d.kind === 'marquee' && !d.started) sel = new Set(d.base);
  if (d.started && (d.kind === 'barra' || d.kind === 'keys')) { ordena(); medida = null; const T = total(); if (T > view.t1 - 0.001 || T < view.t0 + (view.t1 - view.t0) * 0.7) fitX(); if (multi()) fitY('soma'); }
  if (d.started && !['pan', 'scrub', 'marquee'].includes(d.kind)) { salvaLogo(); mostra(); }
  req();
}
cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
cv.addEventListener('dblclick', (e) => { const p = ptr(e); if (p.y < MG.T || p.y > PB() || im < 0) return; const h = acerta(p); if (h && h.t === 'k') { sel = new Set([h.i]); abreDlg(h.i); } else if (!h) criaChave(p); });
cv.addEventListener('wheel', (e) => {
  e.preventDefault(); const p = ptr(e), ln = e.deltaMode ? 16 : 1, dX = e.deltaX * ln, dY = e.deltaY * ln, x = eixo();
  const zx = (f) => { const a = tX(p.x), s = cl((view.t1 - view.t0) * f, 4 / G.fps, total() * 2.2), u = (p.x - MG.L) / pw(); view.t0 = a - u * s; view.t1 = view.t0 + s; };
  const zy = (f) => { const a = rY(Math.min(p.y, PB())), [lo, hi] = view[x], u = (hi - a) / (hi - lo), s = Math.max((hi - lo) * f, 0.01); view[x] = [a - (1 - u) * s, a + u * s]; };
  if (e.ctrlKey) { const f = Math.exp(dY * 0.012); zx(f); zy(f); } else if (e.altKey) zx(Math.exp(dY * 0.0025)); else if (e.metaKey) zy(Math.exp(dY * 0.0025));
  else { const hx = e.shiftKey ? dY : dX, hy = e.shiftKey ? 0 : dY; if (hx) { const s = ((view.t1 - view.t0) / pw()) * hx; view.t0 += s; view.t1 += s; } if (hy) { const [lo, hi] = view[x], s = ((hi - lo) / pH()) * hy; view[x] = [lo - s, hi - s]; } }
  req();
}, { passive: false });

// ---------- janela da chave ----------
let dlgI = -1;
function abreDlg(i) {
  const m = M(); dlgI = i; const k = m.K[i], n = m.K.length, fin = i === 0 || !!k.fx, fout = i === n - 1 || !!(m.K[i + 1] && m.K[i + 1].fx), poe = (id, v, off) => { const e = $(id); e.value = off ? '' : String(Math.round(v * 100) / 100).replace('.', ','); e.disabled = !!off; };
  poe('d-q', Math.round((m.t0 + k.t) * G.fps)); poe('d-v', k.v); poe('d-is', k.is, fin); poe('d-ii', k.ii * 100, fin); poe('d-os', k.os, fout); poe('d-oi', k.oi * 100, fout); $('d-c').checked = k.cont; $('d-e').hidden = true;
  const d = $('dlg'); d.hidden = false; const q = posChave(m, i); d.style.left = cl(q[0] + 14, 6, W - d.offsetWidth - 6) + 'px'; d.style.top = cl(q[1] - 40, 6, H - d.offsetHeight - 6) + 'px';
  const alvo = $(!fin ? 'd-is' : !fout ? 'd-os' : 'd-v'); alvo.focus(); alvo.select(); req();
}
function fechaDlg() { $('dlg').hidden = true; dlgI = -1; }
function okDlg() {
  const i = dlgI, m = M(); if (i < 0 || !m) return;
  const k = m.K[i], n = m.K.length, L = (id, pad) => ($(id).disabled ? pad : num($(id).value)), e = $('d-e');
  const v = { q: L('d-q'), v: L('d-v'), is: L('d-is', k.is), ii: L('d-ii', k.ii * 100), os: L('d-os', k.os), oi: L('d-oi', k.oi * 100) };
  if (Object.values(v).some((x) => !isFinite(x))) { e.textContent = 'Preencha todos os campos com números.'; e.hidden = false; return; }
  if ((!$('d-ii').disabled && (v.ii < 0.1 || v.ii > Math.max(100, k.ii * 100 + 0.01))) || (!$('d-oi').disabled && (v.oi < 0.1 || v.oi > Math.max(100, k.oi * 100 + 0.01)))) { e.textContent = 'A influência vai de 0,1 a 100.'; e.hidden = false; return; }
  guarda(); const f1 = 1 / G.fps, t = v.q / G.fps - m.t0; k.t = cl(t, i > 0 ? m.K[i - 1].t + f1 : -m.t0, i < n - 1 ? m.K[i + 1].t - f1 : 120);
  k.v = v.v; if (k.kind !== 'bezier' && (v.is !== Math.round(k.is * 100) / 100 || v.os !== Math.round(k.os * 100) / 100)) k.kind = 'bezier';
  k.is = v.is; k.ii = v.ii / 100; k.os = v.os; k.oi = v.oi / 100; k.cont = $('d-c').checked; if (k.cont && i > 0 && i < n - 1) k.os = k.is;
  pontas(m); fechaDlg(); mudou(); if (total() > view.t1) fitX(); cv.focus({ preventScroll: true });
}
$('d-ok').onclick = okDlg; $('d-x').onclick = fechaDlg;
$('dlg').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); okDlg(); } if (e.key === 'Escape') { e.preventDefault(); fechaDlg(); cv.focus({ preventScroll: true }); } e.stopPropagation(); });

// ---------- presets ----------
const novoG = (g) => { G = g; im = multi() ? -1 : 0; sel = new Set(); ph = 0; medida = null; $('fps').value = String(G.fps); };
function carrega(id, trechoSo) { // um item da biblioteca; trechoSo (Alt+clique): só o trecho que chega na chave marcada
  const f = C.FORMAS[id], m = M();
  guarda();
  if (f && multi() && m) { // curva ou mola com um movimento aberto na faixa: troca só a curva dele
    m.K = C.normalizar(C.chavesDe(id, m.D)); m.forma = id; mexeu(m); if (f.fx) mode = 'val';
    sel = new Set(); editado = true; medida = null; ['val', 'spd', 'soma', 'prog'].forEach((e) => fitY(e)); avisa(f.nome + ' em "' + m.nome + '"');
  } else if (f && m && m.K.length > 2 && sel.size === 1 && [...sel][0] > 0 && (f.fx || (trechoSo && f.bezier))) { // mola numa chave marcada, ou Alt+clique
    const i = [...sel][0], a = m.K[i - 1], b = m.K[i], Z = C.chavesDe(id, b.t - a.t), dv = (b.v - a.v) / 100;
    b.fx = Z[1].fx ? { ...Z[1].fx } : null; a.hold = false; if (a.kind !== 'bezier') a.kind = 'bezier'; if (b.kind !== 'bezier') b.kind = 'bezier';
    if (b.fx) { b.is = 0; if (b.cont) b.cont = Math.abs(b.os) < 1e-6; } else { a.os = Z[0].os * dv; a.oi = Z[0].oi; b.is = Z[1].is * dv; b.ii = Z[1].ii; a.cont = Math.abs(a.is - a.os) < 1e-6; b.cont = Math.abs(b.is - b.os) < 1e-6; }
    mudou(m); fitY('val'); fitY('spd'); avisa(f.nome + ' só na chegada da chave ' + (i + 1));
  } else {
    const g = C.daBiblioteca(id), velho = G; g.fps = velho.fps; if (multi() && editado) avisa('Cmd+Z volta para o gráfico anterior');
    if (f && velho.fixo && !multi()) { g.alvo = velho.alvo; g.base = velho.base; g.movs[0].soma = velho.movs[0].soma; g.fixo = true; g.mapa = velho.mapa; }
    novoG(g); idAtual = id; editado = false;
    if (f) mode = f.fx ? 'val' : mode === 'val' && !f.bezier ? 'spd' : mode; else mode = 'spd';
    fitTudo();
  }
  salvaLogo(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) toca(true); else req();
}
function carregaSalva(c) { const g = C.ler(c); if (!g) return avisa('Não entendi esta curva'); guarda(); novoG(g); idAtual = 's:' + c.id; editado = false; mode = multi() || !fxDe(G.movs[0]) ? 'spd' : 'val'; fitTudo(); salvaLogo(); toca(true); }
const MINI = {};
function mini(g, chave) { // miniatura: valor para curvas e molas, velocidade somada para os contínuos
  if (chave && MINI[chave]) return MINI[chave];
  const w = 40, h = 20, mt = g.movs.length > 1; let P;
  if (mt) { const x = C.montar(g, g.movs.map((m) => C.tabelar(m, 120))); P = []; for (let i = 0; i <= 70; i++) P.push([i / 70, Math.pow(x.velocidade((x.duracao * i) / 70), 0.6)]); }
  else { const m = g.movs[0]; P = C.tabelar(m, 60).q.map((z) => [z[0], z[1]]); }
  let a = 0, b = mt ? 0 : 1; P.forEach((p) => { a = Math.min(a, p[1]); b = Math.max(b, p[1]); });
  const k = Math.max(1, Math.floor(P.length / 90)); let d = ''; P.forEach((p, i) => { if (i % k && i < P.length - 1) return; d += (d ? 'L' : 'M') + (1 + p[0] * (w - 2)).toFixed(1) + ' ' + (h - 2 - ((p[1] - a) / (b - a || 1)) * (h - 4)).toFixed(1); });
  const s = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="#8bd450" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  if (chave) MINI[chave] = s; return s;
}
function chip(id, nome, g, dica, guardaMini) { const b = document.createElement('button'); b.className = 'chip'; b.dataset.id = id; if (dica) b.title = dica; b.innerHTML = mini(g, guardaMini ? id : null); const s = document.createElement('span'); s.textContent = nome; b.appendChild(s); return b; }
let salvas = [], notaSalvas = '';
const FAMILIAS = { curvas: ['Da casa', 'Clássicas', 'Várias chaves'], mola: ['Chega com mola', 'Balança no lugar'] }, TITULO = { 'Várias chaves': 'Em mais de um passo' };
const item = (id) => C.FORMAS[id] || C.CONTINUOS[id];
const idsDa = (a) => (a === 'continuo' ? Object.keys(C.CONTINUOS) : Object.keys(C.FORMAS).filter((k) => (FAMILIAS[a] || []).includes(C.FORMAS[k].grupo)));
function monta() { // abas e fileira de escolhas
  document.querySelectorAll('.abas button').forEach((b) => { b.setAttribute('aria-selected', String(b.dataset.aba === aba)); });
  const X = $('chips'); X.textContent = '';
  if (aba !== 'minhas') {
    idsDa(aba).forEach((id) => { const f = item(id), b = chip(id, f.nome, C.daBiblioteca(id), f.uso, true); b.onclick = (e) => carrega(id, e.altKey); X.appendChild(b); });
    const mais = document.createElement('button'); mais.className = 'b'; mais.id = 'maisChips'; mais.textContent = (aba === 'continuo' ? 'Ver todos' : 'Ver todas') + ' (' + idsDa(aba).length + ')'; mais.onclick = abreTodas; X.appendChild(mais);
  } else {
    if (notaSalvas || !salvas.length) { const d = document.createElement('span'); d.className = 'mut'; d.textContent = notaSalvas || 'Nada salvo ainda.'; X.appendChild(d); }
    salvas.forEach((c) => {
      const g = C.ler(c); if (!g) return;
      const b = chip('s:' + c.id, c.nome, g, typeof c.resumo === 'string' ? c.resumo : ''); b.onclick = () => carregaSalva(c); if (c.alheia) return X.appendChild(b);
      const x = document.createElement('span'); x.className = 'del'; x.textContent = '×'; x.setAttribute('role', 'button'); x.tabIndex = 0; x.setAttribute('aria-label', 'Apagar ' + c.nome);
      const apaga = (ev) => { ev.stopPropagation(); if (x.classList.contains('sure')) return apagaSalva(c); x.classList.add('sure'); x.textContent = 'apagar?'; setTimeout(() => { x.classList.remove('sure'); x.textContent = '×'; }, 2500); };
      x.onclick = apaga; x.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); apaga(ev); } }; b.appendChild(x); X.appendChild(b);
    });
    const f = document.createElement('form'); f.className = 'sv'; f.innerHTML = '<input id="sv-n" maxlength="40" placeholder="Nome" aria-label="Nome do movimento" autocomplete="off"><button class="b" id="sv-b">Salvar o que está aberto</button>';
    f.onsubmit = (e) => { e.preventDefault(); salvaCurva(); }; X.appendChild(f);
  }
  cabem(); assinatura = ''; req();
}
function cabem() { // uma fileira só, sempre com a escolhida à vista; a lista inteira fica em "Ver todas"
  const X = $('chips'), L = [...X.querySelectorAll('.chip')]; if (aba === 'minhas' || !L.length) return;
  L.forEach((b) => { b.hidden = false; });
  const topo = L[0].offsetTop, sobra = () => [...X.children].some((e) => !e.hidden && e.offsetTop > topo + 12);
  for (let i = L.length - 1; i >= 0 && sobra(); i--) if (!L[i].classList.contains('on')) L[i].hidden = true;
}
function abreTodas() { // a lista inteira, dizendo para que serve cada uma
  if (!alterna('todas')) return;
  const X = $('todas'); X.textContent = ''; X.scrollTop = 0;
  (aba === 'continuo' ? [['', idsDa(aba)]] : FAMILIAS[aba].map((g) => [TITULO[g] || g, idsDa(aba).filter((k) => C.FORMAS[k].grupo === g)])).forEach(([t, ids]) => {
    if (t) { const h = document.createElement('h2'); h.textContent = t; X.appendChild(h); }
    const d = document.createElement('div'); d.className = 'g'; X.appendChild(d);
    ids.forEach((id) => { const b = document.createElement('button'), n = document.createElement('b'), u = document.createElement('span'); b.className = 'item' + (marcado(id) ? ' on' : ''); b.dataset.id = id; b.innerHTML = mini(C.daBiblioteca(id), id); n.textContent = item(id).nome; u.textContent = item(id).uso; b.append(n, u); b.onclick = (e) => { fechaTudo(); carrega(id, e.altKey); }; d.appendChild(b); });
  });
}
document.querySelectorAll('.abas button').forEach((b) => { b.onclick = () => { fechaTudo(); aba = b.dataset.aba; abaTocada = true; monta(); }; });

// ---------- controles ----------
const todas = (f) => naChave((m, S) => S.forEach((i) => f(m.K[i], i, m.K)));
function suaviza(a, b) { naChave((m, S) => S.forEach((i) => { const k = m.K[i], n = m.K.length; k.kind = 'bezier'; if (a && i > 0) { k.is = 0; k.ii = 1 / 3; k.fx = null; } if (b && i < n - 1) { k.os = 0; k.oi = 1 / 3; k.hold = false; if (m.K[i + 1].fx && sel.size === 0) m.K[i + 1].fx = null; } k.cont = Math.abs(k.is - k.os) < 1e-6; })); }
$('e-both').onclick = () => suaviza(1, 1); $('e-in').onclick = () => suaviza(1, 0); $('e-out').onclick = () => suaviza(0, 1);
$('k-lin').onclick = () => todas((k) => { k.kind = k.kind === 'linear' ? 'bezier' : 'linear'; k.fx = null; });
$('k-auto').onclick = () => todas((k) => { k.kind = k.kind === 'auto' ? 'bezier' : 'auto'; });
$('k-hold').onclick = () => naChave((m, S) => { const v = S.some((i) => !m.K[i].hold); S.forEach((i) => { m.K[i].hold = v; if (v && m.K[i + 1] && m.K[i + 1].fx && !C.noLugar(m.K[i + 1].fx)) m.K[i + 1].fx = null; }); });
$('k-split').onclick = () => naChave((m, S) => { const v = S.some((i) => m.K[i].cont); S.forEach((i) => { const k = m.K[i]; k.kind = 'bezier'; k.cont = !v; if (k.cont && i > 0 && i < m.K.length - 1) k.os = k.is; }); });
$('edit').onclick = () => { fechaTudo(); if (!M() || !sel.size) return avisa('Marque uma chave primeiro'); abreDlg([...sel][0]); };
const troca = (m) => { mode = m; req(); };
$('m-spd').onclick = () => troca('spd'); $('m-val').onclick = () => troca('val');
$('ref').onclick = () => { refG = !refG; req(); }; $('snap').onclick = () => { snap = !snap; req(); }; $('az').onclick = () => { autoZ = !autoZ; if (autoZ) fitY(); req(); };
$('fita').onclick = fitTudo; $('fits').onclick = fitSel; $('und').onclick = desfaz; $('red').onclick = refaz;
$('mir').onclick = () => {
  const m = M(); if (!m) return avisa('Abra um movimento na faixa de baixo'); if (m.K.some((k) => k.fx)) return avisa('Mola não espelha: ela só chega');
  guarda(); const a = m.K[0].v, b = m.K[m.K.length - 1].v, n = m.K.length, o = m.K; m.K = o.slice().reverse().map((k, j) => ({ t: m.D - k.t, v: a + b - k.v, is: k.os, ii: k.oi, os: k.is, oi: k.ii, cont: k.cont, kind: k.kind, hold: j < n - 1 ? o[n - 2 - j].hold : false })); sel = new Set([...sel].map((i) => n - 1 - i)); mudou();
};
function apagaChaves() {
  const m = M(); if (!m) return;
  if (!sel.size) { if (multi()) apagaMov(); return; }
  if (m.K.length - sel.size < 2) return avisa('A curva precisa de pelo menos 2 chaves');
  guarda(); m.K = m.K.filter((k, i) => !sel.has(i)); pontas(m); sel = new Set(); mudou();
}
$('dur').addEventListener('change', (e) => {
  const v = num(e.target.value), m = M(); if (!isFinite(v) || v < 0.1 || v > 120) { assinatura = ''; return req(); }
  guarda(); if (m) C.esticar(m, v); else { const r = v / total(); G.movs.forEach((x) => { C.esticar(x, x.D * r); x.t0 = fr(x.t0 * r); }); }
  if (m) m.K.slice(1, -1).forEach((k) => { k.t = fr(k.t); }); G.movs.forEach((x) => mexeu(x)); ph = Math.min(ph, total()); editado = true; fitTudo(); salvaLogo();
});
$('fps').addEventListener('change', (e) => { guarda(); G.fps = +e.target.value; ph = fr(ph); mudou(null); });
$('alvo').addEventListener('change', (e) => {
  guarda(); const v = e.target.value, ant = G.alvo; if (v === ant) return;
  G.movs.forEach((m, i) => { m.mem = m.mem || {}; m.mem[ant] = m.soma; m.soma = m.mem[v] || (v === 'livre' ? { percurso: 100 } : v === 'objeto' ? { x: 50 / G.movs.length } : i % 2 ? { x: -20, zoom: -0.6 } : { x: 25, zoom: 0.8 }); });
  G.mem = G.mem || {}; G.mem[ant] = G.base; G.alvo = v; G.base = G.mem[v] || { ...C.BASES[v], ...(v === 'objeto' ? { x: 25 } : {}) }; G.fixo = true; $('fino').open = true; mudou(null); fitY('soma');
});
$('molaEq').onclick = () => { const m = M(), f = fxDe(m); if (!f) return; guarda(); m.K[f.i].fx = C.equilibrar(f.fx, f.b.t - f.a.t, G.alvo, m.soma); mudou(); fitY('val'); avisa('Mola equilibrada para ' + seg(f.b.t - f.a.t)); };
$('molaTira').onclick = () => { const m = M(), f = fxDe(m); if (!f) return; guarda(); const k = m.K[f.i]; if (C.noLugar(k.fx) && k.v === f.a.v) k.v = 100; k.fx = null; k.is = 0; k.ii = 0.71; f.a.os = 0; f.a.oi = 0.695; mudou(); fitY('val'); fitY('spd'); };
$('contR').addEventListener('pointerdown', () => { guarda(); puxandoCont = true; });
$('contR').addEventListener('pointerup', () => { puxandoCont = false; fitTudo(); });
$('contR').addEventListener('keydown', (e) => { if (/Arrow|Page|Home|End/.test(e.key)) guarda(); });
$('contR').addEventListener('input', () => { C.sobrepor(G, +$('contR').value, manter, G.fps); G.movs.forEach(mexeu); editado = true; fitY('soma'); if (!manter) ph = Math.min(ph, total()); req(); salvaLogo(); });
$('contR').addEventListener('change', mostra);
$('contFix').onchange = (e) => { manter = e.target.checked; req(); };
const PASSOS = { objeto: [{ x: 30 }, { y: -20 }, { x: -30 }, { y: 20 }], camera: [{ x: 40, zoom: 0.6 }, { giro: 20 }, { zoom: -0.8 }, { y: 30 }], livre: [{ percurso: 100 }] };
function novoMov(deriva) {
  if (G.movs.length >= 12) return avisa('O limite é de 12 movimentos'); guarda();
  const u = G.movs.reduce((a, b) => (b.t0 + b.D > a.t0 + a.D ? b : a)), fim = u.t0 + u.D, n = G.movs.length;
  if (n === 1 && (G.movs[0].nome === C.nomeDaCurva(G.movs[0]) || !G.movs[0].nome || /^Movimento 1$/.test(G.movs[0].nome))) G.movs[0].nome = G.alvo === 'livre' ? 'A → B' : 'Movimento 1';
  if (n === 1) { idAtual = null; G.id = null; G.nome = 'Minha sequência'; } // deixou de ser uma curva da lista
  const L = PASSOS[G.alvo], soma = deriva ? { livre: { percurso: 10 }, objeto: { escala: 4 }, camera: { zoom: 0.25 } }[G.alvo] : L[n % L.length];
  const letra = (i) => String.fromCharCode(65 + i), nome = deriva ? 'Deriva' : G.alvo === 'livre' && n < 25 ? letra(n) + ' → ' + letra(n + 1) : 'Movimento ' + (n + 1);
  G.movs.push(C.novoMovimento(nome, fim, deriva ? Math.max(3, u.D * 2) : cl(u.D, 0.6, 3), deriva ? 'geo' : 'pico_suave', soma)); medida = null;
  C.sobrepor(G, 40, false, G.fps, true); G.movs.forEach(mexeu); const novo = G.movs[n]; ordena(); im = G.movs.indexOf(novo); sel = new Set(); editado = true; mode = 'spd'; im = -1; fitTudo(); salvaLogo();
}
$('maisMov').onclick = () => novoMov(false); $('maisDer').onclick = () => novoMov(true);
function apagaMov() { if (!multi() || im < 0) return; guarda(); const n = M().nome; G.movs.splice(im, 1); im = multi() ? Math.min(im, G.movs.length - 1) : 0; if (!multi()) G.movs[0].t0 = 0; sel = new Set(); editado = true; ph = Math.min(ph, total()); fitTudo(); salvaLogo(); avisa('"' + n + '" apagado. Cmd+Z desfaz'); }
$('apagaMov').onclick = apagaMov;
$('movNome').addEventListener('change', (e) => { const m = M(); if (!m) return; guarda(); m.nome = e.target.value.trim().slice(0, 40) || m.nome; mudou(null); });
$('verTudo').onclick = () => abreMov(-1);
$('original').onclick = () => { const o = original(); if (!o) return; if (idAtual.startsWith('s:')) carregaSalva(o); else { if (multi() && im >= 0) abreMov(-1); carrega(idAtual); } };

// ---------- tocar ----------
function toca(uma) { playing = true; ate = null; umaVez = !!uma; if (uma || ph >= total() - 1e-6) ph = 0; tIni = performance.now() - ph * 1000; req(); }
function para() { if (playing) { playing = false; req(); } }
function mostra() { // soltou uma alça, uma barra ou um controle: a prévia mostra na hora o que mudou
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const m = M(), de = multi() && m ? Math.max(0, m.t0 - 0.4) : 0; toca(true); if (!de && !(multi() && m)) return;
  ph = de; tIni = performance.now() - ph * 1000; ate = Math.min(total(), m.t0 + m.D + 0.4);
}
function anda(agora) { const T = ate === null ? total() : Math.min(ate, total()), t = (agora - tIni) / 1000; if (t >= T + (loop && !umaVez ? 0.35 : 0)) { if (loop && !umaVez) { tIni = agora; ph = 0; } else { ph = T; playing = false; } } else ph = Math.min(T, Math.floor(t * G.fps) / G.fps); if (playing) setTimeout(req, 0); }
$('play').onclick = pv.onclick = () => { playing ? para() : toca(false); }; $('loop').onclick = () => { loop = !loop; req(); };
function vaiChave(dir) { const L = (M() ? [M()] : G.movs).flatMap((m) => m.K.map((k) => m.t0 + k.t)).sort((a, b) => a - b), t = dir > 0 ? L.find((x) => x > ph + 1e-6) : L.reverse().find((x) => x < ph - 1e-6); if (t !== undefined) { ph = t; req(); } }
function empurra(n) {
  const m = M(); if (!m) return; guarda(); const f1 = 1 / G.fps;
  if (!sel.size) { if (multi()) { m.t0 = Math.max(0, fr(m.t0 + n * f1)); mudou(); } return; }
  const K = m.K; let lo = -Infinity, hi = Infinity; sel.forEach((i) => { let a = i - 1; while (a >= 0 && sel.has(a)) a--; let b = i + 1; while (b < K.length && sel.has(b)) b++; lo = Math.max(lo, (a >= 0 ? K[a].t + f1 : -m.t0) - K[i].t); hi = Math.min(hi, (b < K.length ? K[b].t - f1 : 120) - K[i].t); });
  const dt = cl(n * f1, lo, hi); sel.forEach((i) => { K[i].t = fr(m.t0 + K[i].t + dt) - m.t0; }); pontas(m); mudou();
}
document.addEventListener('keydown', (e) => {
  const tg = e.target.tagName, campo = tg === 'SELECT' || tg === 'TEXTAREA' || (tg === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox'); if (campo) { if (e.key === 'Enter' && tg === 'INPUT' && !e.target.form) e.target.blur(); return; }
  const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  if (cmd && k === 'z') { e.preventDefault(); e.shiftKey ? refaz() : desfaz(); return; }
  if (cmd && k === 'a') { e.preventDefault(); if (M()) { sel = new Set(M().K.map((_, i) => i)); req(); } return; }
  if (cmd && e.shiftKey && k === 'k') { e.preventDefault(); $('edit').click(); return; }
  if (e.key === 'F9') { e.preventDefault(); cmd && e.shiftKey ? suaviza(0, 1) : e.shiftKey ? suaviza(1, 0) : suaviza(1, 1); return; }
  if (e.key === ' ' && e.target.type === 'checkbox') return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && tg !== 'INPUT') { e.preventDefault(); apagaChaves(); return; }
  if (e.key === 'Escape') { if (fechaTudo()) return; if (sel.size) { sel = new Set(); req(); } else if (multi() && im >= 0) abreMov(-1); return; }
  if (e.key === ' ') { if (tg === 'BUTTON') return; e.preventDefault(); if (!e.repeat) { spaceHeld = true; spaceUsed = false; } return; }
  if (tg === 'INPUT') return;
  if (k === 'j') return vaiChave(-1); if (k === 'k') return vaiChave(1);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const d = e.key === 'ArrowLeft' ? -1 : 1; if (e.altKey) empurra(d * (e.shiftKey ? 10 : 1)); else { para(); ph = cl(fr(ph + d / G.fps), 0, total()); req(); } return; }
  if (e.key === 'Home') { ph = 0; req(); } if (e.key === 'End') { ph = total(); req(); }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ' && spaceHeld) { spaceHeld = false; if (!spaceUsed) playing ? para() : toca(false); cv.style.cursor = 'default'; } });

// ---------- menus ----------
const POPS = ['more', 'help', 'popia', 'todas'];
function fechaTudo() { let f = false; POPS.forEach((i) => { if (!$(i).hidden) { $(i).hidden = true; f = true; } }); return f; }
const alterna = (id) => { const v = $(id).hidden; fechaTudo(); $(id).hidden = !v; return v; };
$('mb').onclick = () => alterna('more'); $('hb').onclick = () => alterna('help');
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pop,#mb,#ia,#maisChips')) fechaTudo(); });

// ---------- ficha em imagem (o que uma IA vê) ----------
function quebra(c, t, w, max) { const L = []; let l = ''; t.split(' ').forEach((p) => { const x = l ? l + ' ' + p : p; if (c.measureText(x).width > w && l) { L.push(l); l = p; } else l = x; }); if (l) L.push(l); if (L.length > max) { L.length = max; while (c.measureText(L[max - 1] + '…').width > w) L[max - 1] = L[max - 1].slice(0, -1); L[max - 1] += '…'; } return L; }
function plota(c, q, series, op) { // q: {x,y,w,h}; series: [{P:[[t,v]], cor, l, fundo}]
  let lo = op.min ?? Infinity, hi = op.max ?? -Infinity; series.forEach((s) => s.P.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); })); if (hi - lo < 1e-6) hi = lo + 1; const fo = (hi - lo) * 0.07; lo -= op.chao ? 0 : fo; hi += fo;
  const X = (t) => q.x + ((t - op.t0) / (op.t1 - op.t0)) * q.w, Y = (v) => q.y + ((hi - v) / (hi - lo)) * q.h, f = op.f || 18;
  c.fillStyle = '#262627'; c.fillRect(q.x, q.y, q.w, q.h); if (op.faixas) op.faixas.forEach((z) => { c.fillStyle = 'rgba(255,196,84,.16)'; c.fillRect(X(z[0]), q.y, X(z[1]) - X(z[0]), q.h); });
  if (op.eixos !== false) {
    c.font = f + 'px ' + MONO; c.textBaseline = 'middle'; const st = passo(hi - lo, Math.max(2, q.h / (f * 3.4)));
    for (let g = Math.ceil(lo / st) * st; g <= hi; g += st) { const y = Math.round(Y(g)) + 0.5; c.strokeStyle = Math.abs(g) < st / 1e3 ? '#6a6a70' : '#38383b'; c.lineWidth = 1; c.beginPath(); c.moveTo(q.x, y); c.lineTo(q.x + q.w, y); c.stroke(); c.fillStyle = '#a0a0a6'; c.textAlign = 'right'; c.fillText(String(Math.round(g * 100) / 100).replace('.', ',').replace('-', '−'), q.x - 8, y); }
    const sx = passo(op.t1 - op.t0, q.w / (f * 6)); c.textBaseline = 'top'; c.textAlign = 'center'; for (let t = Math.ceil(op.t0 / sx - 1e-6) * sx; t <= op.t1 + 1e-6; t += sx) { const x = Math.round(X(t)) + 0.5; c.strokeStyle = '#303033'; c.beginPath(); c.moveTo(x, q.y); c.lineTo(x, q.y + q.h); c.stroke(); c.fillStyle = '#a0a0a6'; c.fillText(String(Math.round(t * 100) / 100).replace('.', ',') + ' s', cl(x, q.x + f, q.x + q.w - f), q.y + q.h + 6); }
  }
  c.save(); c.beginPath(); c.rect(q.x, q.y, q.w, q.h); c.clip(); c.lineJoin = 'round';
  series.forEach((s) => { c.beginPath(); s.P.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); if (s.fundo) { c.save(); c.lineTo(X(s.P[s.P.length - 1][0]), Y(0)); c.lineTo(X(s.P[0][0]), Y(0)); c.closePath(); c.fillStyle = s.fundo; c.fill(); c.restore(); c.beginPath(); s.P.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); } c.strokeStyle = s.cor; c.lineWidth = s.l || 2; c.stroke(); });
  c.restore(); return { X, Y };
}
function ficha(nome) {
  const LW = 1600, LH = 1000, k = document.createElement('canvas'); k.width = LW; k.height = LH; const c = k.getContext('2d'), doc = C.escrever(G, { amostras: false }), g = C.montar(G), q = C.medir(G, g), T = g.duracao, mt = multi();
  c.fillStyle = '#1b1b1c'; c.fillRect(0, 0, LW, LH); c.textBaseline = 'top'; c.textAlign = 'left';
  c.fillStyle = '#fff'; c.font = '600 42px ' + SANS; c.fillText(nome || tituloAtual(), 40, 30);
  c.fillStyle = '#a0a0a6'; c.font = '22px ' + SANS; quebra(c, doc.resumo, LW - 80, 3).forEach((l, i) => c.fillText(l, 40, 90 + i * 29));
  const A = { x: 110, y: 240, w: 930, h: 320 }, B = { x: 110, y: 650, w: 930, h: 270 }, tit = (t, y) => { c.fillStyle = '#d9d9db'; c.font = '600 20px ' + SANS; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(t, 110, y); };
  if (!mt) {
    const m = G.movs[0], P = C.compilarMovimento(m).pontos(), fx = m.K.length === 2 ? m.K[1].fx : null;
    tit('Valor (% do percurso)', 208); const e = plota(c, A, [{ P: P.map((p) => [p[0], p[1]]), cor: COR.curva, l: 3 }], { t0: 0, t1: T });
    m.K.forEach((z) => { c.fillStyle = COR.on; c.fillRect(e.X(m.t0 + z.t) - 5, e.Y(z.v) - 5, 10, 10); });
    if (fx) C.balancosDe(fx).slice(0, 5).forEach((z) => { const lug = C.noLugar(fx), v = lug ? z[1] * (fx.forca_pct / 100) : 100 + z[1], x = e.X(m.t0 + z[0] * m.D), y = e.Y(v); c.fillStyle = COR.on; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.font = '18px ' + MONO; c.textAlign = 'center'; c.textBaseline = z[1] > 0 ? 'bottom' : 'top'; c.fillText(sinal(lug ? v : z[1], Math.abs(z[1]) < 10 ? 1 : 0) + '%', cl(x, A.x + 40, A.x + A.w - 40), y + (z[1] > 0 ? -7 : 7)); });
    tit('Velocidade (% do percurso por segundo)', 618); plota(c, B, [{ P: P.map((p) => [p[0], p[2]]), cor: '#7fa6e6', l: 2.5 }], { t0: 0, t1: T });
  } else {
    tit(G.alvo === 'livre' ? 'Velocidade somada (% do percurso por segundo)' : 'Velocidade sentida na tela (% da largura por segundo)', 208);
    const S = []; q.total.forEach((v, i) => S.push([i * q.dt, v])); const L = G.movs.map((m, i) => { const P = []; for (let z = 0; z <= 160; z++) { const t = m.t0 + (m.D * z) / 160; P.push([t, g.velocidadeDe(i, t)]); } return { P, cor: corDe(i), l: 1.8 }; });
    const e = plota(c, A, [...L, { P: S, cor: COR.curva, l: 3.5, fundo: 'rgba(139,212,80,.10)' }], { t0: 0, t1: T, chao: true, faixas: sobras() });
    q.emendas.forEach((z) => { const x = e.X(z.vale_t), y = e.Y(z.vale); c.fillStyle = COR_ESTADO[z.estado]; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.font = '600 19px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle'; const t = 'vale ' + fmt(z.vale, z.vale < 10 ? 1 : 0), w = c.measureText(t).width + 16; c.fillStyle = 'rgba(20,20,21,.88)'; caixa(c, x - w / 2, y - 40, w, 27, 5); c.fill(); c.fillStyle = COR_ESTADO[z.estado]; c.fillText(t, x, y - 26); });
    tit('Movimentos (faixa amarela: um começa antes de o outro acabar)', 618); const X = (t) => B.x + (t / T) * B.w, h = Math.min(46, B.h / G.movs.length); c.fillStyle = '#262627'; c.fillRect(B.x, B.y, B.w, h * G.movs.length + 8);
    sobras().forEach((z) => { c.fillStyle = 'rgba(255,196,84,.18)'; c.fillRect(X(z[0]), B.y, X(z[1]) - X(z[0]), h * G.movs.length + 8); });
    G.movs.forEach((m, i) => { const x = X(m.t0), w = X(m.t0 + m.D) - x, y = B.y + 6 + i * h; c.fillStyle = corDe(i); caixa(c, x, y, w, h - 6, 5); c.fill(); c.font = '600 ' + Math.min(20, h * 0.5) + 'px ' + SANS; c.textBaseline = 'middle'; const t = i + 1 + '. ' + m.nome, cabe = c.measureText(t).width + 20 < w; c.fillStyle = cabe ? '#141415' : '#d9d9db'; c.textAlign = 'left'; const xx = cabe ? x + 10 : x + w + 10 + c.measureText(t).width < B.x + B.w ? x + w + 10 : x - c.measureText(t).width - 10; c.fillText(t, xx, y + (h - 6) / 2); });
  }
  // coluna de números
  let y = 212; const X0 = 1090, linha = (a, b, cor) => { if (y > 940) return; c.textBaseline = 'top'; c.textAlign = 'left'; c.font = '20px ' + SANS; c.fillStyle = cor || '#a0a0a6'; c.fillText(a, X0, y); if (b !== undefined) { c.font = '20px ' + MONO; c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText(b, LW - 40, y); } y += 30; }, cab = (t) => { if (y > 930) return; y += 10; c.textBaseline = 'top'; c.textAlign = 'left'; c.font = '600 20px ' + SANS; c.fillStyle = '#fff'; c.fillText(t, X0, y); y += 32; };
  cab('Números'); linha('Aplica em', doc.aplica_em); linha('Duração', seg(T));
  if (!mt) {
    const m = G.movs[0], o = doc.movimentos[0], fx = m.K.length === 2 ? m.K[1].fx : null;
    linha(q.movs[0].constante ? 'Velocidade constante' : 'Pico de velocidade', fmt(q.movs[0].pico, 0) + ' %/s'); if (!q.movs[0].constante) linha('Pico em', fmt(q.movs[0].pico_pct, 0) + ' % do tempo'); if (G.alvo !== 'livre') linha('Soma', C.fraseSoma(G.alvo, m.soma));
    if (o.cubic_bezier) { linha('cubic-bezier'); linha('', o.cubic_bezier.slice(13, -1)); }
    if (fx) { cab(C.EFEITOS[fx.efeito].nome + ': faixa ' + C.temperamento(fx, m.soma)); C.EFEITOS[fx.efeito].campos.forEach((z) => linha(z[1], fmt(fx[z[0]], 0) + (z[6] ? ' %' : ''))); const fi = o.medido.equivalente_fisico; if (fi) { cab('Equivalente físico'); linha('Frequência', fmt(fi.frequencia_hz, 2) + ' Hz'); linha('Decaimento', fmt(fi.decaimento, 2) + ' /s'); linha('Rigidez / atrito', fmt(fi.rigidez, 0) + ' / ' + fmt(fi.atrito, 1)); } }
    if (!fx) { cab('Chaves: tempo, valor, velocidade, influência'); m.K.forEach((z, i) => linha(i + 1 + '.  ' + seg(z.t) + '   ' + fmt(z.v, 0) + ' %', (i ? 'ent ' + fmt(z.is, 0) + ' ' + fmt(z.ii * 100, 0) + '%' : '') + (i < m.K.length - 1 ? (i ? '  ' : '') + 'saí ' + fmt(z.os, 0) + ' ' + fmt(z.oi * 100, 0) + '%' : ''))); }
  } else {
    linha('Pico da soma', fmt(q.pico, 0) + (G.alvo === 'livre' ? ' %/s' : ' % da tela/s'));
    G.movs.forEach((m, i) => { if (y > 860) return; cab(i + 1 + '. ' + m.nome); y -= 4; linha(seg(m.t0) + ' → ' + seg(m.t0 + m.D) + ', ' + C.nomeDaCurva(m)); c.font = '18px ' + SANS; quebra(c, C.fraseSoma(G.alvo, m.soma), LW - 40 - X0, 2).forEach((l) => { c.fillStyle = '#d9d9db'; c.textAlign = 'left'; c.textBaseline = 'top'; c.font = '18px ' + SANS; c.fillText(l, X0, y); y += 24; }); });
    if (q.emendas.length && y < 880) { cab('Emendas'); q.emendas.forEach((z) => linha(z.de + 1 + ' → ' + (z.para + 1) + '  ' + z.estado, seg(Math.abs(z.sobrepoe)) + ', ' + fmt(z.continuidade, 0) + ' %', COR_ESTADO[z.estado])); }
  }
  c.textBaseline = 'bottom'; c.textAlign = 'left'; c.font = '18px ' + SANS; c.fillStyle = '#77777c'; c.fillText('Editor de Curvas  ·  valor(t) = começo + soma de cada movimento × progresso dele em t', 40, LH - 22);
  return k;
}
function folha(tit, ids) { // folha de contato da biblioteca
  const cols = 4, cw = 480, ch = 330, LW = cols * cw + 40, LH = Math.ceil(ids.length / cols) * ch + 110, k = document.createElement('canvas'); k.width = LW; k.height = LH; const c = k.getContext('2d');
  c.fillStyle = '#1b1b1c'; c.fillRect(0, 0, LW, LH); c.fillStyle = '#fff'; c.font = '600 38px ' + SANS; c.textBaseline = 'top'; c.fillText(tit, 30, 26);
  ids.forEach((id, n) => {
    const g0 = C.daBiblioteca(id), g = C.montar(g0), q = C.medir(g0, g), mt = g0.movs.length > 1, x = 30 + (n % cols) * cw, y = 100 + Math.floor(n / cols) * ch, Q = { x: x + 52, y: y + 58, w: cw - 92, h: 170 }, m = g0.movs[0], fx = !mt && m.K.length === 2 ? m.K[1].fx : null;
    c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#fff'; c.font = '600 24px ' + SANS; c.fillText(g0.nome, x, y); c.font = '17px ' + MONO; c.fillStyle = '#a0a0a6'; c.fillText(id, x, y + 30);
    if (mt) { const S = []; q.total.forEach((v, i) => S.push([i * q.dt, v])); const L = g0.movs.map((mv, i) => { const P = []; for (let z = 0; z <= 100; z++) { const t = mv.t0 + (mv.D * z) / 100; P.push([t, g.velocidadeDe(i, t)]); } return { P, cor: corDe(i), l: 1.3 }; }); plota(c, Q, [...L, { P: S, cor: COR.curva, l: 2.6, fundo: 'rgba(139,212,80,.10)' }], { t0: 0, t1: g.duracao, f: 14, chao: true }); }
    else { const P = C.compilarMovimento(m).pontos(), pk = Math.max(...P.map((p) => Math.abs(p[2]))), V = P.map((p) => [p[0], (Math.abs(p[2]) / pk) * 100]); plota(c, Q, [{ P: V, cor: 'rgba(127,166,230,.55)', l: 1.3 }, { P: P.map((p) => [p[0], p[1]]), cor: COR.curva, l: 2.6 }], { t0: 0, t1: g.duracao, f: 14 }); }
    const b = C.bezierDe(m.K), t = mt ? g0.movs.length + ' movimentos, ' + seg(g.duracao) + (q.emendas.length ? '; ' + q.emendas.map((z) => z.de + 1 + '→' + (z.para + 1) + ' ' + z.estado + ' ' + fmt(z.continuidade, 0) + '%').join(', ') : '') : fx ? C.EFEITOS[fx.efeito].campos.filter((z) => z[0] !== 'semente' && z[0] !== 'forca_pct' && !(z[0] === 'recua_pct' && !fx.recua_pct)).map((z) => z[1].toLowerCase() + ' ' + fmt(fx[z[0]], 0) + (z[6] ? '%' : '')).join(', ') : (b ? 'bezier ' + b.join(', ') : m.K.length + ' chaves') + (q.movs[0].constante ? '; constante, ' + fmt(q.movs[0].pico, 0) + ' %/s' : '; pico ' + fmt(q.movs[0].pico, 0) + ' %/s a ' + fmt(q.movs[0].pico_pct, 0) + '%');
    c.font = '16px ' + SANS; c.fillStyle = '#d9d9db'; c.textAlign = 'left'; c.textBaseline = 'top'; quebra(c, t, cw - 40, 2).forEach((l, i) => c.fillText(l, x, y + 256 + i * 20));
  });
  return k;
}

// ---------- salvar ----------
// O dono grava no banco do artefato. Quem só visita usa tudo igual, mas o que muda fica no navegador da pessoa.
let db = null, baixa = null, arquivos = null, dono = null, visita = false, ligado = false; // dono: true, false ou null (o Claude não disse)
let salvando = false, denovo = false, salvaT = null, imgAtual = null, doBanco = [], doAutor = null, avisou = false;
const tituloAtual = () => (idAtual && idAtual.startsWith('s:') ? (salvas.find((c) => 's:' + c.id === idAtual) || {}).nome : idAtual && (C.FORMAS[idAtual] || C.CONTINUOS[idAtual] || {}).nome) || String(G.nome || '').replace(/( \(ajustada\))+$/, '') || 'Minha curva';
const nomeGrafico = () => tituloAtual() + (editado && idAtual ? ' (ajustada)' : '');
const assina = () => JSON.stringify([G.movs, G.base, G.alvo]);
function documento() { G.nome = nomeGrafico(); const d = C.escrever(G); if (G.id && C.CONTINUOS[G.id]) d.preset = G.id; return d; }
const local = { // o que fica neste navegador: "aberto" (o gráfico da tela) e "curvas" (as salvas)
  le(k, v) { try { const x = JSON.parse(localStorage.getItem(k)); return x === null ? v : x; } catch (e) { return v; } },
  poe(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  curvas() { const a = local.le('curvas', []); return Array.isArray(a) ? a : []; },
};
const serve = (c) => !!c && typeof c.nome === 'string' && !!C.ler(c);
function junta() { // aba Minhas: as deste navegador e as do banco. Para quem visita, as do autor aparecem sem o botão de apagar.
  const outro = visita || (dono === null && !arquivos); // sem resposta do Claude, quem não recebe "assets" não é editor
  const meus = local.curvas().filter(serve).map((c) => ({ ...c, local: true })), dele = outro ? doBanco.map((c) => ({ ...c, alheia: true })) : doBanco;
  salvas = [...meus, ...(outro && doAutor ? [{ ...doAutor, id: 'autor', nome: 'Do autor: ' + (doAutor.nome || (C.formaDe(doAutor.cur) || C.CONTINUOS[doAutor.cur] || {}).nome || 'gráfico aberto'), alheia: true }] : []), ...dele];
  const n = outro ? meus.length : salvas.length; poeTexto($('nMinhas'), n ? ' ' + n : '');
}
const refazMinhas = () => { if (aba === 'minhas' && document.activeElement !== $('sv-n')) monta(); };
const recusou = (e) => { if (dono || !e || e.code !== 'invalid_argument') return false; visita = true; junta(); refazMinhas(); return true; }; // esta conta não grava neste link
function salvaLogo() { clearTimeout(salvaT); salvaT = setTimeout(grava, 900); }
async function grava() {
  if (!ligado) { denovo = true; return; } // ainda conectando: grava assim que ligar
  const d = { ...documento(), cur: idAtual || '', editado, atualizado: Date.now() }, aqui = () => { if (local.poe('aberto', d) && !avisou) { avisou = true; avisa('Fica salvo só neste navegador'); } };
  if (visita) return aqui();
  if (salvando) { denovo = true; return; } salvando = true;
  try { await db.doc('atual/grafico').set({ ...d, imagem: imgAtual && imgAtual.f === assina() ? imgAtual.id : null }); if (dono === null) { dono = true; junta(); refazMinhas(); } } catch (e) { if (recusou(e)) aqui(); else avisa('Não salvou o gráfico aberto'); }
  salvando = false; if (denovo) { denovo = false; grava(); }
}
const png = async (k) => { const b = atob(k.toDataURL('image/png').split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Blob([u], { type: 'image/png' }); };
async function salvaCurva() {
  const inp = $('sv-n'), nome = inp.value.trim() || 'Curva ' + (local.curvas().length + (visita ? 0 : doBanco.length) + 1), id = 'c' + Date.now().toString(36); G.nome = nome;
  const doc = { ...C.escrever(G), nome, criada: Date.now() }, img = arquivos ? png(ficha(nome)) : null; if (G.id && C.CONTINUOS[G.id]) doc.preset = G.id;
  const pronta = (t) => { idAtual = 's:' + id; editado = false; junta(); monta(); salvaLogo(); avisa(t); };
  const aqui = () => { avisou = true; if (local.poe('curvas', [{ id, ...doc }, ...local.curvas()])) pronta('"' + nome + '" salva neste navegador'); else avisa('Este navegador não guarda dados. Use Copiar para a IA e guarde o texto'); };
  if (visita || !db) return aqui();
  try { await db.doc('curvas/' + id).set(doc); } catch (e) { return recusou(e) ? aqui() : avisa('Não salvou: tente de novo'); }
  if (!doBanco.some((c) => c.id === id)) doBanco = [{ id, ...doc }, ...doBanco]; pronta('"' + nome + '" salva');
  if (img) try { const r = await arquivos.upload(await img); await db.doc('curvas/' + id).update({ imagem: r.id }); avisa('"' + nome + '" salva com números e imagem'); } catch (e) { avisa('A imagem não subiu, mas os números estão salvos'); }
}
async function apagaSalva(c) {
  if (c.local) { local.poe('curvas', local.curvas().filter((x) => x.id !== c.id)); junta(); return monta(); }
  try { await db.doc('curvas/' + c.id).delete(); if (arquivos && typeof c.imagem === 'string' && /^[0-9a-f]{32}$/.test(c.imagem)) arquivos.delete(c.imagem).catch(() => {}); } catch (e) { if (!recusou(e)) avisa('Não apagou: tente de novo'); }
}
$('salvar').onclick = () => { fechaTudo(); aba = 'minhas'; abaTocada = true; monta(); const i = $('sv-n'); i.value = editado || (idAtual && idAtual.startsWith('s:')) ? '' : tituloAtual(); i.focus(); i.select(); };

// ---------- para IA ----------
// O link deste artefato. O quadro do Claude traz o código dele no endereço, e o link público é esse código em base 58:
// assim uma cópia do editor aponta para ela mesma, não para o original.
const linkDe = (maquina) => {
  const m = /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\./.exec(maquina); if (!m) return 'https://claude.ai/artifact/H2ECMZMyxy2qruahwcCGYR';
  let n = BigInt('0x' + m[1].replace(/-/g, '')), t = ''; while (n > 0n) { t = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(n % 58n)] + t; n /= 58n; } return 'https://claude.ai/artifact/' + t;
};
const LINK = linkDe(location.hostname);
// Um clique: copia o texto e diz o que fazer com ele. A imagem e os números ficam atrás de "Ver o que a IA recebe".
const textoIA = () => { // basta sozinho: resumo, como ler e os números
  G.nome = nomeGrafico(); const d = C.escrever(G, { quadros: 180 }), { resumo, como_ler } = d; delete d.resumo; delete d.como_ler; if (G.id && C.CONTINUOS[G.id]) d.preset = G.id;
  return 'Movimento feito no Editor de Curvas. Os números abaixo bastam para aplicar; o link é opcional: ' + LINK + '\n\nRESUMO\n' + resumo + '\n\nCOMO LER\n' + como_ler + '\n\nNÚMEROS\n' + JSON.stringify(d);
};
const exemploIA = () => (multi() ? (G.alvo === 'camera' ? 'Usa este movimento na câmera da cena 2.' : 'Usa este movimento na entrada do selo.') : fxDe(G.movs[0]) ? 'Usa esta mola na entrada do selo.' : G.alvo === 'camera' ? 'Usa esta curva na câmera da cena 2.' : 'Usa esta curva no cartão que entra aos 3 segundos.');
async function abreIA() {
  if (!$('popia').hidden) return void fechaTudo();
  const texto = textoIA(), copiou = copia(texto), st = $('iaSt'); // copia já, dentro do clique
  alterna('popia'); para(); $('iaVer').open = false; $('iaImg').removeAttribute('src'); st.textContent = ''; $('iaEx').textContent = '“' + exemploIA() + '”'; $('iaRes').textContent = C.descrever(G);
  const foi = await copiou; $('iaTit').textContent = foi ? 'Copiado' : 'Copie este texto'; $('iaTxt').textContent = (foi ? 'Cole' : 'Depois cole') + ' na conversa com a IA e diga onde usar. Por exemplo:';
  $('iaCaixa').hidden = foi; if (!foi) { $('iaCaixa').value = texto; $('iaCaixa').select(); }
  const leva = () => { st.textContent = 'O que você muda aqui fica só neste navegador.'; };
  if (visita || !db) return leva();
  try {
    await grava(); if (visita) return leva();
    st.textContent = 'Falando com o Claude aqui no app, nem precisa colar: é só pedir.';
    const f = assina(); if (arquivos && (!imgAtual || imgAtual.f !== f)) { const velha = imgAtual, r = await arquivos.upload(await png(ficha())); imgAtual = { id: r.id, f }; await grava(); if (velha) arquivos.delete(velha.id).catch(() => {}); }
  } catch (e) { /* a imagem não subiu: os números já estão guardados e copiados */ }
}
$('ia').onclick = abreIA;
$('iaVer').addEventListener('toggle', () => { if ($('iaVer').open) $('iaImg').src = ficha().toDataURL('image/png'); });
async function copia(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let f = false; try { f = document.execCommand('copy'); } catch (_) { /* recusado */ } a.remove(); return f; }
}
$('copy').onclick = async () => avisa((await copia(JSON.stringify(documento()))) ? 'Números copiados' : 'Não deu para copiar');
$('iaImgC').onclick = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(ficha()) })]); avisa('Imagem copiada'); } catch (e) { avisa('Não deu para copiar: use Baixar imagem'); } };
$('iaBx').onclick = async () => {
  const nome = 'curva-' + nomeGrafico().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() + '.png', b = await png(ficha());
  if (baixa) { try { await baixa.save({ filename: nome, data: b }); } catch (e) { if (!e || e.code !== 'declined') avisa('Não deu para baixar a imagem'); } } else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
};

function abreDoc(d) { // o gráfico que ficou aberto da última vez
  const g = C.ler(d); if (!g) return; novoG(g); if (typeof d.preset === 'string' && C.CONTINUOS[d.preset]) G.id = d.preset;
  const cur = typeof d.cur === 'string' ? d.cur : ''; idAtual = cur.startsWith('s:') ? cur : C.CONTINUOS[cur] ? cur : C.formaDe(cur) ? C.daBiblioteca(cur).id : null;
  editado = !!(d.editado ?? d.edited); mode = multi() || !fxDe(G.movs[0]) ? 'spd' : 'val'; if (!abaTocada) aba = cur.startsWith('s:') ? 'minhas' : multi() ? 'continuo' : fxDe(G.movs[0]) ? 'mola' : 'curvas'; if (typeof d.imagem === 'string') imgAtual = { id: d.imagem, f: assina() }; fitTudo();
}
async function liga_banco() {
  const usa = async (n) => { try { return window.claude && window.claude.use ? await window.claude.use(n) : null; } catch (e) { return null; } }, remonta = () => { junta(); refazMinhas(); };
  usa('downloads').then((d) => { baixa = d; }); usa('assets').then((a) => { arquivos = a; remonta(); });
  const quem = usa('user').then(async (u) => (u ? (await u.isOwner()) || (await u.canEdit()) || (await u.can('data.write')) === true : null)).catch(() => null);
  db = await usa('db');
  const sabe = db ? Promise.race([quem, new Promise((f) => setTimeout(f, 4000, null))]).then((q) => { dono = q; visita = q === false; }) : null; if (!db) { dono = false; visita = true; }
  if (db) {
    notaSalvas = 'Carregando…'; const falhou = () => { clearTimeout(tm); notaSalvas = 'Não deu para abrir suas curvas agora.'; refazMinhas(); }, tm = setTimeout(falhou, 10000);
    db.collection('curvas').orderBy('criada', 'desc').onSnapshot((x) => { clearTimeout(tm); notaSalvas = ''; doBanco = x.docs.map((d) => ({ id: d.id, ...d.data() })).filter(serve); remonta(); }, falhou);
  }
  const a = db ? await db.doc('atual/grafico').get().then((x) => (x.exists ? x.data() : null)).catch(() => null) : null; doAutor = a && C.ler(a) ? a : null;
  const guardado = local.le('aberto', null); if (guardado) await sabe; // só espera saber quem é se há algo deste navegador para comparar
  const meu = guardado && !dono && C.ler(guardado) ? guardado : null, abre = meu && (!doAutor || (+meu.atualizado || 0) >= (+doAutor.atualizado || 0)) ? meu : doAutor; // quem visita: vale o mais novo
  if (meu && abre !== meu) { if (meu.editado) local.poe('curvas', [{ ...meu, id: 'c' + (+meu.atualizado || 0).toString(36), nome: 'Meu último ajuste', criada: meu.atualizado }, ...local.curvas()]); local.poe('aberto', null); }
  if (abre && !editado && !U.length) abreDoc(abre);
  await sabe; ligado = true; junta(); monta(); if (denovo) { denovo = false; grava(); }
}

function mede() { const r = gw.getBoundingClientRect(); W = r.width; H = r.height; dpr = window.devicePixelRatio || 1; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); pv.width = Math.round(pv.clientWidth * dpr); pv.height = Math.round(pv.clientHeight * dpr); if (dlgI >= 0) fechaDlg(); cabem(); req(); }
new ResizeObserver(mede).observe(gw);
mede(); monta(); fitTudo(); liga_banco();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { cabem(); req(); });

// Para quem controla a página por código (uma IA com navegador, por exemplo)
window.EditorDeCurvas = {
  ler: () => C.escrever(G), abrir(d) { const g = C.ler(d); if (!g) throw new Error('não entendi este gráfico'); guarda(); novoG(g); idAtual = typeof d === 'string' ? g.id : null; editado = typeof d !== 'string'; mode = multi() || !fxDe(G.movs[0]) ? 'spd' : 'val'; fitTudo(); salvaLogo(); return C.escrever(G).resumo; },
  imagem: () => ficha().toDataURL('image/png'), folha: (t, ids) => folha(t, ids).toDataURL('image/png'),
  _: { linkDe, get visita() { return visita; }, get G() { return G; }, get im() { return im; }, set im(v) { abreMov(v); }, get sel() { return sel; }, set sel(v) { sel = new Set(v); req(); }, get mode() { return mode; }, set mode(v) { mode = v; req(); }, get ph() { return ph; }, set ph(v) { ph = v; req(); }, get view() { return view; }, get U() { return U; }, get playing() { return playing; }, get editado() { return editado; }, get idAtual() { return idAtual; }, xT, yR, tX, posAlca, posChave, alcasMola, linhaY, med, total, PB, MG, carrega, abreMov, desfaz, para, M, sobras },
};
})();
