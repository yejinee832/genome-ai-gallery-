// ================= HOME =================
const IC = {
  org:'<circle cx="12" cy="6" r="2.6"/><path d="M7 21v-6l-1.5-4.5h13L17 15v6M12 10.5V21"/>',
  smp:'<path d="M9 3h6M10 3v13.5a2 2 0 004 0V3M10 11h4"/>',
  dis:'<path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="9"/>',
  tis:'<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0112 8a3.9 3.9 0 017 2.4C19 15.6 12 20 12 20z"/>',
  std:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  fmt:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 15.5h6"/>',
  tec:'<path d="M8 3c0 6 8 6 8 12s-8 6-8 6M16 3c0 6-8 6-8 12M9 7h6M9 17h6"/>',
  ai:'<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
  db:'<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
  rel:'<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.4-4.6"/>'
};
// inner ring = 핵심, outer ring = 범주 축
const ORB = [
  {k:'tec', t:'실험 기법', c:'#0e57c9', a:-130, r:21, go:'#/techs'},
  {k:'ai',  t:'AI 과제',   c:'#0e57c9', a:-35, r:21, go:'#/tasks'},
  {k:'db',  t:'데이터셋',   c:'#0e57c9', a:45, r:21, go:'#/data'},
  {k:'rel', t:'연관성 점수', c:'#0e57c9', a:140, r:21, go:'#/method'},
  {k:'org', t:'1 생물종',   c:'#2393c7', a:-100, r:42, fn:'axis', ax:'1'},
  {k:'smp', t:'2 시료 유형', c:'#2393c7', a:-55, r:42, fn:'axis', ax:'2'},
  {k:'dis', t:'3 질병',     c:'#2393c7', a:-5, r:42, fn:'axis', ax:'3'},
  {k:'tis', t:'4 조직과 장기', c:'#2393c7', a:40, r:42, fn:'axis', ax:'4'},
  {k:'std', t:'6 연구 성격', c:'#2393c7', a:95, r:42, fn:'axis', ax:'6'},
  {k:'fmt', t:'파일 형식',   c:'#2393c7', a:185, r:42, fn:'formats'},
];
const LINKS = [['tec','ai'],['ai','db'],['db','rel'],['rel','tec'],['org','tec'],['fmt','tec'],['smp','ai'],['dis','ai'],['dis','db'],['tis','db'],['std','db'],['std','rel']];
function orbPos(o) { const r = o.a * Math.PI / 180; return [50 + o.r * Math.cos(r), 50 + o.r * Math.sin(r)]; }
function orbit() {
  const P = {}; ORB.forEach(o => P[o.k] = orbPos(o));
  const lines = ORB.filter(o => o.r > 21).map(o => { const r = o.a * Math.PI / 180; return `<line data-l="${o.k}" x1="${50 + 21 * Math.cos(r)}" y1="${50 + 21 * Math.sin(r)}" x2="${P[o.k][0]}" y2="${P[o.k][1]}"/>`; }).join('');
  const nodes = ORB.map(o => `<button class="onode" data-k="${o.k}" style="left:${P[o.k][0]}%;top:${P[o.k][1]}%;--c:${o.c}" title="${o.t} 표 열기"><span class="oic"><svg viewBox="0 0 24 24">${IC[o.k]}</svg></span><span class="olab">${o.t}</span></button>`).join('');
  return `<div class="orbit"><svg class="ob" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" class="o1"/><circle cx="50" cy="50" r="42" class="o2"/><circle cx="50" cy="50" r="21" class="o3"/>${lines}</svg>
    <div class="ocenter">K-BDS<small>유전체 AI 갤러리</small></div>${nodes}</div>`;
}
function helixH() {
  let h = '', p1 = '', p2 = '';
  for (let x = 0; x <= 640; x += 4) { const y1 = 60 + 34 * Math.sin(x / 42), y2 = 60 + 34 * Math.sin(x / 42 + Math.PI);
    p1 += `${p1 ? 'L' : 'M'}${x} ${y1.toFixed(1)}`; p2 += `${p2 ? 'L' : 'M'}${x} ${y2.toFixed(1)}`;
    if (x % 16 === 0) h += `<line x1="${x}" y1="${y1.toFixed(1)}" x2="${x}" y2="${y2.toFixed(1)}" stroke="#bfe3ff" stroke-opacity=".28" stroke-width="1.5"/>`; }
  return `<svg class="khelix" viewBox="0 0 640 120" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hxf" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff" stop-opacity="1"/><stop offset=".8" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="hxm"><rect width="640" height="120" fill="url(#hxf)"/></mask></defs><g mask="url(#hxm)">${h}<path d="${p1}" stroke="#d7efff" stroke-opacity=".55" stroke-width="2.2" fill="none"/><path d="${p2}" stroke="#d7efff" stroke-opacity=".38" stroke-width="2.2" fill="none"/></g></svg>`;
}

// focus swap: faded circles <-> search
document.addEventListener('click', e => {
  const h = e.target.closest('.khero'); if (!h) return;
  if (e.target.closest('.orbgo')) { h.classList.add('orbmode'); return; }
  if (e.target.closest('.orbback')) { h.classList.remove('orbmode'); return; }
  const n = e.target.closest('.kdeco .onode');
  if (!h.classList.contains('orbmode')) { if (n) { e.stopPropagation(); e.preventDefault(); h.classList.add('orbmode'); } return; }
  if (!n) h.classList.remove('orbmode');
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.khero.orbmode').forEach(h => h.classList.remove('orbmode')); });
function kvPattern() {
  let s = 7; const r = () => { s = (s*9301+49297)%233280; return s/233280; };
  let h = '';
  for (let i = 0; i < 0; i++) { const ox = i ? 980 : 120, sh = i ? 0 : 1.6; let p1 = '', p2 = '';
    for (let y = -20; y <= 640; y += 8) { const x1 = ox + 70*Math.sin(y/48+sh), x2 = ox + 70*Math.sin(y/48+sh+Math.PI); p1 += `${p1?'L':'M'}${x1} ${y}`; p2 += `${p2?'L':'M'}${x2} ${y}`;
      if (y % 24 === 0) h += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#bfe3ff" stroke-opacity=".18"/>`; }
    h += `<path d="${p1}" stroke="#d7efff" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="${p2}" stroke="#d7efff" stroke-opacity=".25" stroke-width="2" fill="none"/>`; }
  for (let i = 0; i < 70; i++) h += `<circle cx="${r()*1200}" cy="${r()*620}" r="${1+r()*2.4}" fill="#e0f2fe" opacity="${.15+r()*.35}"/>`;
  return `<svg class="kvbg" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice">${h}</svg>`;
}
const KCARDS = [
  ['모듈 1. 데이터 탐색', '연구 질문을 문장으로 넣으면 조건을 뽑아 K-BDS에서 찾고, 후보를 골라 추천과 요약을 보여 줌.', '#/explore', '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'],
  ['모듈 2. Human-Model 비교', '내 환자 데이터와 비슷한 아형의 모델(세포주, 오가노이드, PDX, 마우스)을 K-BDS에서 찾고, Reference 기준 차이로 환자 데이터에 없는 층을 채움.', '#/match', '<circle cx="8" cy="12" r="3.5"/><circle cx="16" cy="12" r="3.5"/><path d="M11.5 12h1"/>'],
  ['기법과 AI 과제', '실험 기법 5개와 이어지는 AI 과제 25개, 과제별 실행 데모를 봄.', '#/techs', '<path d="M5 18h14M7 18V9l5-4 5 4v9M10 18v-5h4v5"/>'],
  ['분석 도구와 AI 모델', '많이 쓰는 도구, AI 모델 논문 178편, 데이터에 맞는 논문 추천, 결합 통계를 한곳에서 봄.', '#/tools', '<path d="M4 18l5-6 4 3 6-8"/><circle cx="19" cy="7" r="1.5"/>']
];
function viewHome() {
  const nIss = DB.data.reduce((a,d) => a + d.md, 0);
  return `<section class="kvwrap"><div class="kv">${kvPattern()}<div class="kvin"><div class="khero"><div class="kfront">
    <h1>K-BDS 유전체 AI 갤러리</h1><div style="font-size:13px;color:#cfe0ff;margin-top:6px">K-BDS 공개 데이터를 활용한 개인 시제품 (K-BDS 공식 서비스 아님)</div>
    <p style="font-size:19px;font-weight:600;color:#fff">K-BDS 데이터를 찾고, 바로 AI로 분석해 보세요.</p>
    <div class="ksearch" id="search"><select id="qt"><option value="all">전체</option><option value="task">AI 과제</option><option value="tech">실험 기법</option><option value="data">데이터셋</option><option value="code">범주</option><option value="paper">AI 모델 논문</option></select>
      <input id="q" placeholder="검색어를 입력해 주세요. (예: 세포 유형, 대장, KAP220170)"><button id="go" aria-label="검색"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M15.5 15.5L20 20" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
    <div class="hot"><b>인기 검색어</b>${['세포 유형','대장','오가노이드','scRNA-seq','변이'].map(t => `<button class="lc" data-q="${t}">#${t}</button>`).join('')}</div>
    <button class="orbgo" type="button">◎ 뒤의 동그라미로 찾기</button>
    <div id="sres"></div></div>
    <div class="kdeco">${orbit()}</div><button class="orbback" type="button">← 검색으로 돌아가기</button></div>
    ${helixH()}
    <div class="kcat"><div class="kcatx"><div class="keyb">범주로 찾기</div><h2>동그라미를 눌러 범주별 데이터를 봄</h2>
      <ul><li><b>안쪽 원</b> 실험 기법, AI 과제, 데이터셋, 연관성 점수</li><li><b>바깥 원</b> 생물종, 시료 유형, 질병, 조직과 장기, 연구 성격 같은 범주 축과 파일 형식</li></ul>
      <p>동그라미를 누르면 그 범주의 표가 열림.</p></div>
      <div class="korb">${orbit()}</div></div>
    <div class="kcards">${KCARDS.map(([t,d,h,ic]) => `<div class="kcard"><h3><svg viewBox="0 0 24 24">${ic}</svg>${t}</h3><p>${d}</p><a class="kgo" href="${h}">바로가기 →</a></div>`).join('')}</div>
  </div></div></section>
  <div class="wrap">
    <div class="stats">${[[5,'실험 기법'],[Object.keys(TASKS).length,'AI 과제'],[nCand,'K-BDS 후보 데이터셋'],[nIss,'기록된 메타데이터 문제']].map(([n,t])=>`<div class="stat"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <div class="kpanel"><div class="ktitle"><span class="kic"><svg viewBox="0 0 24 24"><path d="M4 12h12M12 6l6 6-6 6"/></svg></span><h2>전체 흐름</h2></div><div class="ovwrap">${G.ovw}</div></div>
    <div class="notice"><b>원본과 새로 더한 것</b>: 기법, 산출물, 과제 정의, 후보 판단 기록은 혜인선생님 사이트(Genomic AI Data Gallery) 내용을 그대로 가져옴. 범주 번호, 연관성 점수와 연관 데이터 표, 분석 도구, 내 데이터 공간, 한국어 요약은 이 사이트에서 새로 더함. 자세한 구분은 <a href="#/about">출처와 안내</a>에 있음.</div>
    ${apiBanner()}
    <div class="sh"><h2>실험 기법</h2><p>기법마다 어떤 파일이 나오고, 그 파일이 어떤 AI 과제로 이어지는지 볼 수 있음.</p></div>
    ${techGrid()}
  </div>`;
}
function initHome() {
  $$('.onode').forEach(b => {
    const o = ORB.find(x => x.k === b.dataset.k);
    b.onmouseenter = () => $$('.ob line').forEach(l => l.classList.toggle('hl', l.dataset.l.split(' ').includes(o.k)));
    b.onmouseleave = () => $$('.ob line').forEach(l => l.classList.remove('hl'));
    b.onclick = () => { if (o.go) location.hash = o.go; else if (o.fn === 'axis') openAxis(o.ax); else openFormats(); };
  });
  $$('.lc[data-q]').forEach(b => b.onclick = () => { $('#q').value = b.dataset.q; run(); });
  function run() {
    const q = $('#q').value.trim().toLowerCase(), tab = $('#qt').value;
    if (!q) { $('#sres').innerHTML = ''; return; }
    const tasks = Object.entries(TASKS).filter(([s,t]) => (s+' '+t.ko+' '+t.en+' '+t.q+' '+t.outs.join(' ')).toLowerCase().includes(q));
    const techs = Object.entries(TECH).filter(([k,t]) => (k+' '+t.name+' '+t.lead+' '+t.rows.map(r=>r.ko+' '+r.en+' '+r.formats.map(f=>f.l).join(' ')).join(' ')).toLowerCase().includes(q));
    const data = DB.data.filter(d => (d.id+' '+d.title+' '+d.codes.map(c=>c+' '+DB.codes[c]).join(' ')).toLowerCase().includes(q));
    const codes = Object.entries(DB.codes).filter(([c,n]) => (c+' '+n+' '+DB.axes[c.split('.')[0]]).toLowerCase().includes(q));
    const col = (h, xs, f) => `<div><h5>${h} (${xs.length})</h5>${xs.length ? xs.slice(0,8).map(f).join('') : '<div class="none">결과 없음</div>'}</div>`;
    const cols = [];
    if (tab==='all'||tab==='task') cols.push(col('AI 과제', tasks, ([s,t]) => `<a href="#/task/${s}">${esc(t.ko)}<span>${esc(t.en)}</span></a>`));
    if (tab==='all'||tab==='tech') cols.push(col('실험 기법', techs, ([k,t]) => `<a href="#/tech/${k}">${esc(t.name)}<span>${t.code}</span></a>`));
    if (tab==='all'||tab==='data') cols.push(col('데이터셋', data, d => `<a href="#/data/${d.id}">${d.id}<span>${esc(d.title)}</span></a>`));
    if (tab==='all'||tab==='code') cols.push(col('범주', codes, ([c,n]) => `<a data-code="${c}" class="codelink">${c} ${esc(n)}<span>${DB.axes[c.split('.')[0]]}</span></a>`));
    if (tab==='all'||tab==='paper') cols.push(col('AI 모델 논문', PAPERS.filter(p => pText(p).includes(q)), p => `<a href="#/papers/${p.n}">${esc(p.m)}<span>${p.y}</span></a>`));
    $('#sres').innerHTML = `<div class="res" style="--n:${cols.length}">${cols.join('')}</div>`;
  }
  $('#q').addEventListener('input', run); $('#qt').addEventListener('change', run); $('#go').onclick = run;
}
function openAxis(a) {
  const cs = Object.keys(DB.codes).filter(c => c.split('.')[0] === a);
  const labc = {'1':'g','2':'s','3':'d','4':'t','5':'m','6':'g'}[a];
  openDrawer(`<span class="lab ${labc}">범주 축 ${a}</span><h3>${a}. ${DB.axes[a]}</h3><p>이 축의 번호 ${cs.length}개. 행을 누르면 그 번호에 속한 데이터 표로 넘어감.</p>`,
    `<div class="rwrap"><table class="rt"><thead><tr>${TH('번호')}${TH('이름')}${TH('데이터 수')}${TH('연결된 AI 과제')}</tr></thead><tbody>` +
    cs.map(c => { const ds = DB.data.filter(d => d.codes.includes(c)), nt = new Set(ds.flatMap(d => Object.keys(d.tasks))).size;
      return `<tr data-code="${c}"><td class="mono">${c}</td><td>${DB.codes[c]}</td><td data-v="${ds.length}">${ds.length}</td><td data-v="${nt}">${nt}</td></tr>`; }).join('') +
    '</tbody></table></div><div class="small" style="margin-top:6px">원본 조사 11개와 K-BDS 공개 목록에서 자동으로 번호를 붙인 과제를 함께 셈.</div>');
}
function openFormats() {
  const F = {}; Object.entries(TECH).forEach(([k,t]) => t.rows.forEach(r => r.formats.forEach((f,i) => { (F[f.l] = F[f.l] || []).push({k, r, i}); })));
  openDrawer(`<span class="lab m">산출물</span><h3>파일 형식 ${Object.keys(F).length}종</h3><p>각 기법의 산출물이 어떤 파일로 나오는지. 행을 누르면 형식 설명이 열림.</p>`,
    `<div class="rwrap"><table class="rt"><thead><tr>${TH('형식')}${TH('쓰는 산출물')}${TH('기법')}</tr></thead><tbody>` +
    Object.entries(F).sort((a,b) => b[1].length - a[1].length).map(([l,xs]) => `<tr data-fmt="${xs[0].k}|${xs[0].r.id}|${xs[0].i}"><td class="mono">${esc(l)}</td><td>${[...new Set(xs.map(x => x.r.ko))].join(', ')}</td><td>${[...new Set(xs.map(x => TECH[x.k].name))].join(', ')}</td></tr>`).join('') +
    '</tbody></table></div>');
}
function techGrid() {
  return `<div class="tgrid">${Object.entries(TECH).map(([k,t]) => {
    const tk = new Set(t.rows.flatMap(r => r.tasks)).size, nd = DB.data.filter(d => d.codes.includes(t.code)).length;
    return `<a class="tcard" href="#/tech/${k}"><span class="ic" style="background:${TC[k]}">${t.code}</span><h4>${esc(t.name)}</h4><p>${esc(t.lead)}</p><div class="meta"><span>산출물 <b>${t.rows.length}</b></span><span>과제 <b>${tk}</b></span><span>K-BDS 데이터 <b>${nd}</b></span></div></a>`;
  }).join('')}</div>`;
}
