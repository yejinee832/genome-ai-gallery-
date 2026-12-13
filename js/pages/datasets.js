// ================= DATASETS =================
function viewData() {
  return phero('<a href="#/">홈</a> / 데이터셋', '데이터셋 둘러보기', `원본 사이트가 과제 후보로 조사한 K-BDS 데이터셋 11개와, K-BDS 공개 목록에서 가져와 범주 번호를 자동으로 붙인 과제 ${DB.data.filter(d => d.auto).length}개. 범주로 거르고, 범주 칩을 누르면 같은 범주의 데이터 표가 열림.`)
  + `<div class="wrap" style="margin-top:18px"><div class="layout"><aside>
      <h3>찾기</h3><input type="text" id="dq" placeholder="ID, 제목, 범주" style="width:100%;padding:7px 9px;border:1px solid var(--line);border-radius:8px;font:13px var(--sans)">
      <h3>출처</h3><select id="dsrc"><option value="">전체</option><option value="s">원본 조사 11개</option><option value="a">K-BDS 목록 자동 부여</option></select>
      <h3>접근</h3><label><input type="checkbox" id="openOnly"> 공개 데이터만</label>
      <div id="axisFilters"></div>
      <h3>정렬</h3><select id="sort"><option value="orig">원본 조사 먼저</option><option value="id">ID 순</option><option value="tasks">AI 과제 많은 순</option></select>
      <button class="reset" id="reset">조건 지우기</button></aside>
    <main><div class="bar0"><div class="count" id="count"></div></div><div id="list"></div></main></div></div>`;
}
function initData(focus) {
  $('#axisFilters').innerHTML = AX.map(a => { const used = [...new Set(DB.data.flatMap(d => axset(d,a)))].sort();
    return `<h3>${a}. ${DB.axes[a]}</h3><select class="ax" data-a="${a}"><option value="">전체</option>${used.map(c => `<option value="${c}">${c} ${DB.codes[c]}</option>`).join('')}</select>`; }).join('');
  ['#dq','#openOnly','#sort','#dsrc'].forEach(s => $(s).addEventListener('input', () => { DN = 30; renderData(); }));
  $$('.ax').forEach(x => x.addEventListener('change', renderData));
  $('#reset').onclick = () => { $('#dq').value=''; $('#dsrc').value=''; $('#openOnly').checked = false; $$('.ax').forEach(x => x.value = ''); renderData(); };
  renderData();
  if (focus) setTimeout(() => jump(focus), 60);
}
let DN = 30;
function renderData() {
  const q = $('#dq').value.trim().toLowerCase(), axs = $$('.ax').map(x => x.value).filter(Boolean), src = $('#dsrc').value;
  let rows = DB.data.filter(d => (!src || (src === 'a') === !!d.auto) && (!$('#openOnly').checked || d.access==='공개') && axs.every(c => d.codes.includes(c)) && (!q || (d.id+' '+d.title+' '+d.codes.map(c=>c+' '+DB.codes[c]).join(' ')).toLowerCase().includes(q)));
  const s = $('#sort').value;
  rows.sort((a,b) => s==='id' ? a.id.localeCompare(b.id) : s==='tasks' ? Object.keys(b.tasks).length - Object.keys(a.tasks).length : byOrig(a,b));
  $('#count').innerHTML = `전체 ${DB.data.length}개 중 <b>${rows.length}개</b>`;
  $('#list').innerHTML = rows.length ? rows.slice(0, DN).map(card).join('') + (rows.length > DN ? `<div style="text-align:center;margin:10px 0"><button class="reset" id="dmore" style="width:auto;padding:6px 16px">더 보기 (${rows.length - DN}개 남음)</button></div>` : '') : '<div class="empty">조건에 맞는 데이터셋이 없음. 범주 조건을 줄여 보세요.</div>';
  const mb = $('#dmore'); if (mb) mb.onclick = () => { DN += 30; renderData(); };
}
function ctabs(d) {
  const np = dTechs(d).length ? papersFor(d).length : 0, nt = Object.keys(d.tasks).length;
  return `<div class="ctabs" role="tablist">${[['rel', '추천 연관 데이터', relCount(d)], ['pap', '추천 AI 모델 논문', np], ['task', '쓸 수 있는 AI 과제', nt]].map(([k, l, n]) => `<button class="ctab" type="button" role="tab" aria-selected="false" data-ct="${k}" data-id="${d.id}">${l} <b>${n}</b></button>`).join('')}<span class="small">누르면 아래에 표가 열림. 한 번 더 누르면 닫힘</span></div>
  <div class="rel cpan" id="r-${d.id}" data-id="${d.id}" hidden></div>
  <div class="cpan" id="pp-${d.id}" hidden></div>
  <div class="cpan" id="pt-${d.id}" hidden></div>`;
}
function card(d) {
  return `<div class="card" id="c-${d.id}">
  <div class="top">
  <div class="ttl"><a class="id" href="${d.url}" target="_blank" rel="noopener">${d.id}</a><span class="acc ${d.access==='공개'?'o':'r'}">${d.access==='공개'?'공개':'제한'}</span>${d.auto ? '<span class="acc" style="background:#fef3c7;color:#92400e">자동 부여</span>' : ''}${REALMAP[d.id] ? `<a class="acc" style="background:#dcfce7;color:#166534" href="#/${REALMAP[d.id]}">실제 분석 결과 있음</a>` : ''}<h4>${esc(d.title)}</h4>${d.access==='공개' ? '' : `<div class="small">${esc(d.access)}</div>`}</div></div>
  <div class="chips">${d.codes.map(chip).join('')}</div>
  <div class="grid">
    ${d.auto ? `<div class="sec"><h5>자동 부여 근거</h5><ul>${d.codes.map(c => `<li>${c} ${DB.codes[c]} ← "${esc(d.why[c])}"</li>`).join('')}${d.miss.length ? `<li class="small">제목과 설명에서 못 찾은 축: ${d.miss.map(a => DB.axes[a]).join(', ')}</li>` : ''}</ul><div class="small">K-BDS Open API로 받은 제목(영문, 국문)과 설명, 공개 목록의 데이터 유형${d.dtype ? `(${esc(d.dtype.replace(/:/g,' ').replace(/[|]/g,', '))})` : ''}에서 단어 규칙으로 붙인 값이라 틀릴 수 있음. 근거 앞의 "설명:"은 과제 설명에서 찾은 것. 등록 ${esc(d.date)}</div></div>` : `<div class="sec"><h5>원본 조사의 메타데이터 메모</h5><ul>${d.issues.map(i => `<li>${esc(i)}</li>`).join('')}</ul><div class="small">${esc(d.link_note)} (원본 사이트 조사 기준)</div></div>`}
  </div>
  ${ctabs(d)}</div>`;
}
// 카드 아래 탭: 추천 AI 모델 논문 표
function precTable(d) {
  if (!dTechs(d).length) return '<div class="small">실험 기법 번호(5.1~5.5)가 없어 추천할 수 없음</div>';
  const rs = papersFor(d), top = rs.slice(0, 10);
  return `<p class="small" style="margin:0 0 6px">같은 실험 기법의 논문 ${rs.length}편 중 점수가 높은 ${top.length}편. 행을 누르면 Notion 논문 DB에 정리한 논문 상세가 열림. <a class="tlink" href="#/method">점수 계산 방법</a></p><div class="rwrap"><table class="rt"><thead><tr>${TH('모델')}${TH('점수')}${TH('추천 이유와 입력')}${TH('연도')}</tr></thead><tbody>${top.map(r => `<tr data-paper="${r.p.n}"><td><button class="pm" type="button">${esc(r.p.m)}</button><div class="small">${esc(r.p.d)}</div></td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}${ptags(r)}</td><td>${r.p.y}</td></tr>`).join('')}</tbody></table></div>${rs.length > 10 ? `<div style="margin-top:6px"><a class="tlink" href="#/prec/${d.id}">${rs.length}편 전체는 "데이터에 맞는 논문"에서 보기</a></div>` : ''}`;
}
// 카드 아래 탭: 쓸 수 있는 AI 과제 표
function cardTasks(d) {
  const ts = Object.entries(d.tasks); if (!ts.length) return '<div class="small">이어지는 AI 과제가 없음</div>';
  const tech = d.codes.map(techOfCode).filter(Boolean);
  return `<div class="rwrap"><table class="rt"><thead><tr>${TH('AI 과제')}${TH('이 데이터와 맞는 정도')}${TH('관련 AI 모델 논문')}</tr></thead><tbody>${ts.map(([t, l]) => `<tr data-task="${t}"><td><a class="tlink" href="#/task/${t}">${esc(TASKS[t].ko)}</a></td><td><span class="tag ${l}">${FIT[l]}</span></td><td data-v="${PAPERS.filter(p => p.tk.includes(t)).length}">${PAPERS.filter(p => p.tk.includes(t)).length}편</td></tr>`).join('')}</tbody></table></div>${d.auto ? '<p class="small">기법 번호로 추정한 과제라 틀릴 수 있음.</p>' : ''}${tech.length ? `<div class="small" style="margin-top:4px">기법 안내: ${tech.map(k => `<a class="tlink" href="#/tech/${k}">${esc(TECH[k].name)}</a>`).join(', ')}</div>` : ''}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.ctab'); if (!b) return;
  const id = b.dataset.id, k = b.dataset.ct, d = DS(id), was = b.classList.contains('on');
  const pans = {rel: document.getElementById('r-' + id), pap: document.getElementById('pp-' + id), task: document.getElementById('pt-' + id)};
  b.parentElement.querySelectorAll('.ctab').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
  Object.values(pans).forEach(p => p.hidden = true);
  if (was) return;
  b.classList.add('on'); b.setAttribute('aria-selected', 'true');
  const p = pans[k];
  if (k === 'rel') relDraw(p);
  else { p.innerHTML = k === 'pap' ? precTable(d) : cardTasks(d); p.querySelectorAll('table.rt').forEach(sortable); }
  p.hidden = false;
});
function jump(id) {
  if (!$('#list')) { location.hash = '#/data/' + id; return; }
  let el = document.getElementById('c-' + id); if (!el) { $('#reset').click(); $('#dq').value = id; renderData(); el = document.getElementById('c-' + id); }
  if (!el) return; el.scrollIntoView({behavior:'smooth'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1500);
}

