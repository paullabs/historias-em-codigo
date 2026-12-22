/*!
 * curvas.js: a matemática do Editor de Curvas. Sem dependências, funciona no navegador e no Node.
 *
 * USO
 *   const g = Curvas.abrir(documento)     // o JSON de atual/grafico, de curvas/<id> ou um item da biblioteca
 *   g.duracao                             // segundos
 *   g.valor(1.25)                         // { x: 12.4, zoom: 0.8, ... }  ou  { percurso: 83.1 }
 *   g.progresso(1.25)                     // [0.97, 0.31, 0]  um número por movimento; multiplique pelos SEUS valores
 *   g.velocidade(1.25)                    // velocidade sentida na tela (% da largura por segundo)
 *   g.quadros(30)                         // a lista pronta, um item por quadro
 *   Curvas.ease('mola')(0.4)              // função 0→1 de uma curva pelo nome (serve de ease no GSAP)
 *   Curvas.ease({ efeito: 'mola', passa_pct: 8, balancos: 2, amortece_pct: 60, chega_em_pct: 45 })
 *   Curvas.css('mola')                    // "linear(0, 0.012 3%, ...)" para transition/animation no CSS
 *   Curvas.after('mola')                  // expressão para o After Effects (propriedade com 2 keyframes)
 *   Curvas.emendar(documento, 40)         // devolve o documento com os movimentos sobrepostos
 *
 * A REGRA ÚNICA
 *   valor(t) = comeca_em + soma de cada movimento × progresso desse movimento em t
 *   progresso: 0 antes de começar, 1 depois de acabar. A mola passa de 1 e volta; o efeito "no lugar" vai a 1 e volta a 0.
 */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Curvas = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const PI = Math.PI, LN2 = Math.LN2;
  const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
  const num = (x, padrao) => (typeof x === 'number' && isFinite(x) ? x : padrao);
  const arred = (x, c) => { const p = Math.pow(10, c === undefined ? 3 : c); return Math.round(x * p) / p || 0; };
  const virg = (x, c) => (Math.round(x * Math.pow(10, c || 0)) / Math.pow(10, c || 0) || 0).toFixed(c || 0).replace('.', ',');
  // degrau bem suave: sai e chega com velocidade e aceleração zero
  const degrau = (x) => { x = lim(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };

  // =====================================================================================================
  // 1. EFEITOS DE MOLA. Cada um é uma função p(u): u vai de 0 a 1 no tempo do trecho.
  //    "chegar": p vai de 0 a 1 (leva o objeto de A até B).   "no lugar": p sai de 0, chega a 1 e volta a 0.
  // =====================================================================================================
  // campos: [chave, nome na tela, mínimo, máximo, passo, valor equilibrado, unidade]
  const EFEITOS = {
    mola: {
      nome: 'Mola', lugar: false, sobre: 'Chega, passa do ponto, volta e assenta exatamente no alvo.',
      campos: [
        ['passa_pct', 'Passa do ponto', 0, 80, 1, 12, '%'],
        ['balancos', 'Balanços', 1, 10, 1, 3, ''],
        ['amortece_pct', 'Amortece', 5, 90, 1, 60, '%'],
        ['chega_em_pct', 'Chega em', 10, 85, 1, 42, '%'],
        ['recua_pct', 'Recua antes', 0, 40, 1, 0, '%'],
      ],
    },
    quique: {
      nome: 'Quique', lugar: false, sobre: 'Cai acelerando, bate no alvo e quica sem nunca passar dele.',
      campos: [
        ['altura_pct', 'Altura do quique', 2, 70, 1, 24, '%'],
        ['quiques', 'Quiques', 1, 6, 1, 3, ''],
        ['amortece_pct', 'Amortece', 10, 95, 1, 72, '%'],
      ],
    },
    toque: {
      nome: 'Toque', lugar: true, sobre: 'No lugar: leva um toque, balança e volta para onde estava.',
      campos: [
        ['forca_pct', 'Força', 5, 200, 1, 100, '%'],
        ['balancos', 'Balanços', 1, 10, 1, 3, ''],
        ['amortece_pct', 'Amortece', 5, 90, 1, 62, '%'],
        ['chega_em_pct', 'Pico em', 3, 80, 1, 14, '%'],
      ],
    },
    tremor: {
      nome: 'Tremor', lugar: true, sobre: 'No lugar: treme e perde força até parar.',
      campos: [
        ['forca_pct', 'Força', 5, 200, 1, 100, '%'],
        ['vezes', 'Vezes', 2, 40, 1, 9, ''],
        ['amortece_pct', 'Amortece', 0, 98, 1, 90, '%'],
        ['semente', 'Variação', 1, 20, 1, 1, ''],
      ],
    },
    respiro: {
      nome: 'Respiro', lugar: true, sobre: 'No lugar: vai e volta devagar, em ciclo sem emenda.',
      campos: [
        ['forca_pct', 'Força', 5, 200, 1, 100, '%'],
        ['ciclos', 'Ciclos', 1, 12, 1, 1, ''],
      ],
    },
  };
  const noLugar = (fx) => !!(fx && EFEITOS[fx.efeito] && EFEITOS[fx.efeito].lugar);
  const par = (fx, chave) => {
    const c = EFEITOS[fx.efeito].campos.find((x) => x[0] === chave);
    return lim(num(fx[chave], c[5]), c[2], c[3]);
  };
  function efeitoLimpo(fx) { // só os campos conhecidos, dentro dos limites
    if (!fx || !EFEITOS[fx.efeito]) return null;
    const o = { efeito: fx.efeito };
    EFEITOS[fx.efeito].campos.forEach((c) => { const v = par(fx, c[0]); o[c[0]] = c[4] === 1 && !/_pct$/.test(c[0]) ? Math.round(v) : arred(v, 2); });
    return o;
  }

  // O balanço amortecido: lóbulos alternados, o primeiro vale 1 e cada um guarda k do anterior.
  // Depois do último pico ele pousa numa curva de jerk mínimo, com meio balanço a mais de tempo, e acaba parado e exato.
  function balanco(n, amortece) {
    const k = 1 - amortece, L = -Math.log(k), pico = Math.atan2(PI, L), norma = Math.sin(pico) * Math.exp((-L * pico) / PI), ultimo = pico + (n - 1) * PI, fim = n * PI + PI / 2;
    const cru = (z) => (Math.sin(z) * Math.exp((-L * z) / PI)) / norma, topo = cru(ultimo), W = fim - ultimo, ac = Math.max(-20, -(1 + (L / PI) * (L / PI)) * W * W);
    return {
      pico, fim, inclinacao: 1 / norma, L,
      em(z) { // z em radianos: 0 cruza o alvo, "pico" é o primeiro lóbulo, "fim" é o repouso
        if (z <= ultimo) return cru(z);
        const s = Math.min(1, (z - ultimo) / W);
        return topo * (1 - degrau(s) + (ac / 2) * s * s * Math.pow(1 - s, 3));
      },
    };
  }

  // A ida é a curva de jerk mínimo (quinto grau) de 0 a 1, que já chega com a velocidade v1 e a aceleração a1 do balanço:
  // valor, velocidade e aceleração casam na passagem, então não há quina nem dente.
  const quintica = (a0, v1, a1) => {
    const c2 = a0 / 2, c3 = 10 - 4 * v1 - (3 * a0 - a1) / 2, c4 = -15 + 7 * v1 + (3 * a0 - 2 * a1) / 2, c5 = 6 - 3 * v1 - (a0 - a1) / 2;
    return (s) => s * s * (c2 + s * (c3 + s * (c4 + s * c5)));
  };
  // Se o balanço pede uma chegada rápida demais, a ida começa um pouco depois (fração da janela), para não dar marcha à ré.
  const janelaDaIda = (v1, a1) => { const k = -a1 / 2, h = 4 * v1; return Math.min(1, k > 1e-9 ? (-h + Math.sqrt(h * h + 40 * k)) / (2 * k) : h > 0 ? 10 / h : 1); };

  // MOLA. v0 e v1: velocidade de entrada e de saída do trecho (progresso por unidade de u), para emendar sem parar.
  function pMola(fx, v0, v1) {
    const P = par(fx, 'passa_pct') / 100, n = Math.round(par(fx, 'balancos')), c = par(fx, 'chega_em_pct') / 100, r = par(fx, 'recua_pct') / 100;
    const b = balanco(n, par(fx, 'amortece_pct') / 100), giro = b.fim / (1 - c);
    const vc = P * b.inclinacao * giro, fc = -2 * (b.L / PI) * giro * vc;   // velocidade e aceleração do balanço ao cruzar o alvo
    const q0 = r > 0 ? c * 0.58 : c, q = q0 * janelaDaIda((vc * q0) / (1 + r), (fc * q0 * q0) / (1 + r)), ca = c - q; // ca: fim do recuo
    const ida = quintica(r > 0 ? (12 * r * q * q) / (ca * ca * (1 + r)) : 0, (vc * q) / (1 + r), (fc * q * q) / (1 + r)), w0 = r > 0 ? ca : c;
    return (u) => {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      let x;
      if (u < ca) { const s = u / ca; x = -r * s * s * s * (4 - 3 * s); }
      else if (u < c) x = -r + (1 + r) * ida((u - ca) / q);
      else x = 1 + P * b.em(giro * (u - c));
      if (v0 && u < w0) { const s = u / w0; x += v0 * w0 * s * Math.pow(1 - s, 3); }
      if (v1) x -= v1 * (1 - u) * degrau(u);
      return x;
    };
  }
  // QUIQUE: queda livre até o alvo e arcos de parábola. O tempo de cada arco é proporcional à raiz da altura, como na física.
  function arcos(fx) {
    const h1 = par(fx, 'altura_pct') / 100, n = Math.round(par(fx, 'quiques')), k = 1 - par(fx, 'amortece_pct') / 100, H = [];
    let s = 0;
    for (let i = 0; i < n; i++) { H.push(h1 * Math.pow(k, i)); s += Math.sqrt(H[i]); }
    const T = 1 / (1 + 2 * s), A = [];
    let a = T;
    H.forEach((h) => { const w = Math.sqrt(h) * T; A.push({ c: a + w, w, h }); a += 2 * w; });
    return { T, A };
  }
  function pQuique(fx) {
    const { T, A } = arcos(fx);
    const p = (u) => {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      if (u < T) return (u * u) / (T * T);
      for (const a of A) if (u <= a.c + a.w) { const z = (u - a.c) / a.w; return 1 - a.h * (1 - z * z); }
      return 1;
    };
    p.der = (u) => {
      if (u < 0 || u >= 1) return 0;
      if (u < T) return (2 * u) / (T * T);
      for (const a of A) if (u <= a.c + a.w) return (2 * a.h * (u - a.c)) / (a.w * a.w);
      return 0;
    };
    return p;
  }
  // TOQUE: sobe ao pico (1) em chega_em, depois balança e volta a 0
  function pToque(fx) {
    const n = Math.round(par(fx, 'balancos')), c = par(fx, 'chega_em_pct') / 100, b = balanco(n, par(fx, 'amortece_pct') / 100), giro = (b.fim - b.pico) / (1 - c);
    const a1 = -(1 + (b.L / PI) * (b.L / PI)) * giro * giro, q = c * janelaDaIda(0, a1 * c * c), ida = quintica(0, 0, a1 * q * q);
    return (u) => {
      if (u <= c - q || u >= 1) return 0;
      if (u < c) return ida((u - c + q) / q);
      return b.em(b.pico + giro * (u - c));
    };
  }
  // TREMOR: três senos que não se repetem juntos, com a força caindo. Sempre igual para a mesma semente.
  function pTremor(fx) {
    const f = par(fx, 'vezes'), resta = Math.max(0.02, 1 - par(fx, 'amortece_pct') / 100), s = par(fx, 'semente');
    const fase = (m) => 2 * PI * ((s * m) % 1), f1 = fase(0.137), f2 = fase(0.419), f3 = fase(0.733);
    return (u) => {
      if (u <= 0 || u >= 1) return 0;
      const forca = degrau(u / 0.08) * Math.pow(resta, u) * (1 - degrau((u - 0.8) / 0.2));
      return forca * (0.5 * Math.sin(2 * PI * f * u + f1) + 0.3 * Math.sin(2 * PI * f * 1.73 * u + f2) + 0.2 * Math.sin(2 * PI * f * 0.57 * u + f3));
    };
  }
  function pRespiro(fx) {
    const n = Math.round(par(fx, 'ciclos'));
    return (u) => (u <= 0 || u >= 1 ? 0 : (1 - Math.cos(2 * PI * n * u)) / 2);
  }
  function progressoDoEfeito(fx, v0, v1) {
    switch (fx.efeito) {
      case 'mola': return pMola(fx, v0 || 0, v1 || 0);
      case 'quique': return pQuique(fx);
      case 'toque': return pToque(fx);
      case 'tremor': return pTremor(fx);
      case 'respiro': return pRespiro(fx);
      default: throw new Error('efeito desconhecido: ' + fx.efeito);
    }
  }
  const derivada = (p) => p.der || ((u) => { const h = 1e-4, a = Math.max(0, u - h), b = Math.min(1, u + h); return (p(b) - p(a)) / (b - a); });
  // instantes em que vale a pena amostrar o efeito para desenhar sem perder bico
  function instantes(fx) {
    const L = [], faixa = (a, b, n) => { for (let i = 0; i <= n; i++) L.push(a + ((b - a) * i) / n); };
    if (fx.efeito === 'mola' || fx.efeito === 'toque') {
      const c = par(fx, 'chega_em_pct') / 100, n = Math.round(par(fx, 'balancos'));
      faixa(0, c, 52); faixa(c, 1, 26 * n);
    } else if (fx.efeito === 'quique') {
      const { T, A } = arcos(fx), o = 1e-6;
      faixa(0, T - o, 48); A.forEach((a) => faixa(a.c - a.w + o, a.c + a.w - o, 44)); L.push(1);
    } else faixa(0, 1, fx.efeito === 'tremor' ? Math.round(lim(par(fx, 'vezes') * 22, 60, 700)) : 48 * Math.round(par(fx, 'ciclos')));
    return L;
  }
  // os balanços medidos na própria curva: [[u, desvio do alvo em %], ...]
  function balancosDe(fx) {
    const p = progressoDoEfeito(fx), alvo = noLugar(fx) ? 0 : 1, N = 4000, r = [];
    const ini = fx.efeito === 'mola' ? par(fx, 'chega_em_pct') / 100 : fx.efeito === 'quique' ? arcos(fx).T : 0;
    let a = p(ini), b = p(ini + (1 - ini) / N);
    for (let i = 2; i <= N; i++) {
      const u = ini + ((1 - ini) * i) / N, c = p(u);
      if ((b - a) * (c - b) < 0 && Math.abs(b - alvo) > 0.002) r.push([arred(u - (1 - ini) / N, 4), arred((b - alvo) * 100, 2)]);
      a = b; b = c;
    }
    return r;
  }

  // =====================================================================================================
  // 2. CHAVES, no modelo do After: cada chave tem velocidade (%/s) e influência (0 a 1) de entrada e de saída.
  //    t em segundos desde o começo do movimento, v em % do percurso. fx = efeito com que se CHEGA nesta chave.
  // =====================================================================================================
  const chave = (t, v, is, ii, os, oi, mais) => Object.assign({ t, v, is, ii, os, oi, cont: Math.abs(is - os) < 1e-6, kind: 'bezier', hold: false }, mais);
  function chavesBezier(b, D) {
    const a = Math.max(b[0], 0.0004), c = Math.max(1 - b[2], 0.0004);
    return [chave(0, 0, 0, 0, (b[1] * 100) / (a * D), a), chave(D, 100, ((1 - b[3]) * 100) / (c * D), c, 0, 0)];
  }
  function normalizar(K) { // resolve linear e auto Bézier e zera as pontas
    const n = K.length;
    K.forEach((k, i) => {
      const p = K[i - 1], x = K[i + 1];
      if (k.kind === 'linear') {
        if (p) { k.is = (k.v - p.v) / (k.t - p.t); k.ii = 1 / 6; }
        if (x) { k.os = (x.v - k.v) / (x.t - k.t); k.oi = 1 / 6; }
        k.cont = false;
      } else if (k.kind === 'auto') {
        let s = 0;
        if (p && x) { const a = k.v - p.v, b = x.v - k.v; s = a * b <= 0 ? 0 : (x.v - p.v) / (x.t - p.t); }
        else if (x) s = (x.v - k.v) / (x.t - k.t);
        else if (p) s = (k.v - p.v) / (k.t - p.t);
        k.is = k.os = s; k.ii = k.oi = 1 / 6; k.cont = true;
      }
    });
    K[0].is = 0; K[0].ii = 0; K[0].fx = null;
    K[n - 1].os = 0; K[n - 1].oi = 0; K[n - 1].hold = false;
    return K;
  }
  // um trecho entre duas chaves: val(u) em %, vel(u) em %/s, pontos() para desenhar
  function trecho(a, b) {
    const W = b.t - a.t, x1 = a.oi, x2 = 1 - b.ii, y0 = a.v, y1 = a.v + a.os * a.oi * W, y2 = b.v - b.is * b.ii * W, y3 = b.v;
    let base;
    if (a.hold) base = { val: () => a.v, vel: () => 0, pontos: () => [[0, a.v, 0], [1, a.v, 0]] };
    else {
      const em = (m) => { const n = 1 - m; return n * n * n * y0 + 3 * n * n * m * y1 + 3 * n * m * m * y2 + m * m * m * y3; };
      const xis = (m) => { const n = 1 - m; return 3 * n * n * m * x1 + 3 * n * m * m * x2 + m * m * m; };
      const inc = (m) => {
        const n = 1 - m, dx = 3 * n * n * x1 + 6 * n * m * (x2 - x1) + 3 * m * m * (1 - x2), dy = 3 * n * n * (y1 - y0) + 6 * n * m * (y2 - y1) + 3 * m * m * (y3 - y2);
        return dx > 1e-6 ? dy / dx / W : m < 0.5 ? a.os : b.is;
      };
      const acha = (u) => { if (u <= 0) return 0; if (u >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 36; i++) { const m = (lo + hi) / 2; if (xis(m) < u) lo = m; else hi = m; } return (lo + hi) / 2; };
      base = {
        val: (u) => em(acha(u)), vel: (u) => inc(acha(u)),
        pontos: () => { const L = []; for (let j = 0; j <= 72; j++) L.push([xis(j / 72), em(j / 72), inc(j / 72)]); return L; },
      };
    }
    if (!b.fx) return Object.assign(base, { W });
    if (noLugar(b.fx)) {
      const p = progressoDoEfeito(b.fx), d = derivada(p), F = par(b.fx, 'forca_pct');
      const s = { W, val: (u) => base.val(u) + F * p(u), vel: (u) => base.vel(u) + (F * d(u)) / W };
      s.pontos = () => instantes(b.fx).map((u) => [u, s.val(u), s.vel(u)]);
      return s;
    }
    const dv = b.v - a.v;
    if (Math.abs(dv) < 1e-9) return Object.assign(base, { W });
    const p = progressoDoEfeito(b.fx, (a.os * W) / dv, (b.is * W) / dv), d = derivada(p);
    const s = { W, val: (u) => a.v + dv * p(u), vel: (u) => (dv * d(u)) / W };
    s.pontos = () => instantes(b.fx).map((u) => [u, s.val(u), s.vel(u)]);
    return s;
  }
  function compilarMovimento(m) {
    const K = m.K, n = K.length, S = [];
    for (let i = 1; i < n; i++) S.push(trecho(K[i - 1], K[i]));
    const acha = (x) => { for (let i = n - 2; i > 0; i--) if (x >= K[i].t) return i; return 0; };
    return {
      p(t) { const x = t - m.t0; if (x <= K[0].t) return K[0].v / 100; if (x >= K[n - 1].t) return K[n - 1].v / 100; const i = acha(x); return S[i].val((x - K[i].t) / S[i].W) / 100; },
      dp(t) { const x = t - m.t0; if (x < K[0].t || x > K[n - 1].t) return 0; const i = acha(x); return S[i].vel((x - K[i].t) / S[i].W) / 100; },
      // [t global, valor %, velocidade %/s]
      pontos() { const L = []; S.forEach((s, i) => s.pontos().forEach((q) => L.push([m.t0 + K[i].t + q[0] * s.W, q[1], q[2]]))); return L; },
    };
  }

  // versão rápida, por tabela em tempo normalizado: continua valendo quando o movimento anda ou estica
  function tabelar(m, n) {
    n = n || 480;
    const c = compilarMovimento({ t0: 0, D: m.D, K: m.K }), P = new Float64Array(n + 1), V = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { const x = (m.D * i) / n; P[i] = c.p(x); V[i] = c.dp(x) * m.D; }
    return { n, P, V, q: c.pontos().map((z) => [z[0] / m.D, z[1], z[2] * m.D]) };
  }
  function daTabela(m, T) {
    return {
      p(t) { const x = ((t - m.t0) / m.D) * T.n; if (x <= 0) return T.P[0]; if (x >= T.n) return T.P[T.n]; const i = x | 0; return T.P[i] + (T.P[i + 1] - T.P[i]) * (x - i); },
      dp(t) { const x = ((t - m.t0) / m.D) * T.n; if (x < 0 || x > T.n) return 0; const i = Math.min(T.n - 1, x | 0); return (T.V[i] + (T.V[i + 1] - T.V[i]) * (x - i)) / m.D; },
      pontos() { return T.q.map((z) => [m.t0 + z[0] * m.D, z[1], z[2] / m.D]); },
    };
  }

  // =====================================================================================================
  // 3. GRÁFICO: vários movimentos somados, cada um com a sua hora, a sua curva e o que ele soma.
  // =====================================================================================================
  const CANAIS = {
    livre: [['percurso', 'Percurso', '%']],
    objeto: [['x', 'X', '% da largura'], ['y', 'Y', '% da altura'], ['escala', 'Tamanho', '%'], ['giro', 'Giro', 'graus'], ['opacidade', 'Opacidade', '%']],
    camera: [['x', 'X', '% da tela'], ['y', 'Y', '% da tela'], ['zoom', 'Zoom', 'níveis'], ['giro', 'Giro', 'graus'], ['inclinacao', 'Inclinação', 'graus']],
  };
  const ALVOS = { livre: 'qualquer coisa', objeto: 'objeto', camera: 'câmera' };
  const BASES = { livre: { percurso: 0 }, objeto: { x: 50, y: 50, escala: 100, giro: 0, opacidade: 100 }, camera: { x: 0, y: 0, zoom: 0, giro: 0, inclinacao: 0 } };
  const PROPORCAO = 9 / 16;   // tela 16:9
  const RAIO_TELA = 32.8;     // distância média de um ponto da tela ao centro, em % da largura: quanto zoom e giro de câmera deslocam a imagem
  const RAIO_OBJETO = 12;     // idem para um objeto de uns 24% da largura
  const liquido = (m) => (m.K[m.K.length - 1].v - m.K[0].v) / 100; // 1 para quem vai de 0 a 100%, 0 para efeito no lugar

  function montar(G, tabelas) { // tabelas (opcional): uma por movimento, de tabelar(m)
    const alvo = G.alvo, M = G.movs.map((m, i) => ({ m, c: tabelas ? daTabela(m, tabelas[i]) : compilarMovimento(m), dz: 0, esc: 1 }));
    const duracao = Math.max(...G.movs.map((m) => m.t0 + m.D));
    if (alvo === 'camera') {
      // x e y são medidos na tela do COMEÇO do movimento: divide pelo zoom que os movimentos anteriores já deram
      let z = 0;
      M.slice().sort((a, b) => a.m.t0 - b.m.t0).forEach((k) => {
        const dz = (k.m.soma.zoom || 0) * liquido(k.m);
        k.esc = Math.pow(2, -z); k.dz = Math.abs(dz) > 0.01 ? dz : 0; z += dz;
      });
    }
    // câmera que anda e dá zoom no mesmo movimento: o centro anda na medida do zoom, senão o mapa passa voando
    const pan = (k, p) => (k.dz ? (1 - Math.pow(2, -k.dz * p)) / (1 - Math.pow(2, -k.dz)) : p);
    const dpan = (k, p) => (k.dz ? (LN2 * k.dz * Math.pow(2, -k.dz * p)) / (1 - Math.pow(2, -k.dz)) : 1);
    const ehPan = (canal) => alvo === 'camera' && (canal === 'x' || canal === 'y');
    const base = Object.assign({}, BASES[alvo], G.base);
    function valor(t) {
      const o = Object.assign({}, base);
      M.forEach((k) => { const p = k.c.p(t); for (const canal in k.m.soma) o[canal] = (o[canal] || 0) + k.m.soma[canal] * (ehPan(canal) ? k.esc * pan(k, p) : p); });
      return o;
    }
    function derivadas(t, so) {
      const d = {};
      M.forEach((k, i) => {
        if (so !== undefined && so !== i) return;
        const v = k.c.dp(t);
        if (!v) return;
        const p = k.dz ? k.c.p(t) : 0;
        for (const canal in k.m.soma) d[canal] = (d[canal] || 0) + k.m.soma[canal] * v * (ehPan(canal) ? k.esc * dpan(k, p) : 1);
      });
      return d;
    }
    const zoomEm = (t) => { let z = 0; M.forEach((k) => { if (k.m.soma.zoom) z += k.m.soma.zoom * k.c.p(t); }); return z; };
    function sentida(t, so) {
      const d = derivadas(t, so);
      if (alvo === 'livre') return Math.abs(d.percurso || 0);
      const g = ((d.giro || 0) * PI) / 180;
      if (alvo === 'camera') { const Z = Math.pow(2, zoomEm(t)); return Math.hypot((d.x || 0) * Z, (d.y || 0) * PROPORCAO * Z, RAIO_TELA * LN2 * (d.zoom || 0), RAIO_TELA * g); }
      return Math.hypot(d.x || 0, (d.y || 0) * PROPORCAO, (RAIO_OBJETO * (d.escala || 0)) / 100, RAIO_OBJETO * g);
    }
    return {
      duracao, base, movs: M.map((k) => k.c), valor, derivadas, velocidade: (t) => sentida(t), velocidadeDe: (i, t) => sentida(t, i),
      progresso: (t) => M.map((k) => k.c.p(t)),
      progressoDaViagem: (t) => M.map((k) => pan(k, k.c.p(t))), // câmera: use este para x, y, centro do mapa
      passoDaViagem: (i) => { const k = M[i], z = arred(-k.dz, 4); return { fator: +k.esc.toPrecision(5), passo: k.dz ? '(1 - 2^(' + z + '*p)) / (1 - 2^(' + z + '))' : 'p' }; }, // a mesma conta, escrita
      quadros(fps) {
        const N = Math.round(duracao * fps), L = [];
        for (let i = 0; i <= N; i++) { const t = i / fps, v = valor(t), o = { t: arred(t, 4) }; for (const c in v) o[c] = arred(v[c], 3); o.velocidade = arred(sentida(t), 2); L.push(o); }
        return L;
      },
    };
  }

  // =====================================================================================================
  // 4. MEDIDAS E CONTINUIDADE
  //    continuidade de uma emenda = menor velocidade entre os dois picos ÷ o menor desses picos, em %
  // =====================================================================================================
  const ESTADOS = [[2, 'para'], [10, 'respira'], [85, 'contínua'], [Infinity, 'funde']];
  const estadoDe = (pct) => ESTADOS.find((e) => pct < e[0])[1];
  const seMove = (m) => Object.keys(m.soma).some((c) => c !== 'opacidade' && c !== 'inclinacao' && Math.abs(m.soma[c]) > 1e-9);

  // quem começa quase junto é um bloco só (viagem + zoom + giro do mesmo voo); as emendas são entre blocos
  function blocos(G) {
    const L = [];
    G.movs.map((m, i) => i).filter((i) => seMove(G.movs[i])).sort((a, b) => G.movs[a].t0 - G.movs[b].t0 || a - b).forEach((i) => {
      const m = G.movs[i], g = L[L.length - 1];
      if (g && m.t0 < g.t0 + 0.3 * g.D) g.is.push(i); else L.push({ t0: m.t0, D: m.D, is: [i] });
    });
    return L.map((g) => g.is);
  }
  // Uma mola zera a velocidade no alto de cada balanço sem estar parada. Ao procurar o vale, olha-se a maior
  // velocidade numa janela do tamanho do balanço, quando ele é rápido (até 0,4 s). Curva sem mola: janela zero.
  function janela(m) {
    let w = 0;
    m.K.forEach((k, i) => {
      if (!i || !k.fx) return;
      const D = k.t - m.K[i - 1].t, f = k.fx;
      const meia = f.efeito === 'mola' || f.efeito === 'toque' ? ((1 - par(f, 'chega_em_pct') / 100) * D) / (par(f, 'balancos') + 0.5) : f.efeito === 'quique' ? arcos(f).A[0].w * D : f.efeito === 'tremor' ? D / par(f, 'vezes') : D / (2 * par(f, 'ciclos'));
      if (meia <= 0.4 && !(f.balancos === 1)) w = Math.max(w, meia * 0.6); // balanço lento já é movimento que se vê parar
    });
    return w;
  }
  function medir(G, g, N) {
    g = g || montar(G);
    const T = g.duracao;
    N = N || Math.round(lim(T * 120, 480, 2400));
    const dt = T / N, tot = new Float64Array(N + 1), idx = (t) => lim(Math.round(t / dt), 0, N);
    let pico = 0, ip = 0;
    for (let i = 0; i <= N; i++) { tot[i] = g.velocidade(i * dt); if (tot[i] > pico) { pico = tot[i]; ip = i; } }
    const movs = G.movs.map((m, j) => {
      let v = 0, tv = m.t0, s = 0, ts = m.t0, vmin = Infinity;
      g.movs[j].pontos().forEach((q) => { const x = Math.abs(q[2]); vmin = Math.min(vmin, x); if (x > v * 1.0005) { v = x; tv = q[0]; } });
      const a = m.t0, passo = m.D / 160;
      for (let i = 0; i <= 160; i++) { const x = g.velocidadeDe(j, a + i * passo); if (x > s) { s = x; ts = a + i * passo; } }
      return { pico: v, pico_t: tv, pico_pct: ((tv - m.t0) / m.D) * 100, constante: v > 0 && vmin > v * 0.97, sentida: s, sentida_t: ts };
    });
    const B = blocos(G), forte = (L) => L.reduce((a, b) => (movs[b].sentida > movs[a].sentida ? b : a), L[0]);
    const emendas = [];
    for (let q = 1; q < B.length; q++) {
      const ultimo = B[q - 1].reduce((a, b) => (G.movs[b].t0 + G.movs[b].D > G.movs[a].t0 + G.movs[a].D ? b : a)), primeiro = B[q][0];
      const ta = movs[forte(B[q - 1])].sentida_t, tb = movs[forte(B[q])].sentida_t, menor = Math.min(tot[idx(ta)], tot[idx(tb)]);
      const w = Math.round(Math.max(...B[q - 1].concat(B[q]).map((i) => janela(G.movs[i]))) / dt);
      let vale = Infinity, iv = idx(ta);
      for (let i = idx(Math.min(ta, tb)); i <= idx(Math.max(ta, tb)); i++) {
        let x = tot[i];
        for (let k = Math.max(0, i - w); k <= Math.min(N, i + w); k++) if (tot[k] > x) x = tot[k];
        if (x < vale) { vale = x; iv = i; }
      }
      const pct = tb <= ta + dt ? 100 : menor > 1e-9 ? Math.min(100, (vale / menor) * 100) : 0;
      emendas.push({ de: ultimo, para: primeiro, sobrepoe: G.movs[ultimo].t0 + G.movs[ultimo].D - G.movs[primeiro].t0, vale, vale_t: iv * dt, continuidade: pct, estado: estadoDe(pct) });
    }
    let menor = null, tmenor = 0;
    emendas.forEach((e) => { if (menor === null || e.vale < menor) { menor = e.vale; tmenor = e.vale_t; } });
    return { pico, pico_t: ip * dt, movs, emendas, menor, menor_t: tmenor, total: tot, dt };
  }

  // muda a duração de um movimento sem mudar a forma da curva
  function esticar(m, D) {
    const r = D / m.D;
    m.K.forEach((k) => { k.t *= r; k.is /= r; k.os /= r; });
    m.D = D;
  }
  const copiar = (G) => JSON.parse(JSON.stringify(G));

  /* Sobrepõe os movimentos até cada emenda ter a continuidade pedida (0 a 80).
     manter = true: cada um chega na mesma hora e começa antes (bom para casar com a fala).
     manter = false: o movimento anda inteiro para a esquerda e o total encurta. */
  function sobrepor(G, alvoPct, manter, fps, soUltima) {
    const q = 1 / (fps || G.fps || 30), grupos = blocos(G), tab = G.movs.map((m) => tabelar(m, 240)), fim = (i) => G.movs[i].t0 + G.movs[i].D;
    for (let g = soUltima ? Math.max(1, grupos.length - 1) : 1; g < grupos.length; g++) {
      const A = grupos[g - 1], B = grupos[g], fimA = Math.max(...A.map(fim)), iniA = Math.min(...A.map((i) => G.movs[i].t0));
      const iniB = Math.min(...B.map((i) => G.movs[i].t0)), depois = manter ? B : grupos.slice(g).reduce((s, x) => s.concat(x), []);
      const orig = depois.map((i) => ({ i, t0: G.movs[i].t0, fim: fim(i) })), minD = Math.min(...B.map((i) => G.movs[i].D));
      const poe = (sobra) => { // sobra: segundos que B começa antes de A acabar
        const dx = fimA - sobra - iniB;
        orig.forEach((o) => { const m = G.movs[o.i]; if (manter) { const t0 = Math.min(o.t0 + dx, o.fim - 0.3); esticar(m, o.fim - t0); m.t0 = t0; } else m.t0 = o.t0 + dx; });
      };
      const mede = () => { const e = medir(G, montar(G, tab), 600).emendas; return e.length === grupos.length - 1 ? e[g - 1].continuidade : 100; };
      const minS = manter ? Math.max(0, fimA - Math.min(...B.map(fim)) + 0.3) : 0;
      const maxS = Math.max(minS, Math.min(0.68 * (fimA - iniA), manter ? Infinity : 0.85 * minD));
      let escolhido = minS;
      if (alvoPct > 0.5) {
        let ant = minS;
        escolhido = maxS;
        for (let s = 0; s <= 24; s++) {
          const x = minS + ((maxS - minS) * s) / 24;
          poe(x);
          if (mede() >= alvoPct) { let lo = ant, hi = x; for (let z = 0; z < 7; z++) { const mm = (lo + hi) / 2; poe(mm); if (mede() >= alvoPct) hi = mm; else lo = mm; } escolhido = hi; break; }
          ant = x;
        }
      }
      poe(Math.ceil(escolhido / q - 1e-6) * q);
      depois.forEach((i) => { const m = G.movs[i], f = fim(i), t0 = Math.max(0, Math.round(m.t0 / q) * q); if (manter) esticar(m, f - t0); m.t0 = t0; }); // quadro inteiro
    }
    return G;
  }

  // =====================================================================================================
  // 5. BIBLIOTECA
  // =====================================================================================================
  const FORMAS = {
    // da casa (as mesmas de estilo/tokens.json do Estúdio de Mapas)
    pico: { nome: 'Pico', grupo: 'Da casa', D: 3, bezier: [0.825, 0, 0.15, 1], uso: 'O padrão: objeto que troca de lugar, câmera que muda de enquadramento. Sai devagar, dispara e freia longo.' },
    pico_suave: { nome: 'Pico suave', grupo: 'Da casa', D: 2, bezier: [0.695, 0, 0.29, 1], uso: 'O Pico mais calmo: empurrão de câmera, giro, movimentos emendados.' },
    arranque_tardio: { nome: 'Arranque tardio', grupo: 'Da casa', D: 3, bezier: [1, 0, 0.75, 1], uso: 'Cresce e chega seco: saída de cena e corte no auge.' },
    freio_longo: { nome: 'Freio longo', grupo: 'Da casa', D: 3, bezier: [0.35, 0, 0, 1], uso: 'Dispara e assenta devagar: entrada de objeto, palavra, número.' },
    geo: { nome: 'Geo All Day', grupo: 'Da casa', D: 1.8, bezier: [0.37, 0, 0.33, 0.98], uso: 'Calmo e contínuo: deriva longa, câmera de mapa, fundo.' },
    easy_ease: { nome: 'Easy Ease', grupo: 'Clássicas', D: 3, bezier: [1 / 3, 0, 2 / 3, 1], uso: 'O F9 do After: neutro, para giro lento e mapa de documentário.' },
    suave: { nome: 'Suave', grupo: 'Clássicas', D: 3, bezier: [0.4, 0, 0.2, 1], uso: 'Interface e movimentos curtos.' },
    ease_in: { nome: 'Ease In', grupo: 'Clássicas', D: 3, bezier: [0.42, 0, 1, 1], uso: 'Só acelera: saída.' },
    ease_out: { nome: 'Ease Out', grupo: 'Clássicas', D: 3, bezier: [0, 0, 0.58, 1], uso: 'Começa rápido e freia: entrada.' },
    estalo: { nome: 'Estalo', grupo: 'Clássicas', D: 3, bezier: [0.16, 1, 0.3, 1], uso: 'Salta e assenta: só para peça pequena e rápida.' },
    passa_e_volta: { nome: 'Passa e volta', grupo: 'Clássicas', D: 3, bezier: [0.34, 1.56, 0.64, 1], uso: 'Passa uma vez do alvo, em Bézier. Para mais controle use a Mola.' },
    linear: { nome: 'Linear', grupo: 'Clássicas', D: 3, bezier: [1 / 3, 1 / 3, 2 / 3, 2 / 3], uso: 'Velocidade constante: rolagem e textura.' },
    avanca_e_respira: { nome: 'Avança e respira', grupo: 'Várias chaves', D: 6, K: [[0, 0, 0, 0, 0, 0.4], [3, 55, 12.5, 0.4, 12.5, 0.4], [6, 100, 0, 0.6, 0, 0]], uso: 'Atravessa a chave do meio sem parar.' },
    dois_picos: { nome: 'Dois picos', grupo: 'Várias chaves', D: 7, picos: 2, uso: 'Dois passos com parada no meio.' },
    tres_picos: { nome: 'Três picos', grupo: 'Várias chaves', D: 10, picos: 3, uso: 'Três passos secos encostados.' },
    segura_no_meio: { nome: 'Segura no meio', grupo: 'Várias chaves', D: 6, K: [[0, 0, 0, 0, 0, 0.825], [2.5, 50, 0, 0.85, 0, 0.4], [3.5, 50, 0, 0.4, 0, 0.825], [6, 100, 0, 0.85, 0, 0]], uso: 'Vai, espera 1 s e continua.' },
    freia_e_deriva: { nome: 'Freia e deriva', grupo: 'Várias chaves', D: 5, K: [[0, 0, 0, 0, 0, 0.7], [2.2, 80, 8, 0.5, 8, 0.5], [5, 100, 0, 0.45, 0, 0]], uso: 'Chega rápido a 80% e segue andando devagar.' },
    // molas que levam de A até B
    mola: { nome: 'Mola', grupo: 'Chega com mola', D: 0.9, fx: { efeito: 'mola', passa_pct: 12, balancos: 3, amortece_pct: 60, chega_em_pct: 42, recua_pct: 0 }, uso: 'A mola equilibrada: selo, cartão, ícone, botão.' },
    mola_discreta: { nome: 'Mola discreta', grupo: 'Chega com mola', D: 0.8, fx: { efeito: 'mola', passa_pct: 5, balancos: 2, amortece_pct: 65, chega_em_pct: 50, recua_pct: 0 }, uso: 'Texto, rótulo e o que precisa ser lido.' },
    mola_solta: { nome: 'Mola solta', grupo: 'Chega com mola', D: 1.2, fx: { efeito: 'mola', passa_pct: 24, balancos: 4, amortece_pct: 52, chega_em_pct: 28, recua_pct: 0 }, uso: 'O elemento de destaque da cena, um por vez.' },
    elastico: { nome: 'Elástico', grupo: 'Chega com mola', D: 1.5, fx: { efeito: 'mola', passa_pct: 38, balancos: 6, amortece_pct: 42, chega_em_pct: 17, recua_pct: 0 }, uso: 'Brincalhão: no máximo uma vez por vídeo.' },
    estilingue: { nome: 'Estilingue', grupo: 'Chega com mola', D: 1.1, fx: { efeito: 'mola', passa_pct: 12, balancos: 2, amortece_pct: 60, chega_em_pct: 58, recua_pct: 14 }, uso: 'Recua, dispara e passa: avião, míssil, seta que parte.' },
    pendulo: { nome: 'Pêndulo', grupo: 'Chega com mola', D: 2.4, fx: { efeito: 'mola', passa_pct: 62, balancos: 7, amortece_pct: 32, chega_em_pct: 11, recua_pct: 0 }, alvo: 'objeto', base: { y: 46, giro: 38 }, soma: { giro: -38 }, uso: 'Placa, medalha ou selo pendurado, no giro.' },
    quique: { nome: 'Quique', grupo: 'Chega com mola', D: 1.1, fx: { efeito: 'quique', altura_pct: 24, quiques: 3, amortece_pct: 72 }, alvo: 'objeto', base: { y: -14 }, soma: { y: 66 }, uso: 'Pino, caixa ou objeto que cai no mapa.' },
    // molas no lugar: o objeto volta para onde estava (e, no fim da fileira, duas de chegada mais específicas)
    toque: { nome: 'Toque', grupo: 'Balança no lugar', D: 0.5, fx: { efeito: 'toque', forca_pct: 100, balancos: 3, amortece_pct: 62, chega_em_pct: 18 }, alvo: 'objeto', base: {}, soma: { escala: 14 }, uso: 'A seta encosta no selo, um clique, uma batida da trilha.' },
    gelatina: { nome: 'Gelatina', grupo: 'Balança no lugar', D: 1.1, fx: { efeito: 'toque', forca_pct: 100, balancos: 6, amortece_pct: 35, chega_em_pct: 9 }, alvo: 'objeto', base: {}, soma: { escala: 16 }, uso: 'Balança mole: alerta, destaque, erro engraçado.' },
    tremor: { nome: 'Tremor', grupo: 'Balança no lugar', D: 0.6, fx: { efeito: 'tremor', forca_pct: 100, vezes: 9, amortece_pct: 90, semente: 1 }, alvo: 'camera', base: {}, soma: { x: 2.2, y: 2.4 }, uso: 'Impacto: explosão, porta, carimbo pesado. Força pequena.' },
    respiro: { nome: 'Respiro', grupo: 'Balança no lugar', D: 4, fx: { efeito: 'respiro', forca_pct: 100, ciclos: 1 }, alvo: 'objeto', base: {}, soma: { escala: 4 }, uso: 'Objeto parado que continua vivo.' },
    encaixe: { nome: 'Encaixe', grupo: 'Chega com mola', D: 0.7, fx: { efeito: 'mola', passa_pct: 4, balancos: 1, amortece_pct: 60, chega_em_pct: 70, recua_pct: 0 }, uso: 'Peça que trava no lugar: quebra-cabeça, território, aba.' },
    quique_leve: { nome: 'Quique leve', grupo: 'Chega com mola', D: 0.8, fx: { efeito: 'quique', altura_pct: 9, quiques: 2, amortece_pct: 72 }, alvo: 'objeto', base: { y: -14 }, soma: { y: 66 }, uso: 'Queda mais séria: moeda, carimbo, ficha.' },
  };
  const APELIDOS = { arranque: 'arranque_tardio', freio: 'freio_longo', easy: 'easy_ease', in: 'ease_in', out: 'ease_out', passa: 'passa_e_volta', tres: 'avanca_e_respira', p2: 'dois_picos', p3: 'tres_picos', segura: 'segura_no_meio', deriva: 'freia_e_deriva' };
  const semAcento = (t) => String(t).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_');
  let PELO_NOME = null; // "Mola discreta" → mola_discreta
  function idDe(nome) { // código da curva a partir do código, do apelido ou do nome escrito na tela
    const tem = (o) => Object.prototype.hasOwnProperty.call(o, nome);
    if (typeof nome !== 'string') return null;
    if (tem(FORMAS)) return nome;
    if (tem(APELIDOS)) return APELIDOS[nome];
    if (!PELO_NOME) { PELO_NOME = Object.create(null); [FORMAS, CONTINUOS].forEach((B) => Object.keys(B).forEach((id) => { PELO_NOME[semAcento(B[id].nome)] = id; PELO_NOME[id] = id; })); }
    return PELO_NOME[semAcento(nome)] || null;
  }
  const formaDe = (nome) => FORMAS[idDe(nome)] || null;

  // chaves de uma curva (nome, [x1,y1,x2,y2] ou { efeito }) esticadas para D segundos
  function chavesDe(f, D) {
    if (typeof f === 'string') {
      const b = /^cubic-bezier\(([^)]+)\)$/.exec(f.trim()), n = b && b[1].split(',').map(Number);
      const x = n && n.length === 4 && n.every(isFinite) ? { bezier: n } : formaDe(f);
      if (!x) throw new Error('curva desconhecida: ' + f);
      f = x;
    }
    if (Array.isArray(f)) f = { bezier: f };
    if (f.efeito) f = { fx: f };
    if (f.bezier) return chavesBezier(f.bezier, D);
    if (f.fx) { const fx = efeitoLimpo(f.fx); if (!fx) throw new Error('efeito desconhecido'); return [chave(0, 0, 0, 0, 0, 1 / 3), chave(D, noLugar(fx) ? 0 : 100, 0, 1 / 3, 0, 0, { fx })]; }
    if (f.picos) { const K = [], n = f.picos; for (let i = 0; i <= n; i++) K.push(chave((i * D) / n, (i * 100) / n, 0, i > 0 ? 0.85 : 0, 0, i < n ? 0.825 : 0)); return K; }
    if (f.K) { const r = D / f.D; return f.K.map((k) => chave(k[0] * r, k[1], k[2] / r, k[3], k[4] / r, k[5])); }
    throw new Error('curva sem forma');
  }

  const CONTINUOS = {
    uniao_sovietica: {
      nome: 'União Soviética', alvo: 'camera', mapa: { centro: [36, 49.5], zoom: 4.35, rumo: -8 },
      uso: 'A câmera da abertura da Crimeia: chega, gira, sai para o país inteiro e segue entrando devagar, sem parar em nenhuma emenda.',
      movs: [
        { nome: 'Chega na Crimeia', t0: 1.0, D: 2.6, curva: 'pico_suave', soma: { x: -2.4, y: 16.7, zoom: 1.85, giro: 32, inclinacao: 16 } },
        { nome: 'Gira com a seta', t0: 2.7, D: 2.5, curva: 'easy_ease', soma: { x: 4.4, y: -1.4, zoom: -0.1, giro: -60, inclinacao: 8 } },
        { nome: 'Sai para o país', t0: 4.2, D: 3.2, curva: 'pico_suave', soma: { x: 136.2, y: -152, zoom: -3.55, giro: 26, inclinacao: -22 } },
        { nome: 'Entra devagar', t0: 6.3, D: 5.2, curva: 'geo', soma: { x: 0.4, y: -0.7, zoom: 0.2, giro: 7, inclinacao: 2 } },
      ],
    },
    camera_3d: {
      nome: 'Câmera 3D', alvo: 'camera',
      uso: 'Feita a partir das medidas do Reel do @russodev (DHV6fHnvTTq): controles encadeados, o próximo começa antes de o anterior acabar.',
      movs: [
        { nome: 'Câmera', t0: 0, D: 2.95, curva: 'freio_longo', soma: { x: 100 } },
        { nome: 'Controle 1', t0: 1.67, D: 3.44, curva: [0.96, 0, 0.06, 1], soma: { zoom: -1.93 } },
        { nome: 'Controle 2', t0: 4.5, D: 4.08, curva: [0.64, 0, 0.3, 1], soma: { y: 225 } },
        { nome: 'Entra devagar', t0: 7.9, D: 7.7, curva: 'geo', soma: { zoom: 0.63 } },
      ],
    },
    tres_passos: {
      nome: 'Três passos', alvo: 'livre', uso: 'A→B→C→D sem parar em nenhum: serve para qualquer coisa que passa por pontos.',
      movs: [
        { nome: 'A → B', t0: 0, D: 1.5, curva: 'pico_suave', soma: { percurso: 100 } },
        { nome: 'B → C', t0: 1.0, D: 1.5, curva: 'pico_suave', soma: { percurso: 100 } },
        { nome: 'C → D', t0: 2.0, D: 1.5, curva: 'pico_suave', soma: { percurso: 100 } },
      ],
    },
    voo: {
      nome: 'Voo em camadas', alvo: 'camera', uso: 'Um voo só, com viagem, altura e giro em curvas separadas e uma deriva no fim.',
      movs: [
        { nome: 'Viagem', t0: 0, D: 3.4, curva: 'pico_suave', soma: { x: 150, y: -26 } },
        { nome: 'Sobe e desce', t0: 0, D: 3.4, curva: { efeito: 'toque', forca_pct: 100, balancos: 1, amortece_pct: 60, chega_em_pct: 50 }, soma: { zoom: -1.4 } },
        { nome: 'Giro', t0: 0.6, D: 3.8, curva: 'geo', soma: { giro: 24 } },
        { nome: 'Deriva', t0: 2.6, D: 4.4, curva: 'geo', soma: { zoom: 0.35 } },
      ],
    },
    impacto: {
      nome: 'Impacto', alvo: 'camera', uso: 'Aproxima, treme na chegada e continua entrando: bomba, queda, notícia forte.',
      movs: [
        { nome: 'Aproxima', t0: 0, D: 1.6, curva: 'pico', soma: { zoom: 1.5, giro: 6 } },
        { nome: 'Treme', t0: 0.86, D: 0.7, curva: 'tremor', soma: { x: 2, y: 2.2 } },
        { nome: 'Deriva', t0: 0.9, D: 4.6, curva: 'geo', soma: { zoom: 0.35, giro: 3 } },
      ],
    },
    selo: {
      nome: 'Selo com mola', alvo: 'objeto', base: { x: 50, y: 40, escala: 0, giro: -20, opacidade: 0 },
      uso: 'Entrada de selo, pino ou ícone: tamanho, posição e giro saem em quadros diferentes, então nada chega junto e duro.',
      movs: [
        { nome: 'Aparece', t0: 0, D: 0.2, curva: 'suave', soma: { opacidade: 100 } },
        { nome: 'Cresce', t0: 0, D: 0.9, curva: 'mola', soma: { escala: 100 } },
        { nome: 'Assenta', t0: 0.07, D: 0.9, curva: 'mola_discreta', soma: { y: 10 } },
        { nome: 'Endireita', t0: 0.13, D: 1.5, curva: { efeito: 'mola', passa_pct: 34, balancos: 5, amortece_pct: 45, chega_em_pct: 20, recua_pct: 0 }, soma: { giro: 20 } },
      ],
    },
    titulo: {
      nome: 'Título', alvo: 'objeto', base: { x: 50, y: 60, escala: 96, giro: 0, opacidade: 0 },
      uso: 'Texto que sobe com mola discreta e segue crescendo de leve enquanto é lido.',
      movs: [
        { nome: 'Aparece', t0: 0, D: 0.35, curva: 'suave', soma: { opacidade: 100 } },
        { nome: 'Sobe', t0: 0, D: 0.9, curva: 'mola_discreta', soma: { y: -10 } },
        { nome: 'Deriva', t0: 0.35, D: 4.4, curva: 'geo', soma: { escala: 5 } },
      ],
    },
    dispara_e_deriva: {
      nome: 'Dispara e deriva', alvo: 'objeto', base: { x: 18, y: 50 }, uso: 'Chega rápido e nunca congela: cartão, foto, número que fica na tela.',
      movs: [
        { nome: 'Dispara', t0: 0, D: 1.2, curva: 'pico', soma: { x: 58 } },
        { nome: 'Deriva', t0: 0.6, D: 4.4, curva: 'geo', soma: { x: 7, escala: 4 } },
      ],
    },
  };

  // gráfico interno a partir de um item da biblioteca
  function daBiblioteca(id) {
    if (!CONTINUOS[id] && !FORMAS[id]) id = idDe(id);
    const c = CONTINUOS[id];
    if (c) return { id, nome: c.nome, alvo: c.alvo, base: Object.assign({}, BASES[c.alvo], c.base), mapa: c.mapa || null, fps: 30, movs: c.movs.map((m) => novoMovimento(m.nome, m.t0, m.D, m.curva, m.soma)) };
    const f = formaDe(id), fid = id;
    if (!f) return null;
    const alvo = f.alvo || 'livre';
    return { id: fid, nome: f.nome, alvo, base: Object.assign({}, BASES[alvo], f.base), mapa: null, fps: 30, movs: [novoMovimento(f.nome, 0, f.D, fid, f.soma || { percurso: 100 })] };
  }
  function novoMovimento(nome, t0, D, curva, soma) {
    return { nome, t0, D, forma: typeof curva === 'string' ? curva : null, soma: Object.assign({}, soma), K: normalizar(chavesDe(curva, D)) };
  }

  // =====================================================================================================
  // 6. LER E ESCREVER o formato público (o que está no banco do artefato)
  // =====================================================================================================
  const ALVO_DE = { 'qualquer coisa': 'livre', livre: 'livre', objeto: 'objeto', 'câmera': 'camera', camera: 'camera' };
  function chaveDePublica(c) {
    const e = c.entrada || {}, s = c.saida || {}, tipo = c.tipo || 'bezier';
    const k = chave(num(c.t, 0), num(c.valor_pct, 0), num(e.vel, 0), num(e.infl_pct, 0) / 100, num(s.vel, 0), num(s.infl_pct, 0) / 100);
    if (tipo === 'linear' || tipo === 'auto') k.kind = tipo;
    if (tipo === 'hold') k.hold = true;
    if (typeof c.continua === 'boolean') k.cont = c.continua;
    if (c.chega_com) k.fx = efeitoLimpo(c.chega_com);
    return k;
  }
  function chavePublica(k, i, n) {
    const o = { t: arred(k.t, 4), valor_pct: arred(k.v, 3) };
    if (i > 0 && !(k.fx && !noLugar(k.fx))) o.entrada = { vel: arred(k.is, 3), infl_pct: arred(k.ii * 100, 2) };
    if (i > 0 && k.fx && !noLugar(k.fx) && Math.abs(k.is) > 1e-6) o.entrada = { vel: arred(k.is, 3), infl_pct: arred(k.ii * 100, 2) };
    if (i < n - 1) o.saida = { vel: arred(k.os, 3), infl_pct: arred(k.oi * 100, 2) };
    o.tipo = k.hold ? 'hold' : k.kind;
    if (i > 0 && i < n - 1) o.continua = !!k.cont;
    if (k.fx) o.chega_com = efeitoLimpo(k.fx);
    return o;
  }
  const chavesBoas = (K) => Array.isArray(K) && K.length >= 2 && K.length <= 200 && K.every((k, i) => k && ['t', 'v', 'is', 'ii', 'os', 'oi'].every((f) => typeof k[f] === 'number' && isFinite(k[f])) && (i === 0 || k.t > K[i - 1].t));
  // aceita: documento do editor (2), documento antigo (K e D), item da biblioteca, nome de curva. Devolve null se não entender.
  function ler(doc) { try { return lerDoc(doc); } catch (e) { return null; } }
  function lerDoc(doc) {
    if (typeof doc === 'string') return daBiblioteca(doc);
    if (!doc || typeof doc !== 'object') return null;
    const fps = [24, 25, 30, 60].includes(doc.fps) ? doc.fps : 30, txt = (s, n) => (typeof s === 'string' ? s : '').slice(0, n);
    if (Array.isArray(doc.movimentos)) {
      const alvo = ALVO_DE[doc.aplica_em] || 'livre', canais = CANAIS[alvo].map((c) => c[0]), movs = [];
      for (const m of doc.movimentos.slice(0, 16)) {
        const D = num(m.duracao_s, 1), t0 = Math.max(0, num(m.inicio_s, 0)), soma = {};
        if (!(D > 0)) return null;
        canais.forEach((c) => { if (m.soma && typeof m.soma[c] === 'number' && isFinite(m.soma[c])) soma[c] = m.soma[c]; });
        if (!Object.keys(soma).length) soma[canais[0]] = alvo === 'livre' ? 100 : 0;
        let K = Array.isArray(m.chaves) ? m.chaves.map(chaveDePublica) : null;
        const nomeada = formaDe(m.curva) ? idDe(m.curva) : null;
        if (!K) K = chavesDe(nomeada || m.curva || 'pico_suave', D);
        if (!chavesBoas(K)) return null;
        movs.push({ nome: txt(m.nome, 40) || 'Movimento ' + (movs.length + 1), t0, D, forma: nomeada, soma, K: normalizar(K) });
      }
      if (!movs.length) return null;
      const base = Object.assign({}, BASES[alvo]);
      canais.forEach((c) => { if (doc.comeca_em && typeof doc.comeca_em[c] === 'number' && isFinite(doc.comeca_em[c])) base[c] = doc.comeca_em[c]; });
      const mp = doc.mapa && Array.isArray(doc.mapa.centro) && doc.mapa.centro.every((x) => typeof x === 'number' && isFinite(x)) ? { centro: doc.mapa.centro.slice(0, 2), zoom: num(doc.mapa.zoom, 4), rumo: num(doc.mapa.rumo, 0) } : null;
      return { id: typeof doc.preset === 'string' ? doc.preset : null, nome: txt(doc.nome, 40), alvo, base, mapa: mp, fps, movs };
    }
    const K = chavesBoas(doc.K) ? doc.K.map((k) => Object.assign(chave(k.t, k.v, k.is, k.ii, k.os, k.oi), { cont: k.cont !== false, kind: ['bezier', 'linear', 'auto'].includes(k.kind) ? k.kind : 'bezier', hold: !!k.hold })) : Array.isArray(doc.chaves) ? doc.chaves.map(chaveDePublica) : null;
    if (!K || !chavesBoas(K)) return null;
    const D = num(doc.D, num(doc.duracao_s, K[K.length - 1].t));
    if (!(D > 0)) return null;
    return { id: null, nome: txt(doc.nome, 40), alvo: 'livre', base: { percurso: 0 }, mapa: null, fps, movs: [{ nome: txt(doc.nome, 40) || 'Movimento 1', t0: 0, D, forma: null, soma: { percurso: 100 }, K: normalizar(K) }] };
  }
  // cubic-bezier equivalente, quando a curva tem só duas chaves e nenhum efeito
  function bezierDe(K) {
    if (K.length !== 2 || K[0].hold || K[1].fx) return null;
    const dv = K[1].v - K[0].v, w = K[1].t - K[0].t;
    if (Math.abs(dv) < 1e-6) return null;
    return [K[0].oi, (K[0].os * K[0].oi * w) / dv, 1 - K[1].ii, 1 - (K[1].is * K[1].ii * w) / dv].map((x) => arred(x, 3));
  }
  // números para quem usa mola física (Framer Motion, React Spring) ou a expressão clássica do After
  function fisicaDe(fx, D) {
    if (!fx || (fx.efeito !== 'mola' && fx.efeito !== 'toque')) return null;
    const c = par(fx, 'chega_em_pct') / 100, n = par(fx, 'balancos'), b = balanco(n, par(fx, 'amortece_pct') / 100);
    const meia = ((1 - c) * D * PI) / (fx.efeito === 'mola' ? b.fim : b.fim - b.pico), wd = PI / meia, s = b.L / meia;
    return { frequencia_hz: arred(1 / (2 * meia), 2), decaimento: arred(s, 2), massa: 1, rigidez: arred(wd * wd + s * s, 1), atrito: arred(2 * s, 2) };
  }
  function nomeDaCurva(m) {
    if (m.forma && formaDe(m.forma)) return formaDe(m.forma).nome;
    const fx = m.K.length === 2 ? m.K[1].fx : null;
    return fx ? EFEITOS[fx.efeito].nome + ' ajustada' : m.K.length > 2 ? 'curva de ' + m.K.length + ' chaves' : 'curva própria';
  }
  const sinal = (x, c) => (x > 0 ? '+' : x < 0 ? '−' : '') + virg(Math.abs(x), c);
  const casas = (x) => (Math.abs(x) >= 10 || Math.abs(x - Math.round(x)) < 0.005 ? 0 : Math.abs(x * 10 - Math.round(x * 10)) < 0.05 ? 1 : 2);
  function fraseSoma(alvo, soma) {
    const un = { percurso: ' %', x: ' %', y: ' %', escala: ' %', opacidade: ' %', zoom: ' níveis', giro: '°', inclinacao: '°' };
    return CANAIS[alvo].filter((c) => soma[c[0]]).map((c) => c[1].toLowerCase() + ' ' + sinal(soma[c[0]], casas(soma[c[0]])) + un[c[0]]).join(', ');
  }
  function fraseEfeito(fx) {
    const b = balancosDe(fx), l = b.slice(0, 4).map((x) => sinal(x[1], Math.abs(x[1]) < 3 ? 1 : 0) + ' %').join(', ') + (b.length > 4 ? '…' : '');
    if (fx.efeito === 'mola') return (fx.recua_pct > 0 ? 'recua ' + virg(fx.recua_pct) + ' %, ' : '') + 'chega no alvo a ' + virg(par(fx, 'chega_em_pct')) + ' % do tempo' + (b.length ? ', balança ' + l + ' e assenta exato' : ' e assenta exato');
    if (fx.efeito === 'quique') return 'bate no alvo a ' + virg(arcos(fx).T * 100) + ' % do tempo e quica ' + b.filter((x) => x[1] < 0).map((x) => virg(-x[1], -x[1] < 3 ? 1 : 0) + ' %').join(', ') + ' de altura';
    if (fx.efeito === 'toque') return 'vai ao máximo a ' + virg(par(fx, 'chega_em_pct')) + ' % do tempo, balança e volta para onde estava';
    if (fx.efeito === 'tremor') return 'treme ' + virg(par(fx, 'vezes')) + ' vezes, perde ' + virg(par(fx, 'amortece_pct')) + ' % da força e para onde estava';
    return 'vai e volta ' + virg(par(fx, 'ciclos')) + (par(fx, 'ciclos') === 1 ? ' vez' : ' vezes') + ', sem emenda';
  }
  function descrever(G, g, med) {
    g = g || montar(G); med = med || medir(G, g);
    const um = G.movs.length === 1, seg = (x) => virg(x, 2).replace(/,?0+$/, '') + ' s';
    const linhas = G.movs.map((m, i) => {
      const q = med.movs[i], fx = m.K.length === 2 ? m.K[1].fx : null, partes = [];
      partes.push((um ? (G.nome || nomeDaCurva(m)) + ', ' + seg(m.D) : i + 1 + '. ' + m.nome + ': de ' + seg(m.t0) + ' a ' + seg(m.t0 + m.D) + ', ' + nomeDaCurva(m)));
      if (G.alvo !== 'livre' || !um) partes.push('soma ' + (fraseSoma(G.alvo, m.soma) || 'nada'));
      if (fx) partes.push(fraseEfeito(fx));
      m.K.forEach((k, j) => { if (k.fx && m.K.length > 2) partes.push('chega na chave ' + (j + 1) + ' com ' + EFEITOS[k.fx.efeito].nome.toLowerCase() + ' (' + fraseEfeito(k.fx) + ')'); });
      if (!fx || !noLugar(fx)) partes.push(q.constante ? 'velocidade constante de ' + virg(q.pico) + ' %/s' : 'pico de ' + virg(q.pico) + ' %/s a ' + virg(q.pico_pct) + ' % do tempo');
      return partes.join('; ') + '.';
    });
    if (um) return linhas[0];
    const un = G.alvo === 'livre' ? ' %/s' : ' % da tela/s';
    const em = med.emendas.map((e) => e.de + 1 + '→' + (e.para + 1) + ' ' + e.estado + ' (' + (e.sobrepoe >= 0 ? 'sobrepõe ' + seg(e.sobrepoe) : 'buraco de ' + seg(-e.sobrepoe)) + ', vale ' + virg(e.vale, e.vale < 10 ? 1 : 0) + un + ', ' + virg(e.continuidade) + ' % do pico menor)');
    return (G.nome ? G.nome + ': ' : '') + G.movs.length + ' movimentos somados em ' + seg(g.duracao) + '. ' + linhas.join(' ') + (em.length ? ' Emendas: ' + em.join('; ') + '.' : '');
  }
  const UNIDADES = {
    livre: { percurso: '% do percurso: 0 = começo, 100 = fim. Troque pela sua unidade.' },
    objeto: { x: '% da largura do quadro, no centro do objeto (0 = borda esquerda)', y: '% da altura do quadro, no centro do objeto (0 = topo)', escala: '% do tamanho original', giro: 'graus', opacidade: '%' },
    camera: { x: '% da largura da tela, medido no zoom do começo do movimento (positivo = câmera vai para leste, a direita do mapa sem giro)', y: '% da altura da tela, idem (positivo = câmera vai para sul)', zoom: 'níveis: +1 dobra o tamanho', giro: 'graus somados ao rumo (bearing), sentido horário', inclinacao: 'graus somados à inclinação (pitch)' },
  };
  // a regra vai junto com os números: quem recebe só o documento (colado numa conversa, por exemplo) consegue refazer o movimento
  const COMO_LER = 'valor(t) = comeca_em + Σ soma × p(t), um termo por movimento, mesmo quando se sobrepõem. p(t) é o progresso dele: 0 antes de inicio_s, 1 depois de fim_s e, no meio, segue cubic_bezier ou chaves. Com mola (chega_com), p passa de 1 e volta; se ela balança no lugar, p sai de 0 e volta a 0. vel e pico são % do percurso do próprio movimento por segundo. amostras traz o valor pronto de cada quadro (t = índice ÷ amostras.fps): use para conferir ou para não calcular nada.';
  const COMO_LER_CAMERA = ' Câmera: comeca_em é quanto ela já andou (0 = onde ela está); some ao centro, zoom e rumo do seu mapa. zoom, giro e inclinacao somam com p(t). x e y não: a posição anda na medida do zoom, então x(t) = comeca_em.x + Σ soma.x × xy.fator × xy.passo, com o xy de cada movimento (y igual); xy.fator desconta o zoom que os movimentos anteriores já deram. Em coordenadas de Mercator de 0 a 1: centro_x = centro_x0 + x/100 × 1920 ÷ (512 × 2^zoom0), centro_y = centro_y0 + y/100 × 1080 ÷ (512 × 2^zoom0), zoom0 = zoom do mapa no começo, num quadro de 1920 × 1080. mapa é só o enquadramento da prévia do editor.';
  function escrever(G, op) {
    op = op || {};
    const g = montar(G), med = medir(G, g), um = G.movs.length === 1;
    const doc = {
      formato: 'editor-de-curvas/2', nome: G.nome || '', resumo: descrever(G, g, med), como_ler: COMO_LER + (G.alvo === 'camera' ? COMO_LER_CAMERA : ''), aplica_em: ALVOS[G.alvo], duracao_s: arred(g.duracao, 4), fps: G.fps,
      comeca_em: Object.assign({}, g.base), unidades: UNIDADES[G.alvo],
      movimentos: G.movs.map((m, i) => {
        const n = m.K.length, b = bezierDe(m.K), o = { nome: m.nome, inicio_s: arred(m.t0, 4), duracao_s: arred(m.D, 4), fim_s: arred(m.t0 + m.D, 4) };
        if (m.forma) o.curva = m.forma;
        if (b) o.cubic_bezier = 'cubic-bezier(' + b.join(', ') + ')';
        o.soma = Object.assign({}, m.soma);
        if (G.alvo === 'camera' && (m.soma.x || m.soma.y)) o.xy = g.passoDaViagem(i);
        o.chaves = m.K.map((k, j) => chavePublica(k, j, n));
        const fx = n === 2 ? m.K[1].fx : null, q = med.movs[i];
        o.medido = { pico_pct_por_s: arred(q.pico, 1), pico_em_pct_do_tempo: arred(q.pico_pct, 1) };
        if (fx) { o.medido.balancos = balancosDe(fx).map((x) => ({ t: arred(x[0] * m.D, 3), desvio_pct: x[1] })); const f = fisicaDe(fx, m.D); if (f) o.medido.equivalente_fisico = f; }
        return o;
      }),
    };
    if (G.mapa) doc.mapa = G.mapa;
    if (!um) {
      doc.emendas = med.emendas.map((e) => ({ de: e.de + 1, para: e.para + 1, estado: e.estado, sobrepoe_s: arred(e.sobrepoe, 3), continuidade_pct: arred(e.continuidade, 1), vale: arred(e.vale, 2), vale_em_s: arred(e.vale_t, 3) }));
      doc.velocidade = { unidade: G.alvo === 'livre' ? '% do percurso por segundo' : G.alvo === 'camera' ? 'quanto a imagem anda na tela, em % da largura por segundo: posição, zoom e giro juntos' : 'quanto o objeto anda, em % da largura por segundo: posição, tamanho e giro juntos', pico: arred(med.pico, 1), pico_em_s: arred(med.pico_t, 3), menor_entre_os_picos: med.menor === null ? null : arred(med.menor, 2) };
    } else { // campos da primeira versão, para quem já lia assim
      const m = G.movs[0];
      doc.chaves = doc.movimentos[0].chaves;
      doc.pico = { vel: arred(med.movs[0].pico, 3), em_pct: Math.round(med.movs[0].pico_pct) };
      if (doc.movimentos[0].cubic_bezier) doc.cubic_bezier = doc.movimentos[0].cubic_bezier;
      if (m.K[m.K.length - 1].v === 100 || noLugar(m.K[1].fx)) doc.css = cssDe((u) => g.movs[0].p(m.t0 + u * m.D), 40);
    }
    if (op.amostras !== false) {
      let fps = Math.min(G.fps, 30);
      while (g.duracao * fps > (op.quadros || 360) && fps > 5) fps = fps === 30 ? 15 : fps > 10 ? 10 : 5;
      const Q = g.quadros(fps), usados = CANAIS[G.alvo].map((c) => c[0]).filter((c) => G.movs.some((m) => m.soma[c])), a = { fps, quadros: Q.length };
      usados.forEach((c) => { a[c] = Q.map((q) => q[c]); });
      a.velocidade = Q.map((q) => q.velocidade);
      doc.amostras = a;
    }
    return doc;
  }

  // =====================================================================================================
  // 7. SAÍDAS para outros programas
  // =====================================================================================================
  function ease(curva) { // nome, [x1,y1,x2,y2] ou { efeito } → função 0→1
    const c = compilarMovimento({ t0: 0, D: 1, K: normalizar(chavesDe(curva, 1)) });
    return (u) => c.p(u);
  }
  function cssDe(p, n) { // pontos onde a curva mais dobra
    const N = 400, L = [];
    for (let i = 0; i <= N; i++) L.push([i / N, p(i / N)]);
    const fica = [0, N];
    while (fica.length < n) {
      let pior = 0, ip = -1;
      fica.sort((a, b) => a - b);
      for (let k = 1; k < fica.length; k++) {
        const a = L[fica[k - 1]], b = L[fica[k]];
        for (let i = fica[k - 1] + 1; i < fica[k]; i++) { const e = Math.abs(L[i][1] - (a[1] + ((b[1] - a[1]) * (L[i][0] - a[0])) / (b[0] - a[0]))); if (e > pior) { pior = e; ip = i; } }
      }
      if (ip < 0 || pior < 0.0008) break;
      fica.push(ip);
    }
    fica.sort((a, b) => a - b);
    return 'linear(' + fica.map((i) => arred(L[i][1], 4) + (i === 0 || i === N ? '' : ' ' + arred(L[i][0] * 100, 2) + '%')).join(', ') + ')';
  }
  const css = (curva, n) => cssDe(ease(curva), n || 40);
  function after(curva) { // expressão para uma propriedade com 2 keyframes (o valor de partida e o de chegada)
    const K = normalizar(chavesDe(curva, 1)), fx = K.length === 2 ? K[1].fx : null, b = bezierDe(K);
    if (b) return '// sem expressão: no Editor de Gráfico, velocidade 0 nas duas chaves\n// influência de saída ' + virg(b[0] * 100, 1) + '%, influência de entrada ' + virg((1 - b[2]) * 100, 1) + '%';
    if (!fx) throw new Error('after: só para curvas de duas chaves');
    const cab = 'a=key(1);b=key(2);u=clamp((time-a.time)/(b.time-a.time),0,1);\nfunction S(x){x=clamp(x,0,1);return x*x*x*(x*(6*x-15)+10);}\nfunction J(v,g){k=-g/2;h=4*v;return Math.min(1,k>1e-9?(-h+Math.sqrt(h*h+40*k))/(2*k):(h>0?10/h:1));}\nfunction G(s,z,v,g){return s*s*(z/2+s*(10-4*v-(3*z-g)/2+s*(-15+7*v+(3*z-2*g)/2+s*(6-3*v-(z-g)/2))));}\n';
    const f = efeitoLimpo(fx), osc = 'L=-Math.log(1-d);th=Math.atan2(Math.PI,L);nr=Math.sin(th)*Math.exp(-L*th/Math.PI);ul=th+(n-1)*Math.PI;fi=(n+0.5)*Math.PI;\nfunction C0(z){return Math.sin(z)*Math.exp(-L*z/Math.PI)/nr;}\nfunction B(z){if(z<=ul)return C0(z);s2=Math.min(1,(z-ul)/(fi-ul));k2=Math.max(-20,-(1+L*L/(Math.PI*Math.PI))*(fi-ul)*(fi-ul));return C0(ul)*(1-S(s2)+k2/2*s2*s2*Math.pow(1-s2,3));}\n';
    if (f.efeito === 'mola') return '// ' + EFEITOS.mola.nome + ': passa ' + f.passa_pct + '%, ' + f.balancos + ' balanços, amortece ' + f.amortece_pct + '%, chega em ' + f.chega_em_pct + '%\n' + cab +
      'P=' + f.passa_pct / 100 + ';n=' + f.balancos + ';d=' + f.amortece_pct / 100 + ';c=' + f.chega_em_pct / 100 + ';r=' + f.recua_pct / 100 + ';\n' + osc +
      'w=fi/(1-c);vc=P/nr*w;fc=-2*L/Math.PI*w*vc;q=r>0?c*0.58:c;q=q*J(vc*q/(1+r),fc*q*q/(1+r));ca=c-q;\n' +
      'if(u<=0)p=0;else if(u>=1)p=1;else if(u<ca){s=u/ca;p=-r*s*s*s*(4-3*s);}else if(u<c)p=-r+(1+r)*G((u-ca)/q,r>0?12*r*q*q/(ca*ca*(1+r)):0,vc*q/(1+r),fc*q*q/(1+r));else p=1+P*B(w*(u-c));\n' +
      'add(a.value,mul(sub(b.value,a.value),p))';
    if (f.efeito === 'quique') { const x = arcos(f); return '// Quique: altura ' + f.altura_pct + '%, ' + f.quiques + ' quiques, amortece ' + f.amortece_pct + '%\n' + cab + 'T=' + arred(x.T, 6) + ';A=' + JSON.stringify(x.A.map((q) => [arred(q.c, 6), arred(q.w, 6), arred(q.h, 6)])) + ';p=u<T?u*u/(T*T):1;\nif(u>=T&&u<1)for(i=0;i<A.length;i++)if(u<=A[i][0]+A[i][1]){z=(u-A[i][0])/A[i][1];p=1-A[i][2]*(1-z*z);break;}\nadd(a.value,mul(sub(b.value,a.value),p))'; }
    if (f.efeito === 'toque') return '// Toque no lugar: keyframe 1 = valor parado, keyframe 2 = valor no auge\n' + cab + 'n=' + f.balancos + ';d=' + f.amortece_pct / 100 + ';c=' + f.chega_em_pct / 100 + ';\n' + osc + 'w=(fi-th)/(1-c);g1=-(1+L*L/(Math.PI*Math.PI))*w*w;q=c*J(0,g1*c*c);\nif(u<=c-q||u>=1)p=0;else if(u<c)p=G((u-c+q)/q,0,0,g1*q*q);else p=B(th+w*(u-c));\nadd(a.value,mul(sub(b.value,a.value),p*' + f.forca_pct / 100 + '))';
    throw new Error('after: use as amostras por quadro para ' + f.efeito);
  }

  // curva equilibrada para a duração e o canal: balanço que dá para ver, sem virar desenho animado
  function equilibrar(fx, D, alvo, soma) {
    const o = efeitoLimpo(fx), canal = Object.keys(soma || {}).filter((c) => soma[c]), so = (c) => canal.length === 1 && canal[0] === c;
    if (!o) return fx;
    const quantos = (tempo, cada, max) => lim(Math.floor(tempo / cada), 1, max);
    if (o.efeito === 'mola') { o.passa_pct = alvo === 'camera' ? 3 : so('giro') ? 22 : so('opacidade') ? 0 : so('escala') ? 10 : 12; o.amortece_pct = 60; o.chega_em_pct = 42; o.recua_pct = o.recua_pct > 0 ? 12 : 0; o.balancos = alvo === 'camera' ? 1 : quantos(D * 0.58 - 0.07, 0.14, 3); }
    if (o.efeito === 'quique') { o.altura_pct = 22; o.amortece_pct = 72; o.quiques = quantos(D, 0.35, 3); }
    if (o.efeito === 'toque') { o.amortece_pct = 62; o.chega_em_pct = 16; o.balancos = quantos(D * 0.84 - 0.01, 0.13, 3); }
    if (o.efeito === 'tremor') { o.amortece_pct = 90; o.vezes = lim(Math.round(D * 14), 3, 40); }
    if (o.efeito === 'respiro') o.ciclos = lim(Math.round(D / 4), 1, 12);
    return o;
  }
  // em que faixa a mola está: [palavra, 0..2]
  function temperamento(fx, soma) {
    if (!fx) return null;
    const C2 = Object.keys(soma || {}).filter((c) => soma[c]), folga = C2.length && C2.every((c) => c === 'giro') ? 2.2 : 1; // giro aguenta mais balanço
    const n = (fx.efeito === 'mola' ? Math.max(par(fx, 'passa_pct') / 15, par(fx, 'balancos') / 3.5, par(fx, 'recua_pct') / 16) : fx.efeito === 'quique' ? Math.max(par(fx, 'altura_pct') / 26, par(fx, 'quiques') / 3.5) : fx.efeito === 'toque' ? Math.max(par(fx, 'balancos') / 3.5, (1 - par(fx, 'amortece_pct') / 100) / 0.5) : 0.5) / folga;
    return n <= 1.01 ? 'equilibrada' : n <= 2 ? 'solta' : 'exagerada';
  }

  return {
    versao: 2, EFEITOS, FORMAS, CONTINUOS, CANAIS, ALVOS, BASES, UNIDADES, ESTADOS,
    abrir(doc) { const G = ler(doc); if (!G) throw new Error('não entendi este gráfico'); return montar(G); },
    ler, escrever, montar, medir, descrever, daBiblioteca, novoMovimento, chavesDe, normalizar, compilarMovimento, tabelar, daTabela, blocos, esticar, copiar, sobrepor,
    emendar(doc, continuidade, manterChegadas) { return escrever(sobrepor(ler(doc), num(continuidade, 40), manterChegadas !== false)); },
    ease, css, after, bezierDe, fisicaDe, balancosDe, progressoDoEfeito, efeitoLimpo, equilibrar, temperamento, noLugar, nomeDaCurva, fraseSoma, fraseEfeito, arcos, balanco, formaDe, idDe,
  };
});
