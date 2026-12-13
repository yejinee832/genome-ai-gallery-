// ================= 실제 K-BDS 데이터 결과: 단일세포 =================
const SR = G.screal;
let SRC = 'ct';
const SRCOL = ['#7c3aed','#0891b2','#d97706','#2563eb','#db2777','#16a34a','#dc2626'];
const SRSCOL = ['#64748b','#f59e0b','#b45309','#0ea5e9','#1d4ed8'];
const SRKO = {'B':'B 세포','Endothelial':'내피세포','Fibroblast':'섬유모세포','Mo-Mac/DC':'단핵구, 대식세포, 수지상세포','Myocyte':'Myocyte (연구진 표기)','NK/T':'NK, T 세포','Neutrophil':'호중구'};
const srClCol = c => `hsl(${(c * 137.5) % 360} 65% 48%)`;
function srScatter() {
  const W = 520, H = 440, pad = 14, sx = v => pad + v / 999 * (W - 2 * pad), sy = v => pad + v / 999 * (H - 2 * pad);
  const col = p => SRC === 'ct' ? SRCOL[p[3]] : SRC === 'cl' ? srClCol(p[2]) : SRSCOL[p[4]];
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="실제 데이터 t-SNE">`;
  SR.pts.forEach(p => s += `<circle cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="2" fill="${col(p)}" opacity=".8"/>`);
  if (SRC === 'cl') { const c = {}; SR.pts.forEach(p => { (c[p[2]] = c[p[2]] || [0,0,0]); c[p[2]][0] += p[0]; c[p[2]][1] += p[1]; c[p[2]][2]++; });
    Object.entries(c).forEach(([k,v]) => s += `<text x="${sx(v[0]/v[2])}" y="${sy(v[1]/v[2]) + 4}" font-size="11" font-weight="800" text-anchor="middle" fill="#0f172a" stroke="#fff" stroke-width="3" paint-order="stroke">${k}</text>`); }
  s += '</svg>';
  const leg = SRC === 'ct' ? SR.CT.map((t,i) => `<span><i style="background:${SRCOL[i]}"></i>${SRKO[t]}</span>`).join('') : SRC === 's' ? SR.SM.map((t,i) => `<span><i style="background:${SRSCOL[i]}"></i>${t}</span>`).join('') : '<span>숫자는 이 계산에서 찾은 군집 번호 (크기 순)</span>';
  return `<div class="vizbox"><div class="pileh"><b>세포 지도 (t-SNE, 세포 3,000개)</b> <span class="dtag" style="background:#16a34a">실제 데이터</span></div>
    <div class="chips" style="margin:4px 0">${[['ct','연구진 세포 유형'],['cl','이 계산의 군집'],['s','시료']].map(([k,l]) => `<button class="qc srbtn${SRC === k ? ' on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>${s}
    <div class="srleg small">${leg}</div></div>`;
}
function srDot() {
  const genes = SR.CT.flatMap(t => SR.markers[t].slice(0, 2).map(m => m[0])).filter((g,i,a) => a.indexOf(g) === i);
  const val = (t, g) => { const m = SR.markers[t].find(x => x[0] === g); if (m) return [m[1], m[2]]; return null; };
  const cw = 34, rh = 30, L = 150, T = 70, W = L + genes.length * cw + 10, H = T + SR.CT.length * rh + 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="표지 유전자 점 그림" style="min-width:${Math.min(W, 560)}px;max-width:680px">`;
  genes.forEach((g,j) => s += `<text transform="translate(${L + j * cw + cw / 2},${T - 6}) rotate(-50)" font-size="10.5" fill="#334155" font-style="italic">${g}</text>`);
  SR.CT.forEach((t,i) => { s += `<text x="${L - 8}" y="${T + i * rh + rh / 2 + 4}" font-size="11" text-anchor="end" fill="#334155">${SRKO[t]}</text>`;
    genes.forEach((g,j) => { const v = val(t, g); const own = !!v;
      const mk = Object.values(SR.markers).flat().find(x => x[0] === g); const mv = v || (mk ? [mk[3], mk[4]] : [0, 0]);
      s += `<circle cx="${L + j * cw + cw / 2}" cy="${T + i * rh + rh / 2}" r="${(Math.sqrt(own ? mv[1] : 0.02) * 12).toFixed(1)}" fill="${own ? `rgba(220,38,38,${Math.min(1, mv[0] / 5.5).toFixed(2)})` : '#e2e8f0'}"><title>${g}, ${SRKO[t]}: 평균 ${mv[0]}, 발현 세포 비율 ${mv[1]}</title></circle>`; }); });
  s += '</svg>';
  return `<div class="vizbox" style="overflow-x:auto"><div class="pileh"><b>세포 유형별 표지 유전자</b> <span class="dtag" style="background:#16a34a">실제 데이터</span></div>${s}<div class="small">세포 41,191개 전체로 계산함. 각 유형에서 나머지 세포보다 가장 높게 나온 유전자 2개씩. 원 크기는 그 유전자가 검출된 세포 비율, 색 진하기는 평균 발현(log 정규화). 회색은 그 유형의 상위 표지가 아니라는 뜻.</div></div>`;
}
function srComp() {
  const W = 520, rh = 34, L = 104, H = SR.SM.length * rh + 20;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="시료별 세포 구성">`;
  SR.SM.forEach((sm,i) => { const c = SR.comp[sm], tot = Object.values(c).reduce((a,b) => a + b, 0); let x = L;
    s += `<text x="${L - 8}" y="${i * rh + 22}" font-size="11" text-anchor="end" fill="#334155">${sm}</text>`;
    SR.CT.forEach((t,k) => { const w = (c[t] || 0) / tot * (W - L - 10); if (w > 0) s += `<rect x="${x}" y="${i * rh + 8}" width="${w}" height="20" fill="${SRCOL[k]}"><title>${sm} ${SRKO[t]} ${c[t]}개 (${((c[t] || 0) / tot * 100).toFixed(1)}%)</title></rect>`; x += w; }); });
  s += '</svg>';
  return `<div class="vizbox"><div class="pileh"><b>시료별 세포 구성</b> <span class="dtag" style="background:#16a34a">실제 데이터</span></div>${s}<div class="small">연구진이 붙인 세포 유형으로 셈. 색은 왼쪽 세포 지도의 "연구진 세포 유형"과 같음. 막대에 마우스를 올리면 숫자가 나옴.</div></div>`;
}
function scReal() {
  const nCl = SR.ann.length;
  return `<div class="box" id="screal" style="border:2px solid #16a34a"><h3>실제 K-BDS 데이터 결과 <span class="dtag" style="background:#16a34a">실제 계산</span></h3>
    <p style="margin:0 0 8px">위 데모와 달리, K-BDS에 등록된 공개 과제의 실제 단일세포 셈 행렬을 받아 Scanpy와 같은 순서로 직접 계산한 결과임.</p>
    <div class="rwrap"><table class="rt"><tbody>
      <tr><th style="width:24%">K-BDS 과제</th><td><a class="tlink" href="https://kbds.re.kr/${SR.kbds}" target="_blank" rel="noopener">${SR.kbds} ↗</a> (NCBI BioProject를 K-BDS가 등록한 것) <a class="tlink small" href="#/data/${SR.kbds}">데이터 카드</a></td></tr>
      <tr><th>실험</th><td>생쥐 이물 육아종(foreign body granuloma). 대조군, 실크 이식 2주와 4주, 스펀지 이식 2주와 4주, 시료 5개의 단일세포 3′ RNA-seq</td></tr>
      <tr><th>입력 파일</th><td><a class="tlink" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${SR.gse}" target="_blank" rel="noopener">${SR.gse} ↗</a>의 ${SR.gse}_raw_counts.txt.gz (93 MB, 유전자 ${SR.nGenes.toLocaleString()}개 × 세포 ${SR.nCells.toLocaleString()}개)와 연구진의 세포 정보 파일 (2026-11-28 받음). K-BDS 파일 접근 API가 없어 같은 과제의 GEO 공개 파일을 씀</td></tr>
      <tr><th>계산 방법</th><td>세포마다 1만 리드 기준 정규화와 log 변환 → 세포 3,000개를 무작위로 골라 변동 큰 유전자 2,000개 선택 → 표준화 → 주성분 20개 → 이웃 15개 그래프 → Louvain 군집 → t-SNE 2차원 지도. 표지 유전자는 세포 4만여 개 전체로 계산함. Scanpy 프로그램 자체를 돌린 것이 아니라 같은 순서를 직접 구현했고, 지도는 UMAP 대신 t-SNE를 씀</td></tr>
    </tbody></table></div>
    <div class="dsum" style="margin-top:10px"><div class="stat"><b>${SR.nCells.toLocaleString()}</b><span>세포 (시료 5개)</span></div><div class="stat"><b>${nCl}</b><span>이 계산에서 찾은 군집</span></div><div class="stat"><b>${(SR.agree * 100).toFixed(1)}%</b><span>표지 유전자로 붙인 세포 유형이 연구진 표기와 같은 세포</span></div></div>
    <div class="vizgrid">${'<div id="srmap">' + srScatter() + '</div>'}${srComp()}</div>
    ${srDot()}
    <h4 class="gh4">군집별 세포 유형 판정</h4>
    <div class="rwrap"><table class="rt jt"><thead><tr>${TH('군집')}${TH('세포 수')}${TH('표지 유전자로 붙인 유형')}${TH('연구진 표기 (다수)')}${TH('일치')}</tr></thead><tbody>${SR.ann.map(a => `<tr><td><b>${a[0]}</b></td><td data-v="${a[1]}">${a[1]}</td><td>${SRKO[a[2]]}</td><td>${SRKO[a[4]]}</td><td data-v="${a[5] / a[1]}">${a[2] === a[4] ? `<span class="ok">✓</span> ${(a[5] / a[1] * 100).toFixed(0)}%` : `<span class="no">✗</span> ${(a[5] / a[1] * 100).toFixed(0)}%`}</td></tr>`).join('')}</tbody></table></div>
    <div class="small" style="margin-top:4px">세포 유형을 붙일 때 쓴 표지: B(Cd79a, Ms4a1, Cd19), NK와 T(Cd3e, Cd3g, Nkg7), 호중구(S100a8, S100a9, Retnlg), 대식세포 계열(Lyz2, C1qa, Adgre1), 섬유모세포(Dcn, Col1a1, Pdgfra), 내피세포(Pecam1, Cdh5, Kdr), 근육세포(Acta1, Ckm, Tnnt3).</div>
    <div class="box" style="background:#f0fdf4;margin-top:12px"><p style="margin:0"><b>결과 해석</b>: 연구진 표기를 보지 않고 나눈 ${nCl}개 군집에 표지 유전자로 유형을 붙였더니 세포 ${(SR.agree * 100).toFixed(1)}%가 연구진 표기와 같았음. 대조군은 대부분 대식세포 계열과 B 세포이고 섬유모세포, 내피세포, 호중구가 거의 없는데, 실크나 스펀지를 넣은 시료에는 호중구와 섬유모세포, 내피세포가 많이 늘어 이물 반응으로 조직이 새로 생긴 모습과 맞음.</p>
      <p style="margin:6px 0 0"><b>기록 확인이 필요한 점</b>: 연구진이 "Myocyte"라고 붙인 세포는 근육 표지(Acta1, Ckm)보다 Rgs5, Sparcl1 같은 혈관 주위세포 표지가 가장 높게 나옴. 군집 18도 내피세포와 섞여 있음. 혈관 주위세포나 평활근세포일 가능성이 있어, 메타데이터의 세포 유형 이름을 그대로 쓰기 전에 확인이 필요하다는 예시가 됨.</p></div>
    <div class="small" style="margin-top:6px">한계: 지도와 군집은 세포 3,000개 표본으로 만들었음. 배치 보정은 하지 않았음. 연구진의 세포 정보 파일에 있는 리드 수로 정규화함.</div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('.srbtn'); if (!b) return; SRC = b.dataset.k; $('#srmap').innerHTML = srScatter(); });

const REALMAP = {[G.dereal.kbds]: 'real-de', [G.screal.kbds]: 'real-sc'};
