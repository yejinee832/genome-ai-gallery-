// ================= 모듈 1. AI 에이전트 기반 데이터 탐색 =================
// LLM 단계는 규칙으로 흉내 냄 (실제 LLM 호출 없음, 키 없음)
const QDIS = [
  {l:'췌장암 (PDAC)', q:/pdac|췌장|pancrea/i, t:/pancrea|췌장|pdac/i, codes:['3.1']},
  {l:'대장암', q:/대장암|직장암|colorectal|colon cancer|\bcrc\b/i, t:/colorectal|colon|rectal|대장|직장|\bcrc\b/i, codes:['3.1','4.2']},
  {l:'폐암', q:/폐암|lung cancer|nsclc|luad/i, t:/lung|폐/i, codes:['3.1']},
  {l:'위암', q:/위암|gastric|stomach cancer/i, t:/gastric|stomach|위암/i, codes:['3.1']},
  {l:'간암', q:/간암|hepatocellular|hcc|liver cancer/i, t:/hepatocell|liver|\bhcc\b|간암/i, codes:['3.1']},
  {l:'유방암', q:/유방암|breast cancer/i, t:/breast|유방/i, codes:['3.1']},
  {l:'갑상선암', q:/갑상선|thyroid/i, t:/thyroid|갑상선/i, codes:['3.1']},
  {l:'신경 질환', q:/알츠하이머|치매|파킨슨|alzheimer|dementia|parkinson/i, t:/alzheimer|dementia|parkinson|치매|알츠하이머|파킨슨/i, codes:['3.3']},
  {l:'대장염', q:/대장염|colitis|\bibd\b|크론/i, t:/colitis|\bibd\b|crohn|대장염|크론/i, codes:[]}];
const QTIS = [{l:'뇌', q:/뇌|brain|해마|피질/i, t:/brain|cortex|cortical|hippocamp|neur|뇌|해마|신경/i, code:'4.4'}, {l:'대장', q:/대장(?!암)|colon(?! cancer)/i, t:/colon|colorectal|intestin|대장|장 /i, code:'4.2'}, {l:'간', q:/간(?!암)|liver(?! cancer)/i, t:/liver|hepat|간/i, code:'4.1'}, {l:'폐', q:/폐(?!암)|lung(?! cancer)/i, t:/lung|pulmonary|폐/i, code:'4.5'}, {l:'혈액', q:/혈액|blood|pbmc|말초/i, t:/blood|pbmc|혈액/i, code:'4.3'}];
const QSTUDY = [{l:'처리 실험', q:/처리|약물|투여|treat|drug/i, code:'6.3'}, {l:'질병 모델', q:/모델|model/i, code:'6.2'}];
const QASSAY = [
  {l:'scRNA-seq', q:/scrna|single[- ]?cell rna|단일세포/i, t:/single[- ]?cell|scrna|10x genomics|chromium/i, code:'5.3', dt:'전사체'},
  {l:'snRNA-seq', q:/snrna|single[- ]?nucle|단일핵/i, t:/single[- ]?nucle|snrna/i, code:'5.3', dt:'전사체'},
  {l:'Bulk RNA-seq', q:/bulk|(?<!sc|sn)rna-?seq(?!.*(sc|sn)rna)|전사체 시퀀싱/i, t:/rna-?seq|transcriptom|전사체/i, code:'5.2', dt:'전사체'},
  {l:'WGS/WES', q:/wgs|wes|whole[- ]?(genome|exome)|전장 ?유전체|엑솜|변이/i, t:/whole[- ]?(genome|exome)|\bwgs\b|\bwes\b|exome|전장|엑솜/i, code:'5.1', dt:'유전체'},
  {l:'ATAC-seq', q:/atac/i, t:/atac/i, code:'5.4', dt:'후성유전체'},
  {l:'ChIP-seq', q:/chip-?seq|cut&tag|히스톤/i, t:/chip-?seq|cut&tag|histone|히스톤/i, code:'5.5', dt:'후성유전체'}];
const QSP = [{l:'사람', q:/환자|사람|human|patient/i, code:'1.1'}, {l:'마우스', q:/마우스|생쥐|mouse|murine/i, code:'1.2'}];
const QSMP = [{l:'환자 조직', q:/조직|tissue|생검|종양/i, code:'2.1'}, {l:'세포주', q:/세포주|cell ?line/i, code:'2.3'}, {l:'오가노이드', q:/오가노이드|organoid/i, code:'2.4'}];
const QSTOP = new Set(['PDAC','RNA','DNA','WGS','WES','ATAC','CHIP','SEQ','CRC','HCC','NSCLC','LUAD','KRA','KAP','API','LLM','AI','CUT','TAG','TF']);
const QEX = [
  ['PDAC 단일세포', 'PDAC 조직에서 scRNA-seq이랑 snRNA-seq을 수행했을 때, KRAS 발현량이 다른지 확인하기 위한 데이터 추천해줘.'],
  ['대장암 오가노이드 변이', '대장암 환자 유래 오가노이드에서 WES로 APC, KRAS 변이를 본 데이터 찾아줘.'],
  ['대장암 약물 반응', '대장암 세포주에 약물을 처리하고 Bulk RNA-seq으로 발현 변화를 본 데이터 추천해줘.'],
  ['간암 다중오믹스', '간암 환자 조직에서 Bulk RNA-seq과 WES를 같이 한 데이터 찾아줘.'],
  ['위암 체세포 변이', '위암 환자 조직에서 WES로 TP53 체세포 변이를 본 데이터 추천해줘.'],
  ['폐암 단일세포', '폐암 환자 조직 scRNA-seq 데이터로 종양 미세환경을 보고 싶어.'],
  ['유방암 전사체', '유방암 RNA-seq 데이터에서 ESR1, ERBB2 발현을 비교하고 싶어.'],
  ['대장암 오가노이드 단일세포', '대장암 오가노이드에서 scRNA-seq으로 세포 유형을 나눈 데이터 추천해줘.'],
  ['마우스 뇌 단일세포', '마우스 뇌 scRNA-seq 데이터 추천해줘.'],
  ['마우스 대장염 모델', '마우스 대장염 모델에서 RNA-seq 한 데이터 있어?'],
  ['알츠하이머 단일핵', '알츠하이머 환자 뇌에서 snRNA-seq 한 데이터 있어?']];
function qParse(q) {
  const dis = QDIS.filter(x => x.q.test(q)), assays = QASSAY.filter(x => x.q.test(q));
  // scRNA나 snRNA가 있으면 Bulk는 빼고 봄
  const as = assays.some(a => a.code === '5.3') ? assays.filter(a => a.code !== '5.2') : assays;
  const genes = [...new Set((q.match(/\b[A-Z][A-Z0-9]{1,6}\b/g) || []).filter(g => !QSTOP.has(g) && !/^(SC|SN)/.test(g) && /[A-Z]{2}/.test(g)))];
  return {q, dis, assays:as, sp:QSP.filter(x => x.q.test(q)), smp:QSMP.filter(x => x.q.test(q)), tis:QTIS.filter(x => x.q.test(q)), std:QSTUDY.filter(x => x.q.test(q)), genes, dtype:[...new Set(as.map(a => a.dt))]};
}
const KROW = new Map(KB.rows.map(r => [r[0], r]));
const qText = id => { const r = KROW.get(id); return r ? [r[1], r[4], r[8], r[9]].join(' ') : ''; };
function qNum(id) {
  const t = qText(id), m = t.match(/(\d[\d,]*)\s*(patients?|samples?|subjects?|donors?|individuals?|organoids?|mice|명|개 시료|명의)/i);
  const c = t.match(/(\d[\d,]*)\s*(single[- ])?(cells|nuclei|개 세포)/i);
  return {n: m ? +m[1].replace(/,/g, '') : null, unit: m ? m[2] : '', cells: c ? +c[1].replace(/,/g, '') : null};
}
function qSearch(P) {
  return DB.data.map(d => {
    const t = qText(d.id) + ' ' + d.title; let s = 0; const hit = [], miss = [];
    P.dis.forEach(x => { if (x.t.test(t)) { s += 40; hit.push(x.l); } else miss.push(x.l); });
    const am = P.assays.map(a => a.t.test(t) || (a.code !== '5.3' && d.codes.includes(a.code)) || (a.code === '5.3' && d.codes.includes('5.3') && !P.assays.some(b => b !== a && b.code === '5.3')));
    P.assays.forEach((a, i) => { if (am[i]) { s += 40 / P.assays.length; hit.push(a.l); } else miss.push(a.l); });
    const spd = ['1.1','1.2','1.3'].filter(c => d.codes.includes(c));
    if (P.sp.length && spd.length && !P.sp.some(x => spd.includes(x.code))) return null;
    if (P.sp.some(x => x.code === '1.2') && !d.codes.includes('1.2') && !/mouse|mice|murine|마우스|생쥐/i.test(t)) return null;
    if (!P.sp.length && P.dis.length && spd.length && spd.every(c => c === '1.3')) return null;
    if (P.dis.some(x => x.codes.includes('3.1')) && !d.codes.includes('3.1') && !/cancer|carcinoma|tumou?r|neoplas|암|종양/i.test(t)) return null;
    P.sp.forEach(x => { if (d.codes.includes(x.code)) { s += 10; if (x.code === '1.2') hit.push(x.l); } });
    P.tis.forEach(x => { if (d.codes.includes(x.code) || x.t.test(t)) { s += 20; hit.push(x.l); } else miss.push(x.l); });
    P.std.forEach(x => { if (d.codes.includes(x.code)) { s += 10; hit.push(x.l); } });
    P.smp.forEach(x => { if (d.codes.includes(x.code)) { s += 10; hit.push(x.l); } });
    const num = qNum(d.id), r = KROW.get(d.id) || [];
    const ck = {same: P.assays.length > 1 ? am.every(Boolean) : null, many: num.n !== null ? num.n >= 6 : null, pub: !!(r[7] || d.link >= .5)};
    const pri = s + (ck.same ? 15 : 0) + (ck.many ? 10 : 0) + (ck.pub ? 5 : 0);
    return {d, s, pri, hit, miss, num, ck, am};
  }).filter(x => x && x.s > 0 && (!P.dis.length || x.hit.some(h => P.dis.some(y => y.l === h))) && (P.dis.length || !P.tis.length || x.hit.some(h => P.tis.some(y => y.l === h)))).sort((a, b) => b.pri - a.pri || byOrig(a.d, b.d));
}
function viewExplore() {
  return phero('<a href="#/">홈</a> / 데이터 탐색', '모듈 1. AI 에이전트 기반 데이터 탐색', '연구 질문을 문장으로 넣으면 조건을 뽑고, K-BDS 공개 과제에서 찾아 우선순위를 매긴 뒤 추천 데이터와 요약을 보여 줌.')
  + `<div class="wrap"><div class="dwarn" style="margin-top:16px"><b>데모 안내</b>: 조건 추출과 요약은 실제 LLM이 아니라 정해 둔 규칙(단어 사전)으로 흉내 낸 것임. 검색 대상은 ${esc(KB.api.asof)}에 K-BDS 공식 Open API로 받은 공개 과제 ${KB.total.toLocaleString()}개의 제목과 설명임. 샘플 수는 과제 설명에 적힌 숫자만 읽으며, 유전자 발현 확인은 파일 접근 API가 생겨야 가능함.</div>
    <div class="box qbox2"><h3>연구 질문</h3><textarea id="qin" rows="3">${esc(QEX[0][1])}</textarea>
      <div class="qex">예시: ${QEX.map((x, i) => `<button class="pl qx" data-i="${i}" title="${esc(x[1])}">${x[0]}</button>`).join('')}</div>
      <button class="runb" id="qrun">▶ AI 에이전트 실행</button></div>
    <div id="qflow"></div><div id="qres"></div></div>`;
}
function initExplore() {
  $$('.qx').forEach(b => b.onclick = () => { $('#qin').value = QEX[+b.dataset.i][1]; $$('.qx').forEach(x => x.classList.toggle('on', x === b)); qRun(); });
  $('#qrun').onclick = qRun; qRun();
}
function qRun() {
  const P = qParse($('#qin').value), R0 = qSearch(P), R = P.assays.length ? R0.filter(x => x.am.some(Boolean)) : R0, rest = P.assays.length ? R0.filter(x => !x.am.some(Boolean)) : [], top = R.slice(0, 5);
  const li = (k, v) => `<li><b>${k}</b>: ${v.length ? v.map(esc).join(', ') : '<span class="small">질문에 없음</span>'}</li>`;
  const ok = v => v === null ? '<span class="qq">?</span>' : v ? '<span class="qy">✓</span>' : '<span class="qn">✗</span>';
  const nSame = R.filter(x => x.ck.same).length;
  $('#qflow').innerHTML = `<div class="qsteps">
    <div class="qst"><div class="qh">① 질문 조건 추출</div><ul>${li('질병', P.dis.map(x => x.l))}${li('기법', P.assays.map(x => x.l))}${li('유전자', P.genes)}${li('데이터 유형', P.dtype)}${P.sp.length || P.smp.length || P.tis.length ? li('대상', [...P.sp, ...P.tis, ...P.smp].map(x => x.l)) : ''}${P.std.length ? li('연구 성격', P.std.map(x => x.l)) : ''}</ul></div>
    <div class="qst"><div class="qh">② K-BDS 데이터 탐색</div><p>공개 과제 ${DB.data.length.toLocaleString()}개의 제목, 국문 제목, 설명, 범주 번호에서 질병과 기법 조건을 찾음.</p><p class="qbig">${R.length}<span>개 과제가 질병과 기법에 맞음</span></p>${rest.length ? `<p class="small">기법은 다르고 질병만 맞는 과제 ${rest.length}개는 따로 둠</p>` : ''}</div>
    <div class="qst"><div class="qh">③ 데이터 후보 선정</div><ul class="qck"><li>${ok(P.assays.length > 1 ? nSame > 0 : null)} 한 과제에서 요청 기법을 모두 했는가? (${P.assays.length > 1 ? nSame + '개' : '기법 하나라 해당 없음'})</li><li>${ok(null)} 샘플 수가 충분한가? (설명에 적힌 수로 6 이상)</li><li>${ok(null)} 논문이 연결돼 확인할 수 있는가?</li></ul><p class="small">조건 일치 점수에 세 가지를 더해 순서를 매김.</p></div>
    <div class="qst"><div class="qh">④ 추천과 요약</div><p>${top.length ? `상위 ${top.length}개를 아래에 추천함.` : '조건에 맞는 과제가 없음.'}</p><div class="qllm">LLM 자리 (지금은 규칙)</div></div></div>`;
  const tagA = x => x.d.codes.filter(c => c.startsWith('5.')).map(c => `<span class="ptag">${DB.codes[c]}</span>`).join('');
  const card = (x, i) => { const r = KROW.get(x.d.id) || []; const n = x.num;
    return `<div class="qcard"><div class="qrk">${i + 1}</div><div style="flex:1"><a class="id" href="${x.d.url}" target="_blank" rel="noopener">${x.d.id} ↗</a> ${tagA(x)}${x.d.auto ? '' : '<span class="acc" style="background:#e0ecff;color:#1a4fa0">원본 조사</span>'}
      <h4>${esc(r[4] || x.d.title)}</h4><div class="small">${esc(r[4] && r[4] !== x.d.title ? x.d.title : (r[1] && r[1] !== (r[4] || x.d.title) ? r[1] : ''))}</div>
      <ul class="qck"><li>${ok(x.ck.same)} 요청 기법 ${P.assays.length ? x.am.filter(Boolean).length + '/' + P.assays.length : '-'}${x.miss.length ? ` <span class="small">(못 찾음: ${x.miss.map(esc).join(', ')})</span>` : ''}</li>
      <li>${ok(x.ck.many)} 샘플 ${n.n !== null ? `${n.n.toLocaleString()} ${esc(n.unit)}` : '설명에 없음 (확인 필요)'}${n.cells ? `, 세포 ${n.cells.toLocaleString()}개` : ''}</li><li>${ok(x.ck.pub)} 논문 ${r[7] ? 'PubMed ' + esc(r[7]) : x.ck.pub ? '연결됨' : '연결 안 됨'}</li></ul>
      <div class="acts"><a href="#/data/${x.d.id}">데이터 카드</a><button class="rbtn" data-prec="${x.d.id}">맞는 AI 모델 논문</button></div></div></div>`; };
  const sum = top.length ? `질문 조건(${[...P.dis.map(x => x.l), ...P.assays.map(x => x.l)].join(', ')})에 맞는 K-BDS 공개 과제는 ${R.length}개임. ${P.assays.length > 1 ? `요청한 기법을 한 과제에서 모두 한 곳은 ${nSame}개${nSame ? `이고, 1순위는 ${top[0].d.id}임` : `이고, ${P.assays.filter((a, i) => !R.some(x => x.am[i])).map(a => a.l).join(', ') || '두 기법'}${P.assays.some((a, i) => !R.some(x => x.am[i])) ? '은 K-BDS 공개 과제에서 찾지 못해 다른 저장소(GEO 등)와 짝지어야 함' : '은 서로 다른 과제를 짝지어 비교해야 함'}`}. ` : `1순위는 ${top[0].d.id}임. `}${P.genes.length ? (/변이|mutation|variant/i.test(P.q) ? `${P.genes.join(', ')} 변이 여부는 목록 정보만으로는 알 수 없으므로, 고른 과제의 VCF나 BAM을 받아 확인해야 함 (K-BDS 파일 접근 API 필요). ` : `${P.genes.join(', ')} 발현 차이는 목록 정보만으로는 알 수 없으므로, 고른 과제의 발현 행렬을 받아 확인해야 함 (K-BDS 파일 접근 API 필요). `) : ''}샘플 수가 "설명에 없음"인 과제는 K-BDS 페이지에서 BioSample 수를 확인해야 함.` : '질병이나 기법 단어를 바꿔 다시 물어보세요.';
  $('#qres').innerHTML = `<div class="box"><h3>질문 기반 데이터 추천 <span class="en">상위 ${top.length}개</span></h3><div class="qsum"><b>요약</b> ${esc(sum)}</div>${top.map(card).join('')}
    ${R.length > 5 ? `<details class="orig"><summary>조건에 맞는 나머지 ${R.length - 5}개 보기</summary>${dataTable(R.slice(5, 60).map(x => x.d))}</details>` : ''}${rest.length ? `<details class="orig"><summary>질병만 맞고 기법이 다른 과제 ${rest.length}개 보기 (다른 기법으로 짝지을 때 참고)</summary>${dataTable(rest.slice(0, 60).map(x => x.d))}</details>` : ''}</div>`;
  $$('#qres table.rt').forEach(sortable);
}

