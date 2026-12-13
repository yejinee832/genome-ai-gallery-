// ================= RUN DEMO + API NOTICE =================
const API_NEEDS = [
  ['메타데이터 조회 API', '데이터셋, 시료, 파일 목록과 범주 정보를 프로그램으로 받음', '검색, 연관성 계산, 후보 찾기', 1, '일부 됨: 검색 Open API 키로 과제 목록과 설명을 받음 (파일 목록은 없음)'],
  ['파일 접근 API (인증 포함)', '고른 시료의 파일(FASTQ, BAM, 발현 행렬 등)을 고정 주소와 버전 번호로 받음', '과제의 입력 데이터 준비', 0, '아직 없음'],
  ['모델 실행 서버', 'SpliceAI 같은 모델과 정렬 도구를 돌리는 계산 자원 (GPU 포함)', '과제 실행과 분석', 0, '아직 없음'],
  ['제한 데이터 원격 분석 정책', 'KHBDB, 병원 데이터는 밖으로 내보내지 않고 안에서 돌려 요약만 받음', '아주대병원 데이터 활용', 0, '아직 없음']
];
function apiBanner(compact) {
  return `<div class="apib"><div class="apih"><span class="apik">꼭 필요함</span><h3>사이트 안에서 AI 과제를 실제로 돌리려면 K-BDS API가 더 있어야 함</h3>
    <p>2026-12-02에 받은 K-BDS 검색 Open API 인증키로는 아래 네 가지 중 1번(메타데이터 조회)만 일부 됨. 이 키로 공개 과제 3,721개의 목록과 설명을 받아 "K-BDS에서 찾기"와 데이터셋 화면에 넣음. 데이터를 골라 바로 분석하려면 2~4번을 K-BDS가 열어 줘야 함. 제안 문서의 추천 ④와 K-BDS 요청 목록에 같은 내용이 있음.</p></div>
    ${compact ? `<div class="small" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px 14px">${API_NEEDS.map((a,i) => `<span><b>${i+1}</b> ${a[0]} <span class="${a[3] ? 'now ok' : 'now'}">${a[3] ? '일부 됨' : '아직 없음'}</span></span>`).join('')}</div>` : ''}
    ${compact ? '' : `<div class="apig">${API_NEEDS.map((a,i) => `<div class="apic"><span class="n">${i+1}</span><h6>${a[0]}</h6><p>${a[1]}</p><div class="small">쓰는 곳: ${a[2]}</div><div style="margin-top:4px"><span class="${a[3] ? 'now ok' : 'now'}">${esc(a[4])}</span></div></div>`).join('')}</div>`}
    <div class="small" style="margin-top:8px">실행 흐름은 <a class="tlink" href="#/run">스플라이싱 예측 실행 데모</a>에서 볼 수 있음 (미리 계산한 예시 값).</div></div>`;
}
const SP = G.splice;
let SPG = 'RAC1';
const DEMO = [
  {t:'유전자 주석 받기', d:'고른 유전자의 전사체와 엑손 좌표를 공개 주석(Ensembl, GRCh38)에서 받음', call:'GET rest.ensembl.org/lookup/symbol/homo_sapiens/{gene}?expand=1', need:'공개 API', st:'실제 값 사용'},
  {t:'시료와 파일 받기', d:'KAP230667의 HCT-116, CCD-18Co RNA-seq 파일을 버전과 함께 받음', call:'GET /api/v1/projects/KAP230667/files (가상 주소)', need:'K-BDS 파일 접근 API', st:'K-BDS에 없음'},
  {t:'정렬과 접합부 집계', d:'STAR로 정렬하고 SJ.out.tab에서 이 유전자의 접합부별 사용 비율(PSI)을 셈', call:'STAR ... → SJ.out.tab → PSI', need:'계산 서버', st:'서버 필요'},
  {t:'SpliceAI 예측', d:'접합부 양끝 서열(아래 표의 공여부, 수용부)로 스플라이싱 점수를 예측함', call:'spliceai -I junctions.vcf -R GRCh38.fa -A grch38', need:'모델 실행 서버 (GPU)', st:'서버 필요'},
  {t:'비교와 기록', d:'관찰 PSI와 예측 점수를 접합부별로 비교하고, 쓴 데이터 번호를 남김', call:'result: KAP230667, Ensembl GRCh38', need:'결과 저장소', st:'사이트에서 가능'}
];
const fmtN = n => n.toLocaleString('en-US');
function geneHeader(g) {
  const v = SP[g], loc = `chr${v.chr}:${fmtN(v.start)}-${fmtN(v.end)}`, nAlt = v.rows.filter(r => r.alt).length;
  return `<div class="ghead"><div class="gh1"><h2>${g}</h2><span class="gbadge">protein coding</span><span class="gbadge o">${esc(v.alias)}</span></div>
    <div class="gdesc">${esc(v.desc)}</div>
    <dl class="gkv"><dt>Ensembl</dt><dd>${v.id}</dd><dt>위치</dt><dd>${loc} (${v.strand > 0 ? '+' : '−'} 가닥), GRCh38</dd><dt>생물종</dt><dd>Homo sapiens</dd></dl>
    <div class="glinks"><a href="https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=${v.id}" target="_blank" rel="noopener">Ensembl ↗</a><a href="https://www.ncbi.nlm.nih.gov/gene/?term=${g}%5Bsym%5D+AND+human%5Borgn%5D" target="_blank" rel="noopener">NCBI Gene ↗</a><a href="https://www.genecards.org/cgi-bin/carddisp.pl?gene=${g}" target="_blank" rel="noopener">GeneCards ↗</a><a href="https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg38&position=chr${v.chr}:${v.start}-${v.end}" target="_blank" rel="noopener">UCSC 브라우저 ↗</a></div>
    <div class="gstats"><div><b>${v.tx.length}</b><span>비교한 전사체</span></div><div><b>${v.rows.length}</b><span>접합부</span></div><div><b>${nAlt}</b><span>전사체마다 다른 접합부</span></div><div><b>${v.rows.length - nAlt}</b><span>모든 전사체 공통</span></div></div></div>
    <p class="gbg"><b>배경</b>: ${esc(v.bg)}</p>`;
}
function txPlot(g) {
  const v = SP[g], key = e => e.join('-'), all = [...new Set(v.tx.flatMap(t => t.ex.map(key)))].map(s => s.split('-').map(Number)).sort((a,b) => a[0]-b[0]);
  const W = 860, gap = 16, pos = {}; let x = 0;
  const ws = all.map(e => Math.max(6, Math.sqrt(e[1]-e[0]+1))), k = (W-20) / (ws.reduce((a,b)=>a+b,0) + gap*(all.length-1));
  all.forEach((e,i) => { pos[key(e)] = [10 + x*k, ws[i]*k]; x += ws[i] + gap; });
  const common = new Set(all.map(key).filter(s => v.tx.every(t => t.ex.some(e => key(e) === s))));
  const row = t => { const ex = t.ex.map(e => [pos[key(e)], key(e), e]).sort((a,b) => a[0][0]-b[0][0]), x0 = ex[0][0][0], x1 = ex[ex.length-1][0][0] + ex[ex.length-1][0][1];
    return `<svg viewBox="0 0 ${W} 26" class="txsvg"><line x1="${x0}" y1="13" x2="${x1}" y2="13" stroke="#94a3b8" stroke-width="1.5"/>` +
      ex.map(([p,s,e]) => `<rect x="${p[0]}" y="3" width="${p[1]}" height="20" rx="2" fill="${common.has(s) ? '#0e66fc' : '#ea7a1a'}"><title>chr${v.chr}:${e[0]}-${e[1]} (${e[1]-e[0]+1} nt)</title></rect>`).join('') + '</svg>'; };
  return `<div class="txwrap">${v.tx.map(t => `<div class="txn"><b>${t.name}</b>${t.can ? ' <span class="gbadge s">정규</span>' : ''}<br><span class="small">${t.id}, ${esc(t.note)}</span></div>${row(t)}`).join('')}</div>
    <div class="small"><span style="color:#0e66fc">■</span> 모든 전사체에 있는 엑손 &nbsp; <span style="color:#ea7a1a">■</span> 일부 전사체에만 있는 엑손. ${v.strand > 0 ? '왼쪽이 5′ 쪽임.' : '− 가닥 유전자라 오른쪽이 5′ 쪽임.'} 인트론 길이는 줄여서 그렸고, 엑손에 마우스를 올리면 좌표가 보임.</div>`;
}
function jRows(g, withVals) {
  const v = SP[g];
  return `<div class="rwrap"><table class="rt jt"><thead><tr>${TH('#')}${TH('접합부')}${TH('인트론 좌표 (GRCh38)')}${TH('길이')}<th>5′ 공여부<br><span class="small">엑손|인트론</span></th><th>3′ 수용부<br><span class="small">인트론|엑손</span></th>${TH('전사체')}${TH('종류')}${withVals ? TH('PSI HCT-116') + TH('PSI CCD-18Co') + TH('차이') + TH('SpliceAI') : ''}</tr></thead><tbody>` +
    v.rows.map((r,i) => { const loc = `chr${v.chr}:${r.s}-${r.e}`;
      return `<tr><td data-v="${i+1}">${i+1}</td><td><b>${r.up} → ${r.dn}</b></td><td class="mono"><a href="https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg38&position=${loc}" target="_blank" rel="noopener">${loc}</a></td><td data-v="${r.ilen}">${fmtN(r.ilen)}</td>
      <td class="seq">${seqHL(r.donor, true)}</td><td class="seq">${seqHL(r.acc, false)}</td><td class="small">${r.tx.join(', ')}</td><td>${r.alt ? '<span class="tag P" style="margin:0">대안</span>' : '<span class="small">공통</span>'}</td>
      ${withVals ? `<td data-v="${r.p1}">${r.p1.toFixed(2)}</td><td data-v="${r.p2}">${r.p2.toFixed(2)}</td><td data-v="${r.p1-r.p2}">${(r.p1-r.p2>0?'+':'')+(r.p1-r.p2).toFixed(2)}</td><td data-v="${r.sc}"><div class="br" style="grid-template-columns:60px 34px;margin:0"><div class="tr"><div class="fl" style="width:${r.sc*100}%"></div></div><span>${r.sc.toFixed(2)}</span></div></td>` : ''}</tr>`; }).join('') + '</tbody></table></div>';
}
function seqHL(s, donor) { const [a,b] = s.split('|');
  return donor ? `<span class="ex">${a}</span>|<span class="in"><u>${b.slice(0,2)}</u>${b.slice(2)}</span>` : `<span class="in">${a.slice(0,-2)}<u>${a.slice(-2)}</u></span>|<span class="ex">${b}</span>`; }
function demoBox() {
  const d = DS('KAP230667');
  return `<div class="box demo" id="demo"><h3>▶ 이 과제 실행해 보기 <span class="dtag">데모</span></h3>
    <div class="dwarn"><b>데모 안내</b>: 유전자, 전사체, 접합부 좌표와 주변 서열은 Ensembl(GRCh38) 공개 주석에서 받은 <b>실제 값</b>임 (2026-11-28 조회). PSI와 SpliceAI 점수는 계산하지 않은 <b>보기용 예시 값</b>임. 실제로 계산하려면 K-BDS 파일 접근 API와 모델 실행 서버가 필요함.</div>
    <div class="gsearch"><span class="small" style="font-weight:700">유전자 검색</span><input id="gq" value="${SPG}" placeholder="유전자 기호 (예: RAC1)"><button class="runb sm" id="gqb" style="margin:0">찾기</button>
      <span class="small">데모에 들어 있는 유전자:</span>${Object.keys(SP).map(g => `<button class="qc gchip" data-g="${g}">${g}</button>`).join('')}<span id="gmsg" class="small" style="color:#b91c1c"></span></div>
    <div id="gview">${geneView(SPG)}</div>
    <div class="dset" style="margin-top:14px"><label>입력 데이터<select id="dd"><option>KAP230667, HCT-116 대 CCD-18Co</option><option disabled>내 파일 올리기 (내 데이터 공간)</option></select></label>
      <label>모델<select id="dm"><option>SpliceAI (서열 기반 스플라이싱 예측)</option></select></label>
      <button class="runb" id="runb">▶ ${SPG} 분석 실행</button></div>
    <div class="small">입력 데이터의 기록 문제: ${d.issues.map(esc).join(' / ')}. 결과를 볼 때 이 점을 함께 고려해야 함.</div>
    <ol class="dsteps" id="dsteps">${DEMO.map((x,i) => `<li data-i="${i}"><span class="dst">○</span><div><b>${x.t}</b> <span class="small">${x.d}</span><div class="dcall"><code>${esc(x.call)}</code><span class="need">${x.need}</span><span class="now ${x.st==='사이트에서 가능'||x.st==='실제 값 사용'?'ok':''}">${x.st}</span></div></div></li>`).join('')}</ol>
    <div id="dres"></div></div>`;
}
function geneView(g) {
  return geneHeader(g) + `<h4 class="gh4">전사체 구조</h4>` + txPlot(g) + `<h4 class="gh4">접합부 ${SP[g].rows.length}개 <span class="small">(좌표를 누르면 UCSC 유전체 브라우저에서 열림)</span></h4>` + jRows(g, false);
}
function setGene(g) {
  g = (g || '').trim().toUpperCase();
  if (!SP[g]) { $('#gmsg').textContent = ` "${g}"는 이 데모에 없음. 실제 서비스에서는 모든 유전자를 Ensembl 주석으로 찾게 됨.`; return; }
  SPG = g; $('#gmsg').textContent = ''; $('#gq').value = g; $('#gview').innerHTML = geneView(g); $('#dres').innerHTML = '';
  $('#runb').textContent = `▶ ${g} 분석 실행`; $$('#dsteps li').forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
  $$('#gview table.rt').forEach(sortable);
}
function corr(a, b) { const n = a.length, ma = a.reduce((s,x)=>s+x,0)/n, mb = b.reduce((s,x)=>s+x,0)/n; let c=0, va=0, vb=0; for (let i=0;i<n;i++){ c+=(a[i]-ma)*(b[i]-mb); va+=(a[i]-ma)**2; vb+=(b[i]-mb)**2; } return c/Math.sqrt(va*vb); }
function runDemo() {
  const b = $('#runb'); b.disabled = true; b.textContent = '실행 중…'; $('#dres').innerHTML = '';
  const lis = $$('#dsteps li'); lis.forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
  let i = 0;
  const tick = () => {
    if (i > 0) { lis[i-1].className = 'done'; lis[i-1].querySelector('.dst').textContent = '✓'; }
    if (i < lis.length) { lis[i].className = 'on'; lis[i].querySelector('.dst').textContent = '✱'; i++; setTimeout(tick, 600); return; }
    const v = SP[SPG], R = v.rows, alt = R.filter(r => r.alt), mean = R.map(r => (r.p1+r.p2)/2), r = corr(mean, R.map(x => x.sc));
    const big = alt.slice().sort((a,b) => Math.abs(b.p1-b.p2) - Math.abs(a.p1-a.p2))[0];
    $('#dres').innerHTML = `<div class="dsum"><div class="stat"><b>${R.length}</b><span>${SPG} 접합부 (실제 좌표)</span></div><div class="stat"><b>${r.toFixed(2)}</b><span>관찰 평균 PSI와 예측 점수의 상관 (예시 값)</span></div><div class="stat"><b>${big ? big.up.replace('엑손 ','') + '→' + big.dn.replace('엑손 ','') : '-'}</b><span>세포주 차이가 가장 큰 대안 접합부 (예시 값)</span></div></div>
      ${jRows(SPG, true)}
      <div class="small" style="margin-top:6px">좌표, 서열, 전사체는 Ensembl GRCh38 실제 값이고, PSI, 차이, SpliceAI 점수는 보기용 예시 값임. SpliceAI는 서열만 입력으로 쓰므로 세포주 사이 차이는 설명하지 못함. 결과 기록: 입력 KAP230667 (버전은 파일 접근 API가 생기면 채움), 주석 Ensembl GRCh38, 모델 SpliceAI.</div>`;
    $$('#dres table.rt').forEach(sortable);
    b.disabled = false; b.textContent = `▶ ${SPG} 다시 실행`;
  };
  tick();
}
document.addEventListener('click', e => {
  if (e.target.id === 'runb') runDemo();
  if (e.target.id === 'gqb') setGene($('#gq').value);
  const gc = e.target.closest('.gchip'); if (gc) setGene(gc.dataset.g);
});
document.addEventListener('keydown', e => { if (e.target.id === 'gq' && e.key === 'Enter') setGene(e.target.value); });

function runNote() {
  return `<div class="box runnote"><h3>이 과제를 사이트에서 실행하기 <span class="dtag off">준비 중</span></h3><p style="margin:0">후보 데이터를 골라 바로 돌리려면 K-BDS 파일 접근 API와 모델 실행 서버가 필요함. 흐름은 <a class="tlink" href="#/run">스플라이싱 예측 실행 데모</a>에서 볼 수 있음.</p></div>`;
}
const d0 = () => DS('KAP230667');


