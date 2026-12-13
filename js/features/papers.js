// ================= PAPERS =================
const pText = p => [p.m, p.t, p.d, p.j, p.y, p.inp, p.s.map(k => TECH[k].name).join(' '), p.tk.map(s => TASKS[s].ko).join(' ')].join(' ').toLowerCase();
const pTech = p => p.s.map(k => `<span class="ptag">${esc(TECH[k].name)}</span>`).join('');
const pPre = p => p.pre ? '<span class="ptag pre">프리프린트</span>' : '';
const P_TASKNOTE = 'AI 과제 연결은 CLAUDE가 논문 DB의 과제 설명을 읽고 붙인 것이며, 아직 사람이 확인하지 않음.';
function paperTable(ps) {
  return `<div class="rwrap"><table class="rt ptab"><thead><tr>${TH('모델')}${TH('하는 일')}${TH('실험 기법')}${TH('연도')}${TH('저널, 학회')}</tr></thead><tbody>` +
    ps.map(p => `<tr data-paper="${p.n}"><td><button class="pm" type="button">${esc(p.m)}</button></td><td>${esc(p.d)}<div class="en-o">${esc(p.t)}</div></td><td>${pTech(p)}</td><td>${p.y}</td><td class="small">${esc(p.j)} ${pPre(p)}</td></tr>`).join('') + '</tbody></table></div>';
}
function paperBox(s) {
  const ps = PAPERS.filter(p => p.tk.includes(s)).sort((a, b) => b.y - a.y);
  return `<div class="box"><h3>관련 AI 모델 논문 ${ps.length}편</h3>${ps.length ? `<p class="small" style="margin:0 0 6px">이 과제와 관련된 모델을 최근 논문부터 보여 줌. 행을 누르면 필요한 파일과 적용 한계가 열림.</p>${paperTable(ps.slice(0, 5))}${ps.length > 5 ? `<details class="orig"><summary>나머지 ${ps.length - 5}편 더 보기</summary>${paperTable(ps.slice(5))}</details>` : ''}` : '<div class="small">논문 DB에 이 과제와 이어지는 모델이 아직 없음.</div>'}<div class="small" style="margin-top:6px">${P_TASKNOTE}</div></div>`;
}
const pBlk = x => x[0] === 'p' ? `<p>${esc(x[1])}</p>` : x[0] === 'li' ? `<p class="pli">${esc(x[1])}</p>` : x[0] === 'h' ? `<p><b>${esc(x[1])}</b></p>` : x[0] === 'c' ? `<pre class="pcode">${esc(x[1])}</pre>` : x[0] === 't' ? `<div class="rwrap"><table class="ptb">${x[1].map((c, i) => `<tr>${c.map(y => i ? `<td>${esc(y)}</td>` : `<th>${esc(y)}</th>`).join('')}</tr>`).join('')}</table></div>` : '';
function paperSec(p, r) {
  const v = PFIG[p.n], bl = (PBODY[p.n] || {})[r] || [], fs = v ? v.f.filter(x => x.r === r) : [];
  const name = r === 's' ? '모델 구조' : '모델 평가', no = r === 's' ? 1 : 2, note = bl.filter(x => x[0] === 'k');
  const cap = k => `<b>그림 ${no}. ${name}.</b> ${k ? esc(k[1]) : ''}`;
  const fig = fs.map((x, i) => `<figure class="pfig"><a href="figures/${x.f}" target="_blank" rel="noopener" title="크게 보기"><img src="figures/${x.f}" width="${x.w}" height="${x.h}" loading="lazy" alt="${esc(p.m)} ${name} 그림"></a><figcaption>${cap(note[i] || ['k', x.c || ''])}</figcaption></figure>`).join('');
  const body = bl.map(pBlk).join('') || '<p class="small">논문 DB에 적혀 있지 않음.</p>';
  if (fig) return `<h4 class="pfh">${name}</h4>${body}${fig}`;
  const why = v || p.n === 23 ? '논문 DB에 이 칸의 그림이 없음.' : '그림은 재사용이 허용된 라이선스를 확인하지 못해 싣지 않음.';
  return `<h4 class="pfh">${name}</h4>${body}${note.map(k => `<p class="small">${cap(k)}</p>`).join('')}<p class="small">${why} <a class="tlink" href="${esc(p.u)}" target="_blank" rel="noopener">논문 원문에서 보기 ↗</a></p>`;
}
const pMine = p => ['s', 'e'].some(r => ((PBODY[p.n] || {})[r] || []).some(x => x[2])) ? '<div class="small">그림 설명은 CLAUDE가 논문 DB의 글을 보고 씀.</div>' : '';
function paperMore(p) {
  const b = PBODY[p.n] || {}, src = (b.q || []).map(x => x[2] && /^https?:/.test(x[2]) ? `<p class="pli"><a class="tlink" href="${esc(x[2])}" target="_blank" rel="noopener">${esc(x[1])}</a></p>` : pBlk(x)).join('');
  return ((b.i || []).length ? `<details class="orig"><summary>입력, 평가 파일 자세히 보기</summary>${b.i.map(pBlk).join('')}</details>` : '') + (src ? `<details class="orig"><summary>근거와 확인 범위</summary>${src}</details>` : '');
}
function paperSrc(p) {
  const v = PFIG[p.n]; if (!v) return '';
  return `<div class="small">그림 출처: ${esc(v.by)}, "${esc(p.t)}", ${esc(p.j)} (${p.y}), <a class="tlink" href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.u.replace('https://', ''))}</a>. 라이선스: ${v.u ? `<a class="tlink" href="${esc(v.u)}" target="_blank" rel="noopener">${v.lic}</a>` : v.lic}. 크기를 줄였고, 일부는 논문 그림에서 필요한 부분만 잘라 냄.</div>`;
}
function openPaper(n) {
  const p = PAPERS.find(x => x.n === n); if (!p) return;
  const f = (l, v, c) => `<dt>${l}</dt><dd${c ? ` class="${c}"` : ''}>${v ? esc(v) : '<span class="small">논문 DB에 적혀 있지 않음</span>'}</dd>`;
  openDrawer(`${pTech(p)}${pPre(p)}<h3>${esc(p.m)}</h3><p>${esc(p.t)}</p>`,
    `<a class="tlink" href="${esc(p.u)}" target="_blank" rel="noopener">논문 원문 보기 ↗</a> <span class="small">${esc(p.j)}, ${p.y}</span>
    <dl class="pdl">${f('하는 일', p.d)}</dl>${((PBODY[p.n] || {}).t || []).filter(x => typeof x[1] !== 'string' || x[1].replace(/임?\.$/, '').trim() !== p.d.trim()).map(pBlk).join('')}${paperSec(p, 's')}${paperSec(p, 'e')}${paperSrc(p)}${pMine(p)}<dl class="pdl">${f('적용 한계', (PBODY[p.n] && PBODY[p.n].lim) || p.lim, 'lim')}${f('모델 입력에 필요한 파일', p.inp)}${f('기본 파일', p.base)}${f('추가 입력', p.add)}${f('학습, 평가 라벨', p.lab)}${f('평가에 필요한 파일', p.ev)}
    <dt>적용 구분</dt><dd>${p.k.map(x => `<span class="ptag k">${esc(x)}</span>`).join('') || '<span class="small">논문 DB에 적혀 있지 않음</span>'}<span class="ptag k">${p.dl ? '딥러닝' : '딥러닝 아님'}</span></dd>
    <dt>이어지는 AI 과제</dt><dd>${p.tk.map(taskLink).join(' ') || '<span class="small">갤러리의 과제 25개 중 바로 이어지는 것을 찾지 못함</span>'}</dd></dl>${paperMore(p)}${paperData(p)}<div class="small" style="margin-top:8px">${P_TASKNOTE}</div>`);
}
// ---- 데이터에 맞는 논문 추천 ----
const CODETECH = {'5.1':'wgs-wes','5.2':'bulk-rna-seq','5.3':'sc-rna-seq','5.4':'atac-seq','5.5':'chip-seq'};
const KSCORE = {'직접 대응':15, '관련 모델':8, '설계 근거':3};
const PTX = new Map(PAPERS.map(p => { const s = [p.t, p.d, p.lim].join(' '); return [p, {mouse: /mouse|마우스|생쥐/i.test(s), cancer: /cancer|tumou?r|종양|암(?!호|묵|시)/i.test(s.replace(/비암\S*|암이 아닌\S*|non-?cancer\S*|non-?tumou?r\S*/gi, ''))}]; }));
const dTechs = d => d.codes.map(c => CODETECH[c]).filter(Boolean);
// 기본 파일 칸이 파일 이름이 아니라 긴 설명이면 모델 입력 파일 칸을 씀
const pIn = p => !p.base || p.base.length > 60 || /github|가중치|논문|코드/i.test(p.base) ? p.inp || '' : p.base;
function paperRel(d, p) {
  const tc = dTechs(d).filter(k => p.s.includes(k)), why = [], tags = []; if (!tc.length) return {p, score: 0, why, tags, kinds: []};
  let s = 40; why.push('같은 기법: ' + tc.map(k => TECH[k].name).join(', '));
  const tk = Object.keys(d.tasks).filter(x => p.tk.includes(x)); if (tk.length) { s += 25; why.push('같은 과제: ' + tk.slice(0, 2).map(x => TASKS[x].ko).join(', ') + (tk.length > 2 ? ` 외 ${tk.length - 2}개` : '')); }
  const k = p.k.slice().sort((a, b) => (KSCORE[b] || 0) - (KSCORE[a] || 0))[0]; if (KSCORE[k]) { s += KSCORE[k]; why.push(k); }
  const x = PTX.get(p); if (d.codes.includes('1.2') && x.mouse) { s += 5; why.push('마우스'); } if (d.codes.includes('3.1') && x.cancer) { s += 5; why.push('암'); }
  if (d.codes.includes('1.3') && !d.codes.includes('1.1') && !d.codes.includes('1.2')) { s -= 20; why.push('생물종 다름 (사람, 마우스 모델)'); }
  if (!p.pre) { s += 5; why.push('동료평가'); } if (p.y >= 2024) { s += 5; why.push(String(p.y)); }
  const src = pIn(p); if (src) { const b = src.replace(/^\[[^\]]*\]\s*/, '').split(' — ')[0]; tags.push('입력: ' + (b.length > 36 ? b.slice(0, 36).trim() + '…' : b)); if (/BAM|행렬|VCF/i.test(src)) tags.push('FASTQ에서 가공 필요'); }
  return {p, score: s, why, tags, kinds: []};
}
const PRC = new Map();
function papersFor(d) { if (!PRC.has(d)) PRC.set(d, PAPERS.map(p => paperRel(d, p)).filter(r => r.score).sort((a, b) => b.score - a.score || b.p.y - a.p.y || a.p.m.localeCompare(b.p.m))); return PRC.get(d); }
function dataFor(p) { return DB.data.map(e => ({...paperRel(e, p), e})).filter(r => r.score).sort((a, b) => byOrig(a.e, b.e) || b.score - a.score || String(b.e.date || '').localeCompare(String(a.e.date || ''))); }
const ptags = r => r.tags.map(x => `<span class="rwhy pin"${x.startsWith('입력') ? ` title="${esc(pIn(r.p))}"` : ''}>${esc(x)}</span>`).join('');
function precBox(d) {
  if (!dTechs(d).length) return '<div class="small">실험 기법 번호(5.1~5.5)가 없어 추천할 수 없음</div>';
  const rs = papersFor(d);
  return `<ul>${rs.slice(0, 5).map(r => `<li class="prc"><button class="pm" type="button" data-paper="${r.p.n}">${esc(r.p.m)}</button> ${rbar(r.score)}<br>${rwhy(r)}${ptags(r)}</li>`).join('')}</ul>${rs.length > 5 ? `<button class="tlink pmore" type="button" data-prec="${d.id}">상위 10편 표로 보기</button>` : ''}`;
}
function openPrec(id) {
  const d = DS(id); if (!d) return; const rs = papersFor(d), top = rs.slice(0, 10);
  openDrawer(`<span class="lab m">추천 AI 모델 논문</span><h3>${esc(d.id)}</h3><p>${esc(d.title)}</p>`,
    `<p class="small">같은 실험 기법의 논문 ${rs.length}편 중 점수가 높은 ${top.length}편. 행을 누르면 논문 상세가 열림. <a class="tlink" href="#/method">점수 계산 방법</a></p><div class="rwrap"><table class="rt"><thead><tr>${TH('모델')}${TH('점수')}${TH('추천 이유')}${TH('연도')}</tr></thead><tbody>${top.map(r => `<tr data-paper="${r.p.n}"><td><button class="pm" type="button">${esc(r.p.m)}</button><div class="small">${esc(r.p.d)}</div></td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}${ptags(r)}</td><td>${r.p.y}</td></tr>`).join('')}</tbody></table></div>${d.auto ? '<p class="small">이 데이터의 기법과 과제는 자동으로 붙인 값이라 틀릴 수 있음.</p>' : ''}`);
}
function paperData(p) {
  const rs = dataFor(p), top = rs.slice(0, 10);
  return `<h4 class="pfh">이 모델에 맞는 K-BDS 데이터</h4>${top.length ? `<p class="small">같은 실험 기법의 데이터 ${rs.length.toLocaleString()}개 중 상위 ${top.length}개. 원본 조사 데이터를 먼저 두고, 그다음 점수가 높은 순으로 보여 줌. 행을 누르면 데이터 카드로 이동.</p><div class="rwrap"><table class="rt"><thead><tr>${TH('데이터')}${TH('점수')}${TH('추천 이유')}</tr></thead><tbody>${top.map(r => `<tr data-go="${r.e.id}"><td><span class="mono">${r.e.id}</span>${r.e.auto ? ' <span class="small" style="color:#92400e">자동</span>' : ''}<div class="small">${esc(r.e.title)}</div></td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small">같은 실험 기법의 데이터가 없음.</p>'}`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-prec]'); if (b) openPrec(b.dataset.prec); });
function viewPapers() {
  const years = [...new Set(PAPERS.map(p => p.y))].sort((a, b) => b - a), kinds = [...new Set(PAPERS.flatMap(p => p.k))];
  return phero('<a href="#/">홈</a> / AI 모델 논문', `AI 모델 논문 ${PAPERS.length}편`, '시퀀싱 데이터에 쓰는 AI 모델의 논문을 정리한 목록. 모델마다 필요한 파일과 적용 한계를 보고, 이어지는 AI 과제와 K-BDS 데이터로 넘어갈 수 있음.')
  + `<div class="wrap"><div class="toolbar"><div class="tabs" id="ptabs">${[['','전체'],...Object.entries(TECH).map(([k,v]) => [k,v.name])].map(([k,v]) => `<button class="tab" data-k="${k}">${esc(v)} ${k ? PAPERS.filter(p => p.s.includes(k)).length : PAPERS.length}</button>`).join('')}</div></div>
    <div class="toolbar ptool"><input type="text" id="pq" placeholder="모델, 제목, 파일 형식으로 찾기" aria-label="논문 검색">
      <select id="pt" aria-label="AI 과제"><option value="">AI 과제 전체</option>${Object.entries(TASKS).map(([s,x]) => `<option value="${s}">${esc(x.ko)} (${PAPERS.filter(p => p.tk.includes(s)).length})</option>`).join('')}<option value="-">이어지는 과제 없음 (${PAPERS.filter(p => !p.tk.length).length})</option></select>
      <select id="pk" aria-label="적용 구분"><option value="">적용 구분 전체</option>${kinds.map(k => `<option>${esc(k)}</option>`).join('')}</select>
      <select id="py" aria-label="발표 연도"><option value="">연도 전체</option>${years.map(y => `<option>${y}</option>`).join('')}</select>
      <label><input type="checkbox" id="pp"> 프리프린트 빼기</label><label><input type="checkbox" id="pf"> 그림 있는 논문만</label></div>
    <div class="count" id="pcount"></div><div id="plist"></div>
    <div class="small" style="margin:6px 0 24px">열 제목을 누르면 정렬, 행을 누르면 자세한 내용이 열림. 한 논문이 여러 기법에 속할 수 있어 기법별 수의 합은 전체보다 큼. ${P_TASKNOTE} 논문 그림은 재사용이 허용된 라이선스(CC BY, CC BY-NC, CC BY-NC-SA)로 공개된 것만 실음. 논문 정리: 장예진의 시퀀싱 AI 모델 논문 DB (2026-12-11 내려받음).</div></div>`;
}
function initPapers(arg) {
  let k = TECH[arg] ? arg : '';
  const draw = () => {
    const q = $('#pq').value.trim().toLowerCase(), tk = $('#pt').value, kd = $('#pk').value, y = $('#py').value, np = $('#pp').checked, fg = $('#pf').checked;
    const ps = PAPERS.filter(p => (!k || p.s.includes(k)) && (!tk || (tk === '-' ? !p.tk.length : p.tk.includes(tk))) && (!kd || p.k.includes(kd)) && (!y || p.y === +y) && (!np || !p.pre) && (!fg || PFIG[p.n]) && q.split(/\s+/).every(w => pText(p).includes(w))).sort((a, b) => b.y - a.y || a.m.localeCompare(b.m));
    $$('#ptabs .tab').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    $('#pcount').innerHTML = `전체 ${PAPERS.length}편 중 <b>${ps.length}편</b>`;
    $('#plist').innerHTML = ps.length ? paperTable(ps) : '<div class="empty">조건에 맞는 논문이 없음. 검색어나 조건을 줄여 보세요.</div>';
    const tb = $('#plist table'); if (tb) sortable(tb);
  };
  $$('#ptabs .tab').forEach(b => b.onclick = () => { k = b.dataset.k; draw(); });
  $('#pq').addEventListener('input', draw); ['#pt','#pk','#py','#pp','#pf'].forEach(s => $(s).addEventListener('change', draw));
  draw(); if (/^\d+$/.test(arg || '')) openPaper(+arg);
}
document.addEventListener('click', e => { const tr = e.target.closest('[data-paper]'); if (tr && !e.target.closest('a')) openPaper(+tr.dataset.paper); });

