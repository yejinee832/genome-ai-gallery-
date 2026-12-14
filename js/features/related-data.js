// ================= related tables + drawer =================
function rel(d,e) {
  const m = {}; ['1',...AX].forEach(a => { const B = axset(e,a); m[a] = axset(d,a).some(x => B.includes(x)); });
  const has = a => axset(d,a).length > 0 && axset(e,a).length > 0, nm = a => axset(e,a).filter(c => axset(d,a).includes(c)).map(c => DB.codes[c]).join(', ');
  const hits = AX.filter(a => m[a]).length, why = [], kinds = []; let s = 0;
  if (has('1') && !m['1']) return {e, m, score:0, why:['생물종 다름'], kinds, hits};
  if (m['4']) { s += 25; why.push('같은 조직: ' + nm('4')); }
  if (m['3']) { s += 15; why.push('같은 질병: ' + nm('3')); }
  if (m['5']) { s += 20; why.push('같은 기법: ' + nm('5')); if (m['4'] || m['3']) kinds.push('rep'); }
  else if (has('5') && m['4']) { s += 15; why.push('보완 기법: ' + names(e,'5')); kinds.push('omx'); }
  if (m['2']) { s += 10; why.push('같은 시료: ' + nm('2')); }
  if (m['6']) { s += 10; why.push('같은 연구 성격: ' + nm('6')); }
  const cmp = axset(d,'6').some(c => (c === '6.2' || c === '6.3') && axset(e,'6').includes(c)) || axset(d,'3').some(c => c !== '3.0' && axset(e,'3').includes(c));
  if (m['1'] && m['5'] && cmp) { s += 20; kinds.push('comb'); }
  return {e, m, score:s, why, kinds, hits};
}
function related(d) { return relAll(d).filter(r => r.score >= 40).slice(0, 40); }
function sortable(tbl) { tbl.querySelectorAll('th').forEach((th,i) => { if (!th.querySelector('.ar')) return; th.onclick = () => { const tb = tbl.tBodies[0], rows = [...tb.rows], asc = th.dataset.o !== 'a';
  tbl.querySelectorAll('th').forEach(x => { delete x.dataset.o; const ar = x.querySelector('.ar'); if (ar) ar.textContent = '↕'; });
  th.dataset.o = asc ? 'a' : 'd'; th.querySelector('.ar').textContent = asc ? '▲' : '▼';
  rows.sort((x,y) => { const p = x.cells[i].dataset.v ?? x.cells[i].textContent, q = y.cells[i].dataset.v ?? y.cells[i].textContent; const r = (isNaN(p)||isNaN(q)) ? p.localeCompare(q) : p - q; return asc ? r : -r; }); rows.forEach(r => tb.appendChild(r)); }; }); }
function relTable(d) {
  const rs = related(d);
  if (!rs.length) return '<div class="small" style="margin-top:8px">연관성 40점 이상인 데이터셋이 없음</div>';
  return `<div class="rwrap"><table class="rt"><thead><tr>${TH('ID')}${TH('데이터')}${TH('연관성')}${TH('추천 이유')}${AX.map(a => TH(DB.axes[a])).join('')}</tr></thead><tbody>` +
    rs.map(r => `<tr data-go="${r.e.id}"><td class="mono">${r.e.id}</td><td>${esc(r.e.title)}</td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}</td>${AX.map(a => `<td data-v="${r.m[a]?1:0}">${r.m[a] ? '<span class="ok">✓</span> ' : '<span class="no">–</span> '}<span class="small">${names(r.e,a)}</span></td>`).join('')}</tr>`).join('') +
    '</tbody></table></div><div class="small" style="margin-top:6px">✓ = 이 데이터셋과 같은 범주. 열 제목을 누르면 정렬, 행을 누르면 그 데이터 카드로 이동.</div>';
}
function openDrawer(head, body) { $('#dh').innerHTML = head; $('#dbody').innerHTML = body; $('#dbody').scrollTop = $('#drawer').scrollTop = 0; $$('#dbody table').forEach(sortable); $('#drawer').classList.add('on'); $('#dbg').classList.add('on'); }
function closeDrawer() { $('#drawer').classList.remove('on'); $('#dbg').classList.remove('on'); }
function openCode(code) {
  const a = code.split('.')[0], rows = DB.data.filter(d => d.codes.includes(code)).sort(byOrig);
  const labc = {'1':'g','2':'s','3':'d','4':'t','5':'m','6':'g'}[a];
  const others = {}; rows.forEach(d => d.codes.forEach(c => { if (c !== code && c.split('.')[0] !== '1') others[c] = (others[c]||0) + 1; }));
  const tks = [...new Set(rows.flatMap(d => Object.keys(d.tasks)))], tech = techOfCode(code);
  openDrawer(`<span class="lab ${labc}">${DB.axes[a]}</span><h3>${code} ${DB.codes[code]}</h3><p>이 범주에 속한 데이터 ${rows.length}개, 연결된 AI 과제 ${tks.length}개.${tech ? ` <a class="tlink" href="#/tech/${tech}">${esc(TECH[tech].name)} 기법 안내 보기</a>` : ''}</p>`,
    dataTable(rows) + `<div class="pivot">이 데이터들이 함께 가진 다른 범주 (눌러서 옆으로 이동)<br>${Object.entries(others).sort((x,y) => y[1]-x[1]).map(([c,n]) => `<span class="chip" data-code="${c}"><i>${c}</i>${DB.codes[c]} <span class="small">${n}</span></span>`).join('')}</div>` +
    `<div class="pivot">연결된 AI 과제<br>${tks.map(taskLink).join('')}</div>`);
}
function openFormat(k, rid, i) {
  const r = TECH[k].rows.find(x => x.id === rid), f = r.formats[i];
  const same = Object.entries(TECH).flatMap(([kk,t]) => t.rows.filter(x => x.formats.some(y => y.l === f.l)).map(x => `${t.name}: ${x.ko}`));
  openDrawer(`<span class="lab m">파일 형식</span><h3>${esc(f.l)}</h3><p>${esc(TECH[k].name)}, ${esc(r.ko)}</p>`,
    `<div class="fdesc"><p>${esc(f.d)}</p>${f.href ? `<p>표준 문서: <a href="${f.href}" target="_blank" rel="noopener">${esc(f.st || f.href)} ↗</a></p>` : ''}
     <p class="small">원본 사이트의 설명(영어)을 그대로 보여 줌.</p><h4 style="margin:14px 0 4px;color:var(--deep)">같은 형식을 쓰는 산출물</h4><ul>${same.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
     <h4 style="margin:14px 0 4px;color:var(--deep)">이 산출물로 하는 AI 과제</h4>${r.tasks.map(taskLink).join('')}</div>`);
}
$('#dx').onclick = closeDrawer; $('#dbg').onclick = closeDrawer;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
document.addEventListener('click', e => {
  const ch = e.target.closest('[data-code]'); if (ch) { openCode(ch.dataset.code); return; }
  const fr = e.target.closest('tr[data-fmt]'); if (fr) { const [k,r,i] = fr.dataset.fmt.split('|'); openFormat(k, r, +i); return; }
  const fm = e.target.closest('.fmt'); if (fm) { openFormat(fm.dataset.t, fm.dataset.r, +fm.dataset.i); return; }
  const sm = e.target.closest('.sim a[data-id]'); if (sm) { jump(sm.dataset.id); return; }
  const rb = e.target.closest('.rbtn'); if (rb) { const box = document.getElementById('r-' + rb.dataset.rel), d = DS(rb.dataset.rel), n = relCount(d);
    if (box.hidden) { relDraw(box); box.hidden = false; rb.textContent = `▴ 연관 데이터 표 접기 (${n})`; }
    else { box.hidden = true; rb.textContent = `▾ 연관 데이터 표 펼치기 (${n})`; } return; }
  if (e.target.closest('th') || e.target.closest('a')) { if (e.target.closest('#drawer a')) closeDrawer(); return; }
  const tr = e.target.closest('tr[data-go]'); if (tr) { closeDrawer(); jump(tr.dataset.go); return; }
  const tt = e.target.closest('tr[data-task]'); if (tt) { location.hash = '#/task/' + tt.dataset.task; }
});

// ================= 연관 데이터 패널 (필터 + 범주 표) =================
const RELST = {};
const RELC = new Map();  // DB.data는 바뀌지 않으므로 데이터별 연관 목록을 한 번만 계산함
function relAll(d) { if (!RELC.has(d)) RELC.set(d, DB.data.filter(e => e !== d).map(e => rel(d, e)).filter(r => r.score > 0).sort((a, b) => b.score - a.score || byOrig(a.e, b.e))); return RELC.get(d); }
function relCount(d) { return relAll(d).filter(r => r.score >= 40).length; }
function relState(id) { return RELST[id] || (RELST[id] = {min: 40, kind: '', src: '', q: '', ax: {}, n: 10, code: ''}); }
const rchip = (c, on) => `<span class="chip rchip${on ? ' on' : ''}" data-rcode="${c}" title="이 범주의 데이터 전체를 아래 표로 보기"><i>${c}</i>${DB.codes[c]}</span>`;
function relFiltered(d, st) {
  const q = st.q.trim().toLowerCase();
  return relAll(d).filter(r => r.score >= st.min && (!st.kind || r.kinds.includes(st.kind)) && (!st.src || (st.src === 'a') === !!r.e.auto)
    && Object.entries(st.ax).every(([a, on]) => !on || r.m[a])
    && (!q || (r.e.id + ' ' + r.e.title + ' ' + r.e.codes.map(c => DB.codes[c]).join(' ')).toLowerCase().includes(q)));
}
function relPanel(d) {
  const st = relState(d.id), all = relAll(d), rs = relFiltered(d, st), mine = d.codes.filter(c => c.split('.')[0] !== '1');
  const sel = (k, opts) => `<select class="rf" data-k="${k}">${opts.map(([v, l]) => `<option value="${v}"${String(st[k]) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
  let h = `<div class="relf">
    <div class="relrow"><b>연관성</b>${sel('min', [[20,'20점 이상'],[40,'40점 이상'],[60,'60점 이상'],[80,'80점 이상']])}<b>추천 종류</b>${sel('kind', [['','전체'],...Object.entries(RK)])}
      <b>출처</b>${sel('src', [['','전체'],['s','원본 조사'],['a','자동 부여']])}
      <input class="rfq" placeholder="제목, 번호 찾기" value="${esc(st.q)}"></div>
    <div class="relrow"><b>반드시 같아야 할 축</b>${AX.map(a => `<label class="small"><input type="checkbox" class="rfa" value="${a}"${st.ax[a] ? ' checked' : ''}> ${DB.axes[a]}</label>`).join(' ')}</div>
    <div class="relrow"><b>이 데이터의 범주</b>${mine.map(c => rchip(c, st.code === c)).join('')}<span class="small">누르면 그 범주의 데이터 전체가 아래 표로 열림</span></div></div>`;
  h += `<div class="small" style="margin:6px 0">연관 데이터 ${all.length}개 중 조건에 맞는 <b>${rs.length}개</b>, 연관성 점수 높은 순으로 ${Math.min(st.n, rs.length)}개 보임 (<a class="tlink" href="#/method">점수 계산 방법</a>)</div>`;
  // 표: 데이터(ID와 제목) | 연관성 | 추천 종류 | 같은 범주와 다른 범주. 같은 정보를 두 번 보여 주지 않음
  const same = r => AX.filter(a => r.m[a]).flatMap(a => axset(r.e, a).filter(c => axset(d, a).includes(c))).map(c => `<span class="rlink rsame" data-rcode="${c}">${DB.codes[c]}</span>`).join('');
  const diff = r => AX.filter(a => !r.m[a] && axset(r.e, a).length && axset(d, a).length).map(a => `${DB.axes[a]} ${axset(r.e, a).map(c => `<span class="rlink" data-rcode="${c}">${DB.codes[c]}</span>`).join(', ')}`).join(', ');
  h += rs.length ? `<div class="rwrap"><table class="rt rtrel"><thead><tr>${TH('데이터')}${TH('연관성')}${TH('추천 종류')}<th>같은 범주</th></tr></thead><tbody>` +
    rs.slice(0, st.n).map(r => `<tr data-go="${r.e.id}"><td class="rdata"><span class="mono">${r.e.id}</span>${r.e.auto ? ' <span class="rauto">자동</span>' : ''}<div>${esc(r.e.title)}</div></td><td data-v="${r.score}" class="rscore">${rbar(r.score)}</td><td data-v="${r.kinds.length}">${r.kinds.map(k => `<span class="rkind ${k}">${RK[k]}</span>`).join('') || '<span class="small">없음</span>'}</td><td>${same(r) || '<span class="small">없음</span>'}${diff(r) ? `<div class="rdiff">다름: ${diff(r)}</div>` : ''}</td></tr>`).join('') +
    `</tbody></table></div>${rs.length > st.n ? `<div style="text-align:center;margin-top:6px"><button class="reset rmore" style="width:auto;padding:5px 14px">더 보기 (${rs.length - st.n}개 남음)</button></div>` : ''}`
    : '<div class="small">조건에 맞는 연관 데이터가 없음. 점수 기준이나 추천 종류 조건을 줄여 보세요.</div>';
  h += '<div class="small" style="margin-top:6px">같은 범주는 이 데이터셋과 겹치는 범주, "다름"은 겹치지 않는 범주. 범주 이름을 누르면 그 범주 표가 아래에 열림. 행을 누르면 그 데이터 카드로 이동.</div>';
  if (st.code) { const rows = DB.data.filter(e => e.codes.includes(st.code)).sort(byOrig);
    h += `<div class="relcode"><div class="relch"><b>${st.code} ${DB.codes[st.code]}</b> 범주의 데이터 전체 ${rows.length}개 <button class="reset rclose" style="width:auto;padding:3px 12px;margin-left:8px">닫기</button></div>${dataTable(rows)}</div>`; }
  return h;
}
function relDraw(box) { const d = DS(box.dataset.id); box.innerHTML = relPanel(d); box.querySelectorAll('table.rt').forEach(sortable); }
document.addEventListener('click', e => {
  const box = e.target.closest('.rel[data-id]'); if (!box) return;
  const st = relState(box.dataset.id);
  const rc = e.target.closest('[data-rcode]'); if (rc) { e.stopPropagation(); st.code = st.code === rc.dataset.rcode ? '' : rc.dataset.rcode; relDraw(box); setTimeout(() => { const t = box.querySelector('.relcode'); if (t) t.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }, 30); return; }
  if (e.target.closest('.rmore')) { st.n += 20; relDraw(box); return; }
  if (e.target.closest('.rclose')) { st.code = ''; relDraw(box); return; }
}, true);
document.addEventListener('change', e => {
  const box = e.target.closest('.rel[data-id]'); if (!box) return; const st = relState(box.dataset.id);
  if (e.target.classList.contains('rf')) { const k = e.target.dataset.k; st[k] = k === 'min' ? +e.target.value : e.target.value; }
  else if (e.target.classList.contains('rfa')) st.ax[e.target.value] = e.target.checked;
  else return;
  st.n = 10; relDraw(box);
});
document.addEventListener('input', e => { if (!e.target.classList.contains('rfq')) return; const box = e.target.closest('.rel[data-id]'); const st = relState(box.dataset.id); st.q = e.target.value; st.n = 10;
  const pos = e.target.selectionStart; relDraw(box); const inp = box.querySelector('.rfq'); inp.focus(); inp.setSelectionRange(pos, pos); });

