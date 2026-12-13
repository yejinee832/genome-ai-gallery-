// ================= 모듈 2. Human-Model 비교: 단계별 화면 =================
// 1) 내 환자 데이터와 비슷한 아형의 모델(세포주, 오가노이드, PDX, 마우스)을 K-BDS에서 찾고
// 2) Reference를 기준으로 모델 사이 차이를 뽑아 환자 데이터에 없는 층을 채움
const MT = [
  {k:'cl', l:'세포주', s:'환자 종양에서 만든 2D 배양 세포', c:'#0f766e', sim:.58,
    ref:'GRCh38', how:'사람 Reference에 바로 정렬', part:'종양 세포만 채움. 기질과 면역 세포는 못 채움',
    test:(d, t) => d.codes.includes('2.3') || /cell ?lines?|세포주|\bHCT|\bPANC-?1|MIA ?PaCa|\bA549|\bMCF-?7/i.test(t)},
  {k:'org', l:'오가노이드', s:'환자 종양에서 만든 3D 배양 조직', c:'#c2410c', sim:.76,
    ref:'GRCh38', how:'사람 Reference에 바로 정렬', part:'종양 세포만 채움. 기질과 면역 세포는 못 채움',
    test:(d, t) => d.codes.includes('2.4') || /organoid|오가노이드/i.test(t)},
  {k:'pdx', l:'PDX (쥐 조직)', s:'환자 종양을 면역결핍 쥐에 이식해 키운 조직', c:'#7c3aed', sim:.82,
    ref:'GRCh38 + GRCm39', how:'사람과 쥐 Reference에 함께 정렬한 뒤 사람 read만 남김', part:'종양 세포만 채움. 기질은 쥐 세포라 못 채움',
    test:(d, t) => /\bPDX\b|patient[- ]derived (tumou?r )?xenograft|이종이식/i.test(t)},
  {k:'mouse', l:'마우스 모델', s:'유전자를 바꾸거나 약물로 병을 만든 쥐', c:'#64748b', sim:.50,
    ref:'GRCm39', how:'쥐 Reference에 정렬한 뒤 사람 유전자와 1:1로 대응하는 유전자(ortholog)만 씀', part:'사람과 1:1로 대응하는 유전자만 채움',
    test:(d, t) => !/\bPDX\b|patient[- ]derived (tumou?r )?xenograft|이종이식/i.test(t) && (d.codes.includes('1.2') && /mouse model|mice|murine|\bKPC\b|GEMM|마우스|생쥐|model/i.test(t))}];
const MTI = Object.fromEntries(MT.map(x => [x.k, x]));
const MLAYERS = [
  {c:'5.1', l:'유전체 변이', a:'WGS/WES', v:'VAF (변이 비율)'},
  {c:'5.2', l:'발현', a:'Bulk RNA-seq', v:'log2 발현 차이'},
  {c:'5.3', l:'세포별 발현', a:'scRNA-seq', v:'세포 유형 비율'},
  {c:'5.4', l:'열린 크로마틴', a:'ATAC-seq', v:'피크 신호'},
  {c:'5.5', l:'히스톤 표지', a:'ChIP-seq', v:'H3K27ac 신호'},
  {c:'5.6', l:'DNA 메틸화', a:'메틸화 분석', v:'메틸화 비율'}];
const MLI = Object.fromEntries(MLAYERS.map(x => [x.c, x]));
const MGENES = {
  '췌장암 (PDAC)': [['KRAS','ENSG00000133703','G12D'],['TP53','ENSG00000141510','R273H'],['CDKN2A','ENSG00000147889','결실'],['SMAD4','ENSG00000141646','결실']],
  '대장암': [['APC','ENSG00000134982','R1450*'],['KRAS','ENSG00000133703','G12D'],['TP53','ENSG00000141510','R175H'],['PIK3CA','ENSG00000121879','E545K']],
  'default': [['TP53','ENSG00000141510','R273H'],['KRAS','ENSG00000133703','G12D'],['MYC','ENSG00000136997','증폭'],['CDKN2A','ENSG00000147889','결실']]};
const MSTEPS = ['내 환자 데이터 입력', '비슷한 아형의 모델 찾기', 'Reference 정하기', '모델 사이 차이 뽑기', '채운 결과 보기'];
let MSTATE = {step:0, src:'ex', hc:0, dis:1, sub:'MSI', mut:'APC R1450*', have:['5.1'], sel:null};

function viewMatch() {
  return phero('<a href="#/">홈</a> / Human-Model 비교', '모듈 2. Human-Model 비교와 결측 보완',
    '내 환자 데이터와 비슷한 아형의 모델(세포주, 오가노이드, PDX, 마우스) 데이터를 K-BDS에서 찾고, Reference를 기준으로 모델 사이 차이를 뽑아 환자 데이터에 없는 층을 채움.')
  + `<div class="wrap"><div class="dwarn" style="margin-top:16px"><b>데모 안내</b>: 환자 데이터는 이 화면에 올리지 않음. "내 환자 데이터 요약" 모드는 모델 찾기와 순위만 K-BDS 공개 과제 목록으로 실제 계산하고 VAF, 발현, 신호 값은 보기용 예시 값임. "실제 공개 데이터" 모드의 숫자는 NCI GDC HCMI 공개 파일에서 읽은 실제 값임.</div>
    <div class="mstep" id="mstep"></div><div id="mbody"></div>
    <div class="mnav"><button class="mbtn" id="mprev">← 이전</button><span class="small" id="mpos"></span><button class="runb" id="mnext">다음 →</button></div></div>`;
}
function initMatch() {
  $('#mprev').onclick = () => mGo(MSTATE.step - 1);
  $('#mnext').onclick = () => { if (MSTATE.step === 0 && !mReadIn()) return; mGo(MSTATE.step + 1); };
  mGo(MSTATE.step);
}
function mGo(n) {
  MSTATE.step = Math.max(0, Math.min(MSTEPS.length - 1, n));
  const s = MSTATE.step;
  $('#mstep').innerHTML = MSTEPS.map((t, i) => `<button class="msi ${i === s ? 'on' : i < s ? 'done' : ''}" data-i="${i}" ${i > s ? 'disabled' : ''}><b>${i + 1}</b><span>${t}</span></button>`).join('<i class="msa"></i>');
  $$('#mstep .msi').forEach(b => b.onclick = () => mGo(+b.dataset.i));
  $('#mprev').style.visibility = s ? 'visible' : 'hidden';
  $('#mnext').style.visibility = s < MSTEPS.length - 1 ? 'visible' : 'hidden';
  $('#mnext').textContent = s === 0 ? '모델 찾기 →' : '다음 →';
  $('#mpos').textContent = `${s + 1} / ${MSTEPS.length} 단계`;
  const H = MSTATE.src === 'hcmi';
  $('#mbody').innerHTML = (H ? [hS1, hS2, hS3, hS4, hS5] : [mS1, mS2, mS3, mS4, mS5])[s]();
  (H ? [hI1, null, null, null, null] : [mI1, mI2, null, null, mI5])[s]?.();
  $$('.msrc').forEach(b => b.onclick = () => { if (MSTATE.src === b.dataset.src) return; MSTATE.src = b.dataset.src; MSTATE.have = MSTATE.src === 'hcmi' ? ['5.1','5.6'] : ['5.1']; MSTATE.sel = null; mGo(0); });
  $$('#mbody table.rt').forEach(sortable);
  const top = $('#mstep').getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top - 80);
}
function mReadIn() {
  if (MSTATE.src === 'hcmi') { MSTATE.have = $$('.mly.on').map(x => x.dataset.c); if (!MSTATE.have.length) { $('#min-err').textContent = '켜 둔 층이 하나 이상 있어야 함.'; return false; } return true; }
  MSTATE.dis = +$('#mdis').value; MSTATE.sub = $('#msub').value.trim(); MSTATE.mut = $('#mmut').value.trim();
  MSTATE.have = $$('.mly.on').map(x => x.dataset.c);
  if (!MSTATE.have.length) { $('#min-err').textContent = '가진 데이터 층을 하나 이상 고르세요.'; return false; }
  MSTATE.sel = null; return true;
}
const mMiss = () => MLAYERS.filter(x => !MSTATE.have.includes(x.c)).map(x => x.c);
const mGene = () => (MSTATE.mut.match(/[A-Z][A-Z0-9]{1,6}/) || [''])[0];

// ---- 1단계: 입력
function mS1() {
  const box = (n, t, h) => `<div class="minp"><div class="minh"><span class="mnum">${n}</span><b>${t}</b></div>${h}</div>`;
  return hSrcBox() + `<div class="box"><h3>1단계. 내 환자 데이터 입력 <span class="en">아래 네 가지를 넣으면 비슷한 모델을 찾음</span></h3>
    <div class="mgrid2">
      ${box('A', '질병', `<select id="mdis" class="mbig">${QDIS.map((x, i) => `<option value="${i}" ${i === MSTATE.dis ? 'selected' : ''}>${x.l}</option>`).join('')}</select><div class="small">K-BDS에서 같은 질병의 모델만 고름</div>`)}
      ${box('B', '아형 (subtype)', `<input id="msub" class="mbig" value="${esc(MSTATE.sub)}" placeholder="예: classical, basal-like"><div class="small">모델 설명에 같은 아형이 나오면 점수를 더 줌</div>`)}
      ${box('C', '주요 변이', `<input id="mmut" class="mbig" value="${esc(MSTATE.mut)}" placeholder="예: KRAS G12D"><div class="small">같은 유전자가 나오는 모델에 점수를 더 줌</div>`)}
      ${box('D', '가진 데이터 층 (눌러서 켜고 끄기)', `<div class="mlys">${MLAYERS.map(x => `<button class="mly ${MSTATE.have.includes(x.c) ? 'on' : ''}" data-c="${x.c}"><b>${x.l}</b><span>${x.a}</span></button>`).join('')}</div><div class="small">꺼진 층이 채울 대상이 됨</div>`)}
    </div><div id="min-err" style="color:#b91c1c;font-weight:700;margin-top:8px"></div></div>
    <div class="box"><h3>내 환자 데이터 모습</h3><div id="mpat"></div></div>`;
}
function mPatBar() {
  return `<div class="mstack">${MLAYERS.map(x => { const h = MSTATE.have.includes(x.c); return `<div class="mrow ${h ? 'have' : 'miss'}"><span class="ml">${x.l} <i>${x.a}</i></span><span class="mv">${h ? '있음' : '없음 → 채울 대상'}</span></div>`; }).join('')}</div>`;
}
function mI1() {
  const up = () => { MSTATE.have = $$('.mly.on').map(x => x.dataset.c); $('#mpat').innerHTML = mPatBar(); };
  $$('.mly').forEach(b => b.onclick = () => { b.classList.toggle('on'); $('#min-err').textContent = ''; up(); });
  up();
}

// ---- 2단계: 모델 찾기
function mFind() {
  const D = QDIS[MSTATE.dis], g = mGene(), miss = mMiss();
  return DB.data.map(d => { const t = qText(d.id) + ' ' + d.title; if (!D.t.test(t)) return null;
    const ks = MT.filter(x => x.test(d, t)).map(x => x.k); if (!ks.length) return null;
    const sim = Math.max(...ks.map(k => MTI[k].sim));
    const lay = d.codes.filter(c => MLI[c]), fill = lay.filter(c => miss.includes(c)), share = lay.filter(c => MSTATE.have.includes(c));
    const sub = MSTATE.sub && t.toLowerCase().includes(MSTATE.sub.toLowerCase()) ? 1 : 0;
    const mut = g && new RegExp('\\b' + g + '\\b', 'i').test(t) ? 1 : 0;
    const s = Math.min(100, Math.round(sub * 25 + mut * 15 + sim * 30 + Math.min(2, fill.length) * 10 + Math.min(2, share.length) * 5));
    return {d, ks, sim, lay, fill, share, sub, mut, s};
  }).filter(Boolean).sort((a, b) => b.s - a.s || byOrig(a.d, b.d));
}
function mSel() {
  const R = mFind();
  if (!MSTATE.sel) { MSTATE.sel = []; const add = r => { if (r && !MSTATE.sel.includes(r.d.id)) MSTATE.sel.push(r.d.id); };
    MT.forEach(x => add(R.find(r => r.ks.includes(x.k))));
    mMiss().forEach(c => { if (!R.some(r => MSTATE.sel.includes(r.d.id) && r.lay.includes(c))) add(R.find(r => r.lay.includes(c))); }); }
  return R.filter(r => MSTATE.sel.includes(r.d.id));
}
const mName = id => esc((KROW.get(id) || [])[4] || (DS(id) || {}).title || id);
function mS2() {
  const R = mFind(), D = QDIS[MSTATE.dis]; mSel();
  return `<div class="box"><h3>2단계. 비슷한 아형의 모델 찾기 <span class="en">K-BDS 공개 과제에서 ${esc(D.l)} 모델 ${R.length}개</span></h3>
    <div class="m4">${MT.map(x => { const n = R.filter(r => r.ks.includes(x.k)).length; return `<div class="m4c" style="border-top-color:${x.c}"><b>${x.l}</b> <span class="small">${n}개</span><div class="small">${x.s}</div></div>`; }).join('')}</div>
    <p class="small" style="margin:10px 0 6px">비교에 쓸 모델을 고르세요. 처음에는 종류마다 점수가 가장 높은 1개와, 환자에게 없는 층을 가진 모델 중 1순위를 골라 둠. 고른 모델이 3단계부터 쓰임.</p>
    ${R.length ? `<div class="rwrap"><table class="rt"><thead><tr><th>고르기</th>${TH('ID')}${TH('데이터')}${TH('모델 종류')}${TH('가진 층')}${TH('점수')}${TH('이유')}</tr></thead><tbody>${R.filter((r, i) => i < 15 || MSTATE.sel.includes(r.d.id)).map(r => `<tr><td><input type="checkbox" class="msel" value="${r.d.id}" ${MSTATE.sel.includes(r.d.id) ? 'checked' : ''}></td><td class="mono"><a class="tlink" href="#/data/${r.d.id}">${r.d.id}</a></td><td>${mName(r.d.id)}</td><td>${r.ks.map(k => `<span class="ptag" style="color:${MTI[k].c}">${MTI[k].l}</span>`).join('')}</td><td>${r.lay.map(c => `<span class="ptag ${r.fill.includes(c) ? 'pre' : 'k'}" title="${r.fill.includes(c) ? '환자에게 없는 층' : '환자와 겹치는 층'}">${MLI[c].l}</span>`).join('') || '–'}</td><td data-v="${r.s}" style="white-space:nowrap">${rbar(r.s)}</td><td class="small">${[r.sub ? `아형 "${esc(MSTATE.sub)}" 언급` : '', r.mut ? `${mGene()} 언급` : '', `모델 종류 유사도 ${r.sim.toFixed(2)}`, r.fill.length ? `없는 층 ${r.fill.map(c => MLI[c].l).join(', ')} 있음` : ''].filter(Boolean).join(', ')}</td></tr>`).join('')}</tbody></table></div>
    <div class="small" style="margin-top:6px"><span class="ptag pre">노란 층</span> 환자에게 없는 층(채울 수 있음), <span class="ptag k">회색 층</span> 환자와 겹치는 층(비교에 씀). 점수: 아형 언급 25 + 주요 변이 유전자 언급 15 + 모델 종류 유사도 × 30 + 환자에게 없는 층마다 10 (최대 20) + 겹치는 층마다 5 (최대 10). 모델 종류 유사도(세포주 0.58, 오가노이드 0.76, PDX 0.82, 마우스 0.50)는 예시 값.</div>`
    : '<div class="empty">같은 질병의 모델 과제를 찾지 못함. 1단계에서 질병을 바꿔 보세요.</div>'}</div>`;
}
function mI2() {
  $$('.msel').forEach(b => b.onchange = () => { MSTATE.sel = $$('.msel:checked').map(x => x.value); });
}

// ---- 3단계: Reference
function mS3() {
  const S = mSel();
  const card = (col, top, name, ref, how) => `<div class="mref" style="border-left-color:${col}"><div class="small" style="color:${col};font-weight:700">${top}</div><b>${name}</b><div class="mrg">${ref}</div><div class="small">${how}</div></div>`;
  return `<div class="box"><h3>3단계. Reference 정하기 <span class="en">무엇을 기준으로 차이를 재는지</span></h3>
    <p style="margin:0 0 10px">이 단계에서 쓰는 Reference는 두 가지임.</p>
    <div class="mgrid2">
      <div class="minp"><div class="minh"><span class="mnum">①</span><b>유전체 Reference</b></div><div class="small">read를 어디에 정렬하고 좌표를 어떻게 맞출지 정하는 표준 유전체 서열. 모델마다 다름.</div></div>
      <div class="minp"><div class="minh"><span class="mnum">②</span><b>비교 기준 시료</b></div><div class="small">차이를 "무엇과 비교해" 잴지 정하는 시료. 환자에게 있는 층은 환자 데이터, 없는 층은 환자와 가장 비슷한 모델이 기준이 됨.</div></div>
    </div></div>
    <div class="box"><h3>① 시료마다 쓰는 유전체 Reference</h3><div class="mrefs">
      ${card('#1a6fe0', '환자', '내 환자 조직', 'GRCh38 (사람)', '사람 Reference에 바로 정렬. 유전자는 Ensembl ID로 맞춤')}
      ${S.length ? S.map(r => { const x = MTI[r.ks.includes('pdx') ? 'pdx' : r.ks.includes('mouse') ? 'mouse' : r.ks[0]]; return card(x.c, x.l, `<span class="mono">${r.d.id}</span> ${mName(r.d.id)}`, x.ref + (x.k === 'mouse' ? ' (쥐)' : x.k === 'pdx' ? ' (사람 + 쥐)' : ' (사람)'), x.how); }).join('') : '<div class="empty">2단계에서 모델을 고르지 않았음</div>'}
    </div><p class="small" style="margin:8px 0 0">GRCh38은 사람 표준 유전체, GRCm39는 쥐 표준 유전체임. 모든 결과는 마지막에 GRCh38 좌표와 사람 Ensembl 유전자 ID로 맞춰 비교함.</p></div>
    <div class="box"><h3>② 층마다 쓰는 비교 기준 시료</h3>
      <div class="rwrap"><table class="rt st"><thead><tr><th>데이터 층</th><th>환자에게</th><th>비교 기준 시료</th><th>재는 값</th></tr></thead><tbody>${MLAYERS.map(x => { const h = MSTATE.have.includes(x.c), m = S.find(r => r.lay.includes(x.c));
        return `<tr><td><b>${x.l}</b> <span class="small">${x.a}</span></td><td>${h ? '<span class="mok">있음</span>' : '<span class="mno">없음</span>'}</td><td>${h ? '<b style="color:#1a6fe0">내 환자 데이터</b>' : m ? `<b>${MTI[m.ks[0]].l} <span class="mono">${m.d.id}</span></b> <span class="small">(이 층을 가진 모델 중 1순위)</span>` : '<span class="small">고른 모델 중 이 층을 가진 모델 없음</span>'}</td><td>${x.v}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

// ---- 4단계: 모델 사이 차이
function mS4() {
  const S = mSel(), D = QDIS[MSTATE.dis], G2 = MGENES[D.l] || MGENES.default;
  if (!S.length) return '<div class="box"><div class="empty">2단계에서 모델을 하나 이상 고르세요.</div></div>';
  const h = (g, i, j) => [...g].reduce((a, ch) => a + ch.charCodeAt(0), 0) + i * 7 + j * 13;
  const ex = (g, i, j, x) => { const v = h(g, i, j); return {vaf:(Math.min(.95, (.26 + (v % 20) / 100) * (x.k === 'cl' ? 1.8 : x.k === 'org' ? 1.6 : x.k === 'pdx' ? 1.4 : 1.2))).toFixed(2), fc:((v % 29) / 10 - 1.4).toFixed(2)}; };
  const pv = (g, i) => (.20 + (h(g, i, 0) % 20) / 100).toFixed(2);
  const share = MSTATE.have.filter(c => ['5.1','5.2'].includes(c));
  return `<div class="box"><h3>4단계. Reference 기준 모델 사이 차이 <span class="dtag">예시 값</span></h3>
    <p class="small" style="margin:0 0 8px">모든 값은 GRCh38 좌표와 사람 Ensembl 유전자 ID로 맞춘 뒤 계산함. VAF는 환자 데이터(유전체 변이 층)를 기준으로, 발현 차이는 환자 발현을 0으로 둔 log2 차이. 유전자 ID는 실제 값, 숫자는 보기용 예시.</p>
    <div class="rwrap"><table class="rt st"><thead><tr><th rowspan="2">유전자</th><th rowspan="2">Ensembl</th><th colspan="${S.length + 1}">VAF (변이 비율)</th><th colspan="${S.length}">발현 차이 log2 (모델 / 환자)</th></tr>
      <tr><th style="color:#1a6fe0">환자 (기준)</th>${S.map(r => `<th style="color:${MTI[r.ks[0]].c}">${MTI[r.ks[0]].l}<div class="mono" style="font-weight:400">${r.d.id}</div></th>`).join('')}${S.map(r => `<th style="color:${MTI[r.ks[0]].c}">${MTI[r.ks[0]].l}</th>`).join('')}</tr></thead>
      <tbody>${G2.map(([g, id], i) => `<tr><td><b>${g}</b></td><td class="mono"><a href="https://www.ensembl.org/id/${id}" target="_blank" rel="noopener">${id}</a></td><td style="background:#eef4ff">${MSTATE.have.includes('5.1') ? pv(g, i) : '<span class="small">없음</span>'}</td>${S.map((r, j) => `<td>${r.lay.includes('5.1') ? ex(g, i, j + 1, MTI[r.ks[0]]).vaf : '<span class="small">층 없음</span>'}</td>`).join('')}${S.map((r, j) => `<td>${r.lay.includes('5.2') && MSTATE.have.includes('5.2') ? ex(g, i, j + 1, MTI[r.ks[0]]).fc : '<span class="small">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="small" style="margin:8px 0 0">발현 차이는 환자와 모델 모두 발현 층이 있어야 계산됨. ${share.length ? '' : '환자에게 변이나 발현 층이 없어 환자 기준 비교가 비어 있음. 이 경우 5단계처럼 모델끼리 비교함.'}</p></div>
    <div class="box"><h3>모델 종류에서 오는 차이 <span class="dtag">일반 경향</span></h3>
      <div class="rwrap"><table class="rt st"><thead><tr><th>모델</th><th>종양 세포 비율</th><th>기질과 면역 세포</th><th>환자와 다른 점</th></tr></thead><tbody>
      <tr><td><b style="color:#1a6fe0">환자 조직 (기준)</b></td><td>40~60%</td><td>있음</td><td>–</td></tr>
      <tr><td><b style="color:${MTI.cl.c}">세포주</b></td><td>거의 100%</td><td>없음</td><td>배양 중 변이가 더해질 수 있어 환자와 가장 멀어짐</td></tr>
      <tr><td><b style="color:${MTI.org.c}">오가노이드</b></td><td>80~95%</td><td>없음 (일반 배양)</td><td>종양 상피의 다양성을 일부 유지</td></tr>
      <tr><td><b style="color:${MTI.pdx.c}">PDX</b></td><td>70~90%</td><td>쥐 세포로 바뀜</td><td>쥐 read를 걸러야 함, 종양 부분은 환자와 가까움</td></tr>
      <tr><td><b style="color:${MTI.mouse.c}">마우스 모델</b></td><td>모델마다 다름</td><td>쥐 세포</td><td>사람과 1:1로 대응하는 유전자만 비교 가능</td></tr>
      </tbody></table></div></div>`;
}

// ---- 5단계: 채우기
// 보기용 예시 값 (유전자, 시료마다 고정). 4단계와 같은 식을 씀
const mH = (g, i, j) => [...g].reduce((a, ch) => a + ch.charCodeAt(0), 0) + i * 7 + j * 13;
const mVafM = (g, i, j, k) => Math.min(.95, (.26 + (mH(g, i, j) % 20) / 100) * (k === 'cl' ? 1.8 : k === 'org' ? 1.6 : k === 'pdx' ? 1.4 : 1.2));
const mVafP = (g, i) => .20 + (mH(g, i, 0) % 20) / 100;
const MPUR = {pat:.5, cl:1, org:.88, pdx:.8, mouse:.7};
// 층마다: 단위, 원래 값 만드는 식, 환자 조직 비율로 보정하는지
const MVAL = {
  '5.1': {u:'VAF', f:(v) => .20 + (v % 20) / 100, d:2, adj:false},
  '5.2': {u:'TPM', f:(v) => 8 + (v % 90), d:1, adj:false},
  '5.3': {u:'종양 세포 평균 log1p', f:(v) => .4 + (v % 30) / 10, d:2, adj:false},
  '5.4': {u:'프로모터 신호 CPM', f:(v) => 5 + (v % 40), d:1, adj:false},
  '5.5': {u:'H3K27ac 신호 CPM', f:(v) => 3 + (v % 25), d:1, adj:false},
  '5.6': {u:'프로모터 메틸화 β', f:(v) => .08 + (v % 70) / 100, d:2, adj:false}};
const mTk = r => MTI[r.ks.includes('pdx') ? 'pdx' : r.ks.includes('mouse') ? 'mouse' : r.ks[0]];
function mFillData() {
  const S = mSel(), D = QDIS[MSTATE.dis], G2 = MGENES[D.l] || MGENES.default;
  // 모델마다 보정 계수: 겹치는 층(유전체 변이)에서 환자 VAF / 모델 VAF = 환자 조직의 종양 세포 비율 / 모델의 종양 세포 비율
  const K = S.map((r, j) => { const t = mTk(r);
    if (MSTATE.have.includes('5.1') && r.lay.includes('5.1')) { const a = G2.reduce((s, [g], i) => s + mVafP(g, i), 0), b = G2.reduce((s, [g], i) => s + mVafM(g, i, j + 1, r.ks[0]), 0); return {r, t, k:a / b, src:'겹치는 유전체 변이 층의 VAF 비율 (환자 / 모델)'}; }
    return {r, t, k:MPUR.pat / MPUR[t.k], src:`겹치는 변이 층이 없어 기본값 사용 (환자 조직 ${MPUR.pat} / ${t.l} ${MPUR[t.k]})`}; });
  const plan = MLAYERS.map(x => { const h = MSTATE.have.includes(x.c), j = h ? -1 : S.findIndex(r => r.lay.includes(x.c)); return {x, h, j, m: j >= 0 ? K[j] : null}; });
  const rows = G2.map(([g, id], i) => ({g, id, cells: plan.map(p => { const V = MVAL[p.x.c];
    if (p.h) return {kind:'pat', v: p.x.c === '5.1' ? mVafP(g, i) : V.f(mH(g, i, 0) + 3)};
    if (!p.m) return {kind:'none'};
    const raw = p.x.c === '5.1' ? mVafM(g, i, p.j + 1, p.m.r.ks[0]) : V.f(mH(g, i, p.j + 1) + 3);
    return {kind:'fill', raw, v: V.adj ? raw * p.m.k : raw, m:p.m}; })}));
  return {S, K, plan, rows};
}
function mS5() {
  const {S, K, plan, rows} = mFillData(), miss = mMiss();
  const nFill = plan.filter(p => p.m).length, nEmpty = plan.filter(p => !p.h && !p.m).length;
  const fmt = (c, v) => v.toFixed(MVAL[c].d);
  const cell = (p, c) => c.kind === 'pat' ? `<td class="cpat"><b>${fmt(p.x.c, c.v)}</b><div class="small">환자</div></td>`
    : c.kind === 'fill' ? `<td class="cfill"><b>${fmt(p.x.c, c.v)}</b><div class="small">${c.m.t.k === 'mouse' ? '쥐 유전자에서 옮김' : MVAL[p.x.c].adj ? `모델 ${fmt(p.x.c, c.raw)} × ${c.m.k.toFixed(2)}` : '종양 세포 값 그대로'}</div></td>`
    : '<td class="cnone">빈칸</td>';
  return `<div class="box"><h3>5단계. 채운 결과: 완성된 환자 데이터 <span class="dtag">예시 값</span></h3>
    <p style="margin:0 0 10px">환자 데이터 층 ${MLAYERS.length}개 가운데 <b style="color:#1a6fe0">환자에서 잰 층 ${MSTATE.have.length}개</b>, <b style="color:#b45309">모델로 채운 층 ${nFill}개</b>, <b style="color:#64748b">빈칸으로 남은 층 ${nEmpty}개</b>.</p>
    <div class="mleg"><span><i style="background:#dbeafe;border:1px solid #1a6fe0"></i>환자에서 잰 값</span><span><i style="background:#fff1d6;border:1px solid #f59e0b"></i>모델로 채운 값 (모델 유래)</span><span><i style="background:#f1f5f9;border:1px solid #cbd5e1"></i>채울 모델이 없어 빈칸</span></div>
    <div class="rwrap"><table class="rt st mres"><thead><tr><th>유전자</th>${plan.map(p => `<th class="${p.h ? 'hpat' : p.m ? 'hfill' : ''}">${p.x.l}<div class="small" style="font-weight:400">${MVAL[p.x.c].u}</div><div class="small" style="font-weight:600">${p.h ? '환자 데이터' : p.m ? `← ${p.m.t.l} ${p.m.r.d.id}` : '채울 모델 없음'}</div></th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr><td><b>${r.g}</b><div class="mono small">${r.id}</div></td>${plan.map((p, i) => cell(p, r.cells[i])).join('')}</tr>`).join('')}</tbody></table></div>
    <div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="mbtn" id="mcsv">채운 결과 CSV 받기</button><span class="small">CSV에는 값마다 "환자" 또는 "모델 유래, 모델 ID, 보정 계수"가 함께 적힘.</span></div>
    <p class="small" style="margin:10px 0 0">유전자 ID는 Ensembl 실제 값이고, 숫자는 보기용 예시 값임. K-BDS 파일 접근 API가 생기거나 GEO 처리 파일을 쓰면 같은 방법으로 실제 값을 넣을 수 있음.</p></div>
    <div class="box"><h3>채운 값 계산 방법</h3>
      <p style="margin:0">모델 값을 보정하지 않고 그대로 넣고, 모델에 없는 기질과 면역 세포 부분은 비워 둠. 처음에는 VAF 비율(환자 / 모델)로 발현 값을 곱해 보정했으나, HCMI 실제 데이터(대장암 8명)로 시험해 보니 8명 중 6명에서 보정 전보다 실제 값과 더 멀어져 뺐음. 실제 값으로 확인하려면 1단계 "데이터 고르기"에서 실제 공개 데이터를 고르면 됨.</p></div>
    <div class="box"><h3>환자 데이터의 어느 부분을 채웠나</h3>
      <div class="mleg"><span><i style="background:#1a6fe0"></i>환자에서 잰 값</span><span><i style="background:#f59e0b"></i>모델로 채운 부분 (종양 세포)</span><span><i class="hatch"></i>못 채우는 부분 (기질과 면역 세포)</span><span><i style="background:#e5e7eb"></i>채울 모델 없음</span></div>
      <div class="mfill">${plan.map(p => `<div class="mfr"><div class="ml"><b>${p.x.l}</b><span>${p.x.a}</span></div>
        <div class="mfb">${p.h ? '<div class="seg" style="flex:1;background:#1a6fe0">환자 데이터 (그대로 씀)</div>'
          : p.m ? `<div class="seg" style="flex:${p.m.t.k === 'mouse' ? 4 : 6};background:#f59e0b">${p.m.t.k === 'mouse' ? '1:1 대응 유전자' : '종양 세포 부분'} ← ${p.m.t.l} ${p.m.r.d.id}</div><div class="seg hatch" style="flex:${p.m.t.k === 'mouse' ? 6 : 4}">${p.m.t.k === 'mouse' ? '대응 없는 유전자, 기질' : '기질과 면역 세포'}</div>`
          : '<div class="seg" style="flex:1;background:#e5e7eb;color:#64748b">고른 모델에 이 층이 없어 비워 둠. 2단계에서 이 층을 가진 모델을 고르면 채울 수 있음</div>'}</div></div>`).join('')}</div>
      <p class="small" style="margin:10px 0 0">막대 길이는 대략적인 그림이고, 실제 비율은 환자 조직의 종양 세포 비율로 정해짐. 모델로 채운 값은 환자에서 잰 값이 아니므로 해석할 때 따로 구분해야 함.</p></div>`;
}
function mI5() {
  const b = $('#mcsv'); if (!b) return;
  b.onclick = () => { const {plan, rows} = mFillData(), L = [['gene','ensembl_id','layer','assay','value','unit','source','model_id','model_type','correction_factor'].join(',')];
    rows.forEach(r => plan.forEach((p, i) => { const c = r.cells[i], V = MVAL[p.x.c];
      L.push([r.g, r.id, p.x.l, p.x.a, c.kind === 'none' ? '' : c.v.toFixed(V.d + 1), V.u, c.kind === 'pat' ? '환자' : c.kind === 'fill' ? '모델 유래' : '빈칸', c.kind === 'fill' ? c.m.r.d.id : '', c.kind === 'fill' ? c.m.t.l : '', c.kind === 'fill' && V.adj ? c.m.k.toFixed(3) : ''].map(x => /[,"]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')); }));
    anDownload('채운_환자_데이터_예시.csv', '\ufeff' + L.join('\n')); };
}

