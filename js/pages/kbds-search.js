// ================= K-BDS 찾기 =================
const KB = G.kbds;
const KTYPE = {S:'시퀀싱 원시 데이터', A:'어레이 기반 기능 유전체', F:'시퀀싱 기반 기능 유전체'};
let KUP = [];   // rows the user loaded from a file
const KDEMO = [
  [/single[- ]?cell|scRNA|snRNA|single[- ]nucle|\bsc\b|단일세포|단일 세포/i, 'run-sc', '세포 유형 분류 (Scanpy)'],
  [/ATAC/i, 'run-pk', '열린 크로마틴 피크 (MACS)'],
  [/ChIP|CUT&RUN|histone|chromatin/i, 'run-ch', '크로마틴 상태 (ChromHMM)'],
  [/whole[- ]?genome seq|whole[- ]?exome|\bWGS\b|\bWES\b|exome|전장 ?유전체|엑솜/i, 'run-dv', '변이 호출 (DeepVariant)'],
  [/splic|isoform|long[- ]read/i, 'run', '스플라이싱 예측 (SpliceAI)'],
  [/RNA[- ]?seq|transcriptom|mRNA|QuantSeq|gene expression|전사체/i, 'run-de', '차등 발현 (DESeq2)'],
];
function kDemo1(t) { return KDEMO.filter(d => d[0].test(t) && !(d[1] === 'run-de' && /microarray|array/i.test(t))).map(d => d.slice(1)); }
// 제목(영문, 국문)으로 먼저 고르고, 제목에 단서가 없을 때만 과제 설명 앞부분을 봄
function kDemos(r) { const a = kDemo1((r.title || '') + ' ' + (r.tk || '')); return a.length || !r.d ? a.map(x => x.concat('t')) : kDemo1(r.d).map(x => x.concat('d')); }
function kTypes(s) { return String(s || '').split('|').filter(Boolean).map(x => { const i = x.lastIndexOf(':'); const k = i > 0 ? x.slice(0, i) : x, n = i > 0 ? x.slice(i + 1) : ''; return [KTYPE[k] || k, n]; }); }
// 행: [번호, 제목, 데이터 유형, 등록월, 국문 제목, 제출 기관, 지원 기관, PubMed, 설명(영문 앞부분), 설명(국문 앞부분), 예전 추천 350개 여부]
const KROWS = KB.rows.map(r => ({id:r[0], title:r[1], type:r[2], date:r[3], tk:r[4], org:r[5], fund:r[6], pm:r[7], d:r[8], dk:r[9], pick:r[10], src:'api'}));
function kRows() { return KUP.concat(KROWS); }
const KTYPES = [...new Set(KROWS.flatMap(r => kTypes(r.type).map(x => x[0])))].sort((a, b) => KROWS.filter(r => r.type.includes(b)).length - KROWS.filter(r => r.type.includes(a)).length);

function viewKbds() {
  const S = KB.stats, A = KB.api;
  const card = s => `<div class="kst"><span class="k">${esc(s[0])}</span><b>${esc(s[1])}</b><span class="small">${esc(s[2])}</span></div>`;
  return phero('<a href="#/">홈</a> / K-BDS에서 찾기', 'K-BDS에서 찾기', 'K-BDS 공식 Open API로 받은 공개 과제 전체를 이 사이트에서 검색하고, 맞는 분석 데모로 바로 넘어감. 파일로 받은 목록을 불러와 함께 볼 수도 있음.')
  + `<div class="wrap">
    <div class="dwarn" style="margin-top:16px"><b>자료 기준</b>: 과제 목록은 ${esc(A.asof)}에 K-BDS 공식 검색 Open API(대상 양식 바이오프로젝트)로 받은 공개 과제 ${KB.total.toLocaleString()}개 전체임. 데이터 유형과 등록 월은 같은 날 BioProject 둘러보기 페이지에서 받아 번호로 붙임. 실시간 연결은 아님. Open API는 인증키가 있어야 하고 kbds.re.kr 주소 안에서만 부를 수 있어서, 이 페이지는 받아 둔 사본을 보여 줌. 인증키는 이 페이지에 들어 있지 않음. 제출자 이름, 이메일, 전화번호는 API 응답에 있어도 넣지 않음.</div>
    <div class="box"><h3>Open API로 셀 수 있는 공개 데이터</h3><p class="small" style="margin:0 0 8px">${esc(A.asof)}에 대상 양식마다 검색어 없이 부른 결과의 전체 건수(totalCount). 공개 데이터만 셈.</p><div class="kstg">${A.totals.map(card).join('')}</div></div>
    <div class="box"><h3>K-BDS 저장소별 등록 건수</h3><p class="small" style="margin:0 0 8px">${esc(KB.asof)}에 K-BDS 통계 페이지 숫자를 그대로 옮김 (공개와 비공개 합계. 저장소마다 세는 단위가 위 API 건수와 다를 수 있음).</p><div class="kstg">${S.repo.map(card).join('')}</div>
      <h4 style="margin:14px 0 6px;font-size:14px">연계 기관 데이터</h4><div class="kstg">${S.linked.map(card).join('')}</div></div>
    <div class="box"><h3>과제 검색</h3>
      <div class="toolbar" style="flex-wrap:wrap;gap:8px">
        <input type="text" id="kq" placeholder="제목, 번호, 기관, 설명 (예: colorectal, 대장암, 아주대, KAP2407)" style="flex:1;min-width:220px;padding:7px 9px;border:1px solid var(--line);border-radius:8px;font:13px var(--sans)">
        <select id="kt"><option value="">데이터 유형 전체</option>${KTYPES.map(x => `<option>${esc(x)}</option>`).join('')}</select>
        <select id="kd"><option value="">분석 데모 전체</option>${KDEMO.map(d => `<option value="${d[1]}">${d[2]}</option>`).join('')}<option value="-">맞는 데모 없음</option></select>
        <label class="small"><input type="checkbox" id="kk"> 한국인 관련만</label>
        <label class="small"><input type="checkbox" id="kp"> 논문 있는 과제만</label>
        <label class="small"><input type="checkbox" id="k3"> 예전 추천 ${KROWS.filter(r => r.pick).length}개만</label>
      </div>
      <div class="small" id="kcount" style="margin:6px 0"></div><div id="klist"></div><div style="text-align:center;margin-top:8px"><button class="reset" id="kmore" style="width:auto;padding:6px 16px">더 보기</button></div>
      <p class="small" style="margin:8px 0 0">"분석 데모" 칸은 제목의 단어로 고른 추천이라 틀릴 수 있음. 제목에 단서가 없으면 과제 설명 앞부분에서 고르고 "(설명에서)"라고 표시함. 데모는 미리 받아 둔 예시 입력으로 돌아가며, 이 과제의 실제 파일을 읽지는 않음.</p></div>
    <div class="box"><h3>목록 파일 불러오기</h3>
      <p style="margin:0 0 8px">K-BDS에서 "선택한 항목 다운로드"로 받은 파일이나, 수집 스크립트(K-BDS_목록_수집.py)가 만든 JSON을 고르면 위 검색표에 더해짐. 파일은 이 브라우저 안에서만 읽고 어디에도 보내지 않음.</p>
      <label class="drop"><input type="file" id="kfile" accept=".json,.csv,.tsv,.txt" hidden><b>파일 고르기</b><span class="small">JSON, CSV, TSV (번호, 제목, 데이터 유형, 등록일 열을 찾아 읽음)</span></label>
      <div class="small" id="kmsg" style="margin-top:6px"></div></div>
    <div class="box"><h3>K-BDS 데이터를 이 사이트로 가져오는 길</h3><p class="small" style="margin:0 0 8px">지금 되는 것부터 K-BDS 협조가 필요한 것까지 순서대로 정리함.</p>
      <div class="rwrap"><table class="rt"><thead><tr><th>단계</th><th>방법</th><th>가져오는 것</th><th>필요한 것</th></tr></thead><tbody>
      ${KB.plan.map(p => `<tr><td><b>${esc(p[0])}</b></td><td>${esc(p[1])}</td><td>${esc(p[2])}</td><td>${esc(p[3])}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="small" style="margin:8px 0 0">요약하면 메타데이터 검색은 공식 Open API로 열렸고, 실제 파일을 읽어 분석하려면 K-BDS의 파일 접근 API와 계산 서버가 있어야 함.</p></div>
  </div>`;
}
let KN = 60;
function renderKbds() {
  const q = $('#kq').value.trim().toLowerCase(), t = $('#kt').value, dm = $('#kd').value, ko = $('#kk').checked, pm = $('#kp').checked, p3 = $('#k3').checked;
  const rows = kRows().filter(r => {
    if (q && ![r.id, r.title, r.tk, r.org, r.fund, r.d, r.dk].some(x => x && x.toLowerCase().includes(q))) return false;
    if (t && !kTypes(r.type).some(x => x[0] === t)) return false;
    if (ko && !/korea|한국/i.test(r.title + ' ' + (r.tk || ''))) return false;
    if (pm && !r.pm) return false;
    if (p3 && !r.pick) return false;
    const ds = kDemos(r).map(d => d[0]);
    if (dm === '-' ? ds.length : dm && !ds.includes(dm)) return false;
    return true;
  });
  $('#kcount').textContent = `${rows.length.toLocaleString()}개 과제${KUP.length ? ` (불러온 파일 ${KUP.length}개 포함)` : ''}`;
  $('#klist').innerHTML = rows.length ? `<div class="rwrap"><table class="rt"><thead><tr><th>번호</th><th>과제 제목</th><th>데이터 유형 (건수)</th><th>등록</th><th>분석 데모</th><th>추천 논문</th></tr></thead><tbody>${rows.slice(0, KN).map(r => {
    const dd = DS(r.id), inDb = !!dd, np = dd && r.src !== 'file' ? papersFor(dd).length : 0;
    const ds = kDemos(r);
    const sub = [r.tk && r.tk !== r.title ? esc(r.tk) : '', r.org ? esc(r.org) : '', r.fund ? '지원: ' + esc(r.fund) : ''].filter(Boolean).join(' · ');
    const pms = r.pm ? r.pm.split(',').map(p => `<a class="tlink" href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(p)}/" target="_blank" rel="noopener">PubMed ${esc(p)}</a>`).join(' ') : '';
    const desc = r.d || r.dk;
    return `<tr><td class="mono"><a class="tlink" href="https://kbds.re.kr/${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${esc(r.id)} ↗</a>${r.src === 'file' ? ' <span class="dtag">불러옴</span>' : ''}</td>
      <td>${esc(r.title)}${inDb ? ` <a class="tlink small" href="#/data/${r.id}">데이터 카드</a>` : ''}${REALMAP[r.id] ? ` <a class="tlink small" href="#/${REALMAP[r.id]}" style="color:#16a34a">실제 분석 결과</a>` : ''}
        ${sub ? `<div class="small" style="color:#64748b;margin-top:2px">${sub}</div>` : ''}
        ${desc || pms ? `<details class="small" style="margin-top:2px"><summary style="cursor:pointer;color:#1a6fe0">설명${pms ? ', 논문' : ''}</summary>${desc ? `<div style="margin:3px 0">${esc(desc)}${(r.d ? r.d.length >= 240 : (r.dk || '').length >= 120) ? ' …' : ''}</div>` : ''}${pms}</details>` : ''}</td>
      <td class="small">${kTypes(r.type).map(x => `${esc(x[0])}${x[1] && x[1] !== 'NaN' ? ` (${esc(x[1])})` : ''}`).join('<br>') || '–'}</td>
      <td class="small" style="white-space:nowrap">${esc(r.date || '')}</td>
      <td class="small">${ds.length ? ds.map(d => `<a class="tlink" href="#/${d[0]}">${d[1]}</a>${d[2] === 'd' ? ' <span style="color:#94a3b8">(설명에서)</span>' : ''}`).join('<br>') : '<span class="no">–</span>'}</td><td class="small">${np ? `<button class="reset" type="button" data-prec="${r.id}" style="width:auto;padding:4px 10px;white-space:nowrap">추천 논문 ${np}편</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`
    : '<div class="small">조건에 맞는 과제가 없음.</div>';
  $('#kmore').style.display = rows.length > KN ? '' : 'none';
}
function kParse(name, text) {
  const pick = o => { const g = (...ps) => { for (const ks of ps) for (const k of Object.keys(o)) if (ks.test(k.trim())) return String(o[k] ?? '').trim(); return ''; };
    return {id: g(/^(id|accession|dataManageNumber|등록번호|번호)$/i), title: g(/^(title|project|projectTitle|과제명|제목|label)$/i),
      type: g(/^(data ?type|데이터 ?유형)$/i, /^(category|databaseName)$/i, /^type$/i), date: g(/^(date|registration ?date|rgstCmptnDt|등록일)/i).slice(0, 7),
      tk: g(/^(projectTitleInKorean|title_ko|국문 ?제목)$/i), org: g(/^(org|organization|nameOfSubmittersOrganization|기관)$/i), d: g(/^(description|projectDescription|설명)$/i).slice(0, 240), src:'file'}; };
  let out = [];
  if (/\.json$/i.test(name) || /^\s*[\[{]/.test(text)) {
    let v = JSON.parse(text); if (!Array.isArray(v)) v = v.rows || v.items || v.result || v.data || [];
    if (!Array.isArray(v) && v && Array.isArray(v.data)) v = v.data;
    out = v.map(x => Array.isArray(x) ? {id:String(x[0]), title:String(x[1] || ''), type:String(x[2] || ''), date:String(x[3] || ''), src:'file'}
      : x && x.manager && x.manager.dataManageNumber ? pick(Object.assign({}, x, {id: x.manager.dataManageNumber})) : pick(x));
  } else {
    const sep = /\.tsv$/i.test(name) || text.split('\n')[0].includes('\t') ? '\t' : ',';
    const cells = line => { const r = []; let c = '', qd = false; for (let i = 0; i < line.length; i++) { const ch = line[i];
      if (qd) { if (ch === '"' && line[i+1] === '"') { c += '"'; i++; } else if (ch === '"') qd = false; else c += ch; }
      else if (ch === '"') qd = true; else if (ch === sep) { r.push(c); c = ''; } else c += ch; } r.push(c); return r; };
    const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
    const head = cells(lines[0]).map(h => h.trim());
    out = lines.slice(1).map(l => { const c = cells(l), o = {}; head.forEach((h, i) => o[h] = c[i]); return pick(o); });
  }
  return out.filter(r => r.id);
}
function initKbds() {
  KN = 60;
  ['#kq','#kt','#kd','#kk','#kp','#k3'].forEach(s => $(s).addEventListener('input', () => { KN = 60; renderKbds(); }));
  $('#kmore').onclick = () => { KN += 60; renderKbds(); };
  $('#kfile').onchange = e => { const f = e.target.files[0]; if (!f) return;
    f.text().then(tx => { try { const rs = kParse(f.name, tx); const seen = new Set(KUP.map(r => r.id)); rs.forEach(r => { if (!seen.has(r.id)) { KUP.push(r); seen.add(r.id); } });
      $('#kmsg').textContent = rs.length ? `${f.name}에서 ${rs.length}개를 읽어 표 맨 위에 더함.` : `${f.name}에서 번호 열을 찾지 못함. 첫 줄에 Accession(또는 ID), Project(또는 Title) 같은 열 이름이 있어야 함.`; renderKbds(); }
      catch (err) { $('#kmsg').textContent = '파일을 읽지 못함: ' + err.message; } }); };
  renderKbds();
}

