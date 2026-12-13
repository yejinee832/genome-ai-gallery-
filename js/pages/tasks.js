// ================= TASKS =================
function taskTable(slugs) {
  return `<div class="rwrap"><table class="rt"><thead><tr>${TH('AI 과제')}${TH('기법')}${TH('필요한 산출물')}${TH('후보')}${TH('일치 정도')}</tr></thead><tbody>` +
    slugs.map(s => { const t = TASKS[s];
      return `<tr class="go" data-task="${s}"><td><b>${esc(t.ko)}</b><div class="en-o">${esc(t.en)}</div></td><td>${t.tech.map(k => TECH[k].name).join(', ')}</td><td>${t.outs.join(', ')}</td><td data-v="${t.cand.length}">${t.cand.length}</td>
      <td>${t.cand.length ? [...new Set(t.cand.map(c => c.fit))].map(f => `<span class="tag ${f}" style="margin:0 4px 0 0">${FIT[f]}</span>`).join('') : '<span class="small">후보 없음</span>'}</td></tr>`; }).join('') + '</tbody></table></div>';
}
function viewTasks() {
  return phero('<a href="#/">홈</a> / AI 과제', 'AI 과제 25개', '기법별 산출물로 풀 수 있는 예측 과제. 원본 사이트의 정의를 그대로 쓰고, 후보 데이터마다 연관 데이터 추천을 덧붙임.', srcNote('tasks/'))
  + `<div class="wrap"><div class="toolbar"><div class="tabs" id="ttabs">${[['all','전체'],...Object.entries(TECH).map(([k,v])=>[k,v.name])].map(([k,v],i)=>`<button class="tab ${i?'':'on'}" data-k="${k}">${esc(v)}</button>`).join('')}</div>
    <input type="text" id="tq" placeholder="과제 이름으로 찾기"><label><input type="checkbox" id="tcand"> 후보 데이터가 있는 과제만</label></div>
    ${apiBanner(true)}<div id="tlist"></div><div class="small" style="margin-top:6px">열 제목을 누르면 정렬, 행을 누르면 과제 상세로 이동함.</div></div>`;
}
function initTasks() {
  let tk = 'all';
  const draw = () => { const q = $('#tq').value.trim().toLowerCase();
    const ss = Object.keys(TASKS).filter(s => (tk==='all' || TASKS[s].tech.includes(tk)) && (!$('#tcand').checked || TASKS[s].cand.length) && (!q || (TASKS[s].ko+' '+TASKS[s].en).toLowerCase().includes(q)));
    $('#tlist').innerHTML = ss.length ? taskTable(ss) : '<div class="empty">조건에 맞는 과제가 없음</div>'; const tb = $('#tlist table'); if (tb) sortable(tb); };
  $$('#ttabs .tab').forEach(b => b.onclick = () => { tk = b.dataset.k; $$('#ttabs .tab').forEach(x => x.classList.toggle('on', x===b)); draw(); });
  $('#tq').addEventListener('input', draw); $('#tcand').addEventListener('change', draw); draw();
}
function miniCard(c, slug) {
  const d = DS(c.id);
  if (!d) { const x = G.extra[c.id] || {title:'', url:'#'};
    return `<div class="mini"><div class="ttl"><a class="id" href="${x.url}" target="_blank" rel="noopener">${c.id}</a><span class="tag ${c.fit}">${FIT[c.fit]}</span><h4>${esc(x.title)}</h4><div class="small">K-BDS 고유 번호(KAP 등)가 없는 외부 미러 데이터라 연관 데이터를 계산하지 않음. 원본 판단 기록은 아래에 있음.</div></div></div>`; }
  const others = Object.keys(d.tasks).filter(s => s !== slug);
  return `<div class="mini">
    <div class="ttl"><a class="id" href="${d.url}" target="_blank" rel="noopener">${d.id}</a><span class="acc ${d.access==='공개'?'o':'r'}">${d.access==='공개'?'공개':'제한'}</span><span class="tag ${c.fit}">${FIT[c.fit]}</span>
    <h4>${esc(d.title)}</h4><div class="chips">${d.codes.map(chip).join('')}</div>
    <div class="small" style="margin-top:6px">${d.issues ? `원본 조사의 메타데이터 메모: ${d.issues.map(esc).join(' / ')}` : 'K-BDS 목록에서 범주 번호를 자동으로 붙인 데이터'}</div>
    ${others.length ? `<div class="small" style="margin-top:4px">이 데이터를 쓰는 다른 과제 ${others.length}개: ${others.slice(0,6).map(taskLink).join('')}${others.length>6?' 외':''}</div>` : ''}
    <div class="acts"><a href="#/data/${d.id}">데이터 카드 보기</a></div>
    ${ctabs(d)}</div></div>`;
}
function viewTask(s) {
  const t = TASKS[s]; if (!t) return notFound();
  const secs = t.secs.slice(0, -1), cs = t.secs[t.secs.length - 1];
  const keys = Object.keys(TASKS), i = keys.indexOf(s);
  const box = (x, full) => `<div class="box ${full?'full':''}"><h3>${esc(x.ko)} <span class="en">${esc(x.h)}</span></h3><div class="orig-html">${x.html}</div></div>`;
  return phero(`<a href="#/">홈</a> / <a href="#/tasks">AI 과제</a> / ${esc(t.ko)}`, `${esc(t.ko)} <small>${esc(t.en)}</small>`, '',
    `<div class="pills">${t.tech.map(k => `<a class="pl" href="#/tech/${k}">${TECH[k].code} ${esc(TECH[k].name)}</a>`).join('')}${t.outs.map(o => `<span class="pl" style="background:transparent;color:#6b7280">${esc(o)}</span>`).join('')}</div>` + srcNote('tasks/' + s + '/'))
  + `<div class="wrap">
    <div class="qbox"><div class="k">과학적 질문</div><p>${esc(t.q)}</p><div class="en-o">${secs[0].html.replace(/<[^>]+>/g,'')}</div></div>
    ${s === 'splicing-prediction' ? demoBox() : s === 'variant-calling' ? dvBox() : s === 'treatment-response-prediction' ? deDemo() + deReal() : s === 'cell-type-classification' ? scDemo() + scReal() : s === 'accessibility-peak-classification' ? pkDemo() : s === 'chromatin-state-classification' ? chDemo() : runNote()}
    ${paperBox(s)}
    <div class="box"><h3>K-BDS 후보 데이터 ${t.cand.length}개 <span class="en">연관 데이터 표는 연관성 점수 순</span></h3>
      ${t.cand.length ? t.cand.map(c => miniCard(c, s)).join('') : '<div class="empty" style="margin-top:6px">2026-11-25 조사에서 맞는 K-BDS 데이터를 찾지 못함. 같은 환자의 치료 전후 쌍 시료가 필요한 과제임.</div>'}
      <details class="orig"><summary>원본 판단 기록 보기 (영어, 일치 근거, 필요한 처리, 빈 곳, 걸림돌, 규모)</summary><div class="orig-html">${cs.html}</div></details></div>
    <div class="sgrid" style="margin-top:14px">${secs.slice(1).map(x => box(x, x.h.startsWith('Input') || x.h.startsWith('Evaluation'))).join('')}
      <div class="box full"><h3>참고 문헌 <span class="en">원본 사이트의 확인 표시 포함</span></h3><div class="orig-html"><ul style="list-style:none;padding:0">${t.refs}</ul></div></div></div>
    <div class="toolbar" style="justify-content:space-between">${i>0?`<a class="tk" href="#/task/${keys[i-1]}">← ${esc(TASKS[keys[i-1]].ko)}</a>`:'<span></span>'}${i<keys.length-1?`<a class="tk" href="#/task/${keys[i+1]}">${esc(TASKS[keys[i+1]].ko)} →</a>`:''}</div>
  </div>`;
}

