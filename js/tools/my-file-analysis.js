// ================= 내 파일로 분석 (브라우저 안에서 계산, 파일은 밖으로 안 보냄) =================
const AN = {mode: 'bulk', bulk: null, sc: null, vcf: null, res: {}};
const AN_MODES = [['bulk', 'Bulk RNA-seq 카운트 표'], ['sc', '단일세포 행렬'], ['vcf', 'VCF 변이']];
const anSleep = () => new Promise(r => setTimeout(r, 15));
function anRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function anNorm(R) { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function anGamma(R, k) { if (k < 1) return anGamma(R, k + 1) * Math.pow(R(), 1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = anNorm(R); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = R(); if (Math.log(u) < .5 * x * x + d - d * v + d * Math.log(v)) return d * v; } }
function anPois(R, l) { if (l < 30) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= R(); } while (p > L); return k - 1; } return Math.max(0, Math.round(l + Math.sqrt(l) * anNorm(R))); }
function anNB(R, mu, a) { return mu <= 0 ? 0 : anPois(R, a > 0 ? anGamma(R, 1 / a) * mu * a : mu); }
function anErfc(x) { const z = Math.abs(x), t = 1 / (1 + .5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; }
function anBH(p) { const idx = p.map((v, i) => [v, i]).filter(x => isFinite(x[0])).sort((a, b) => a[0] - b[0]), m = idx.length, out = p.map(() => NaN); let mn = 1; for (let k = m - 1; k >= 0; k--) { mn = Math.min(mn, idx[k][0] * m / (k + 1)); out[idx[k][1]] = mn; } return out; }
function anMedian(a) { const s = Float64Array.from(a).sort(), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
function anJacobi(A, n) { // 대칭 행렬 고윳값 분해
  const V = Array.from({length: n}, (_, i) => Array.from({length: n}, (_, j) => +(i === j))), a = A.map(r => r.slice());
  for (let sw = 0; sw < 60; sw++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const kp = a[k][p], kq = a[k][q]; a[k][p] = c * kp - s * kq; a[k][q] = s * kp + c * kq; }
      for (let k = 0; k < n; k++) { const pk = a[p][k], qk = a[q][k]; a[p][k] = c * pk - s * qk; a[q][k] = s * pk + c * qk; }
      for (let k = 0; k < n; k++) { const vp = V[k][p], vq = V[k][q]; V[k][p] = c * vp - s * vq; V[k][q] = s * vp + c * vq; } } }
  const ord = [...Array(n).keys()].sort((x, y) => a[y][y] - a[x][x]);
  return {val: ord.map(i => a[i][i]), vec: ord.map(i => V.map(r => r[i]))};
}

// ---------- 파일 읽기 ----------
function anParseMatrix(text, F32) {
  const lines = text.split(/\r?\n/).filter(l => l && l[0] !== '#');
  if (lines.length < 2) throw new Error('줄이 2줄보다 적음');
  const dl = lines[0].includes('\t') ? '\t' : lines[0].includes(',') ? ',' : /\s+/;
  const clean = s => s.trim().replace(/^"|"$/g, '');
  let head = lines[0].split(dl).map(clean); const n1 = lines[1].split(dl).length;
  if (head.length === n1 - 1) head = ['gene', ...head];
  const skip = new Set(head.map((h, i) => i > 0 && /^(chr|start|end|strand|length|gene_?name|description|biotype)$/i.test(h) ? i : -1).filter(i => i > 0));
  const cols = head.map((h, i) => i).filter(i => i > 0 && !skip.has(i)), samples = cols.map(i => head[i]);
  const genes = [], rows = []; let nonInt = 0, neg = 0;
  for (let r = 1; r < lines.length; r++) { const c = lines[r].split(dl), g = clean(c[0]); if (!g || g.startsWith('__')) continue;
    const v = cols.map(i => { const x = +c[i]; if (!isFinite(x)) return 0; if (x < 0) neg++; if (x % 1) nonInt++; return x; }); genes.push(g); rows.push(v); }
  const M = new (F32 ? Float32Array : Float64Array)(genes.length * samples.length);
  rows.forEach((v, g) => v.forEach((x, j) => M[g * samples.length + j] = x));
  return {genes, samples, M, nonInt, neg, skipped: [...skip].map(i => head[i])};
}
function anTranspose(D) { const G = D.genes.length, S = D.samples.length, M = new D.M.constructor(G * S); for (let g = 0; g < G; g++) for (let j = 0; j < S; j++) M[j * G + g] = D.M[g * S + j]; return {...D, genes: D.samples, samples: D.genes, M}; }

// ---------- 예시 파일 (합성 데이터) ----------
function anExampleBulk() {
  const R = anRng(7), G = 3000, sm = ['ctrl_1', 'ctrl_2', 'ctrl_3', 'treat_1', 'treat_2', 'treat_3'], sf = [.8, 1.1, 1, 1.25, .9, 1.05];
  let t = 'gene_id\t' + sm.join('\t') + '\n';
  for (let g = 0; g < G; g++) { const base = Math.exp(1 + anNorm(R) * 1.8 + 2.5), a = .02 + 1 / Math.max(base, 1) * .5;
    const fc = g < 120 ? 2 + R() * 4 : g < 240 ? 1 / (2 + R() * 4) : 1;
    t += 'Gene_' + String(g + 1).padStart(4, '0') + '\t' + sm.map((s, j) => anNB(R, base * sf[j] * (j >= 3 ? fc : 1), a)).join('\t') + '\n'; }
  return t;
}
function anExampleSc() {
  const R = anRng(11), types = [['T세포', ['CD3E', 'CD3D', 'CD2', 'TRAC', 'IL7R']], ['B세포', ['MS4A1', 'CD79A', 'CD19', 'CD79B']], ['단핵구', ['LYZ', 'CD14', 'CD68', 'S100A8', 'FCN1']], ['NK세포', ['NKG7', 'GNLY', 'KLRD1', 'PRF1']], ['상피세포', ['EPCAM', 'KRT19', 'KRT8', 'KRT18']]];
  const genes = [...types.flatMap(x => x[1]), 'MT-CO1', 'MT-ND1', 'MT-CYB', ...Array.from({length: 380}, (_, i) => 'Gene_' + String(i + 1).padStart(3, '0'))];
  const nC = 900, cells = [], lab = []; for (let i = 0; i < nC; i++) { const k = Math.floor(R() * types.length); lab.push(k); cells.push('cell_' + (i + 1)); }
  const base = genes.map(() => Math.exp(anNorm(R) * 1.2 - 1.2)), prog = genes.map((g, i) => i >= 24 ? Math.floor(R() * 8) : -1);
  let t = 'gene\t' + cells.join('\t') + '\n';
  genes.forEach((g, gi) => { const mk = types.findIndex(x => x[1].includes(g)), mt = g.startsWith('MT-');
    t += g + '\t' + lab.map((k, i) => { const lib = .6 + R() * .9; let mu = base[gi] * lib; if (mk === k) mu = 6 * lib; else if (mk >= 0) mu = .05 * lib; if (mt) mu = (i % 37 === 0 ? 25 : 1.5) * lib; if (prog[gi] === k) mu *= 4; return anNB(R, mu, .3); }).join('\t') + '\n'; });
  return t;
}
function anExampleVcf() {
  const R = anRng(5), ch = ['1', '2', '3', '5', '7', '12', '17', '19'], b = 'ACGT';
  let v = '##fileformat=VCFv4.2\n##reference=GRCh38\n##source=합성예시\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tTUMOR\n';
  const rec = [];
  for (let i = 0; i < 400; i++) { const c = ch[Math.floor(R() * ch.length)], p = 1e6 + Math.floor(R() * 9e7); let r = b[Math.floor(R() * 4)], a = b[Math.floor(R() * 4)];
    if (R() < .45) { r = R() < .5 ? 'C' : 'G'; a = r === 'C' ? 'T' : 'A'; } if (a === r) a = b[(b.indexOf(r) + 1) % 4];
    if (R() < .08) a = r + 'AG'.slice(0, 1 + Math.floor(R() * 2)); else if (R() < .06) r = r + 'T';
    rec.push([c, p, r, a, R() < .9 ? 'PASS' : 'LowQual', R() < .3 ? '1/1' : '0/1']); }
  [['12', 25245350, 'C', 'T'], ['17', 7675088, 'C', 'T'], ['3', 179234297, 'A', 'G']].forEach(([c, p, r, a]) => rec.push([c, p, r, a, 'PASS', '0/1']));
  rec.sort((x, y) => ch.indexOf(x[0]) - ch.indexOf(y[0]) || x[1] - y[1]);
  rec.forEach(([c, p, r, a, f, gt]) => v += `chr${c}\t${p}\t.\t${r}\t${a}\t${(30 + R() * 200).toFixed(0)}\t${f}\tDP=${20 + Math.floor(R() * 80)}\tGT\t${gt}\n`);
  return v;
}

// ---------- 그림 (canvas) ----------
const AN_COL = ['#1a6fe0', '#e8590c', '#2f9e44', '#9c36b5', '#c2255c', '#0c8599', '#f08c00', '#5c7cfa', '#868e96', '#d6336c', '#37b24d', '#495057'];
function anScatter(cv, pts, o) {
  const W = cv.width = cv.clientWidth * 2, H = cv.height = (o.h || 300) * 2, x = cv.getContext('2d'); cv.style.height = (o.h || 300) + 'px'; x.scale(2, 2);
  const w = W / 2, h = H / 2, L = 52, B = 38, T = 12, Rm = 12; if (!pts.length) return;
  let x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y));
  if (o.x0 != null) x0 = o.x0; if (o.y0 != null) y0 = o.y0; const px = (x1 - x0) * .05 || 1, py = (y1 - y0) * .05 || 1; x0 -= px; x1 += px; y0 -= o.y0 != null ? 0 : py; y1 += py;
  const X = v => L + (v - x0) / (x1 - x0) * (w - L - Rm), Y = v => h - B - (v - y0) / (y1 - y0) * (h - B - T);
  x.strokeStyle = '#cbd5e1'; x.fillStyle = '#64748b'; x.font = '11px sans-serif'; x.strokeRect(L, T, w - L - Rm, h - B - T);
  for (let i = 0; i <= 4; i++) { const vx = x0 + (x1 - x0) * i / 4, vy = y0 + (y1 - y0) * i / 4; x.textAlign = 'center'; x.fillText(+vx.toFixed(1), X(vx), h - B + 14); x.textAlign = 'right'; x.fillText(+vy.toFixed(1), L - 5, Y(vy) + 4); }
  x.textAlign = 'center'; x.fillText(o.xl, L + (w - L - Rm) / 2, h - 6); x.save(); x.translate(12, T + (h - B - T) / 2); x.rotate(-Math.PI / 2); x.fillText(o.yl, 0, 0); x.restore();
  (o.lines || []).forEach(([k, v]) => { x.strokeStyle = '#94a3b8'; x.setLineDash([4, 4]); x.beginPath(); if (k === 'x') { x.moveTo(X(v), T); x.lineTo(X(v), h - B); } else { x.moveTo(L, Y(v)); x.lineTo(w - Rm, Y(v)); } x.stroke(); x.setLineDash([]); });
  const r = o.r || 2.4; pts.forEach(p => { x.fillStyle = p.c; x.globalAlpha = p.a || .75; x.beginPath(); x.arc(X(p.x), Y(p.y), p.r || r, 0, 7); x.fill(); });
  x.globalAlpha = 1; x.fillStyle = '#1f2937'; x.textAlign = 'left'; pts.filter(p => p.lab).forEach(p => x.fillText(p.lab, X(p.x) + 6, Y(p.y) - 4));
}
function anBars(items, unit = '') { const mx = Math.max(...items.map(x => x[1]), 1); return `<div class="anbars">${items.map(([l, v, c]) => `<div><span>${esc(l)}</span><i style="width:${(v / mx * 100).toFixed(1)}%;background:${c || '#1a6fe0'}"></i><b>${typeof v === 'number' ? v.toLocaleString() : v}${unit}</b></div>`).join('')}</div>`; }
function anKv(rows) { return `<table class="ankv">${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`; }
function anLegend(ls) { return `<div class="anleg">${ls.map(([l, c]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')}</div>`; }
function anDownload(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/plain'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

// ---------- 화면 ----------
function viewAnalyze() {
  return phero('<a href="#/">홈</a> / 분석 도구와 AI 모델 / 내 파일로 분석', '내 파일로 바로 분석', '처리가 끝난 파일(카운트 표, 단일세포 행렬, VCF)을 넣으면 이 브라우저 안에서 바로 계산함. 파일은 어떤 서버로도 보내지 않음.')
  + `<div class="wrap"><div class="dwarn" style="margin-top:16px"><b>안내</b>: 계산은 모두 이 컴퓨터의 브라우저 안에서 함 (네트워크 전송 없음). FASTQ 정렬처럼 무거운 단계는 못 하므로 처리된 파일부터 받음. K-BDS 파일은 자동으로 못 가져오니, 내려받은 파일을 직접 넣어야 함. 큰 단일세포 행렬(세포 1만 개 넘음)은 아래 "같은 설정으로 스크립트 받기"로 K-BDS 분석 환경이나 내 PC에서 돌리면 됨.</div>
    <div class="anmode">${AN_MODES.map(([k, l]) => `<button data-anm="${k}" class="${k === AN.mode ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div id="anbody"></div></div>`;
}
function initAnalyze() { $$('[data-anm]').forEach(b => b.onclick = () => { AN.mode = b.dataset.anm; $$('[data-anm]').forEach(x => x.classList.toggle('on', x === b)); anDraw(); }); anDraw(); }
const AN_FMT = {
  bulk: ['카운트 표 (CSV, TSV, featureCounts 결과)', '첫 열 = 유전자 ID, 나머지 열 = 샘플. 값은 정규화 전 원래 카운트(정수). featureCounts의 Chr, Start, End, Strand, Length 열은 알아서 뺌.', '.csv,.tsv,.txt,.tab,.counts'],
  sc: ['단일세포 카운트 행렬 (CSV, TSV)', '첫 열 = 유전자, 나머지 열 = 세포 (반대로 된 파일은 "행이 세포"를 켬). 원래 UMI 카운트. 세포 1만 개, 행렬 칸 5천만 개까지. 10x h5나 mtx는 아직 못 읽음.', '.csv,.tsv,.txt'],
  vcf: ['VCF (압축 안 된 .vcf)', 'GRCh38 기준 VCF. 변이 종류, Ti/Tv, 염기 치환 스펙트럼, 염색체별 개수, 알려진 암 핫스팟 위치를 확인함. .vcf.gz는 먼저 압축을 풀어야 함.', '.vcf,.txt']};
function anDraw() {
  const m = AN.mode, [t, d, acc] = AN_FMT[m], D = AN[m];
  $('#anbody').innerHTML = `<div class="sgrid" style="margin-top:14px"><div class="box"><h3>1. 파일 넣기 <span class="en">${t}</span></h3><p class="small" style="margin:0 0 10px">${d}</p>
      <label class="androp" id="androp"><input type="file" id="anfile" accept="${acc}" hidden><b>여기로 파일을 끌어다 놓거나 눌러서 고르기</b><span class="small">파일은 이 브라우저 밖으로 나가지 않음</span></label>
      <div style="margin-top:10px"><button class="pbtn" id="anex">예시 파일로 해 보기</button> <span class="small">예시는 합성 데이터임 (실제 실험 아님)</span></div>
      ${m === 'sc' ? `<label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="antr"> 행이 세포, 열이 유전자인 파일</label>` : ''}
      <div id="aninfo" class="small" style="margin-top:10px">${D ? anInfo(m) : '아직 파일 없음'}</div></div>
    <div class="box"><h3>2. 설정</h3><div id="anset">${D ? anSettings(m) : '<p class="small">파일을 넣으면 설정이 나옴.</p>'}</div></div></div>
    <div id="anstat" class="small" style="margin:10px 0"></div><div id="anres">${AN.res[m] || ''}</div>
    <div class="box" id="anscript"><h3>3. 같은 설정으로 스크립트 받기 <span class="en">큰 데이터는 K-BDS 분석 환경이나 내 PC에서</span></h3>
      <p class="small" style="margin:0 0 8px">위에서 고른 설정(그룹, 거르는 기준 등)을 그대로 담은 스크립트를 만들어 줌. 브라우저 계산은 간이 방식이므로, 논문이나 보고서에 쓸 결과는 이 스크립트로 원래 도구를 돌려서 얻는 것을 권함.</p>
      <button class="pbtn" id="anscr">${{bulk: 'R 스크립트 받기 (DESeq2)', sc: 'Python 스크립트 받기 (Scanpy)', vcf: '셸 스크립트 받기 (bcftools, VEP)'}[m]}</button></div>`;
  const load = async (name, text) => { $('#aninfo').textContent = '읽는 중...'; await anSleep();
    try { if (m === 'vcf') AN.vcf = anParseVcf(text, name); else { let D2 = anParseMatrix(text, m === 'sc'); if (m === 'sc' && $('#antr') && $('#antr').checked) D2 = anTranspose(D2); D2.name = name;
        if (m === 'sc' && D2.genes.length * D2.samples.length > 5e7) throw new Error(`행렬이 너무 큼 (${D2.genes.length} × ${D2.samples.length}). 아래 스크립트를 쓰는 것을 권함`);
        if (m === 'sc' && D2.samples.length > 10000) throw new Error(`세포가 ${D2.samples.length.toLocaleString()}개라 브라우저에서는 무거움. 아래 스크립트를 쓰는 것을 권함`);
        AN[m] = D2; if (m === 'bulk') AN.bulk.grp = anGuessGroups(D2.samples); }
      AN.res[m] = ''; anDraw(); if (m === 'vcf') anRunVcf(); }
    catch (e) { $('#aninfo').innerHTML = `<span style="color:#c2255c">읽지 못함: ${esc(e.message)}</span>`; } };
  const pick = f => { if (!f) return; if (/\.gz$/i.test(f.name)) { $('#aninfo').innerHTML = '<span style="color:#c2255c">압축 파일(.gz)은 먼저 풀어서 넣어 줘.</span>'; return; } if (f.size > 300e6) { $('#aninfo').innerHTML = '<span style="color:#c2255c">300MB가 넘는 파일은 브라우저에서 무거움. 아래 스크립트를 쓰는 것을 권함.</span>'; return; } f.text().then(t2 => load(f.name, t2)); };
  $('#anfile').onchange = e => pick(e.target.files[0]);
  const dr = $('#androp'); dr.ondragover = e => { e.preventDefault(); dr.classList.add('ov'); }; dr.ondragleave = () => dr.classList.remove('ov'); dr.ondrop = e => { e.preventDefault(); dr.classList.remove('ov'); pick(e.dataTransfer.files[0]); };
  $('#anex').onclick = () => load({bulk: '예시_bulk_counts.tsv', sc: '예시_singlecell.tsv', vcf: '예시_tumor.vcf'}[m], {bulk: anExampleBulk, sc: anExampleSc, vcf: anExampleVcf}[m]());
  $('#anscr').onclick = () => { const [n, s] = {bulk: anScriptR, sc: anScriptPy, vcf: anScriptSh}[m](); anDownload(n, s); };
  if (D && m === 'bulk') { anBindBulk(); if (D.out) anShowBulk(D.out); } if (D && m === 'sc') { anBindSc(); if (D.out) anShowSc(); } if (D && m === 'vcf' && AN.res.vcf) anRunVcf();
}
function anInfo(m) {
  const D = AN[m]; if (m === 'vcf') return `<b>${esc(D.name)}</b>: 변이 ${D.rec.length.toLocaleString()}개, 샘플 ${D.samples.length}개${D.build ? `, 참조 ${esc(D.build)}` : ''}`;
  const warn = [D.nonInt ? `소수 값 ${D.nonInt.toLocaleString()}칸 (정규화된 값이면 결과가 틀릴 수 있음. 원래 카운트를 넣어 줘)` : '', D.neg ? `음수 ${D.neg}칸 (0으로 봄)` : '', D.skipped.length ? `뺀 열: ${D.skipped.join(', ')}` : ''].filter(Boolean);
  return `<b>${esc(D.name)}</b>: 유전자 ${D.genes.length.toLocaleString()}개 × ${m === 'sc' ? '세포' : '샘플'} ${D.samples.length.toLocaleString()}개${warn.length ? `<div style="color:#b45309;margin-top:4px">${warn.map(esc).join('<br>')}</div>` : ''}`;
}

// ---------- Bulk RNA-seq ----------
function anGuessGroups(sm) {
  const key = s => s.replace(/[-_.\s]?(rep)?\d+$/i, '').toLowerCase(), ks = [...new Set(sm.map(key))];
  if (ks.length === 2) { const ref = ks.find(k => /ctrl|control|con|wt|untreat|normal|dmso|veh|mock/.test(k)) || ks[0]; return sm.map(s => key(s) === ref ? 'A' : 'B'); }
  return sm.map((s, i) => i < sm.length / 2 ? 'A' : 'B');
}
function anSettings(m) {
  if (m === 'bulk') { const D = AN.bulk;
    return `<div class="small" style="margin-bottom:6px">샘플마다 그룹을 고름. A = 기준(대조군), B = 비교군. 비교는 B / A.</div>
      <div class="angrp">${D.samples.map((s, i) => `<label><span class="mono">${esc(s)}</span><select data-gi="${i}">${[['A', 'A 기준'], ['B', 'B 비교'], ['-', '제외']].map(([v, l]) => `<option value="${v}" ${D.grp[i] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="anrow"><label class="small">그룹 이름 A <input id="anA" value="${esc(D.nA || '대조군')}" size="8"></label><label class="small">B <input id="anB" value="${esc(D.nB || '처리군')}" size="8"></label></div>
      <div class="anrow"><label class="small">거르기: 카운트 <input id="anmin" type="number" value="${D.min || 10}" style="width:60px"> 이상인 샘플이 작은 그룹 크기만큼 있는 유전자만</label></div>
      <div class="anrow"><label class="small">유의 기준 padj &lt; <input id="anp" type="number" step="0.01" value="${D.p || 0.05}" style="width:60px"></label><label class="small">|log2FC| &gt; <input id="anlfc" type="number" step="0.5" value="${D.lfc ?? 1}" style="width:55px"></label></div>
      <button class="runb" id="anrun" style="margin-top:10px">▶ 분석 실행</button>`; }
  if (m === 'sc') { const D = AN.sc;
    return `<div class="anrow"><label class="small">세포마다 유전자 최소 <input id="anscg" type="number" value="${D.minG ?? 50}" style="width:60px">개</label><label class="small">미토콘드리아 비율 최대 <input id="anscmt" type="number" value="${D.maxMt ?? 20}" style="width:50px">%</label></div>
      <div class="anrow"><label class="small">변동 큰 유전자(HVG) <input id="anschvg" type="number" value="${D.hvg || 1000}" style="width:65px">개</label><label class="small">주성분 <input id="anscpc" type="number" value="${D.pc || 10}" style="width:50px">개</label><label class="small">군집 수 k <input id="ansck" type="number" value="${D.k || 5}" style="width:50px"></label></div>
      <p class="small" style="margin:6px 0 0">Scanpy 기본 흐름을 따름: QC → 세포마다 1만으로 맞춘 뒤 log1p → HVG → 표준화 → PCA → 군집 → 마커. 단, 군집은 Leiden 대신 k-means, 2차원 그림은 UMAP 대신 PC1, PC2를 씀.</p>
      <button class="runb" id="anscrun" style="margin-top:10px">▶ 분석 실행</button>`; }
  return `<p class="small">VCF는 넣으면 바로 요약함. FILTER가 PASS인 변이만 보려면 고름.</p><label class="small"><input type="checkbox" id="vpass" ${AN.vcf.pass ? 'checked' : ''}> PASS만 보기</label>`;
}
function anBindBulk() {
  const D = AN.bulk, sync = () => { $$('[data-gi]').forEach(s => D.grp[+s.dataset.gi] = s.value); D.nA = $('#anA').value.trim() || 'A'; D.nB = $('#anB').value.trim() || 'B'; D.min = +$('#anmin').value || 0; D.p = +$('#anp').value || .05; D.lfc = +$('#anlfc').value || 0; };
  $$('#anset select, #anset input').forEach(x => x.onchange = sync); $('#anrun').onclick = async () => { sync(); await anRunBulk(); };
}
async function anRunBulk() {
  const D = AN.bulk, S = D.samples.length, st = t => $('#anstat').textContent = t;
  const iA = D.grp.map((g, i) => g === 'A' ? i : -1).filter(i => i >= 0), iB = D.grp.map((g, i) => g === 'B' ? i : -1).filter(i => i >= 0);
  if (iA.length < 2 || iB.length < 2) { st('그룹마다 샘플이 2개 이상 있어야 함 (반복 없이는 분산을 못 구함).'); return; }
  const use = [...iA, ...iB], G = D.genes.length, M = D.M, t0 = performance.now();
  st('1/4 크기 보정 계수 구하는 중...'); await anSleep();
  const lib = Array.from({length: S}, (_, j) => { let s = 0; for (let g = 0; g < G; g++) s += M[g * S + j]; return s; });
  const det = Array.from({length: S}, (_, j) => { let s = 0; for (let g = 0; g < G; g++) s += M[g * S + j] > 0; return s; });
  const sf = new Array(S).fill(NaN), ratios = use.map(() => []);
  for (let g = 0; g < G; g++) { let ok = true, lg = 0; for (const j of use) { const v = M[g * S + j]; if (v <= 0) { ok = false; break; } lg += Math.log(v); } if (!ok) continue; lg /= use.length; use.forEach((j, k) => ratios[k].push(Math.log(M[g * S + j]) - lg)); }
  if (!ratios[0].length) { st('모든 샘플에서 0이 아닌 유전자가 없어 크기 보정을 못 함.'); return; }
  use.forEach((j, k) => sf[j] = Math.exp(anMedian(ratios[k])));
  st('2/4 거르기와 분산 추정 중...'); await anSleep();
  const minN = Math.min(iA.length, iB.length), keep = [];
  for (let g = 0; g < G; g++) { let n = 0; for (const j of use) n += M[g * S + j] >= D.min; if (n >= minN) keep.push(g); }
  const sInvA = iA.reduce((a, j) => a + 1 / sf[j], 0) / iA.length, sInvB = iB.reduce((a, j) => a + 1 / sf[j], 0) / iB.length;
  const gs = keep.map(g => { const nA = iA.map(j => M[g * S + j] / sf[j]), nB = iB.map(j => M[g * S + j] / sf[j]);
    const mA = nA.reduce((a, b) => a + b, 0) / nA.length, mB = nB.reduce((a, b) => a + b, 0) / nB.length;
    const vA = nA.reduce((a, b) => a + (b - mA) ** 2, 0), vB = nB.reduce((a, b) => a + (b - mB) ** 2, 0), v = (vA + vB) / (use.length - 2), mean = (mA * iA.length + mB * iB.length) / use.length;
    const disp = mean > 0 ? Math.max((v - mean * (iA.length * sInvA + iB.length * sInvB) / use.length) / (mean * mean), 1e-8) : 1e-8;
    return {g, mA, mB, mean, disp}; });
  // 평균-분산 추세: 평균 구간마다 중앙값을 구해 a0 + a1/평균 에 맞춤
  const srt = gs.filter(x => x.mean > 0).sort((a, b) => a.mean - b.mean), nb = Math.min(20, Math.max(1, Math.floor(srt.length / 20))), bins = [];
  for (let b = 0; b < nb; b++) { const sl = srt.slice(Math.floor(b * srt.length / nb), Math.floor((b + 1) * srt.length / nb)); if (sl.length) bins.push([1 / anMedian(sl.map(x => x.mean)), anMedian(sl.map(x => x.disp))]); }
  let a0 = .1, a1 = 1; if (bins.length > 2) { const mx = bins.reduce((a, b) => a + b[0], 0) / bins.length, my = bins.reduce((a, b) => a + b[1], 0) / bins.length, sxx = bins.reduce((a, b) => a + (b[0] - mx) ** 2, 0), sxy = bins.reduce((a, b) => a + (b[0] - mx) * (b[1] - my), 0); a1 = Math.max(sxx ? sxy / sxx : 0, 0); a0 = Math.max(my - a1 * mx, 1e-3); }
  st('3/4 Wald 검정 중...'); await anSleep();
  const p = gs.map(x => { const al = Math.max(x.disp, a0 + a1 / Math.max(x.mean, 1e-3)); x.alpha = al;
    const mA = Math.max(x.mA, .5 / iA.length), mB = Math.max(x.mB, .5 / iB.length);
    const IA = iA.reduce((a, j) => a + sf[j] * mA / (1 + al * sf[j] * mA), 0), IB = iB.reduce((a, j) => a + sf[j] * mB / (1 + al * sf[j] * mB), 0);
    x.lfc = Math.log2(mB / mA); x.se = Math.sqrt(1 / IA + 1 / IB) / Math.LN2; x.z = x.lfc / x.se; x.p = anErfc(Math.abs(x.z) / Math.SQRT2); return x.p; });
  const pa = anBH(p); gs.forEach((x, i) => x.padj = pa[i]);
  st('4/4 PCA 중...'); await anSleep();
  const lg = keep.map(g => use.map(j => Math.log2(M[g * S + j] / sf[j] + 1))), vr = lg.map(r => { const m = r.reduce((a, b) => a + b, 0) / r.length; return r.reduce((a, b) => a + (b - m) ** 2, 0); });
  const top = vr.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 500).map(x => x[1]), n = use.length;
  const X = use.map((_, k) => top.map(i => lg[i][k])), cm = top.map((_, c) => X.reduce((a, r) => a + r[c], 0) / n); X.forEach(r => r.forEach((v, c) => r[c] = v - cm[c]));
  const Gm = X.map(a => X.map(b => a.reduce((s, v, c) => s + v * b[c], 0))), E = anJacobi(Gm, n), tot = E.val.reduce((a, b) => a + Math.max(b, 0), 0) || 1;
  const pc = k => E.vec[k].map(v => v * Math.sqrt(Math.max(E.val[k], 0)));
  const res = {use, iA, iB, sf, lib, det, gs, pc1: pc(0), pc2: n > 2 ? pc(1) : use.map(() => 0), ve: [E.val[0] / tot * 100, (E.val[1] || 0) / tot * 100], a0, a1, ms: performance.now() - t0, keepN: keep.length};
  AN.bulk.out = res; anShowBulk(res); st(`끝남: ${(res.ms / 1000).toFixed(1)}초, 유전자 ${res.keepN.toLocaleString()}개 검정`);
}
function anShowBulk(R) {
  const D = AN.bulk, sig = R.gs.filter(x => x.padj < D.p && Math.abs(x.lfc) > D.lfc), up = sig.filter(x => x.lfc > 0), dn = sig.filter(x => x.lfc < 0);
  const topT = R.gs.filter(x => isFinite(x.padj)).sort((a, b) => a.padj - b.padj || Math.abs(b.lfc) - Math.abs(a.lfc)).slice(0, 20);
  const fmt = v => v < 1e-4 ? v.toExponential(1) : v.toFixed(4);
  AN.res.bulk = `<div class="anstats"><div><b>${R.keepN.toLocaleString()}</b><span>검정한 유전자</span></div><div><b style="color:#c2255c">${up.length.toLocaleString()}</b><span>${esc(D.nB)}에서 높음</span></div><div><b style="color:#1a6fe0">${dn.length.toLocaleString()}</b><span>${esc(D.nB)}에서 낮음</span></div><div><b>${R.iA.length} : ${R.iB.length}</b><span>${esc(D.nA)} : ${esc(D.nB)} 샘플</span></div></div>
    <div class="sgrid"><div class="box"><h3>샘플 QC <span class="en">라이브러리 크기와 크기 보정 계수</span></h3>${anBars(R.use.map(j => [D.samples[j] + ` (×${R.sf[j].toFixed(2)})`, R.lib[j], D.grp[j] === 'A' ? '#868e96' : '#e8590c']))}<p class="small" style="margin:6px 0 0">괄호 안은 DESeq2 방식(median of ratios) 크기 보정 계수. 1에서 크게 벗어난 샘플은 시퀀싱 깊이를 확인함.</p></div>
      <div class="box"><h3>PCA <span class="en">변동 큰 유전자 500개, log2(정규화 카운트 + 1)</span></h3><canvas id="anpca" style="width:100%"></canvas>${anLegend([[D.nA, '#868e96'], [D.nB, '#e8590c']])}<p class="small" style="margin:4px 0 0">같은 그룹끼리 모이지 않으면 배치 효과나 샘플 바뀜을 먼저 의심함.</p></div></div>
    <div class="box"><h3>Volcano plot <span class="en">${esc(D.nB)} / ${esc(D.nA)}</span></h3><canvas id="anvol" style="width:100%"></canvas>${anLegend([[`${esc(D.nB)}에서 높음`, '#c2255c'], [`${esc(D.nB)}에서 낮음`, '#1a6fe0'], ['유의하지 않음', '#adb5bd']])}</div>
    <div class="box"><h3>차등 발현 상위 20개 <span class="en">padj 순</span> <button class="pbtn" id="ancsv" style="float:right">전체 결과 CSV 받기</button></h3><div class="rwrap"><table class="rt"><thead><tr>${TH('유전자')}${TH('평균 ' + esc(D.nA))}${TH('평균 ' + esc(D.nB))}${TH('log2FC')}${TH('p')}${TH('padj')}</tr></thead><tbody>${topT.map(x => `<tr><td class="mono">${esc(D.genes[x.g])}</td><td>${x.mA.toFixed(1)}</td><td>${x.mB.toFixed(1)}</td><td style="color:${x.lfc > 0 ? '#c2255c' : '#1a6fe0'}">${x.lfc.toFixed(2)}</td><td>${fmt(x.p)}</td><td>${fmt(x.padj)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="box"><h3>계산 방법 <span class="en">DESeq2를 간단히 줄인 방식</span></h3><ul class="small" style="margin:0;padding-left:18px"><li>크기 보정: 모든 샘플에서 0이 아닌 유전자의 기하평균 대비 비율의 중앙값 (DESeq2와 같음)</li><li>분산: 그룹 안 분산으로 유전자마다 음이항 분산(dispersion)을 구하고, 평균에 따른 추세 a0 + a1/평균 (a0 = ${R.a0.toFixed(3)}, a1 = ${R.a1.toFixed(2)})과 비교해 큰 값을 씀. DESeq2의 경험적 베이즈 수축 대신 보수적인 최댓값 규칙임</li><li>검정: 두 그룹 음이항 모형의 Wald 검정, Benjamini-Hochberg로 padj</li><li>log2FC는 수축하지 않음. 그래서 카운트가 적은 유전자는 값이 크게 나올 수 있음</li></ul><p class="small" style="margin:6px 0 0">DESeq2 결과와 상위 유전자는 대체로 겹치지만 p값은 같지 않음. 최종 결과는 아래 R 스크립트로 확인함.</p></div>`;
  $('#anres').innerHTML = AN.res.bulk; anBulkPlots();
  $('#ancsv').onclick = () => anDownload('DE_results.csv', 'gene,baseMean,mean_' + D.nA + ',mean_' + D.nB + ',log2FC,lfcSE,stat,pvalue,padj\n' + R.gs.map(x => [D.genes[x.g], x.mean.toFixed(3), x.mA.toFixed(3), x.mB.toFixed(3), x.lfc.toFixed(4), x.se.toFixed(4), x.z.toFixed(4), x.p, x.padj].join(',')).join('\n'));
  $$('#anres table.rt').forEach(sortable);
}
function anBulkPlots() {
  const D = AN.bulk, R = D.out; if (!R || !$('#anpca')) return;
  anScatter($('#anpca'), R.use.map((j, k) => ({x: R.pc1[k], y: R.pc2[k], c: D.grp[j] === 'A' ? '#868e96' : '#e8590c', r: 6, a: .9, lab: D.samples[j]})), {xl: `PC1 (${R.ve[0].toFixed(0)}%)`, yl: `PC2 (${R.ve[1].toFixed(0)}%)`, h: 280});
  const pts = R.gs.filter(x => isFinite(x.padj)).map(x => { const s = x.padj < D.p && Math.abs(x.lfc) > D.lfc; return {x: Math.max(-12, Math.min(12, x.lfc)), y: Math.min(-Math.log10(Math.max(x.padj, 1e-300)), 60), c: s ? (x.lfc > 0 ? '#c2255c' : '#1a6fe0') : '#adb5bd', a: s ? .8 : .35, r: 2}; });
  const lab = R.gs.filter(x => isFinite(x.padj)).sort((a, b) => a.padj - b.padj).slice(0, 5); lab.forEach(x => pts.push({x: Math.max(-12, Math.min(12, x.lfc)), y: Math.min(-Math.log10(Math.max(x.padj, 1e-300)), 60), c: '#000', a: 0, r: 0, lab: D.genes[x.g]}));
  anScatter($('#anvol'), pts, {xl: 'log2FC', yl: '-log10 padj', h: 340, y0: 0, lines: [['x', -D.lfc], ['x', D.lfc], ['y', -Math.log10(D.p)]]});
}
function anScriptR() {
  const D = AN.bulk; if (!D) return ['deseq2_analysis.R', '# 먼저 사이트에 카운트 표를 넣어 줘\n'];
  const s = D.samples.map((x, i) => [x, D.grp[i]]).filter(x => x[1] !== '-');
  return ['deseq2_analysis.R', `# K-BDS 유전체 AI 갤러리에서 만든 DESeq2 스크립트 (사이트에서 고른 설정 그대로)
# 필요: R 4.x, BiocManager::install("DESeq2")
library(DESeq2)
counts <- read.delim("${D.name.replace(/"/g, '')}", row.names = 1, check.names = FALSE${/\.csv$/i.test(D.name) ? ', sep = ","' : ''})
counts <- counts[, sapply(counts, is.numeric)]          # 숫자 열만 (featureCounts의 Length 등은 빼 둠)
samples <- c(${s.map(x => `"${x[0]}"`).join(', ')})
group   <- factor(c(${s.map(x => `"${x[1] === 'A' ? D.nA || 'A' : D.nB || 'B'}"`).join(', ')}), levels = c("${D.nA || 'A'}", "${D.nB || 'B'}"))
counts <- round(as.matrix(counts[, samples]))
dds <- DESeqDataSetFromMatrix(counts, data.frame(row.names = samples, group = group), design = ~ group)
keep <- rowSums(counts(dds) >= ${D.min ?? 10}) >= ${Math.min(s.filter(x => x[1] === 'A').length, s.filter(x => x[1] === 'B').length)}
dds <- DESeq(dds[keep, ])
res <- results(dds, contrast = c("group", "${D.nB || 'B'}", "${D.nA || 'A'}"), alpha = ${D.p ?? 0.05})
res <- res[order(res$padj), ]
summary(res)
write.csv(as.data.frame(res), "DE_결과_DESeq2.csv")
sig <- subset(res, padj < ${D.p ?? 0.05} & abs(log2FoldChange) > ${D.lfc ?? 1})
cat("유의한 유전자:", nrow(sig), "\\n")
vsd <- vst(dds, blind = TRUE); pdf("PCA.pdf"); print(plotPCA(vsd, intgroup = "group")); dev.off()
`];
}

// ---------- 단일세포 ----------
function anBindSc() {
  const D = AN.sc, sync = () => { D.minG = +$('#anscg').value || 0; D.maxMt = +$('#anscmt').value || 100; D.hvg = Math.max(50, +$('#anschvg').value || 1000); D.pc = Math.min(30, Math.max(2, +$('#anscpc').value || 10)); D.k = Math.min(12, Math.max(2, +$('#ansck').value || 5)); };
  $$('#anset input').forEach(x => x.onchange = sync); $('#anscrun').onclick = async () => { sync(); await anRunSc(); };
}
const AN_CT = [['T세포', ['CD3E', 'CD3D', 'CD3G', 'CD2', 'TRAC', 'IL7R', 'CD8A', 'CD4']], ['B세포', ['MS4A1', 'CD79A', 'CD79B', 'CD19', 'IGHM']], ['NK세포', ['NKG7', 'GNLY', 'KLRD1', 'PRF1', 'GZMB']], ['단핵구, 대식세포', ['LYZ', 'CD14', 'CD68', 'S100A8', 'S100A9', 'FCN1', 'C1QA']], ['상피세포', ['EPCAM', 'KRT19', 'KRT8', 'KRT18', 'CDH1']], ['섬유아세포', ['COL1A1', 'COL1A2', 'DCN', 'LUM', 'PDGFRA']], ['내피세포', ['PECAM1', 'VWF', 'CDH5', 'CLDN5']], ['적혈구', ['HBB', 'HBA1', 'HBA2']], ['혈소판', ['PPBP', 'PF4']]];
async function anRunSc() {
  const D = AN.sc, st = t => $('#anstat').textContent = t, G0 = D.genes.length, C0 = D.samples.length, M = D.M, t0 = performance.now();
  st('1/6 QC 중...'); await anSleep();
  const isMt = D.genes.map(g => /^mt-/i.test(g)), tot = new Float64Array(C0), ng = new Float64Array(C0), mt = new Float64Array(C0), cellsWithGene = new Int32Array(G0);
  for (let g = 0; g < G0; g++) for (let j = 0; j < C0; j++) { const v = M[g * C0 + j]; if (v > 0) { tot[j] += v; ng[j]++; cellsWithGene[g]++; if (isMt[g]) mt[j] += v; } }
  const cells = [...Array(C0).keys()].filter(j => ng[j] >= D.minG && tot[j] > 0 && mt[j] / tot[j] * 100 <= D.maxMt);
  const genes = [...Array(G0).keys()].filter(g => cellsWithGene[g] >= 3), C = cells.length, G = genes.length;
  if (C < 20) { st(`QC 뒤 남은 세포가 ${C}개뿐임. 기준을 낮춰 봐.`); return; }
  st('2/6 정규화 (세포마다 1만, log1p)...'); await anSleep();
  const L = new Float32Array(G * C); for (let gi = 0; gi < G; gi++) { const g = genes[gi]; for (let ci = 0; ci < C; ci++) { const j = cells[ci], v = M[g * C0 + j]; L[gi * C + ci] = v > 0 ? Math.log1p(v / tot[j] * 1e4) : 0; } }
  st('3/6 변동 큰 유전자 고르는 중...'); await anSleep();
  const mean = new Float64Array(G), disp = new Float64Array(G);
  for (let gi = 0; gi < G; gi++) { let s = 0, s2 = 0; for (let ci = 0; ci < C; ci++) { const v = Math.expm1(L[gi * C + ci]); s += v; s2 += v * v; } const m = s / C, va = s2 / C - m * m; mean[gi] = Math.log1p(m); disp[gi] = m > 0 ? Math.log(Math.max(va, 1e-12) / m) : -Infinity; }
  const ordM = [...Array(G).keys()].sort((a, b) => mean[a] - mean[b]), nd = new Float64Array(G).fill(-Infinity), NB = 20;
  for (let b = 0; b < NB; b++) { const sl = ordM.slice(Math.floor(b * G / NB), Math.floor((b + 1) * G / NB)).filter(i => isFinite(disp[i])); if (sl.length < 2) { sl.forEach(i => nd[i] = 0); continue; } const mu = sl.reduce((a, i) => a + disp[i], 0) / sl.length, sd = Math.sqrt(sl.reduce((a, i) => a + (disp[i] - mu) ** 2, 0) / (sl.length - 1)) || 1; sl.forEach(i => nd[i] = (disp[i] - mu) / sd); }
  const H = Math.min(D.hvg, G), hv = [...Array(G).keys()].sort((a, b) => nd[b] - nd[a]).slice(0, H);
  st(`4/6 PCA 중 (세포 ${C.toLocaleString()} × 유전자 ${H})...`); await anSleep();
  const X = new Float32Array(C * H); hv.forEach((gi, h) => { let s = 0, s2 = 0; for (let ci = 0; ci < C; ci++) { const v = L[gi * C + ci]; s += v; s2 += v * v; } const m = s / C, sd = Math.sqrt(Math.max(s2 / C - m * m, 1e-12)); for (let ci = 0; ci < C; ci++) X[ci * H + h] = Math.max(-10, Math.min(10, (L[gi * C + ci] - m) / sd)); });
  const K = Math.min(D.pc, H - 1, C - 1), R = anRng(3); let V = Array.from({length: K}, () => Float64Array.from({length: H}, () => anNorm(R)));
  const orth = Vs => { for (let a = 0; a < Vs.length; a++) { for (let b = 0; b < a; b++) { let d = 0; for (let i = 0; i < H; i++) d += Vs[a][i] * Vs[b][i]; for (let i = 0; i < H; i++) Vs[a][i] -= d * Vs[b][i]; } let n = 0; for (let i = 0; i < H; i++) n += Vs[a][i] ** 2; n = Math.sqrt(n) || 1; for (let i = 0; i < H; i++) Vs[a][i] /= n; } return Vs; };
  const mulC = Vs => { const XV = Vs.map(() => new Float64Array(C)); for (let ci = 0; ci < C; ci++) { const o = ci * H; Vs.forEach((v, k) => { let s = 0; for (let i = 0; i < H; i++) s += X[o + i] * v[i]; XV[k][ci] = s; }); } const out = Vs.map(() => new Float64Array(H)); for (let ci = 0; ci < C; ci++) { const o = ci * H; XV.forEach((xv, k) => { const w = xv[ci], ok = out[k]; for (let i = 0; i < H; i++) ok[i] += X[o + i] * w; }); } return out; };
  V = orth(V); for (let it = 0; it < 12; it++) { V = orth(mulC(V)); if (it % 3 === 2) { st(`4/6 PCA 중 (${it + 1}/12)...`); await anSleep(); } }
  const CV = mulC(V), B = V.map(a => CV.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), E = anJacobi(B, K);
  const W = E.vec.map(e => { const w = new Float64Array(H); e.forEach((c, k) => { for (let i = 0; i < H; i++) w[i] += c * V[k][i]; }); return w; });
  const P = Array.from({length: C}, (_, ci) => W.map(w => { let s = 0; for (let i = 0; i < H; i++) s += X[ci * H + i] * w[i]; return s; }));
  const totVar = (() => { let s = 0; for (let i = 0; i < X.length; i++) s += X[i] * X[i]; return s; })(), ve = E.val.map(v => v / totVar * 100);
  st('5/6 군집 (k-means) 중...'); await anSleep();
  const k = Math.min(D.k, C), cen = [P[Math.floor(R() * C)].slice()], d2 = P.map(() => Infinity);
  while (cen.length < k) { const c = cen[cen.length - 1]; let sum = 0; P.forEach((p, i) => { const d = p.reduce((a, v, q) => a + (v - c[q]) ** 2, 0); if (d < d2[i]) d2[i] = d; sum += d2[i]; }); let r = R() * sum, i = 0; while (i < C - 1 && (r -= d2[i]) > 0) i++; cen.push(P[i].slice()); }
  const cl = new Int32Array(C); for (let it = 0; it < 60; it++) { let ch = 0; P.forEach((p, i) => { let b = 0, bd = Infinity; cen.forEach((c, q) => { const d = p.reduce((a, v, z) => a + (v - c[z]) ** 2, 0); if (d < bd) { bd = d; b = q; } }); if (cl[i] !== b) { cl[i] = b; ch++; } });
    cen.forEach((c, q) => { const mem = P.filter((_, i) => cl[i] === q); if (mem.length) c.forEach((_, z) => c[z] = mem.reduce((a, p) => a + p[z], 0) / mem.length); }); if (!ch && it) break; }
  st('6/6 군집마다 마커 유전자 찾는 중...'); await anSleep();
  const nk = Array.from({length: k}, (_, q) => cl.reduce((a, c) => a + (c === q), 0)), S1 = new Float64Array(k * G), S2 = new Float64Array(k * G), PCT = new Float64Array(k * G), T1 = new Float64Array(G), T2 = new Float64Array(G), TP = new Float64Array(G);
  for (let gi = 0; gi < G; gi++) for (let ci = 0; ci < C; ci++) { const v = L[gi * C + ci], q = cl[ci] * G + gi; S1[q] += v; S2[q] += v * v; T1[gi] += v; T2[gi] += v * v; if (v > 0) { PCT[q]++; TP[gi]++; } }
  const mk = Array.from({length: k}, (_, q) => { const n1 = nk[q], n2 = C - n1; if (!n1 || !n2) return [];
    return [...Array(G).keys()].map(gi => { const s1 = S1[q * G + gi], m1 = s1 / n1, m2 = (T1[gi] - s1) / n2, v1 = Math.max(S2[q * G + gi] / n1 - m1 * m1, 1e-9), v2 = Math.max((T2[gi] - S2[q * G + gi]) / n2 - m2 * m2, 1e-9);
      return {gi, t: (m1 - m2) / Math.sqrt(v1 / n1 + v2 / n2), lfc: (m1 - m2) / Math.LN2, p1: PCT[q * G + gi] / n1, p2: (TP[gi] - PCT[q * G + gi]) / n2}; }).filter(x => x.lfc > 0).sort((a, b) => b.t - a.t).slice(0, 20); });
  const ann = mk.map(list => { const top = list.map(x => D.genes[genes[x.gi]].toUpperCase()); let best = null, bs = 0; AN_CT.forEach(([n, ms]) => { const s = ms.filter(m => top.slice(0, 20).includes(m)).length; if (s > bs) { bs = s; best = n; } }); return bs >= 2 ? best : ''; });
  D.out = {C0, G0, C, G, H, K, cells, genes, P, ve, cl, k, nk, mk, ann, tot, ng, mt, ms: performance.now() - t0};
  anShowSc(); st(`끝남: ${(D.out.ms / 1000).toFixed(1)}초`);
}
function anShowSc() {
  const D = AN.sc, O = D.out, med = a => anMedian(a);
  const qT = O.cells.map(j => O.tot[j]), qG = O.cells.map(j => O.ng[j]), qM = O.cells.map(j => O.tot[j] ? O.mt[j] / O.tot[j] * 100 : 0);
  AN.res.sc = `<div class="anstats"><div><b>${O.C.toLocaleString()}</b><span>QC 통과 세포 (전체 ${O.C0.toLocaleString()})</span></div><div><b>${O.G.toLocaleString()}</b><span>세포 3개 이상에서 잡힌 유전자</span></div><div><b>${O.H}</b><span>변동 큰 유전자</span></div><div><b>${O.k}</b><span>군집</span></div></div>
    <div class="sgrid"><div class="box"><h3>QC 요약 <span class="en">통과한 세포 기준 중앙값</span></h3>${anKv([['세포당 UMI', Math.round(med(qT)).toLocaleString()], ['세포당 유전자', Math.round(med(qG)).toLocaleString()], ['미토콘드리아 비율', med(qM).toFixed(1) + '%'], ['QC에서 빠진 세포', (O.C0 - O.C).toLocaleString() + '개']])}<p class="small" style="margin:6px 0 0">미토콘드리아 비율이 높은 세포는 깨졌거나 죽어 가는 세포일 수 있어 뺌. 유전자 이름이 MT- 또는 mt-로 시작하면 미토콘드리아로 봄.</p></div>
      <div class="box"><h3>세포 지도 <span class="en">PC1, PC2 (군집 색)</span></h3><canvas id="anscmap" style="width:100%"></canvas>${anLegend(Array.from({length: O.k}, (_, q) => [`${q + 1}${O.ann[q] ? ' ' + O.ann[q] : ''} (${O.nk[q]})`, AN_COL[q % AN_COL.length]]))}</div></div>
    <div class="box"><h3>군집마다 마커 유전자 <span class="en">Welch t 상위 6개</span></h3><div class="rwrap"><table class="rt st"><thead><tr><th>군집</th><th>세포 수</th><th>추정 세포 종류</th><th>마커 유전자 (군집 안 발현 비율)</th></tr></thead><tbody>${O.mk.map((l, q) => `<tr><td><i class="dot" style="background:${AN_COL[q % AN_COL.length]}"></i> ${q + 1}</td><td>${O.nk[q]}</td><td>${O.ann[q] || '<span class="small">알려진 마커와 안 맞음</span>'}</td><td>${l.slice(0, 6).map(x => `<span class="mono">${esc(D.genes[O.genes[x.gi]])}</span> <span class="small">${(x.p1 * 100).toFixed(0)}%</span>`).join(', ')}</td></tr>`).join('')}</tbody></table></div>
      <p class="small" style="margin:6px 0 0">세포 종류는 상위 마커 20개에 사람 면역, 상피, 기질 세포의 대표 마커가 2개 이상 있을 때만 붙인 추정임. 최종 판단은 연구자가 함.</p> <button class="pbtn" id="ansccsv">군집 결과 CSV 받기</button></div>
    <div class="box"><h3>계산 방법</h3><ul class="small" style="margin:0;padding-left:18px"><li>QC: 유전자 ${D.minG}개 미만, 미토콘드리아 ${D.maxMt}% 초과 세포 뺌. 3개 미만 세포에서 잡힌 유전자 뺌</li><li>정규화: 세포마다 합을 1만으로 맞추고 log1p (Scanpy normalize_total + log1p)</li><li>HVG: 평균 구간 20개 안에서 분산/평균을 표준화해 상위 ${O.H}개 (Seurat 방식)</li><li>PCA: 표준화(±10 자름) 후 주성분 ${O.K}개 (설명 분산 PC1 ${O.ve[0].toFixed(1)}%, PC2 ${(O.ve[1] || 0).toFixed(1)}%)</li><li>군집: 주성분 위에서 k-means (k = ${O.k}). Scanpy의 Leiden과 결과가 다를 수 있음</li></ul></div>`;
  $('#anres').innerHTML = AN.res.sc; anScPlot();
  $('#ansccsv').onclick = () => anDownload('singlecell_clusters.csv', 'cell,cluster,cell_type_guess,PC1,PC2\n' + O.cells.map((j, i) => [D.samples[j], O.cl[i] + 1, O.ann[O.cl[i]], O.P[i][0].toFixed(3), O.P[i][1].toFixed(3)].join(',')).join('\n'));
}
function anScPlot() { const O = AN.sc && AN.sc.out; if (!O || !$('#anscmap')) return; anScatter($('#anscmap'), O.P.map((p, i) => ({x: p[0], y: p[1], c: AN_COL[O.cl[i] % AN_COL.length], a: .6})), {xl: 'PC1', yl: 'PC2', h: 300, r: 2.2}); }
function anScriptPy() {
  const D = AN.sc || {};
  return ['scanpy_analysis.py', `# K-BDS 유전체 AI 갤러리에서 만든 Scanpy 스크립트 (사이트에서 고른 설정 그대로)
# 필요: pip install scanpy leidenalg
import scanpy as sc
# 10x 결과 폴더면: adata = sc.read_10x_mtx("filtered_feature_bc_matrix/")
adata = sc.read_csv("${(D.name || 'matrix.csv').replace(/"/g, '')}"${/\.(tsv|txt)$/i.test(D.name || '') ? ', delimiter="\\t"' : ''})${$('#antr') && $('#antr').checked ? '' : '.T   # 행 = 세포가 되도록 뒤집음'}
adata.var["mt"] = adata.var_names.str.upper().str.startswith("MT-")
sc.pp.calculate_qc_metrics(adata, qc_vars=["mt"], inplace=True)
sc.pp.filter_cells(adata, min_genes=${D.minG ?? 200})
sc.pp.filter_genes(adata, min_cells=3)
adata = adata[adata.obs.pct_counts_mt <= ${D.maxMt ?? 20}].copy()
sc.pp.normalize_total(adata, target_sum=1e4)
sc.pp.log1p(adata)
sc.pp.highly_variable_genes(adata, n_top_genes=${D.hvg || 2000})
adata.raw = adata
adata = adata[:, adata.var.highly_variable].copy()
sc.pp.scale(adata, max_value=10)
sc.tl.pca(adata, n_comps=${D.pc || 30})
sc.pp.neighbors(adata, n_pcs=${D.pc || 30})
sc.tl.umap(adata)
sc.tl.leiden(adata, resolution=0.5)          # 사이트의 k-means 대신 Leiden
sc.tl.rank_genes_groups(adata, "leiden", method="t-test")
sc.pl.umap(adata, color=["leiden"], save="_군집.png")
sc.pl.rank_genes_groups(adata, n_genes=10, save="_마커.png")
adata.write("결과.h5ad")
`];
}

// ---------- VCF ----------
// 자주 보이는 암 핫스팟 (GRCh38 좌표, 표준 가닥 기준 REF>ALT)
const AN_HOT = [['KRAS', 'G12D', '12', 25245350, 'C', 'T'], ['KRAS', 'G12V', '12', 25245350, 'C', 'A'], ['KRAS', 'G12C', '12', 25245351, 'C', 'A'], ['KRAS', 'G13D', '12', 25245347, 'C', 'T'], ['NRAS', 'Q61R', '1', 114713908, 'T', 'C'], ['BRAF', 'V600E', '7', 140753336, 'A', 'T'], ['EGFR', 'L858R', '7', 55191822, 'T', 'G'], ['PIK3CA', 'E545K', '3', 179218303, 'G', 'A'], ['PIK3CA', 'H1047R', '3', 179234297, 'A', 'G'], ['TP53', 'R175H', '17', 7675088, 'C', 'T'], ['TP53', 'R248Q', '17', 7674220, 'C', 'T'], ['TP53', 'R273H', '17', 7673802, 'C', 'T'], ['IDH1', 'R132H', '2', 208248388, 'C', 'T']];
function anParseVcf(text, name) {
  const lines = text.split(/\r?\n/); let samples = [], build = '', seenHead = false; const rec = [];
  for (const l of lines) { if (!l) continue; if (l.startsWith('##')) { const m = l.match(/^##(reference|assembly)=(.*)/i) || l.match(/^##contig=<.*assembly=([^,>]+)/i); if (m && !build) build = (m[2] || m[1]).split('/').pop(); continue; }
    if (l.startsWith('#CHROM')) { samples = l.split('\t').slice(9); seenHead = true; continue; }
    const c = l.split('\t'); if (c.length < 8) continue; rec.push({ch: c[0].replace(/^chr/i, ''), pos: +c[1], id: c[2], ref: c[3].toUpperCase(), alt: c[4].toUpperCase().split(','), qual: +c[5], filter: c[6], gt: c[9] ? c[9].split(':')[0] : ''}); }
  if (!seenHead && !rec.length) throw new Error('VCF 형식이 아님 (#CHROM 줄 없음)');
  return {name, samples, build, rec, pass: false};
}
function anRunVcf() {
  const V = AN.vcf; if (!V) return; const R = V.pass ? V.rec.filter(r => r.filter === 'PASS' || r.filter === '.') : V.rec;
  const comp = {A: 'T', C: 'G', G: 'C', T: 'A'}, ts = new Set(['AG', 'GA', 'CT', 'TC']), spec = {'C>A': 0, 'C>G': 0, 'C>T': 0, 'T>A': 0, 'T>C': 0, 'T>G': 0};
  let snv = 0, ins = 0, del = 0, oth = 0, ti = 0, tv = 0, het = 0, hom = 0; const chr = {};
  R.forEach(r => r.alt.forEach(a => { if (a === '.' || a === '*') return; chr[r.ch] = (chr[r.ch] || 0) + 1;
    if (r.ref.length === 1 && a.length === 1 && /^[ACGT]$/.test(a)) { snv++; if (ts.has(r.ref + a)) ti++; else tv++; let f = r.ref, t = a; if (f === 'G' || f === 'A') { f = comp[f]; t = comp[t]; } spec[f + '>' + t]++; }
    else if (a.startsWith('<')) oth++; else if (a.length > r.ref.length) ins++; else if (a.length < r.ref.length) del++; else oth++; }));
  R.forEach(r => { if (/^0[/|]1$|^1[/|]0$/.test(r.gt)) het++; else if (/^1[/|]1$/.test(r.gt)) hom++; });
  const hits = AN_HOT.map(h => { const r = R.find(x => x.ch === h[2] && x.pos === h[3]); return r ? {h, r, same: r.ref === h[4] && r.alt.includes(h[5])} : null; }).filter(Boolean);
  const order = [...Array(22).keys()].map(i => String(i + 1)).concat(['X', 'Y', 'M', 'MT']), chs = Object.keys(chr).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const b37 = /37|hg19/i.test(V.build);
  AN.res.vcf = `<div class="anstats"><div><b>${R.length.toLocaleString()}</b><span>변이 (${V.pass ? 'PASS만' : '전체'})</span></div><div><b>${snv.toLocaleString()}</b><span>단일 염기 (SNV)</span></div><div><b>${(ins + del).toLocaleString()}</b><span>삽입 ${ins} / 결실 ${del}</span></div><div><b>${tv ? (ti / tv).toFixed(2) : '-'}</b><span>Ti/Tv</span></div></div>
    ${b37 ? '<div class="dwarn">이 VCF는 GRCh37(hg19) 기준으로 보임. 아래 핫스팟 위치는 GRCh38 좌표라 맞지 않음. liftover 뒤 다시 넣어 줘.</div>' : ''}
    <div class="sgrid"><div class="box"><h3>염기 치환 스펙트럼 <span class="en">피리미딘 기준 6종</span></h3>${anBars(Object.entries(spec).map(([k, v], i) => [k, v, ['#1a6fe0', '#212529', '#c2255c', '#adb5bd', '#2f9e44', '#f08c00'][i]]))}<p class="small" style="margin:6px 0 0">C>T가 특히 많으면 노화(탈아미노화)나 FFPE 손상, C>A가 많으면 흡연이나 산화 손상을 먼저 의심함. 정식 서명 분석은 SigProfiler 등으로 함.</p></div>
      <div class="box"><h3>품질 지표</h3>${anKv([['Ti/Tv', tv ? (ti / tv).toFixed(2) : '-'], ['이형접합 (0/1)', het.toLocaleString()], ['동형접합 (1/1)', hom.toLocaleString()], ['FILTER 통과 (PASS)', V.rec.filter(r => r.filter === 'PASS').length.toLocaleString() + ' / ' + V.rec.length.toLocaleString()]])}<p class="small" style="margin:6px 0 0">사람 WGS 생식세포 변이의 Ti/Tv는 보통 2.0~2.1, WES는 2.8~3.0 근처임. 크게 낮으면 거짓 양성이 많다는 신호임. 유전형은 첫 샘플(${esc(V.samples[0] || '없음')}) 기준.</p></div></div>
    <div class="box"><h3>알려진 암 핫스팟 위치 <span class="en">GRCh38, ${AN_HOT.length}곳 확인</span></h3>${hits.length ? `<div class="rwrap"><table class="rt st"><thead><tr><th>유전자</th><th>단백질 변화</th><th>위치</th><th>핫스팟 REF>ALT</th><th>내 VCF</th><th>판단</th></tr></thead><tbody>${hits.map(x => `<tr><td><b>${x.h[0]}</b></td><td>${x.h[1]}</td><td class="mono">chr${x.h[2]}:${x.h[3].toLocaleString()}</td><td class="mono">${x.h[4]}>${x.h[5]}</td><td class="mono">${esc(x.r.ref)}>${esc(x.r.alt.join(','))} (${esc(x.r.filter)})</td><td>${x.same ? '<b style="color:#c2255c">같은 변이</b>' : '같은 위치, 다른 염기'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small">확인한 핫스팟 위치에 변이가 없음.</p>'}
      <p class="small" style="margin:6px 0 0">${AN_HOT.map(h => h[0] + ' ' + h[1]).join(', ')} 위치만 봄. 전체 주석(유전자, 영향 예측)은 아래 스크립트의 VEP로 함. 환자 변이를 웹 주석 서비스에 올리지 않도록 이 화면에서는 외부 조회를 하지 않음.</p></div>
    <div class="box"><h3>염색체별 변이 수</h3>${anBars(chs.map(c => ['chr' + c, chr[c], '#5c7cfa']))}</div>`;
  $('#anres').innerHTML = AN.res.vcf; const cb = $('#vpass'); if (cb) cb.onchange = () => { V.pass = cb.checked; anRunVcf(); };
}
function anScriptSh() {
  const n = (AN.vcf && AN.vcf.name || 'sample.vcf').replace(/[^\w.\-가-힣]/g, '_');
  return ['vcf_analysis.sh', `#!/bin/bash
# K-BDS 유전체 AI 갤러리에서 만든 VCF 분석 스크립트
# 필요: bcftools, Ensembl VEP (오프라인 캐시, GRCh38). 환자 변이는 웹 VEP에 올리지 않고 내부 서버에서 돌림
set -e
VCF="${n}"
bgzip -c "$VCF" > "$VCF.gz" && tabix -p vcf "$VCF.gz"
${AN.vcf && AN.vcf.pass ? 'bcftools view -f PASS "$VCF.gz" -Oz -o pass.vcf.gz && tabix -p vcf pass.vcf.gz && VCF_IN=pass.vcf.gz' : 'VCF_IN="$VCF.gz"'}
bcftools stats "$VCF_IN" > stats.txt                 # Ti/Tv, 변이 종류, 치환 스펙트럼
plot-vcfstats -p stats_plots stats.txt || true
vep -i "$VCF_IN" --offline --cache --assembly GRCh38 --everything --vcf -o annotated.vcf --force_overwrite
filter_vep -i annotated.vcf -filter "IMPACT is HIGH or IMPACT is MODERATE" -o high_moderate.vcf --force_overwrite
`];
}

