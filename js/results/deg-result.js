// ================= 실제 K-BDS 데이터 결과: 차등 발현 =================
const DR = G.dereal;
let DRG = 'Serpina3n';
const drAll = () => DR.top.concat(DR.marks);
const drFmtP = p => p < 1e-3 ? p.toExponential(1) : p.toFixed(3);
function drVolcano() {
  const W = 560, H = 360, x0 = 46, x1 = W - 14, y0 = H - 36, y1 = 14, LX = [-6, 9], LY = 100;
  const sx = v => x0 + (Math.max(LX[0], Math.min(LX[1], v)) - LX[0]) / (LX[1] - LX[0]) * (x1 - x0), sy = v => y0 - Math.min(v, LY) / LY * (y0 - y1);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lolsvg" role="img" aria-label="실제 데이터 화산 그림">`;
  [-6,-3,0,3,6,9].forEach(t => s += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${y1}" y2="${y0}" stroke="#eef2f7"/><text x="${sx(t)}" y="${y0 + 14}" font-size="10" text-anchor="middle" fill="#94a3b8">${t}</text>`);
  [0,25,50,75,100].forEach(t => s += `<line x1="${x0}" x2="${x1}" y1="${sy(t)}" y2="${sy(t)}" stroke="#eef2f7"/><text x="${x0 - 5}" y="${sy(t) + 3}" font-size="10" text-anchor="end" fill="#94a3b8">${t}</text>`);
  s += `<line x1="${sx(-1)}" x2="${sx(-1)}" y1="${y1}" y2="${y0}" stroke="#b91c1c" stroke-dasharray="3 3"/><line x1="${sx(1)}" x2="${sx(1)}" y1="${y1}" y2="${y0}" stroke="#b91c1c" stroke-dasharray="3 3"/><line x1="${x0}" x2="${x1}" y1="${sy(1.3)}" y2="${sy(1.3)}" stroke="#b91c1c" stroke-dasharray="3 3"/>`;
  DR.pts.forEach(([l, p]) => { const sig = p > 1.3 && Math.abs(l) > 1; s += `<circle cx="${sx(l).toFixed(1)}" cy="${sy(p).toFixed(1)}" r="1.7" fill="${sig ? (l > 0 ? '#fca5a5' : '#93c5fd') : '#d7dde6'}"/>`; });
  const lab = DR.top.slice(0, 9).concat(DR.marks.filter(g => ['Scgb1a1','Cyp2f2'].includes(g.sym)));
  drAll().forEach(g => { const lp = -Math.log10(Math.max(g.padj, 1e-300)), up = g.lfc > 1 && lp > 1.3, dn = g.lfc < -1 && lp > 1.3, c = up ? '#dc2626' : dn ? '#2563eb' : '#64748b', sel = g.sym === DRG, show = sel || lab.includes(g);
    s += `<g class="drpt" data-g="${g.sym}" style="cursor:pointer"><circle cx="${sx(g.lfc)}" cy="${sy(lp)}" r="${sel ? 6 : show ? 4 : 3}" fill="${c}" stroke="${sel ? '#111' : '#fff'}" stroke-width="1.2"/>${show ? `<text x="${sx(g.lfc) + (g.lfc > 0 ? 7 : -7)}" y="${sy(lp) + 3.5}" font-size="10" font-weight="700" text-anchor="${g.lfc > 0 ? 'start' : 'end'}" fill="${c}">${g.sym}</text>` : ''}</g>`; });
  s += `<text x="${(x0 + x1) / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="#475569">log2 배수 변화 (나프탈렌 / 대조군)</text><text x="12" y="${(y0 + y1) / 2}" font-size="11" text-anchor="middle" fill="#475569" transform="rotate(-90 12 ${(y0 + y1) / 2})">-log10 보정 p</text></svg>`;
  return `<div class="vizbox"><div class="pileh"><b>화산 그림</b> <span class="dtag" style="background:#16a34a">실제 데이터</span></div>${s}<div class="small"><span style="color:#dc2626">●</span> 나프탈렌에서 높음 <span style="color:#2563eb">●</span> 대조군에서 높음. 유의한 유전자 ${(DR.up + DR.dn).toLocaleString()}개는 모두 그리고, 나머지는 일부만 골라 그림. 점을 누르면 오른쪽 그림이 바뀜.</div></div>`;
}
function drBox() { const g = drAll().find(x => x.sym === DRG), mx = Math.max(...g.cA, ...g.cB) * 1.15, W = 300, H = 300, y0 = 250, y1 = 20, sy = v => y0 - v / mx * (y0 - y1);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="vafsvg" role="img" aria-label="${g.sym} 정규화 셈">`;
  [[g.cA,'대조군','#2563eb',90],[g.cB,'나프탈렌','#dc2626',210]].forEach(([v,n,c,x]) => { const m = v.reduce((a,b)=>a+b,0)/v.length;
    s += `<rect x="${x - 40}" y="${sy(m)}" width="80" height="${y0 - sy(m)}" fill="${c}" opacity=".18"/><line x1="${x - 40}" x2="${x + 40}" y1="${sy(m)}" y2="${sy(m)}" stroke="${c}" stroke-width="2"/>`;
    v.forEach((q,i) => s += `<circle cx="${x - 27 + i * 18}" cy="${sy(q)}" r="5.5" fill="${c}"><title>${fmtN(q)}</title></circle>`);
    s += `<text x="${x}" y="${y0 + 18}" font-size="12" text-anchor="middle" font-weight="700" fill="#334155">${n}</text>`; });
  s += `<line x1="30" x2="${W - 10}" y1="${y0}" y2="${y0}" stroke="#cbd5e1"/><text x="30" y="${y1 - 6}" font-size="10" fill="#767676">정규화 셈 (최대 ${fmtN(Math.round(mx))})</text></svg>`;
  return `<div class="vizbox"><div class="pileh"><b>${g.sym}</b> 시료별 정규화 셈 <span class="dtag" style="background:#16a34a">실제 데이터</span></div>${s}<div class="small">log2 배수 변화 ${g.lfc > 0 ? '+' : ''}${g.lfc.toFixed(2)}, 보정 p ${drFmtP(g.padj)}. 점 하나가 생쥐 폐 시료 하나임 (각 4개). <a class="tlink" href="https://www.ncbi.nlm.nih.gov/gene/?term=${g.sym}%5Bsym%5D+AND+mouse%5Borgn%5D" target="_blank" rel="noopener">NCBI Gene ↗</a></div></div>`; }
function drTable(rows) {
  return `<div class="rwrap"><table class="rt jt"><thead><tr>${TH('유전자')}${TH('평균 셈')}${TH('log2 배수')}${TH('보정 p')}${TH('판정')}</tr></thead><tbody>${rows.map(g => { const sig = g.padj < 0.05 && Math.abs(g.lfc) > 1;
    return `<tr class="drr" data-g="${g.sym}" style="cursor:pointer"><td><b>${g.sym}</b></td><td data-v="${g.bm}">${fmtN(g.bm)}</td><td data-v="${g.lfc}">${g.lfc > 0 ? '+' : ''}${g.lfc.toFixed(2)}</td><td data-v="${-Math.log10(g.padj)}">${drFmtP(g.padj)}</td><td>${sig ? `<span class="dvpass" style="background:${g.lfc > 0 ? '#dc2626' : '#2563eb'}">${g.lfc > 0 ? '나프탈렌 ↑' : '대조군 ↑'}</span>` : '<span class="small">기준 미달</span>'}</td></tr>`; }).join('')}</tbody></table></div>`; }
function deReal() {
  return `<div class="box" id="real" style="border:2px solid #16a34a"><h3>실제 K-BDS 데이터 결과 <span class="dtag" style="background:#16a34a">실제 계산</span></h3>
    <p style="margin:0 0 8px">위 데모와 달리, K-BDS에 등록된 공개 과제의 실제 셈 파일을 받아 차등 발현을 계산한 결과임. 화면의 숫자는 모두 이 계산에서 나옴.</p>
    <div class="rwrap"><table class="rt"><tbody>
      <tr><th style="width:24%">K-BDS 과제</th><td><a class="tlink" href="https://kbds.re.kr/${DR.kbds}" target="_blank" rel="noopener">${DR.kbds} ↗</a> (NCBI BioProject를 K-BDS가 등록한 것) <a class="tlink small" href="#/kbds">K-BDS에서 찾기</a></td></tr>
      <tr><th>실험</th><td>C57BL/6J 생쥐 폐 세포, 대조군 4개 대 나프탈렌 처리 4개, bulk RNA-seq</td></tr>
      <tr><th>입력 파일</th><td><a class="tlink" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${DR.gse}" target="_blank" rel="noopener">${DR.gse} ↗</a>의 처리 파일 ${DR.gse}_raw_counts.txt.gz (유전자 22,244개 × 시료 8개 셈 행렬, 2026-11-28 받음). K-BDS 파일 접근 API가 없어 같은 과제의 NCBI GEO 공개 파일을 씀</td></tr>
      <tr><th>계산 방법</th><td>DESeq2와 같은 순서로 직접 계산함: 크기 인자(median of ratios) 정규화, 평균 정규화 셈 10 미만 제외, 유전자별 분산을 평균-분산 추세 쪽으로 당겨 추정, 음이항 Wald 검정, Benjamini-Hochberg 보정. R의 DESeq2 프로그램을 돌린 것이 아니라서 숫자가 조금 다를 수 있음. 판정 기준: 보정 p &lt; 0.05이고 |log2 배수| &gt; 1</td></tr>
    </tbody></table></div>
    <div class="dsum" style="margin-top:10px"><div class="stat"><b>${DR.up}</b><span>나프탈렌에서 높은 유전자</span></div><div class="stat"><b>${DR.dn}</b><span>대조군에서 높은 유전자</span></div><div class="stat"><b>${DR.n.toLocaleString()}</b><span>검정한 유전자</span></div></div>
    <div class="vizgrid" id="drvz">${drVolcano()}${drBox()}</div>
    <h4 class="gh4">보정 p가 가장 작은 유전자 ${DR.top.length}개 <span class="small">(행을 누르면 오른쪽 그림이 바뀜)</span></h4>${drTable(DR.top)}
    <h4 class="gh4">세포 표지와 기준 유전자</h4>${drTable(DR.marks)}
    <div class="box" style="background:#f0fdf4;margin-top:12px"><p style="margin:0"><b>결과 해석</b>: 나프탈렌은 기도의 클럽세포를 손상시키는 물질로 알려져 있음. 실제로 클럽세포 표지 Scgb1a1, Cyp2f2, Scgb3a2가 줄었고, 섬모 관련 유전자(Dnah10, Dnah6, Ccdc153, Cfap57, Hydin)도 크게 줄었음. 반대로 손상과 염증 반응 유전자(Serpina3n, Timp1, Saa3, Areg, Ereg)는 늘었음. 폐포 세포 표지 Sftpc는 변화가 없었음. GEO에 올린 연구진도 줄어든 유전자에서 섬모와 다이닌 관련 항목을, 늘어난 유전자에서 스트레스 반응 항목을 보고해 방향이 같음. 연구진이 밝힌 차등 발현 유전자는 293개로 여기(${DR.up + DR.dn}개)보다 적은데, 판정 기준이 공개되지 않아 직접 비교는 어려움.</p></div>
    <div class="small" style="margin-top:6px">한계: 처리 시간과 용량 같은 실험 조건은 GEO 설명에 없어 반영하지 못함. Gapdh, Actb도 조금 늘어 기준 유전자로 쓰기엔 주의가 필요함.</div></div>`;
}
document.addEventListener('click', e => { const r = e.target.closest('.drpt, tr.drr'); if (!r || e.target.closest('a')) return; DRG = r.dataset.g; $('#drvz').innerHTML = drVolcano() + drBox(); });

