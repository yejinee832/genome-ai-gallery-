// ================= TOOLS / STATS / SPACE =================
const TOOLS = [
  {n:'SpliceAI', w:'서열로 스플라이싱 변화를 예측함', in:'5.2 Bulk RNA-seq', task:'splicing-prediction', go:'#/run', st:'데모 있음'},
  {n:'DESeq2', w:'두 조건 사이 발현이 달라진 유전자를 찾음', in:'5.2 Bulk RNA-seq, 6.3 처리 실험', task:'treatment-response-prediction', go:'#/run-de', st:'데모 있음'},
  {n:'Scanpy / Seurat 세포 주석', w:'단일세포 데이터에서 세포 유형을 붙임', in:'5.3 scRNA-seq', task:'cell-type-classification', go:'#/run-sc', st:'데모 있음'},
  {n:'DeepVariant', w:'정렬된 리드에서 변이를 부름', in:'5.1 WGS/WES', task:'variant-calling', go:'#/run-dv', st:'데모 있음'},
  {n:'MACS', w:'ATAC, ChIP 리드에서 피크를 찾음', in:'5.4 ATAC-seq, 5.5 ChIP-seq', task:'accessibility-peak-classification', go:'#/run-pk', st:'데모 있음'},
  {n:'ChromHMM', w:'히스톤 표지 조합으로 크로마틴 상태를 나눔', in:'5.5 ChIP-seq 계열', task:'chromatin-state-classification', go:'#/run-ch', st:'데모 있음'},
  {n:'메타분석', w:'결합 통계 가능으로 추천된 여러 K-BDS 데이터의 결과를 합침', in:'같은 범주 번호의 데이터 여러 개', go:'#/stats/meta', st:'데모 있음', combo:true},
  {n:'디컨볼루션 + 임상 연관', w:'단일세포 참조로 조직의 세포 구성을 추정하고 임상 정보와 연관을 봄', in:'5.3 참조 + 5.2 환자 조직 + 임상 정보', go:'#/stats/decon', st:'데모 있음', combo:true},
];
function viewTools() {
  return phero('<a href="#/">홈</a> / 분석 도구', '분석 도구', '많이 쓰이는 분석법을 K-BDS 데이터에 바로 쓸 수 있게 모아 둠. 입력 칸에서 범주 번호로 K-BDS 데이터를 고르는 방식을 목표로 함.')
  + `<div class="wrap">${apiBanner(true)}
    <div class="sh"><h2>많이 쓰는 도구</h2><p>도구마다 어떤 K-BDS 데이터를 넣을 수 있는지와 이어지는 AI 과제를 함께 보여 줌.</p></div>
    <div class="tlgrid">${TOOLS.filter(t => !t.combo).map(toolCard).join('')}</div>
    <div class="sh"><h2>결합 통계 분석</h2><p>두 가지 통계 기법을 이어 붙여 하나의 분석 자료를 만듦. VarNexus가 멘델 무작위화와 공동 위치 분석을 합친 방식에서 착안하고, K-BDS 데이터에 맞는 조합으로 고름.</p></div>
    <div class="tlgrid two">${TOOLS.filter(t => t.combo).map(toolCard).join('')}</div>
    <div class="box"><h3>도구를 실제로 붙이려면</h3><p style="margin:0">K-BDS 파일 접근 API로 입력을 받고, 모델 실행 서버에서 도구를 돌려야 함. 결과에는 쓴 K-BDS 번호, 파일 버전, 도구 버전을 함께 남김.</p></div></div>`;
}
function toolCard(t) {
  return `<div class="tlc ${t.combo?'combo':''}"><div class="tlh"><h4>${esc(t.n)}</h4><span class="tls ${t.go?'on':''}">${t.st}</span></div><p>${esc(t.w)}</p>
    <div class="small">넣을 수 있는 K-BDS 데이터: ${esc(t.in)}</div>${t.task ? `<div class="small" style="margin-top:4px">이어지는 과제: ${taskLink(t.task)}</div>` : ''}
    ${t.go ? `<a class="runb sm" href="${t.go}">▶ 데모 열기</a>` : '<span class="runb sm off">준비 중</span>'}</div>`;
}

// ---- combined statistics ----
const META = { gene:'예시 유전자', rows:[ // id, log2FC, SE (보기용 예시 값)
  ['KAP241792', 1.10, 0.30], ['KAP241484', 0.62, 0.25], ['KAP230667', 0.95, 0.35], ['KAP220170', 0.20, 0.40] ] };
function metaCalc(rel) {
  const R = META.rows.map(([id,b,se]) => ({id, b, se, v:se*se, q: 1}));
  const w0 = R.map(r => 1/r.v), sw = w0.reduce((a,x)=>a+x,0), bF = R.reduce((a,r,i)=>a+w0[i]*r.b,0)/sw;
  const Q = R.reduce((a,r,i)=>a+w0[i]*(r.b-bF)**2,0), df = R.length-1, C = sw - w0.reduce((a,x)=>a+x*x,0)/sw, tau2 = Math.max(0,(Q-df)/C);
  const w = R.map(r => r.q/(r.v+tau2)), sW = w.reduce((a,x)=>a+x,0), b = R.reduce((a,r,i)=>a+w[i]*r.b,0)/sW;
  const se = Math.sqrt(R.reduce((a,r,i)=>a+w[i]*w[i]*(r.v+tau2),0))/sW;
  return {R, w:w.map(x=>x/sW), b, se, I2: Q>df ? (Q-df)/Q : 0, tau2};
}
function forest(m) {
  const W=560, rowH=30, top=26, H=top+rowH*(m.R.length+1)+30, x0=200, x1=W-20, lo=-1, hi=2.5, X=v=>x0+(v-lo)/(hi-lo)*(x1-x0);
  let s=`<svg viewBox="0 0 ${W} ${H}" class="forest"><line x1="${X(0)}" y1="${top-8}" x2="${X(0)}" y2="${H-26}" stroke="#94a3b8" stroke-dasharray="3 3"/>`;
  m.R.forEach((r,i)=>{ const y=top+rowH*i+12, d=DS(r.id);
    s+=`<text x="8" y="${y+4}" font-size="12" font-family="JetBrains Mono" fill="#4f46e5">${r.id}</text><text x="100" y="${y+4}" font-size="11" fill="#7a83a6">${r.b.toFixed(2)} ± ${r.se.toFixed(2)}</text>
    <line x1="${X(r.b-1.96*r.se)}" y1="${y}" x2="${X(r.b+1.96*r.se)}" y2="${y}" stroke="#334155"/><rect x="${X(r.b)-3-m.w[i]*10}" y="${y-3-m.w[i]*10}" width="${6+m.w[i]*20}" height="${6+m.w[i]*20}" fill="#1a6fe0"/>`; });
  const y=top+rowH*m.R.length+14;
  s+=`<text x="8" y="${y+4}" font-size="12" font-weight="700" fill="#16204a">합친 효과</text><polygon points="${X(m.b-1.96*m.se)},${y} ${X(m.b)},${y-7} ${X(m.b+1.96*m.se)},${y} ${X(m.b)},${y+7}" fill="#ea580c"/>`;
  [-1,0,1,2].forEach(v=>{ s+=`<text x="${X(v)}" y="${H-8}" font-size="10" text-anchor="middle" fill="#7a83a6">${v}</text>`; });
  return s+`<text x="${(x0+x1)/2}" y="${H-0}" font-size="10" text-anchor="middle" fill="#7a83a6"></text></svg>`;
}
function viewStats(which) {
  const tab = which === 'decon' ? 'decon' : 'meta';
  return phero('<a href="#/">홈</a> / <a href="#/tools">분석 도구</a> / 결합 통계 분석', '결합 통계 분석', '통계 기법 두 개를 이어 K-BDS 데이터에서 새로운 분석 자료를 만듦. 아래 숫자는 모두 보기용 예시 값임.',
    `<div class="pills"><a class="pl" href="#/stats/meta" style="${tab==='meta'?'background:#eef4ff;border-color:#1a6fe0;color:#1a6fe0':''}">① 메타분석 + 방향 일치 검정</a><a class="pl" href="#/stats/decon" style="${tab==='decon'?'background:#eef4ff;border-color:#1a6fe0;color:#1a6fe0':''}">② 단일세포 참조 디컨볼루션 + 임상 연관 분석</a></div>`)
  + `<div class="wrap"><div class="dwarn" style="margin-top:16px"><b>데모 안내</b>: 실제 계산이 아니며 효과 크기, 비율, 통계값은 모두 보기용 예시 값임. 실제로 돌리려면 K-BDS 파일 접근 API와 계산 서버가 필요함.</div>
    <div class="box"><h3>왜 이 조합인가</h3><p style="margin:0">VarNexus는 멘델 무작위화(MR)로 인과 효과를 추정하고 공동 위치 분석(colocalization)으로 같은 변이 신호인지 확인해 근거를 6단계로 나눔. K-BDS에는 GWAS 요약 통계와 eQTL이 거의 없어 그 조합을 그대로 쓰기 어렵고, 대신 <b>같은 범주의 데이터가 여러 개</b> 있고 <b>단일세포와 환자 조직 데이터가 함께</b> 있다는 점을 살린 조합 두 개를 고름. MR과 공동 위치 분석은 한국인 유전체와 발현을 함께 가진 데이터가 쌓이면 다음 단계로 검토함.</p></div>
    ${tab === 'meta' ? metaBox() : deconBox()}</div>`;
}
function metaBox() {
  return `<div class="box demo"><h3>① 메타분석 + 방향 일치 검정 <span class="dtag">데모</span></h3>
    <div class="sgrid" style="margin-top:6px"><div><p style="margin:0"><b>무엇을 하나</b>: 같은 범주 번호(예: 4.2 대장 + 3.1 암 + 5.2 Bulk RNA-seq)에 속한 K-BDS 데이터마다 같은 유전자의 발현 변화를 구하고, 랜덤효과 메타분석으로 합침. 가중치는 각 데이터 추정값의 분산으로만 정함. 마지막으로 데이터 사이에 변화 방향이 같은지 부호 검정으로 확인함.</p>
      <p><b>K-BDS에 맞는 이유</b>: 범주 번호로 같은 조건의 데이터를 바로 묶을 수 있고, 연관 데이터 표에서 '결합 통계 가능'으로 추천된 데이터를 그대로 넣을 수 있음. VarNexus가 여러 세포 종류에서 같은 방향이 나오는지 보여 준 것과 같은 생각임.</p></div>
      <div><p style="margin:0"><b>입력 고르기</b></p><div class="chips" style="margin-top:4px">${['4.2','3.1','5.2'].map(chip).join('')}</div><div class="small" style="margin-top:6px">이 세 번호를 모두 가진 데이터: ${META.rows.map(r => `<a class="tlink" href="#/data/${r[0]}">${r[0]}</a>`).join(', ')}</div>
      <button class="runb" id="mrun" style="margin-top:8px">▶ 분석 실행</button></div></div>
    <div id="mres"></div></div>`;
}
function metaRun() {
  const m = metaCalc(false);
  const pos = META.rows.filter(r => r[1] > 0).length, n = META.rows.length, p = Math.pow(.5, n) * 2 * (pos === n || pos === 0 ? 1 : 0) || null;
  $('#mres').innerHTML = `<div class="dsum"><div class="stat"><b>${m.b.toFixed(2)}</b><span>합친 log2 변화량 (95% 구간 ${(m.b-1.96*m.se).toFixed(2)} ~ ${(m.b+1.96*m.se).toFixed(2)})</span></div>
    <div class="stat"><b>${Math.round(m.I2*100)}%</b><span>데이터 간 이질성 I²</span></div><div class="stat"><b>${pos}/${n}</b><span>같은 방향(증가)인 데이터${p ? `, 부호 검정 p = ${p.toFixed(3)}` : ''}</span></div></div>
    <div class="sgrid"><div>${forest(m)}<div class="small">네모 크기 = 가중치. 가로선 = 95% 구간. 모든 값은 보기용 예시 값.</div></div>
    <div><table class="rt st"><thead><tr><th>데이터</th><th>log2 변화량</th><th>표준오차</th><th>가중치</th></tr></thead><tbody>${m.R.map((r,i) => `<tr><td class="mono">${r.id}</td><td>${r.b.toFixed(2)}</td><td>${r.se.toFixed(2)}</td><td>${(m.w[i]*100).toFixed(0)}%</td></tr>`).join('')}</tbody></table>
        <p class="small"><b>근거 단계 (VarNexus의 6단계를 줄여 씀)</b>: 강함 = 합친 효과가 유의하고 방향 일치 / 보통 = 둘 중 하나만 만족 / 약함 = 둘 다 불만족. 이 예시는 <b>${Math.abs(m.b) > 1.96*m.se && (pos===n||pos===0) ? '강함' : Math.abs(m.b) > 1.96*m.se || (pos===n||pos===0) ? '보통' : '약함'}</b>.</p></div></div>`;
}
const DECON = { types:['종양 세포','T 세포','대식세포','섬유모세포','내피세포'], g1:[.52,.18,.12,.13,.05], g2:[.58,.07,.17,.14,.04], or:[1.2,0.45,1.6,1.1,0.9], p:[.31,.004,.03,.52,.66] };
function deconBox() {
  return `<div class="box demo"><h3>② 단일세포 참조 디컨볼루션 + 임상 연관 분석 <span class="dtag">데모</span></h3>
    <div class="sgrid" style="margin-top:6px"><div><p style="margin:0"><b>무엇을 하나</b>: K-BDS 단일세포 데이터(5.3)로 세포 유형별 발현 참조를 만들고, 같은 조직 번호를 가진 환자 조직 Bulk RNA-seq(2.1 + 5.2)에서 세포 구성 비율을 추정함. 그다음 추정한 비율과 병원 임상 정보(재발 여부, 병기 등)의 연관을 로지스틱 회귀로 봄.</p>
      <p><b>K-BDS에 맞는 이유</b>: 단일세포와 환자 조직 데이터가 한곳에 있고, 범주 번호의 4번(조직)으로 짝을 바로 찾을 수 있음. 아주대병원 데이터가 KHBDB로 들어오면 임상 정보와 연결할 수 있음. 환자 데이터는 밖으로 내보내지 않고 안에서 돌려 요약만 받는 방식이 필요함.</p></div>
      <div><p style="margin:0"><b>입력 고르기</b></p>
      <label class="small">참조 (단일세포)<select class="dsel"><option>4.x 같은 조직 + 5.3 scRNA-seq (지금 11개 중에는 대장 단일세포 없음)</option></select></label>
      <label class="small">조직 (Bulk RNA-seq)<select class="dsel"><option>아주대병원 대장암 조직 (예정, KHBDB)</option></select></label>
      <label class="small">임상 변수<select class="dsel"><option>재발 여부 (예시)</option><option>병기 (예시)</option></select></label>
      <button class="runb" id="drun" style="margin-top:8px">▶ 분석 실행</button></div></div>
    <div id="dres2"></div></div>`;
}
function deconRun() {
  const D = DECON, W = 520, bh = 22;
  let s = `<svg viewBox="0 0 ${W} ${D.types.length*bh*2+30}" class="forest">`;
  D.types.forEach((t,i) => { const y = 10 + i*bh*2;
    s += `<text x="0" y="${y+14}" font-size="12" fill="#16204a">${t}</text><rect x="110" y="${y}" width="${D.g1[i]*600}" height="${bh-6}" fill="#93b8f5"/><text x="${116+D.g1[i]*600}" y="${y+12}" font-size="10" fill="#7a83a6">${Math.round(D.g1[i]*100)}%</text>
      <rect x="110" y="${y+bh-4}" width="${D.g2[i]*600}" height="${bh-6}" fill="#ea580c"/><text x="${116+D.g2[i]*600}" y="${y+bh+8}" font-size="10" fill="#7a83a6">${Math.round(D.g2[i]*100)}%</text>`; });
  s += '</svg>';
  $('#dres2').innerHTML = `<div class="sgrid" style="margin-top:12px"><div>${s}<div class="small"><span style="color:#5b8def">■</span> 무재발 군 평균 &nbsp; <span style="color:#ea580c">■</span> 재발 군 평균 (보기용 예시 값)</div></div>
    <div><table class="rt st"><thead><tr><th>세포 유형</th><th>비율 10%p당 재발 오즈비</th><th>p 값</th></tr></thead><tbody>${D.types.map((t,i) => `<tr><td>${t}</td><td>${D.or[i].toFixed(2)}</td><td>${D.p[i] < .05 ? '<b>' + D.p[i].toFixed(3) + '</b>' : D.p[i].toFixed(2)}</td></tr>`).join('')}</tbody></table>
    <p class="small" style="margin-top:8px">예시 해석: T 세포 비율이 낮을수록 재발이 많았음. 실제 분석에서는 참조와 조직의 범주 번호가 맞는지와 참조 데이터 번호를 결과 옆에 함께 적음.</p></div></div>`;
}

// ---- my data space (HubSpace style) ----
let MY = [{name:'내_오가노이드_발현행렬.csv', size:'2.3 MB', codes:['1.1','2.4','3.1','4.2','5.2','6.2'], ex:true}];
function viewSpace() {
  return phero('<a href="#/">홈</a> / 내 데이터 공간', '내 데이터 공간', '내 데이터를 올리고 범주 번호를 붙이면, 비슷한 K-BDS 데이터와 나란히 보고 같은 도구로 함께 분석함. UCSC Genome Browser의 HubSpace를 참고함.')
  + `<div class="wrap"><div class="dwarn" style="margin-top:16px"><b>데모 안내</b>: 이 화면에서 고른 파일은 브라우저 밖으로 나가지 않고, 이름과 크기만 읽어 목록에 보여 줌. 실제 저장 공간은 K-BDS가 만들어야 함. 환자 정보가 든 파일은 올리지 않아야 함.</div>
    <div class="sgrid" style="margin-top:14px">
      <div class="box" style="margin-top:0"><h3>1. 파일 올리기</h3><label class="drop"><input type="file" id="upf" hidden><b>파일 고르기</b><span class="small">CSV, TSV, BED, VCF 등 (데모: 내용은 읽지 않음)</span></label>
        <div class="quota"><div style="width:${MY.length*2}%"></div></div><div class="small" id="qtxt"></div></div>
      <div class="box" style="margin-top:0"><h3>2. 범주 번호 붙이기</h3><div id="myform"></div><button class="runb sm" id="mysave" style="margin-top:8px">번호 저장</button></div>
    </div>
    <div class="box"><h3>내 데이터 목록</h3><div id="mylist"></div></div>
    <div class="box"><h3>3. K-BDS 데이터와 나란히 보기</h3><p class="small" style="margin:0 0 6px">선택한 내 데이터와 범주가 겹치는 K-BDS 데이터. 행을 누르면 데이터 카드로 이동함.</p><div id="myrel"></div></div>
    <div class="box"><h3>4. 함께 분석하기</h3><p style="margin:0">내 데이터와 고른 K-BDS 데이터를 한 작업에 넣어 <a class="tlink" href="#/tools">분석 도구</a>나 <a class="tlink" href="#/stats/meta">메타분석</a>을 돌리는 단계. 결과에는 내 파일 이름과 K-BDS 번호를 함께 남김.</p></div>
    <div class="apib"><div class="apih"><span class="apik">K-BDS가 해 줘야 할 것</span><h3>내 데이터 공간을 실제로 열려면</h3></div>
      <div class="apig">${[['사용자 저장소','사용자별 용량(예: 10 GB)과 보관 기간'],['로그인과 권한','본인만 보기, 공유 링크, 연구실 단위 공유'],['업로드 API','큰 파일을 나눠 올리고 형식을 검사함'],['개인정보 규칙','환자 정보 파일을 막는 검사와 이용 약관']].map((a,i)=>`<div class="apic"><span class="n">${i+1}</span><h6>${a[0]}</h6><p>${a[1]}</p></div>`).join('')}</div></div></div>`;
}
let MYSEL = 0;
function initSpace() {
  const drawList = () => {
    $('.quota div').style.width = (MY.length*2)+'%'; $('#qtxt').textContent = `사용 ${(MY.length*0.2).toFixed(1)} GB / 10 GB (예시, UCSC HubSpace 기본 용량과 같게 둠)`;
    $('#mylist').innerHTML = `<div class="rwrap"><table class="rt"><thead><tr><th>파일</th><th>크기</th><th>범주 번호</th><th>비슷한 K-BDS 데이터</th></tr></thead><tbody>${MY.map((m,i) => `<tr data-my="${i}" style="${i===MYSEL?'outline:2px solid #93b8f5':''}"><td><b>${esc(m.name)}</b>${m.ex?' <span class="small">(예시)</span>':''}</td><td>${m.size}</td><td>${m.codes.length ? m.codes.map(chip).join(' ') : '<span class="small">번호 없음</span>'}</td><td>${relMy(m).length}</td></tr>`).join('')}</tbody></table></div>`;
    const m = MY[MYSEL], rs = relMy(m);
    $('#myrel').innerHTML = rs.length ? `<div class="rwrap"><table class="rt"><thead><tr>${TH('ID')}${TH('데이터')}${TH('연관성')}${TH('추천 이유')}${AX.map(a => TH(DB.axes[a])).join('')}</tr></thead><tbody>` + rs.map(r => `<tr data-go="${r.e.id}"><td class="mono">${r.e.id}</td><td>${esc(r.e.title)}</td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}</td>${AX.map(a => `<td data-v="${r.m[a]?1:0}">${r.m[a] ? '<span class="ok">✓</span> ' : '<span class="no">–</span> '}<span class="small">${names(r.e,a)}</span></td>`).join('')}</tr>`).join('') + '</tbody></table></div>' : '<div class="small">범주 번호를 붙이면 연관성 40점 이상인 K-BDS 데이터가 나옴.</div>';
    const tb = $('#myrel table'); if (tb) sortable(tb);
    $('#myform').innerHTML = ['1',...AX].map(a => `<label class="small" style="display:block;margin-top:4px">${a}. ${DB.axes[a]}<select class="myax" data-a="${a}"><option value="">선택 안 함</option>${Object.keys(DB.codes).filter(c => c.split('.')[0]===a).map(c => `<option value="${c}" ${m.codes.includes(c)?'selected':''}>${c} ${DB.codes[c]}</option>`).join('')}</select></label>`).join('');
  };
  $('#upf').onchange = e => { const f = e.target.files[0]; if (!f) return; MY.push({name:f.name, size:(f.size/1048576).toFixed(1)+' MB', codes:[]}); MYSEL = MY.length-1; drawList(); };
  $('#mysave').onclick = () => { MY[MYSEL].codes = $$('.myax').map(s => s.value).filter(Boolean); drawList(); };
  $('#mylist').onclick = e => { const tr = e.target.closest('tr[data-my]'); if (tr && !e.target.closest('.chip')) { MYSEL = +tr.dataset.my; drawList(); } };
  drawList();
}
function relMy(m) { const fake = {codes:m.codes}; return m.codes.length ? DB.data.map(e => rel(fake, e)).filter(r => r.score >= 40).sort((a,b) => b.score - a.score || byOrig(a.e, b.e)).slice(0, 40) : []; }
document.addEventListener('click', e => { if (e.target.id === 'mrun') metaRun(); if (e.target.id === 'drun') deconRun(); });

