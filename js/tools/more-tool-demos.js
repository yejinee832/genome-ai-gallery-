// ================= FOUR MORE TOOL DEMOS =================
const X4 = G.x4;
const srand = seed => { let s = seed % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
const ucscDb = (db, c, a, b) => `https://genome.ucsc.edu/cgi-bin/hgTracks?db=${db}&position=chr${c}:${a}-${b}`;
const ensLink = (id, sp) => `https://www.ensembl.org/${sp || 'Homo_sapiens'}/Gene/Summary?g=${id}`;
function geneLinks(g, sp) { return `<a href="${ensLink(g.id, sp)}" target="_blank" rel="noopener">${g.id}</a>`; }
function x4Steps(id, steps) {
  return `<ol class="dsteps" id="${id}steps">${steps.map((x,i) => `<li data-i="${i}"><span class="dst">○</span><div><b>${x.t}</b> <span class="small">${x.d}</span><div class="dcall"><code>${esc(x.call)}</code><span class="need">${x.need}</span><span class="now ${x.st==='사이트에서 가능'||x.st==='실제 값 사용'?'ok':''}">${x.st}</span></div></div></li>`).join('')}</ol>`;
}
function x4Animate(id, label, done) {
  const b = $('#' + id + 'run'); b.disabled = true; b.textContent = '실행 중…'; $('#' + id + 'res').innerHTML = '';
  const lis = $$('#' + id + 'steps li'); lis.forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
  let i = 0;
  const tick = () => {
    if (i > 0) { lis[i-1].className = 'done'; lis[i-1].querySelector('.dst').textContent = '✓'; }
    if (i < lis.length) { lis[i].className = 'on'; lis[i].querySelector('.dst').textContent = '✱'; i++; setTimeout(tick, 550); return; }
    done(); $$('#' + id + 'res table.rt').forEach(sortable); b.disabled = false; b.textContent = '▶ ' + label + ' 다시 실행';
  };
  tick();
}
function x4Shell(o) {
  const d = DS(o.ds);
  return `<div class="box demo" id="demo"><h3>▶ 이 과제 실행해 보기 <span class="dtag">데모</span></h3>
    <div class="dwarn"><b>데모 안내</b>: ${o.warn} 실제로 돌리려면 K-BDS 파일 접근 API와 계산 서버가 필요함.</div>
    ${o.search}<div id="${o.id}view">${o.view()}</div>
    <div class="dset" style="margin-top:14px"><label>입력 데이터<select><option>${o.ds}, ${esc(o.dsName)}</option><option disabled>내 파일 올리기 (내 데이터 공간)</option></select></label>
      <label>도구<select><option>${o.tool}</option></select></label><button class="runb" id="${o.id}run">▶ ${o.label} 실행</button></div>
    <div class="small">입력 데이터의 기록 문제: ${d.issues.map(esc).join(' / ')}. 결과를 볼 때 이 점을 함께 고려해야 함.</div>
    ${x4Steps(o.id, o.steps)}<div id="${o.id}res"></div></div>`;
}
function chipRow(id, label, items, cur, ph) {
  return `<div class="gsearch"><span class="small" style="font-weight:700">${label}</span>${ph ? `<input id="${id}q" value="${cur}" placeholder="${ph}"><button class="runb sm" id="${id}qb" style="margin:0">찾기</button>` : ''}
    <span class="small">${ph ? '바로 보기:' : ''}</span>${items.map(g => `<button class="qc x4chip${g === cur ? ' on' : ''}" data-x="${id}" data-g="${g}">${g}</button>`).join('')}<span id="${id}msg" class="small" style="color:#b91c1c"></span></div>`;
}
// ---------- generic genome track ----------
function trackSVG(R, layers, opt = {}) {
  const W = 900, x0 = 10, x1 = W - 10, sx = p => x0 + (p - R.s) / (R.e - R.s) * (x1 - x0);
  let y = 22, s = '';
  const span = R.e - R.s, b10 = Math.pow(10, Math.floor(Math.log10(span / 6))), step = [1,2,5,10].map(k => k * b10).find(v => span / v <= 7), t0 = Math.ceil(R.s / step) * step;
  for (let t = t0; t <= R.e; t += step) s += `<line x1="${sx(t)}" x2="${sx(t)}" y1="14" y2="19" stroke="#94a3b8"/><text x="${sx(t)}" y="11" font-size="10" text-anchor="middle" fill="#767676">${fmtN(t)}</text>`;
  s += `<line x1="${x0}" x2="${x1}" y1="19" y2="19" stroke="#cbd5e1"/>`;
  layers.forEach(L => {
    s += `<text x="${x0}" y="${y + 10}" font-size="10.5" font-weight="700" fill="#475569">${L.name}</text>`; y += 14;
    if (L.type === 'genes') { L.genes.forEach((g, k) => { const yy = y + (k % (L.rows || 1)) * 20, a = Math.max(g.txs, R.s), b = Math.min(g.txe, R.e); if (b < R.s || a > R.e) return;
        s += `<line x1="${sx(a)}" x2="${sx(b)}" y1="${yy + 6}" y2="${yy + 6}" stroke="#334155"/>`;
        g.ex.forEach(([p,q]) => { if (q < R.s || p > R.e) return; s += `<rect x="${sx(Math.max(p,R.s))}" y="${yy}" width="${Math.max(sx(Math.min(q,R.e)) - sx(Math.max(p,R.s)), 1.5)}" height="12" fill="#0e3a8c"><title>${g.sym} 엑손 ${fmtN(p)}-${fmtN(q)}</title></rect>`; });
        const tx = g.strand > 0 ? a : b; s += `<text x="${Math.min(Math.max(sx((a+b)/2), 30), W - 30)}" y="${yy + 24}" font-size="10.5" text-anchor="middle" fill="#0e3a8c" font-weight="700">${g.sym} ${g.strand > 0 ? '→' : '←'}</text>`; });
      y += (L.rows || 1) * 20 + 14; }
    if (L.type === 'feat') { L.items.forEach(f => { if (f.e < R.s || f.s > R.e) return; s += `<rect x="${sx(f.s)}" y="${y}" width="${Math.max(sx(f.e) - sx(f.s), 2)}" height="12" rx="2" fill="${f.c}"${f.op ? ` opacity="${f.op}"` : ''}><title>${esc(f.t)}</title></rect>`; }); y += 20; }
    if (L.type === 'signal') { const h = L.h || 40, mx = L.max || Math.max(...L.v, 1e-6), n = L.v.length, bw = (x1 - x0) / n;
      let p = `M${x0} ${y + h}`; L.v.forEach((v, i) => p += `L${x0 + i * bw} ${y + h - Math.min(v / mx, 1) * h}L${x0 + (i + 1) * bw} ${y + h - Math.min(v / mx, 1) * h}`); p += `L${x1} ${y + h}Z`;
      s += `<path d="${p}" fill="${L.c}" opacity=".85"/><line x1="${x0}" x2="${x1}" y1="${y + h}" y2="${y + h}" stroke="#e2e8f0"/>`; y += h + 8; }
    if (L.type === 'states') { const n = L.v.length, bw = (x1 - x0) / n; L.v.forEach((st, i) => s += `<rect x="${x0 + i * bw}" y="${y}" width="${bw + .4}" height="16" fill="${L.cols[st]}"/>`); y += 24; }
  });
  if (opt.mark) s = `<rect x="${sx(opt.mark[0])}" y="20" width="${Math.max(sx(opt.mark[1]) - sx(opt.mark[0]), 1)}" height="${y - 20}" fill="#fde68a" opacity=".35"/>` + s;
  return `<svg viewBox="0 0 ${W} ${y + 4}" class="trk" role="img" aria-label="유전체 구간 트랙">${s}</svg>`;
}

// ---------- 1. DESeq2 ----------
let DEG = 'COL1A1';
const DE_STEPS = [
  {t:'유전자 주석 받기', d:'비교할 유전자의 Ensembl ID와 위치를 공개 주석에서 받음', call:'POST rest.ensembl.org/lookup/symbol/homo_sapiens', need:'공개 API', st:'실제 값 사용'},
  {t:'시료와 파일 받기', d:'KAP230667의 HCT-116 3개, CCD-18Co 3개 RNA-seq 파일을 버전과 함께 받음', call:'GET /api/v1/projects/KAP230667/files?type=RNA-seq (가상 주소)', need:'K-BDS 파일 접근 API', st:'K-BDS에 없음'},
  {t:'정렬과 유전자별 셈', d:'STAR로 정렬하고 유전자마다 리드 수를 세어 셈 행렬을 만듦', call:'STAR --quantMode GeneCounts → counts.tsv', need:'계산 서버', st:'서버 필요'},
  {t:'DESeq2 실행', d:'세포주를 조건으로 두고 정규화, 분산 추정, Wald 검정을 함', call:'DESeq(dds, design = ~ cell_line); results(alpha = 0.05)', need:'R 계산 서버', st:'서버 필요'},
  {t:'비교와 기록', d:'유의한 유전자를 고르고 쓴 데이터 번호와 도구 버전을 남김', call:'result: KAP230667, Ensembl GRCh38, DESeq2', need:'결과 저장소', st:'사이트에서 가능'}];
const DEGRP = {'상피':'상피세포 표지', '종양':'종양 관련', '분화':'장 상피 분화 표지', '섬유모세포':'섬유모세포, 기질 표지', '기준':'기준 유전자 (변화 없어야 함)'};
function deCard(sym) { const g = X4.de.find(x => x.sym === sym);
  return `<div class="mini"><div class="mh"><b>${g.sym}</b> <span class="small">${esc(g.desc)}</span> <span class="tag P" style="margin:0">${DEGRP[g.grp]}</span></div>
    <div class="small mono">${geneLinks(g)} · chr${g.chr}:${fmtN(g.start)}-${fmtN(g.end)} (${g.strand > 0 ? '+' : '−'}) · <a href="${ucscDb('hg38', g.chr, g.start, g.end)}" target="_blank" rel="noopener">UCSC ↗</a> · <a href="https://www.ncbi.nlm.nih.gov/gene/?term=${g.sym}%5Bsym%5D+AND+human%5Borgn%5D" target="_blank" rel="noopener">NCBI ↗</a></div></div>`; }
function deView() {
  return deCard(DEG) + `<h4 class="gh4">비교할 유전자 ${X4.de.length}개 <span class="small">(행을 누르면 위 카드가 바뀜)</span></h4><div class="rwrap"><table class="rt jt"><thead><tr>${TH('유전자')}${TH('Ensembl')}${TH('위치 (GRCh38)')}${TH('묶음')}</tr></thead><tbody>${X4.de.map(g => `<tr class="x4r" data-x="de" data-g="${g.sym}"><td><b>${g.sym}</b></td><td class="mono">${geneLinks(g)}</td><td class="mono">chr${g.chr}:${fmtN(g.start)}</td><td class="small">${DEGRP[g.grp]}</td></tr>`).join('')}</tbody></table></div>`;
}
function volcano() {
  const W = 560, H = 360, x0 = 46, x1 = W - 14, y0 = H - 36, y1 = 14, sx = v => x0 + (v + 12) / 24 * (x1 - x0), sy = v => y0 - Math.min(v, 180) / 180 * (y0 - y1);
  const r = srand(7); let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="화산 그림">`;
  [-10,-5,0,5,10].forEach(t => s += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${y1}" y2="${y0}" stroke="#eef2f7"/><text x="${sx(t)}" y="${y0 + 14}" font-size="10" text-anchor="middle" fill="#94a3b8">${t}</text>`);
  [0,50,100,150].forEach(t => s += `<line x1="${x0}" x2="${x1}" y1="${sy(t)}" y2="${sy(t)}" stroke="#eef2f7"/><text x="${x0 - 5}" y="${sy(t) + 3}" font-size="10" text-anchor="end" fill="#94a3b8">${t}</text>`);
  s += `<line x1="${sx(-1)}" x2="${sx(-1)}" y1="${y1}" y2="${y0}" stroke="#b91c1c" stroke-dasharray="3 3"/><line x1="${sx(1)}" x2="${sx(1)}" y1="${y1}" y2="${y0}" stroke="#b91c1c" stroke-dasharray="3 3"/><line x1="${x0}" x2="${x1}" y1="${sy(1.3)}" y2="${sy(1.3)}" stroke="#b91c1c" stroke-dasharray="3 3"/>`;
  for (let i = 0; i < 700; i++) { const l = gauss(r) * 1.6, p = Math.abs(l) * (2 + r() * 6) * (r() < .1 ? 3 : 1) + r() * 1.5; s += `<circle cx="${sx(Math.max(-12, Math.min(12, l)))}" cy="${sy(p)}" r="1.8" fill="${Math.abs(l) > 1 && p > 1.3 ? '#94a3b8' : '#d7dde6'}"/>`; }
  X4.de.forEach(g => { const up = g.lfc > 1 && g.lp > 1.3, dn = g.lfc < -1 && g.lp > 1.3, c = up ? '#dc2626' : dn ? '#2563eb' : '#64748b', sel = g.sym === DEG;
    s += `<g class="x4pt" data-x="de" data-g="${g.sym}" style="cursor:pointer"><circle cx="${sx(g.lfc)}" cy="${sy(g.lp)}" r="${sel ? 6 : 4.2}" fill="${c}" stroke="${sel ? '#111' : '#fff'}" stroke-width="1.2"/><text x="${sx(g.lfc) + (g.lfc > 0 ? 7 : -7)}" y="${sy(g.lp) + 3.5}" font-size="10.5" font-weight="700" text-anchor="${g.lfc > 0 ? 'start' : 'end'}" fill="${c}">${g.sym}</text></g>`; });
  s += `<text x="${(x0 + x1) / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="#475569">log2 배수 변화 (HCT-116 / CCD-18Co)</text><text x="12" y="${(y0 + y1) / 2}" font-size="11" text-anchor="middle" fill="#475569" transform="rotate(-90 12 ${(y0 + y1) / 2})">-log10 보정 p</text></svg>`;
  return `<div class="vizbox"><div class="pileh"><b>화산 그림</b> <span class="dtag">예시 값</span></div>${s}<div class="small"><span style="color:#dc2626">●</span> HCT-116에서 높음 <span style="color:#2563eb">●</span> CCD-18Co에서 높음 <span style="color:#64748b">●</span> 차이 없음. 이름 붙은 점은 실제 유전자이고 위치는 예시 값임. 회색 점은 나머지 유전자의 예시 분포임. 점을 누르면 오른쪽 그림이 바뀜.</div></div>`;
}
function deBox() { const g = X4.de.find(x => x.sym === DEG), mx = Math.max(...g.cA, ...g.cB) * 1.15, W = 300, H = 300, y0 = 250, y1 = 20, sy = v => y0 - v / mx * (y0 - y1);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="vafsvg" role="img" aria-label="${g.sym} 정규화 셈">`;
  [[g.cA,'HCT-116','#dc2626',90],[g.cB,'CCD-18Co','#2563eb',210]].forEach(([v,n,c,x]) => { const m = v.reduce((a,b)=>a+b,0)/v.length;
    s += `<rect x="${x - 34}" y="${sy(m)}" width="68" height="${y0 - sy(m)}" fill="${c}" opacity=".18"/><line x1="${x - 34}" x2="${x + 34}" y1="${sy(m)}" y2="${sy(m)}" stroke="${c}" stroke-width="2"/>`;
    v.forEach((q,i) => s += `<circle cx="${x - 18 + i * 18}" cy="${sy(q)}" r="5.5" fill="${c}"><title>${fmtN(q)}</title></circle>`);
    s += `<text x="${x}" y="${y0 + 18}" font-size="12" text-anchor="middle" font-weight="700" fill="#334155">${n}</text>`; });
  s += `<line x1="30" x2="${W - 10}" y1="${y0}" y2="${y0}" stroke="#cbd5e1"/><text x="30" y="${y1 - 6}" font-size="10" fill="#767676">정규화 셈 (최대 ${fmtN(Math.round(mx))})</text></svg>`;
  return `<div class="vizbox"><div class="pileh"><b>${g.sym}</b> 시료별 정규화 셈 <span class="dtag">예시 값</span></div>${s}<div class="small">log2 배수 변화 ${g.lfc > 0 ? '+' : ''}${g.lfc.toFixed(2)}, 보정 p ${g.padj < 1e-4 ? g.padj.toExponential(1) : g.padj.toFixed(3)}. 세포주마다 시료 3개(예시)를 점으로 그림.</div></div>`; }
function deRes() {
  const up = X4.de.filter(g => g.lfc > 1 && g.lp > 1.3).length, dn = X4.de.filter(g => g.lfc < -1 && g.lp > 1.3).length;
  return `<div class="dsum"><div class="stat"><b>${up}</b><span>HCT-116에서 높은 유전자 (예시 값)</span></div><div class="stat"><b>${dn}</b><span>CCD-18Co에서 높은 유전자 (예시 값)</span></div><div class="stat"><b>${X4.de.length - up - dn}</b><span>차이 없음, 기준 유전자 포함 (예시 값)</span></div></div>
    <div class="vizgrid" id="devz">${volcano()}${deBox()}</div>
    <div class="rwrap"><table class="rt jt"><thead><tr>${TH('유전자')}${TH('묶음')}${TH('평균 셈')}${TH('log2 배수')}${TH('보정 p')}${TH('판정')}</tr></thead><tbody>${X4.de.slice().sort((a,b) => b.lp - a.lp).map(g => `<tr class="x4r" data-x="de" data-g="${g.sym}"><td><b>${g.sym}</b><br><span class="small mono">${g.id}</span></td><td class="small">${DEGRP[g.grp]}</td><td data-v="${g.bm}">${fmtN(g.bm)}</td><td data-v="${g.lfc}">${g.lfc > 0 ? '+' : ''}${g.lfc.toFixed(2)}</td><td data-v="${g.lp}">${g.padj < 1e-4 ? g.padj.toExponential(1) : g.padj.toFixed(3)}</td><td>${g.lp > 1.3 && Math.abs(g.lfc) > 1 ? `<span class="dvpass" style="background:${g.lfc > 0 ? '#dc2626' : '#2563eb'}">${g.lfc > 0 ? 'HCT-116 ↑' : 'CCD-18Co ↑'}</span>` : '<span class="small">차이 없음</span>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="small" style="margin-top:6px">유전자 이름, Ensembl ID, 위치는 실제 값이고, 셈, 배수 변화, p 값은 보기용 예시 값임. 상피 표지는 대장암 세포주에서, 콜라겐 같은 기질 유전자는 섬유모세포에서 높게 나오도록 예시를 만들었고, 기준 유전자는 변화가 없게 둠. 세포주 비교는 처리 효과가 아니라 세포 종류 차이라는 점에 주의해야 함.</div>`;
}
function deDemo() { return x4Shell({id:'de', ds:'KAP230667', dsName:'HCT-116 대 CCD-18Co RNA-seq', tool:'DESeq2 (R, Bioconductor)', label:'DESeq2', steps:DE_STEPS,
  warn:'유전자 기호, Ensembl ID, 위치(GRCh38)는 Ensembl 공개 주석에서 받은 <b>실제 값</b>임 (2026-11-28 조회). 셈, 배수 변화, p 값은 계산하지 않은 <b>보기용 예시 값</b>임.',
  search: chipRow('de', '유전자 검색', ['CDH1','EPCAM','COL1A1','VIM','MYC','GAPDH'], DEG, '유전자 기호 (예: VIM)'), view: deView}); }

// ---------- 2. Scanpy / Seurat ----------
let SCG = 'TH';
const SC_STEPS = [
  {t:'표지 유전자 주석 받기', d:'세포 유형별로 널리 쓰는 표지 유전자의 Ensembl ID와 위치를 받음', call:'POST rest.ensembl.org/lookup/symbol/homo_sapiens', need:'공개 API', st:'실제 값 사용'},
  {t:'셈 행렬 받기', d:'KSE102939 흑질 단일핵 RNA-seq의 세포별 셈 행렬을 받음. 환자 데이터라 밖으로 내보내지 않고 안에서 돌려야 할 수 있음', call:'GET /api/v1/projects/KSE102939/matrix (가상 주소)', need:'파일 접근 API, 제한 데이터 원격 분석', st:'K-BDS에 없음'},
  {t:'품질 관리와 정규화', d:'유전자 수, 미토콘드리아 비율로 세포를 거르고 정규화, 변동 유전자 선택, PCA를 함', call:'sc.pp.filter_cells → normalize_total → log1p → pca', need:'계산 서버', st:'서버 필요'},
  {t:'군집과 세포 주석', d:'이웃 그래프로 군집을 나누고 UMAP을 그린 뒤, 표지 유전자 점수로 군집마다 세포 유형을 붙임', call:'sc.pp.neighbors → sc.tl.leiden → sc.tl.umap → score_genes', need:'계산 서버', st:'서버 필요'},
  {t:'비교와 기록', d:'세포 유형 비율과 표지 발현을 남기고, 쓴 데이터 번호를 기록함', call:'result: KSE102939, GRCh38, Scanpy', need:'결과 저장소', st:'사이트에서 가능'}];
const SCALL = () => X4.sc.flatMap(t => t.mk.map(m => m.sym));
function scView() {
  return `<h4 class="gh4">세포 유형과 표지 유전자 <span class="small">(표지를 누르면 실행 뒤 UMAP이 그 유전자 발현으로 칠해짐)</span></h4><div class="rwrap"><table class="rt jt"><thead><tr>${TH('세포 유형')}<th>표지 유전자 (Ensembl, GRCh38 위치)</th></tr></thead><tbody>${X4.sc.map(t => `<tr><td><span style="color:${t.c}">●</span> <b>${t.n}</b></td><td>${t.mk.map(m => `<span class="mkchip${m.sym === SCG ? ' on' : ''}" data-g="${m.sym}"><b>${m.sym}</b> <a class="mono" href="${ensLink(m.id)}" target="_blank" rel="noopener">${m.id}</a> <span class="small mono">chr${m.chr}:${fmtN(m.start)}</span></span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>
    <div class="small">표지 유전자는 뇌 단일세포 연구에서 흔히 쓰는 것을 골랐음. 도파민 뉴런(TH, SLC6A3)은 흑질에서 파킨슨병과 직접 관련된 세포임.</div>`;
}
let SCPTS = null;
function scPoints() { if (SCPTS) return SCPTS; const r = srand(11), pts = []; const N = 1600;
  X4.sc.forEach((t, k) => { const n = Math.round(N * t.f); for (let i = 0; i < n; i++) pts.push({k, x: t.ctr[0] + gauss(r) * (0.9 + .4 * (k % 3)), y: t.ctr[1] + gauss(r) * 0.9, z: r()}); });
  return SCPTS = pts; }
function scExpr(sym, k, z) { const own = X4.sc.findIndex(t => t.mk.some(m => m.sym === sym)); if (sym === 'RBFOX3') return [0,1,2].includes(k) ? .6 + z * .4 : z * .08;
  return k === own ? (z < .85 ? .45 + z * .6 : .05) : (z < .06 ? z * 3 : 0); }
function umap() {
  const W = 520, H = 420, sx = v => 30 + (v + 12) / 24 * (W - 60), sy = v => H - 30 - (v + 12) / 24 * (H - 60), own = SCG ? X4.sc.findIndex(t => t.mk.some(m => m.sym === SCG)) : -1;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="UMAP">`;
  scPoints().forEach(p => { const e = SCG ? Math.min(scExpr(SCG, p.k, p.z), 1) : null;
    s += `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="2.3" fill="${SCG ? `rgb(${Math.round(226 - e * 200)},${Math.round(232 - e * 190)},${Math.round(240 - e * 60)})` : X4.sc[p.k].c}" opacity=".85"/>`; });
  X4.sc.forEach(t => s += `<text x="${sx(t.ctr[0])}" y="${sy(t.ctr[1] + 3.2)}" font-size="11" font-weight="800" text-anchor="middle" fill="#1e293b" stroke="#fff" stroke-width="3" paint-order="stroke">${t.n}</text>`);
  s += `<text x="${W/2}" y="${H - 8}" font-size="11" text-anchor="middle" fill="#475569">UMAP 1</text><text x="12" y="${H/2}" font-size="11" text-anchor="middle" fill="#475569" transform="rotate(-90 12 ${H/2})">UMAP 2</text></svg>`;
  return `<div class="vizbox"><div class="pileh"><b>UMAP</b> ${SCG ? `${SCG} 발현으로 칠함 <button class="qc" id="scclr">세포 유형으로 보기</button>` : '세포 유형으로 칠함'} <span class="dtag">예시 그림</span></div>${s}<div class="small">점 하나가 세포 하나임 (예시 ${scPoints().length}개). ${SCG ? '진할수록 발현이 높음.' : '표지 유전자를 누르면 그 유전자 발현으로 바뀜.'}</div></div>`;
}
function dotplot() {
  const genes = SCALL(), W = 40 + genes.length * 24 + 130, H = 40 + X4.sc.length * 26 + 50;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="vafsvg" role="img" aria-label="표지 유전자 점그림">`;
  X4.sc.forEach((t, k) => { const y = 30 + k * 26; s += `<text x="${W - 124}" y="${y + 4}" font-size="11" fill="#1e293b">${t.n}</text>`;
    genes.forEach((g, j) => { const own = t.mk.some(m => m.sym === g) || (g === 'RBFOX3' && k < 3), frac = own ? .7 + ((k * 7 + j) % 5) * .06 : ((k + j) % 4) * .03, mean = own ? .6 + ((k + j * 3) % 4) * .1 : frac * 1.5;
      s += `<circle cx="${30 + j * 24}" cy="${y}" r="${2 + frac * 9}" fill="rgb(${Math.round(226 - mean * 200)},${Math.round(232 - mean * 190)},${Math.round(240 - mean * 60)})"/>`; }); });
  genes.forEach((g, j) => s += `<text x="${30 + j * 24}" y="${40 + X4.sc.length * 26}" font-size="10.5" text-anchor="end" fill="#334155" transform="rotate(-55 ${30 + j * 24} ${40 + X4.sc.length * 26})">${g}</text>`);
  s += '</svg>';
  return `<div class="vizbox"><div class="pileh"><b>표지 유전자 점그림</b> <span class="dtag">예시 값</span></div>${s}<div class="small">원 크기는 그 유전자가 잡힌 세포 비율, 색은 평균 발현. 대각선으로 진한 원이 모이면 주석이 잘 맞은 것임.</div></div>`;
}
function scRes() {
  const pts = scPoints(), cnt = X4.sc.map((t, k) => pts.filter(p => p.k === k).length);
  return `<div class="dsum"><div class="stat"><b>${fmtN(pts.length)}</b><span>세포 (예시 값)</span></div><div class="stat"><b>${X4.sc.length}</b><span>붙인 세포 유형</span></div><div class="stat"><b>${(cnt[0] / pts.length * 100).toFixed(1)}%</b><span>도파민 뉴런 비율 (예시 값)</span></div></div>
    <div class="vizgrid" id="scvz">${umap()}${dotplot()}</div>
    <div class="vizbox"><div class="pileh"><b>세포 유형 비율</b> <span class="dtag">예시 값</span></div><div class="stack">${X4.sc.map((t,k) => `<span style="flex:${cnt[k]};background:${t.c}" title="${t.n} ${cnt[k]}"></span>`).join('')}</div><div class="small">${X4.sc.map((t,k) => `<span style="color:${t.c}">■</span> ${t.n} ${(cnt[k] / pts.length * 100).toFixed(0)}%`).join(' &nbsp;')}</div></div>
    <div class="small" style="margin-top:6px">세포 유형과 표지 유전자, Ensembl ID는 실제 값이고, 세포 수, UMAP 위치, 발현, 비율은 보기용 예시 값임. 흑질 단일핵 데이터는 희소돌기아교세포가 가장 많고 도파민 뉴런은 적은 편이라 예시도 그렇게 맞춤. 실제 분석에서는 환자와 대조군을 나눠 비율을 비교하게 됨.</div>`;
}
function scDemo() { return x4Shell({id:'sc', ds:'KSE102939', dsName:'한국인 파킨슨병 흑질 단일핵 RNA-seq', tool:'Scanpy (Leiden 군집 + 표지 점수)', label:'세포 주석', steps:SC_STEPS,
  warn:'세포 유형과 표지 유전자 기호, Ensembl ID, 위치(GRCh38)는 <b>실제 값</b>임 (2026-11-28 조회). 세포 수, UMAP, 발현은 계산하지 않은 <b>보기용 예시 값</b>임.',
  search: chipRow('sc', '표지 유전자 검색', ['TH','GFAP','MBP','P2RY12','CLDN5'], SCG, '유전자 기호 (예: AQP4)'), view: scView}); }

// ---------- 3. MACS ----------
let PKG = 'MYC';
const PK_STEPS = [
  {t:'유전자와 조절 영역 주석 받기', d:'유전자 구조와 Ensembl 조절 영역(프로모터, 인핸서, CTCF 결합 자리)을 받음', call:'GET rest.ensembl.org/overlap/region/human/{region}?feature=regulatory', need:'공개 API', st:'실제 값 사용'},
  {t:'파일 받기', d:'KAP220170 HCT116 ATAC-seq 파일을 받음. K-BDS에는 ChIA-PET로 잘못 등록돼 있어 기법을 확인해야 함', call:'GET /api/v1/projects/KAP220170/files?type=ATAC (가상 주소)', need:'K-BDS 파일 접근 API', st:'K-BDS에 없음'},
  {t:'정렬과 중복 제거', d:'Bowtie2로 정렬하고 중복, 미토콘드리아 리드를 뺌', call:'bowtie2 -X 2000 → samtools markdup → 미토콘드리아 제외', need:'계산 서버', st:'서버 필요'},
  {t:'MACS 피크 찾기', d:'Tn5 절단 위치를 기준으로 열린 영역 피크를 찾음', call:'macs3 callpeak -f BAMPE -g hs --nomodel --shift -100 --extsize 200 -q 0.01', need:'계산 서버', st:'서버 필요'},
  {t:'피크 분류와 기록', d:'피크를 Ensembl 조절 영역과 겹쳐 프로모터, 인핸서, CTCF 자리로 나누고 기록함', call:'bedtools intersect peaks.bed regulatory.bed', need:'결과 저장소', st:'사이트에서 가능'}];
const RCOL = {promoter:'#dc2626', enhancer:'#f59e0b', CTCF_binding_site:'#2563eb', open_chromatin_region:'#94a3b8'};
const RKO = {promoter:'프로모터', enhancer:'인핸서', CTCF_binding_site:'CTCF 결합', open_chromatin_region:'열린 크로마틴'};
function pkRegion(g) { const v = X4.pk[g]; return {s: v.tss - 10000, e: v.tss + 10000}; }
function pkGene(v, g) { return {sym:g, txs:v.txs, txe:v.txe, strand:v.strand, ex:v.ex}; }
function pkView(run) {
  const v = X4.pk[PKG], R = pkRegion(PKG);
  const layers = [{type:'genes', name:`유전자 (Ensembl ${v.tx})`, genes:[pkGene(v, PKG)]}, {type:'feat', name:'Ensembl 조절 영역 (실제)', items:v.reg.map(([id,a,b,t]) => ({s:a, e:b, c:RCOL[t] || '#94a3b8', t:`${id} ${RKO[t] || t} ${fmtN(a)}-${fmtN(b)}`}))}];
  if (run) { const n = 400, bw = (R.e - R.s) / n, r = srand(PKG.length * 97), sig = [...Array(n)].map((_, i) => { const p = R.s + (i + .5) * bw; let y = .4 + r() * .5; v.peaks.forEach(k => { const m = (k.s + k.e) / 2, w = (k.e - k.s) / 2.2; y += k.fold * Math.exp(-((p - m) ** 2) / (2 * w * w)); }); return y; });
    layers.push({type:'signal', name:'ATAC 신호 (예시)', v:sig, c:'#0e66fc', h:46}, {type:'feat', name:'MACS 피크 (예시)', items:v.peaks.map(k => ({s:k.s, e:k.e, c:'#111827', t:`${RKO[k.typ]} 피크, 배수 ${k.fold}`}))}); }
  return `<div class="mini"><div class="mh"><b>${PKG}</b> <span class="small">${esc(v.desc)}</span></div><div class="small mono">${geneLinks(v)} · chr${v.chr}:${fmtN(v.start)}-${fmtN(v.end)} (${v.strand > 0 ? '+' : '−'}) · 전사 시작점 ${fmtN(v.tss)} · <a href="${ucscDb('hg38', v.chr, R.s, R.e)}" target="_blank" rel="noopener">UCSC에서 이 구간 ↗</a></div></div>
    <div class="vizbox"><div class="pileh"><b>전사 시작점 ±10 kb</b> (chr${v.chr}:${fmtN(R.s)}-${fmtN(R.e)})</div>${trackSVG(R, layers, {mark:[v.tss - 150, v.tss + 150]})}
    <div class="small">${Object.entries(RKO).slice(0,3).map(([k,n]) => `<span style="color:${RCOL[k]}">■</span> ${n}`).join(' &nbsp;')} &nbsp;<span style="color:#e4b63a">■</span> 전사 시작점. 유전자 구조와 조절 영역은 Ensembl 실제 값이고${run ? ', ATAC 신호와 피크는 조절 영역 위에 놓은 예시임' : ''}.</div></div>`;
}
function pkRes() { const v = X4.pk[PKG], ps = v.peaks.slice().sort((a,b) => b.fold - a.fold), cnt = t => ps.filter(p => p.typ === t).length;
  return `<div class="dsum"><div class="stat"><b>${ps.length}</b><span>${PKG} 주변 피크 (예시 값)</span></div><div class="stat"><b>${cnt('promoter')} / ${cnt('enhancer')} / ${cnt('CTCF_binding_site')}</b><span>프로모터 / 인핸서 / CTCF</span></div><div class="stat"><b>${ps[0] ? ps[0].fold : '-'}</b><span>가장 강한 피크 배수 (예시 값)</span></div></div>
    <div id="pkvz2">${pkView(true)}</div>
    <div class="rwrap"><table class="rt jt"><thead><tr>${TH('#')}${TH('피크 위치 (예시)')}${TH('겹친 Ensembl 영역')}${TH('분류')}${TH('전사 시작점과 거리')}${TH('배수')}${TH('-log10 q')}</tr></thead><tbody>${ps.map((p,i) => `<tr><td>${i+1}</td><td class="mono">chr${v.chr}:${fmtN(p.s)}-${fmtN(p.e)}</td><td class="mono"><a href="https://www.ensembl.org/Homo_sapiens/Regulation/Summary?rf=${p.rid}" target="_blank" rel="noopener">${p.rid}</a></td><td><span style="color:${RCOL[p.typ]}">■</span> ${RKO[p.typ]}</td><td data-v="${p.d}">${p.d > 0 ? '+' : ''}${fmtN(p.d)} bp</td><td data-v="${p.fold}">${p.fold}</td><td data-v="${p.lq}">${p.lq}</td></tr>`).join('')}</tbody></table></div>
    <div class="small" style="margin-top:6px">겹친 Ensembl 조절 영역 번호와 종류는 실제 값이고, 피크 위치, 배수, q 값은 그 영역 위에 놓은 보기용 예시 값임. 거리는 전사 방향 기준(+는 하류). 이렇게 나눈 피크가 "접근성 피크 분류" 과제의 정답 표가 됨.</div>`; }
function pkDemo() { return x4Shell({id:'pk', ds:'KAP220170', dsName:'HCT116 FOXD2 크로마틴 (ATAC, ChIP)', tool:'MACS3 (ATAC 모드)', label:'피크 찾기', steps:PK_STEPS,
  warn:'유전자 구조, 전사 시작점, Ensembl 조절 영역(번호, 위치, 종류)은 <b>실제 값</b>임 (2026-11-28 조회). ATAC 신호, 피크 위치와 세기는 계산하지 않은 <b>보기용 예시 값</b>임.',
  search: chipRow('pk', '유전자 고르기', Object.keys(X4.pk), PKG), view: () => pkView(false)}); }

// ---------- 4. ChromHMM ----------
let CHR = 'Hoxa 클러스터';
const CH_STEPS = [
  {t:'유전자 주석 받기', d:'마우스 GRCm39에서 구간 안 유전자의 엑손 좌표를 받음', call:'POST rest.ensembl.org/lookup/symbol/mus_musculus?expand=1', need:'공개 API', st:'실제 값 사용'},
  {t:'파일 받기', d:'KAP241890 마우스 배아줄기세포 ChIP-seq, CUT&Tag 파일을 받음. 어떤 히스톤 표지가 있는지는 파일 정보로 확인해야 함', call:'GET /api/v1/projects/KAP241890/files?type=ChIP (가상 주소)', need:'K-BDS 파일 접근 API', st:'K-BDS에 없음'},
  {t:'200 bp 구간 이진화', d:'표지마다 200 bp 구간에 신호가 있는지 0과 1로 바꿈', call:'java -jar ChromHMM.jar BinarizeBam mm39.sizes bams/ marks.txt binarized/', need:'계산 서버', st:'서버 필요'},
  {t:'ChromHMM 학습', d:'표지 조합으로 상태 6개를 학습하고 구간마다 상태를 붙임', call:'java -jar ChromHMM.jar LearnModel binarized/ out/ 6 mm39', need:'계산 서버', st:'서버 필요'},
  {t:'상태 해석과 기록', d:'상태마다 표지 조합을 보고 이름을 붙이고, 쓴 데이터 번호를 기록함', call:'result: KAP241890, GRCm39, ChromHMM 6 상태', need:'결과 저장소', st:'사이트에서 가능'}];
const MARKS = ['H3K4me3', 'H3K27ac', 'H3K36me3', 'H3K27me3'], MCOL = ['#dc2626', '#f59e0b', '#16a34a', '#7c3aed'];
const STATES = [['활성 프로모터','#dc2626',[.95,.7,.05,.03]],['인핸서','#f59e0b',[.15,.8,.05,.02]],['전사 중','#16a34a',[.03,.05,.85,.02]],['이가 프로모터','#a855f7',[.8,.08,.02,.85]],['폴리콤 억제','#64748b',[.05,.03,.02,.8]],['신호 없음','#e5e7eb',[.02,.02,.03,.04]]];
function chStates(key) { const R = X4.ch[key], n = Math.round((R.e - R.s) / 200), r = srand(key.length * 131 + 3), st = Array(n).fill(5), bin = p => Math.floor((p - R.s) / 200);
  R.genes.forEach(g => { const tss = g.strand > 0 ? g.txs : g.txe, a = bin(Math.min(g.txs, g.txe)), b = bin(Math.max(g.txs, g.txe)), t = bin(tss);
    if (R.mode === 'act') { for (let i = Math.max(a,0); i <= Math.min(b, n-1); i++) st[i] = 2; for (let i = t - 5; i <= t + 5; i++) if (i >= 0 && i < n) st[i] = 0; [-25, -14, 18].forEach(o => { for (let i = t + o * g.strand; i < t + o * g.strand + 4; i++) if (i >= 0 && i < n && r() < .9) st[i] = 1; }); }
    else { for (let i = Math.max(a - 20, 0); i <= Math.min(b + 20, n - 1); i++) st[i] = 4; for (let i = t - 7; i <= t + 7; i++) if (i >= 0 && i < n) st[i] = 3; } });
  if (R.mode === 'rep') for (let i = 0; i < n; i++) if (st[i] === 5 && r() < .35) st[i] = 4;
  for (let i = 0; i < n; i++) if (r() < .03) st[i] = 5;
  return st; }
function chSignals(st, key) { const r = srand(key.length * 17 + 5); return MARKS.map((m, j) => { const v = st.map(s => STATES[s][2][j] * (0.7 + r() * 0.6)); return v.map((x, i) => (x + (v[i-1] || x) + (v[i+1] || x)) / 3); }); }
function chView(run) {
  const R = X4.ch[CHR], st = run ? chStates(CHR) : null, rows = R.genes.length > 3 ? 2 : 1;
  const layers = [{type:'genes', name:'유전자 (Ensembl, GRCm39)', genes:R.genes, rows}];
  if (run) { chSignals(st, CHR).forEach((v, j) => layers.push({type:'signal', name:`${MARKS[j]} (예시)`, v, c:MCOL[j], h:26, max:1.2})); layers.push({type:'states', name:'ChromHMM 상태 (예시)', v:st, cols:STATES.map(s => s[1])}); }
  return `<div class="mini"><div class="mh"><b>${CHR}</b> <span class="small">마우스 chr${R.chr}:${fmtN(R.s)}-${fmtN(R.e)} (GRCm39), 유전자 ${R.genes.length}개</span></div><div class="small">${R.genes.map(g => `<b>${g.sym}</b> <a class="mono" href="${ensLink(g.id, 'Mus_musculus')}" target="_blank" rel="noopener">${g.id}</a>`).join(' · ')} · <a href="${ucscDb('mm39', R.chr, R.s, R.e)}" target="_blank" rel="noopener">UCSC에서 이 구간 ↗</a></div></div>
    <div class="vizbox">${trackSVG({s:R.s, e:R.e}, layers)}${run ? `<div class="small">${STATES.map(s => `<span style="color:${s[1] === '#e5e7eb' ? '#cbd5e1' : s[1]}">■</span> ${s[0]}`).join(' &nbsp;')}</div>` : '<div class="small">실행하면 히스톤 표지 4개와 ChromHMM 상태 트랙이 아래에 붙음.</div>'}</div>`;
}
function emission() {
  const cw = 70, rh = 26, W = 140 + MARKS.length * cw, H = 30 + STATES.length * rh + 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="vafsvg" role="img" aria-label="상태별 표지 확률">`;
  MARKS.forEach((m, j) => s += `<text x="${140 + j * cw + cw/2}" y="18" font-size="11" text-anchor="middle" font-weight="700" fill="${MCOL[j]}">${m}</text>`);
  STATES.forEach((S, i) => { s += `<rect x="4" y="${28 + i * rh + 5}" width="10" height="14" fill="${S[1]}"/><text x="20" y="${28 + i * rh + 16}" font-size="11.5" fill="#1e293b">${i+1}. ${S[0]}</text>`;
    S[2].forEach((p, j) => s += `<rect x="${140 + j * cw + 2}" y="${28 + i * rh + 2}" width="${cw - 4}" height="${rh - 4}" fill="rgb(${Math.round(255 - p * 230)},${Math.round(255 - p * 200)},${Math.round(255 - p * 80)})"/><text x="${140 + j * cw + cw/2}" y="${28 + i * rh + 17}" font-size="11" text-anchor="middle" fill="${p > .5 ? '#fff' : '#334155'}">${p.toFixed(2)}</text>`); });
  return `<div class="vizbox"><div class="pileh"><b>상태별 표지 확률</b> <span class="dtag">예시 값</span></div>${s + '</svg>'}<div class="small">ChromHMM은 이 표를 보고 사람이 상태 이름을 붙임. H3K4me3와 H3K27me3가 같이 있으면 이가(bivalent) 프로모터로 봄.</div></div>`;
}
function chRes() { const st = chStates(CHR), n = st.length, cnt = STATES.map((_, i) => st.filter(s => s === i).length);
  return `<div class="dsum"><div class="stat"><b>${fmtN(n)}</b><span>200 bp 구간 수</span></div><div class="stat"><b>${X4.ch[CHR].mode === 'act' ? '활성' : '억제 (폴리콤)'}</b><span>이 구간의 주된 상태 (예시 값)</span></div><div class="stat"><b>${(cnt[3] / n * 100).toFixed(1)}%</b><span>이가 프로모터 비율 (예시 값)</span></div></div>
    <div id="chvz2">${chView(true)}</div>
    <div class="vizgrid">${emission()}<div class="vizbox"><div class="pileh"><b>상태 비율</b> <span class="dtag">예시 값</span></div><div class="stack">${STATES.map((s,i) => `<span style="flex:${cnt[i]};background:${s[1]}" title="${s[0]} ${cnt[i]}"></span>`).join('')}</div><div class="small">${STATES.map((s,i) => `${s[0]} ${(cnt[i] / n * 100).toFixed(0)}%`).join(', ')}</div></div></div>
    <div class="small" style="margin-top:6px">유전자 위치와 엑손은 Ensembl 마우스 GRCm39 실제 값이고, 표지 신호와 상태는 보기용 예시 값임. 배아줄기세포에서 Pou5f1, Sox2, Nanog는 켜져 있고 Hoxa, Pax6, Gata4는 PRC2에 눌려 이가 상태라는 알려진 모습에 맞춰 예시를 그림. AEBP2는 PRC2 구성 요소라 이 데이터에서는 H3K27me3 영역을 보는 것이 핵심임.</div>`; }
function chDemo() { return x4Shell({id:'ch', ds:'KAP241890', dsName:'마우스 배아줄기세포 AEBP2, PRC2 (ChIP, CUT&Tag)', tool:'ChromHMM (상태 6개)', label:'상태 나누기', steps:CH_STEPS,
  warn:'구간 좌표와 유전자 구조는 Ensembl 마우스 GRCm39 <b>실제 값</b>임 (2026-11-28 조회). 히스톤 표지 신호와 상태는 계산하지 않은 <b>보기용 예시 값</b>임.',
  search: chipRow('ch', '구간 고르기', Object.keys(X4.ch), CHR), view: () => chView(false)}); }

// ---------- wiring ----------
const X4CFG = {
  de: {set: g => { if (!X4.de.find(x => x.sym === g)) return false; DEG = g; return true; }, view: deView, res: deRes, label: 'DESeq2', after: () => { if ($('#devz')) $('#devz').innerHTML = volcano() + deBox(); }},
  sc: {set: g => { if (!SCALL().includes(g)) return false; SCG = g; return true; }, view: scView, res: scRes, label: '세포 주석', after: () => { if ($('#scvz')) $('#scvz').innerHTML = umap() + dotplot(); }},
  pk: {set: g => { if (!X4.pk[g]) return false; PKG = g; return true; }, view: () => pkView(false), res: pkRes, label: '피크 찾기', reset: true},
  ch: {set: g => { if (!X4.ch[g]) return false; CHR = g; return true; }, view: () => chView(false), res: chRes, label: '상태 나누기', reset: true}};
function x4Set(id, g, keepRes) { const c = X4CFG[id]; g = (g || '').trim(); const G2 = id === 'de' || id === 'sc' ? g.toUpperCase() : g;
  if (!c.set(G2)) { $('#' + id + 'msg').textContent = ` "${g}"는 이 데모에 없음. 실제 서비스에서는 Ensembl 주석으로 모든 유전자를 찾게 됨.`; return; }
  $('#' + id + 'msg').textContent = ''; if ($('#' + id + 'q')) $('#' + id + 'q').value = G2;
  $$(`.x4chip[data-x="${id}"]`).forEach(b => b.classList.toggle('on', b.dataset.g === G2));
  $('#' + id + 'view').innerHTML = c.view(); $$('#' + id + 'view table.rt').forEach(sortable);
  if (c.reset || !$('#' + id + 'res').innerHTML) { if (c.reset) $('#' + id + 'res').innerHTML = ''; } else c.after();
  if (c.reset) $$('#' + id + 'steps li').forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
}
document.addEventListener('click', e => {
  for (const id of Object.keys(X4CFG)) { if (e.target.id === id + 'run') x4Animate(id, X4CFG[id].label, () => { $('#' + id + 'res').innerHTML = X4CFG[id].res(); if (X4CFG[id].reset) $('#' + id + 'view').innerHTML = '<div class="small">아래 실행 결과에 이 구간 트랙이 함께 나옴.</div>'; }); if (e.target.id === id + 'qb') x4Set(id, $('#' + id + 'q').value); }
  const c = e.target.closest('.x4chip'); if (c) x4Set(c.dataset.x, c.dataset.g);
  const r = e.target.closest('tr.x4r, .x4pt'); if (r && !e.target.closest('a')) x4Set(r.dataset.x, r.dataset.g);
  const m = e.target.closest('.mkchip'); if (m && !e.target.closest('a')) x4Set('sc', m.dataset.g);
  if (e.target.id === 'scclr') { SCG = ''; X4CFG.sc.after(); }
});
document.addEventListener('keydown', e => { const id = (e.target.id || '').replace(/q$/, ''); if (e.key === 'Enter' && X4CFG[id] && e.target.id === id + 'q') x4Set(id, e.target.value); });

