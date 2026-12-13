// ================= DEEPVARIANT DEMO =================
const DV = G.dv;
let DVG = 'KRAS', DVSEL = 0;
const DV_STEPS = [
  {t:'유전자 주석과 알려진 변이 받기', d:'고른 유전자의 위치와 대장암 핫스팟 변이를 공개 주석(Ensembl GRCh38, dbSNP, COSMIC)에서 받음', call:'POST rest.ensembl.org/variant_recoder/human', need:'공개 API', st:'실제 값 사용'},
  {t:'시료와 파일 받기', d:'KAP241792 오가노이드의 WGS/WES 리드(FASTQ 또는 BAM)를 버전과 함께 받음', call:'GET /api/v1/projects/KAP241792/files?type=WGS (가상 주소)', need:'K-BDS 파일 접근 API', st:'K-BDS에 없음'},
  {t:'정렬', d:'BWA-MEM으로 GRCh38에 정렬하고 중복 리드를 표시함. 이미 정렬된 BAM이 있으면 건너뜀', call:'bwa mem GRCh38.fa R1.fq R2.fq | samtools sort → markdup', need:'계산 서버', st:'서버 필요'},
  {t:'DeepVariant 실행', d:'변이 후보 위치마다 리드 더미(pileup)를 그림으로 만들고, 신경망이 유전형을 판정함', call:'run_deepvariant --model_type=WES --ref=GRCh38.fa --reads=s1.bam --regions=genes.bed', need:'모델 실행 서버 (GPU)', st:'서버 필요'},
  {t:'비교와 기록', d:'알려진 핫스팟과 맞춰 보고, 쓴 데이터 번호와 모델 버전을 결과에 남김', call:'result: KAP241792, GRCh38, DeepVariant', need:'결과 저장소', st:'사이트에서 가능'}
];
const ucsc = (c, a, b) => `https://genome.ucsc.edu/cgi-bin/hgTracks?db=hg38&position=chr${c}:${a}-${b}`;
function dvHeader(g) {
  const v = DV[g], loc = `chr${v.chr}:${fmtN(v.start)}-${fmtN(v.end)}`, nm = v.vars.filter(x => x.cons === '미스센스').length;
  return `<div class="ghead"><div class="gh1"><h2>${g}</h2><span class="gbadge">protein coding</span><span class="gbadge o">대장암 관련 유전자</span></div>
    <div class="gdesc">${esc(v.desc)}</div>
    <dl class="gkv"><dt>Ensembl</dt><dd>${v.id} (정규 전사체 ${v.canon})</dd><dt>RefSeq</dt><dd>${v.nm}</dd><dt>위치</dt><dd>${loc} (${v.strand > 0 ? '+' : '−'} 가닥), GRCh38</dd><dt>생물종</dt><dd>Homo sapiens</dd></dl>
    <div class="glinks"><a href="https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=${v.id}" target="_blank" rel="noopener">Ensembl ↗</a><a href="https://www.ncbi.nlm.nih.gov/gene/?term=${g}%5Bsym%5D+AND+human%5Borgn%5D" target="_blank" rel="noopener">NCBI Gene ↗</a><a href="https://www.genecards.org/cgi-bin/carddisp.pl?gene=${g}" target="_blank" rel="noopener">GeneCards ↗</a><a href="https://cancer.sanger.ac.uk/cosmic/gene/analysis?ln=${g}" target="_blank" rel="noopener">COSMIC ↗</a><a href="${ucsc(v.chr, v.start, v.end)}" target="_blank" rel="noopener">UCSC 브라우저 ↗</a></div>
    <div class="gstats"><div><b>${v.vars.length}</b><span>확인할 핫스팟 변이</span></div><div><b>${nm}</b><span>미스센스</span></div><div><b>${v.vars.length - nm}</b><span>정지 코돈</span></div><div><b>chr${v.chr}</b><span>염색체 (${v.strand > 0 ? '+' : '−'} 가닥)</span></div></div></div>
    <p class="gbg"><b>배경</b>: ${esc(v.bg)}</p>`;
}
function ctxHL(s) { return `<span class="in">${s.slice(0,15)}</span><u>${s[15]}</u><span class="in">${s.slice(16)}</span>`; }
function dvTable(g, withCall) {
  const v = DV[g];
  return `<div class="rwrap"><table class="rt jt dvt"><thead><tr>${TH('#')}${TH('단백질 변화')}${TH('위치 (GRCh38)')}${TH('참조>변이')}${withCall ? '' : `<th>cDNA (${v.nm})</th>`}${TH('종류')}${TH('dbSNP')}${withCall ? '' : TH('COSMIC') + '<th>주변 서열 (+ 가닥, ±15 nt)</th>'}${withCall ? TH('깊이') + TH('변이 리드') + TH('VAF') + TH('유전형') + TH('GQ') + TH('판정') : ''}</tr></thead><tbody>` +
    v.vars.map((x,i) => `<tr class="dvr${i === DVSEL ? ' sel' : ''}" data-i="${i}"><td data-v="${i+1}">${i+1}</td><td><b>${g} ${x.ps}</b><br><span class="small">${x.p}</span></td>
      <td class="mono"><a href="${ucsc(v.chr, x.pos - 15, x.pos + 15)}" target="_blank" rel="noopener">chr${v.chr}:${fmtN(x.pos)}</a></td><td class="mono"><b>${x.ref}&gt;${x.alt}</b></td>${withCall ? '' : `<td class="mono">${x.c}</td>`}
      <td>${x.cons === '정지 코돈' ? '<span class="tag P" style="margin:0">정지 코돈</span>' : '<span class="small">미스센스</span>'}</td>
      <td class="mono"><a href="https://www.ncbi.nlm.nih.gov/snp/${x.rs}" target="_blank" rel="noopener">${x.rs}</a></td>${withCall ? '' : `<td class="mono small"><a href="https://cancer.sanger.ac.uk/cosmic/search?q=${x.cosv}" target="_blank" rel="noopener">${x.cosv}</a></td>
      <td class="seq">${ctxHL(x.ctx)}</td>`}
      ${withCall ? `<td data-v="${x.dp}">${x.dp}</td><td data-v="${x.ad}">${x.ad}</td><td data-v="${x.vaf}">${x.vaf.toFixed(2)}</td><td class="mono"><b>${x.gt}</b></td><td data-v="${x.gq}">${x.gq}</td><td>${x.f === 'PASS' ? '<span class="dvpass">변이 있음</span>' : '<span class="small">변이 없음</span>'}</td>` : ''}</tr>`).join('') + '</tbody></table></div>';
}
const DCOL = {'GTPase':'#60a5fa','키나아제':'#a78bfa','RBD':'#34d399','C1':'#fbbf24','C2':'#f472b6','ABD':'#2dd4bf','헬리컬':'#fb923c','DNA 결합':'#60a5fa','TAD':'#a3e635','사량체화':'#c084fc','이량체화':'#2dd4bf','Arm':'#93c5fd','15aa':'#fcd34d','20aa':'#f9a8d4','SAMP':'#86efac','염기성':'#c4b5fd','EB1 결합':'#5eead4'};
const aaPos = ps => +ps.match(/\d+/)[0];
function lollipop(g, run) {
  const v = DV[g], W = 860, x0 = 30, x1 = W - 20, sx = a => x0 + (a - 1) / (v.plen - 1) * (x1 - x0), base = 150, top = 30;
  let s = `<svg viewBox="0 0 ${W} 200" class="lolsvg" role="img" aria-label="${g} 단백질 위 변이 위치">`;
  if (run) [0, .25, .5, .75, 1].forEach(t => { const y = base - 14 - t * (base - 14 - top); s += `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="#eef2f7"/><text x="${x0 - 4}" y="${y + 3}" font-size="9.5" text-anchor="end" fill="#94a3b8">${t}</text>`; });
  if (run) s += `<text x="4" y="${top - 12}" font-size="10" fill="#767676">VAF (예시)</text>`;
  s += `<rect x="${x0}" y="${base - 4}" width="${x1 - x0}" height="8" rx="4" fill="#e2e8f0"/>`;
  v.dom.forEach(([a,b,l,d]) => { const w = sx(b) - sx(a); s += `<rect x="${sx(a)}" y="${base - 11}" width="${Math.max(w,2)}" height="22" rx="4" fill="${DCOL[l] || '#cbd5e1'}"><title>${esc(d)} (${a}-${b})</title></rect>` + (w > 34 ? `<text x="${sx(a) + w/2}" y="${base + 4}" font-size="10.5" text-anchor="middle" fill="#1e293b" font-weight="600">${l}</text>` : ''); });
  if (g === 'APC') s += `<rect x="${sx(1286)}" y="${base + 15}" width="${sx(1513) - sx(1286)}" height="5" fill="#b91c1c" opacity=".7"/><text x="${sx(1400)}" y="${base + 31}" font-size="10" text-anchor="middle" fill="#b91c1c">돌연변이 집중 영역</text>`;
  const pts = v.vars.map((x,i) => ({x, i, a: aaPos(x.ps)})), seen = {};
  pts.forEach(p => { const k = Math.round(sx(p.a) / 40); p.dx = (seen[k] = (seen[k] || 0) + 1) - 1; });
  pts.forEach(({x,i,a,dx}) => { const cx = sx(a) + dx * 38, h = run ? x.vaf : .55 + (i % 3) * .12, y = base - 14 - Math.max(h, .02) * (base - 14 - top), hit = run && x.f === 'PASS';
    s += `<g class="lolp" data-i="${i}" style="cursor:pointer"><line x1="${sx(a)}" y1="${base - 11}" x2="${cx}" y2="${y}" stroke="#94a3b8"/><circle cx="${cx}" cy="${y}" r="${i === DVSEL ? 7 : 5.5}" fill="${run ? (hit ? '#ea7a1a' : '#cbd5e1') : '#0e66fc'}" stroke="${i === DVSEL ? '#111' : '#fff'}" stroke-width="1.5"><title>${g} ${x.ps}${run ? `, VAF ${x.vaf.toFixed(2)}, ${x.gt}` : ''}</title></circle>
      <text x="${cx}" y="${y - 10}" font-size="10.5" text-anchor="middle" font-weight="700" fill="${hit ? '#c2410c' : '#334155'}">${x.ps}</text></g>`; });
  s += `<text x="${x0}" y="${base + 28}" font-size="10" fill="#767676">1</text><text x="${x1}" y="${base + 28}" font-size="10" text-anchor="end" fill="#767676">${v.plen} aa</text></svg>`;
  const legend = run ? '<span style="color:#ea7a1a">●</span> 변이 있음으로 판정 <span style="color:#cbd5e1">●</span> 변이 없음, 막대 높이는 VAF (예시 값)' : '<span style="color:#0e66fc">●</span> 확인할 핫스팟 위치 (높이는 의미 없음)';
  return `<div class="vizbox"><div class="pileh"><b>${g} 단백질 위 변이 위치</b> <span class="small">${v.ensp}, ${v.plen} aa, 도메인은 Pfam (Ensembl)</span></div>${s}<div class="small">도메인: ${[...new Set(v.dom.map(d => d[2]))].map(l => `<span style="color:${DCOL[l]}">■</span> ${l}`).join(' &nbsp;')}${g === 'APC' ? ' (Arm은 Armadillo 반복, 15aa와 20aa는 β-catenin 결합 반복)' : ''}</div><div class="small">${legend}. 원을 누르면 그 변이의 리드 그림으로 바뀜.</div></div>`;
}
function vafChart(g) {
  const v = DV[g], W = 420, rh = 26, H = v.vars.length * rh + 36, x0 = 90, x1 = W - 60, sx = t => x0 + t * (x1 - x0);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="vafsvg" role="img" aria-label="변이별 VAF">`;
  [0, .25, .5, .75, 1].forEach(t => s += `<line x1="${sx(t)}" x2="${sx(t)}" y1="8" y2="${H - 22}" stroke="#eef2f7"/><text x="${sx(t)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="#94a3b8">${t}</text>`);
  s += `<line x1="${sx(.1)}" x2="${sx(.1)}" y1="8" y2="${H - 22}" stroke="#b91c1c" stroke-dasharray="3 3"/>`;
  v.vars.forEach((x,i) => { const y = 12 + i * rh, hit = x.f === 'PASS';
    s += `<g class="lolp" data-i="${i}" style="cursor:pointer"><text x="${x0 - 6}" y="${y + 12}" font-size="11.5" text-anchor="end" font-weight="${i === DVSEL ? 800 : 600}" fill="#1e293b">${x.ps}</text>
      <rect x="${x0}" y="${y}" width="${Math.max(sx(x.vaf) - x0, 2)}" height="16" rx="3" fill="${hit ? '#ea7a1a' : '#cbd5e1'}"/>
      <text x="${Math.max(sx(x.vaf), x0 + 2) + 4}" y="${y + 12}" font-size="10.5" fill="#334155">${x.vaf.toFixed(2)} (${x.ad}/${x.dp})</text></g>`; });
  s += '</svg>';
  return `<div class="vizbox"><div class="pileh"><b>변이 리드 비율 (VAF)</b> <span class="dtag">예시 값</span></div>${s}<div class="small">괄호는 변이 리드 수/전체 깊이. 빨간 점선(0.1)보다 낮으면 오류와 구분하기 어려움.</div></div>`;
}
function dvTrack(g, i) {
  const v = DV[g], x = v.vars[i], N = 16, L = 31, cw = 22, rh = 11, W = L * cw + 10;
  const rnd = k => { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };
  const nAlt = Math.round(N * x.vaf), reads = [];
  for (let r = 0; r < N; r++) reads.push({a: Math.floor(rnd(g + i + 'a' + r) * 12), b: L - Math.floor(rnd(g + i + 'b' + r) * 12), alt: r < nAlt, fw: rnd(g + i + 's' + r) > .5, e: Math.floor(rnd(g + i + 'e' + r) * L), ee: rnd(g + i + 'x' + r) > .8});
  reads.sort((p,q) => p.a - q.a);
  const cov = [...Array(L)].map((_,j) => reads.filter(r => j >= r.a && j < r.b).length), cmax = Math.max(...cov);
  const yR = 16, yC = 30, cH = 34, yS = yC + cH + 16, yP = yS + 8, H = yP + N * (rh + 3) + 8;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pilesvg" role="img" aria-label="${g} ${x.ps} 주변 리드"><rect x="${5 + 15*cw - 1}" y="${yR + 4}" width="${cw + 2}" height="${H - yR}" fill="#fde68a" opacity=".45"/>`;
  for (let j = 0; j < L; j += 5) s += `<line x1="${5 + j*cw + cw/2}" x2="${5 + j*cw + cw/2}" y1="${yR + 2}" y2="${yR + 7}" stroke="#94a3b8"/><text x="${5 + j*cw + cw/2}" y="${yR - 2}" font-size="9.5" text-anchor="${j === 0 ? 'start' : j === 30 ? 'end' : 'middle'}" fill="#767676">${fmtN(x.pos - 15 + j)}</text>`;
  s += `<line x1="5" x2="${W - 5}" y1="${yR + 4}" y2="${yR + 4}" stroke="#cbd5e1"/>`;
  cov.forEach((c,j) => { const h = c / cmax * cH, altN = j === 15 ? reads.filter(r => r.alt).length : 0, ah = altN / cmax * cH;
    s += `<rect x="${5 + j*cw + 1}" y="${yC + cH - h}" width="${cw - 2}" height="${h}" fill="#94a3b8"/>` + (ah ? `<rect x="${5 + j*cw + 1}" y="${yC + cH - h}" width="${cw - 2}" height="${ah}" fill="#ea7a1a"/>` : ''); });
  s += `<text x="${W - 6}" y="${yC + 8}" font-size="9.5" text-anchor="end" fill="#767676">커버리지</text>`;
  [...x.ctx].forEach((b,j) => s += `<text x="${5 + j*cw + cw/2}" y="${yS}" text-anchor="middle" font-size="12.5" font-family="monospace" font-weight="${j === 15 ? 800 : 500}" fill="${j === 15 ? '#b91c1c' : '#334155'}">${b}</text>`);
  reads.forEach((r,k) => { const y = yP + k * (rh + 3);
    s += `<rect x="${5 + r.a*cw}" y="${y}" width="${(r.b - r.a)*cw}" height="${rh}" rx="2" fill="${r.fw ? '#dbeafe' : '#fce7f3'}"/>`;
    if (r.alt) s += `<rect x="${5 + 15*cw}" y="${y}" width="${cw}" height="${rh}" fill="#ea7a1a"/><text x="${5 + 15*cw + cw/2}" y="${y + 9.5}" text-anchor="middle" font-size="10" font-family="monospace" font-weight="700" fill="#fff">${x.alt}</text>`;
    if (r.ee && r.e !== 15 && r.e >= r.a && r.e < r.b) s += `<rect x="${5 + r.e*cw + 6}" y="${y + 2}" width="${cw - 12}" height="${rh - 4}" fill="#64748b" opacity=".55"/>`; });
  s += '</svg>';
  return `<div class="vizbox"><div class="pileh"><b>${g} ${x.ps}</b> 주변 리드 (chr${v.chr}:${fmtN(x.pos - 15)}-${fmtN(x.pos + 15)}) <span class="dtag">예시 그림</span> <a class="tlink small" href="${ucsc(v.chr, x.pos - 15, x.pos + 15)}" target="_blank" rel="noopener">UCSC에서 보기 ↗</a></div>${s}
    <div class="small">위에서부터 좌표, 커버리지, 참조 서열, 리드임. DeepVariant는 이런 리드 더미(염기, 염기 품질, 매핑 품질, 가닥)를 여러 겹의 그림으로 만들어 신경망에 넣고 0/0, 0/1, 1/1 중 하나로 판정함. 좌표와 참조 서열은 실제 값이고, 리드는 VAF ${x.vaf.toFixed(2)}에 맞춰 그린 예시임. <span style="color:#93c5fd">■</span> 정방향 리드 <span style="color:#f9a8d4">■</span> 역방향 리드 <span style="color:#ea7a1a">■</span> 변이 염기 <span style="color:#64748b">■</span> 시퀀싱 오류로 보이는 염기</div></div>`;
}
function dvSelect(i) {
  DVSEL = i; $$('tr.dvr').forEach(t => t.classList.toggle('sel', +t.dataset.i === i));
  if ($('#dvpile')) $('#dvpile').innerHTML = dvTrack(DVG, i);
  if ($('#dvlol')) $('#dvlol').innerHTML = lollipop(DVG, false);
  if ($('#dvviz')) { $('#dvviz').innerHTML = dvVizRes(); }
}
function dvVizRes() { return `<div class="vizgrid">${lollipop(DVG, true)}${vafChart(DVG)}</div><div id="dvpile2">${dvTrack(DVG, DVSEL)}</div>`; }

function dvView(g) {
  return dvHeader(g) + `<h4 class="gh4">확인할 변이 ${DV[g].vars.length}개 <span class="small">(행을 누르면 아래 리드 더미가 바뀜, 위치를 누르면 UCSC에서 열림)</span></h4>` + `<div id="dvlol">${lollipop(g, false)}</div>` + dvTable(g, false) + `<div id="dvpile">${dvTrack(g, DVSEL)}</div>`;
}
function dvBox() {
  const d = DS('KAP241792');
  return `<div class="box demo" id="demo"><h3>▶ 이 과제 실행해 보기 <span class="dtag">데모</span></h3>
    <div class="dwarn"><b>데모 안내</b>: 유전자 위치, 변이 좌표, 참조와 변이 염기, cDNA와 단백질 표기, dbSNP와 COSMIC 번호, 주변 서열은 Ensembl(GRCh38) 공개 주석에서 받은 <b>실제 값</b>임 (2026-11-28 조회, 참조 염기 일치 확인). 리드 깊이, VAF, 유전형, GQ, 리드 그림은 계산하지 않은 <b>보기용 예시 값</b>임. 실제로 돌리려면 K-BDS 파일 접근 API와 모델 실행 서버가 필요함.</div>
    <div class="gsearch"><span class="small" style="font-weight:700">유전자 검색</span><input id="dvq" value="${DVG}" placeholder="유전자 기호 (예: KRAS)"><button class="runb sm" id="dvqb" style="margin:0">찾기</button>
      <span class="small">데모에 들어 있는 유전자:</span>${Object.keys(DV).map(g => `<button class="qc dvchip" data-g="${g}">${g}</button>`).join('')}<span id="dvmsg" class="small" style="color:#b91c1c"></span></div>
    <div id="dvview">${dvView(DVG)}</div>
    <div class="dset" style="margin-top:14px"><label>입력 데이터<select><option>KAP241792, 환자 유래 대장암 오가노이드 WGS/WES</option><option disabled>내 파일 올리기 (내 데이터 공간)</option></select></label>
      <label>모델<select><option>DeepVariant (WES 모델)</option><option disabled>DeepSomatic (종양과 정상 짝 비교, 준비 중)</option></select></label>
      <button class="runb" id="dvrun">▶ ${DVG} 변이 호출 실행</button></div>
    <div class="small">입력 데이터의 기록 문제: ${d.issues.map(esc).join(' / ')}. 결과를 볼 때 이 점을 함께 고려해야 함.</div>
    <ol class="dsteps" id="dvsteps">${DV_STEPS.map((x,i) => `<li data-i="${i}"><span class="dst">○</span><div><b>${x.t}</b> <span class="small">${x.d}</span><div class="dcall"><code>${esc(x.call)}</code><span class="need">${x.need}</span><span class="now ${x.st==='사이트에서 가능'||x.st==='실제 값 사용'?'ok':''}">${x.st}</span></div></div></li>`).join('')}</ol>
    <div id="dvres"></div></div>`;
}
function dvSet(g) {
  g = (g || '').trim().toUpperCase();
  if (!DV[g]) { $('#dvmsg').textContent = ` "${g}"는 이 데모에 없음. 실제 서비스에서는 모든 유전자를 Ensembl 주석으로 찾게 됨.`; return; }
  DVG = g; DVSEL = 0; $('#dvmsg').textContent = ''; $('#dvq').value = g; $('#dvview').innerHTML = dvView(g); $('#dvres').innerHTML = '';
  $('#dvrun').textContent = `▶ ${g} 변이 호출 실행`; $$('#dvsteps li').forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
  $$('#dvview table.rt').forEach(sortable);
}
function dvRun() {
  const b = $('#dvrun'); b.disabled = true; b.textContent = '실행 중…'; $('#dvres').innerHTML = '';
  const lis = $$('#dvsteps li'); lis.forEach(l => { l.className = ''; l.querySelector('.dst').textContent = '○'; });
  let i = 0;
  const tick = () => {
    if (i > 0) { lis[i-1].className = 'done'; lis[i-1].querySelector('.dst').textContent = '✓'; }
    if (i < lis.length) { lis[i].className = 'on'; lis[i].querySelector('.dst').textContent = '✱'; i++; setTimeout(tick, 600); return; }
    const v = DV[DVG], hit = v.vars.filter(x => x.f === 'PASS'), md = Math.round(v.vars.reduce((s,x) => s + x.dp, 0) / v.vars.length);
    $('#dvres').innerHTML = `<div class="dsum"><div class="stat"><b>${v.vars.length}</b><span>확인한 ${DVG} 핫스팟 (실제 좌표)</span></div><div class="stat"><b>${hit.length ? hit.map(x => x.ps).join(', ') : '없음'}</b><span>변이 있음으로 판정 (예시 값)</span></div><div class="stat"><b>${md}x</b><span>평균 리드 깊이 (예시 값)</span></div></div>
      <div id="dvviz">${dvVizRes()}</div>
      ${dvTable(DVG, true)}
      <div class="small" style="margin-top:6px">위치, 염기, 표기, 번호는 실제 값이고, 깊이, 변이 리드, VAF, 유전형, GQ, 판정은 보기용 예시 값임. DeepVariant는 생식세포 변이를 부르도록 학습된 모델이라, 종양 오가노이드의 체세포 변이는 VAF가 낮으면 놓칠 수 있음. 실제 분석에서는 정상 조직과 짝을 지어 DeepSomatic을 쓰는 편이 맞음. 결과 기록: 입력 KAP241792 (버전은 파일 접근 API가 생기면 채움), 참조 GRCh38, 모델 DeepVariant.</div>`;
    $$('#dvres table.rt').forEach(sortable);
    b.disabled = false; b.textContent = `▶ ${DVG} 다시 실행`;
  };
  tick();
}
document.addEventListener('click', e => {
  if (e.target.id === 'dvrun') dvRun();
  if (e.target.id === 'dvqb') dvSet($('#dvq').value);
  const c = e.target.closest('.dvchip'); if (c) dvSet(c.dataset.g);
  const r = e.target.closest('tr.dvr'); if (r && !e.target.closest('a')) dvSelect(+r.dataset.i);
  const lp = e.target.closest('.lolp'); if (lp) dvSelect(+lp.dataset.i);
});
document.addEventListener('keydown', e => { if (e.target.id === 'dvq' && e.key === 'Enter') dvSet(e.target.value); });

