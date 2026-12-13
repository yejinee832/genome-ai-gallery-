// ================= TECHNIQUES =================
function viewTechs() {
  return phero('<a href="#/">홈</a> / 실험 기법', '실험 기법', '다섯 가지 시퀀싱 기법과 그 산출물. 번호는 이 사이트의 "5. 실험 기법" 범주 번호임.') + `<div class="wrap" style="margin-top:20px">${techGrid()}</div>`;
}
function viewTech(k) {
  const t = TECH[k]; if (!t) return notFound();
  const ds = DB.data.filter(d => d.codes.includes(t.code)).sort(byOrig);
  const tasks = [...new Set(t.rows.flatMap(r => r.tasks))];
  return phero(`<a href="#/">홈</a> / <a href="#/techs">실험 기법</a> / ${esc(t.name)}`, `${esc(t.name)} <small>범주 ${t.code}</small>`, esc(t.lead),
    `<div class="pills">${Object.entries(TECH).map(([x,v]) => `<a class="pl" href="#/tech/${x}" style="${x===k?'background:#eef4ff;border-color:#1a6fe0;color:#1a6fe0':''}">${esc(v.name)}</a>`).join('')}</div>` + srcNote('techniques/' + k + '/'))
  + `<div class="wrap">
    <div class="box"><h3>무엇을 재는가</h3><p style="margin:0">${esc(t.desc)}</p>
      <details class="orig"><summary>원문 보기 (영어)</summary><div>${t.paras.map(p => `<p>${esc(p)}</p>`).join('')}</div></details></div>
    <div class="box"><h3>산출물과 파일 형식 <span class="en">Outputs and formats</span></h3>
      <div class="rwrap"><table class="rt st"><thead><tr><th>산출물</th><th>담긴 정보</th><th>파일 형식</th><th>단계</th><th>이어지는 AI 과제</th></tr></thead><tbody>
      ${t.rows.map(r => `<tr><td><b>${esc(r.ko)}</b><div class="en-o">${esc(r.en)}</div></td><td>${esc(r.tells)}<div class="en-o">${esc(r.tells_en)}</div></td>
        <td>${r.formats.map((f,i) => `<span class="fmt" data-t="${k}" data-r="${r.id}" data-i="${i}">${esc(f.l)}</span>`).join('')}</td>
        <td><span class="stage ${r.analysis?'a':'p'}">${r.analysis?'분석 결과':'처리 결과'}</span></td>
        <td>${r.tasks.map(taskLink).join('')}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="small" style="margin-top:6px">파일 형식을 누르면 설명과 표준 문서가 옆에 열림. "단계"는 원본 사이트의 구분을 따름 (처리 결과는 리드를 정리한 값, 분석 결과는 그 값을 해석해 얻은 결과).</div></div>
    <div class="box"><h3>이 기법의 K-BDS 데이터 <span class="new" style="font:700 10px var(--sans);color:#fff;background:linear-gradient(135deg,#06b6d4,#6366f1);border-radius:4px;padding:1px 6px">NEW</span></h3>
      <p class="small" style="margin:0 0 6px">범주 ${t.code}에 속한 데이터 ${ds.length}개. 행을 누르면 데이터 카드로 이동함.</p>
      ${ds.length ? dataTable(ds) : '<div class="small">아직 없음</div>'}</div>
    <div class="box"><h3>연결된 AI 과제 ${tasks.length}개</h3>${taskTable(tasks)}</div>
    <div class="box"><h3>이 기법의 AI 모델 논문</h3><a class="tlink" href="#/papers/${k}">${esc(t.name)} 자료를 쓰는 모델 논문 ${PAPERS.filter(p => p.s.includes(k)).length}편 보기 →</a></div>
  </div>`;
}
function dataTable(rows) {
  return `<div class="rwrap"><table class="rt"><thead><tr>${TH('ID')}${TH('데이터')}${TH('시료 유형')}${TH('조직과 장기')}${TH('연구 성격')}${TH('AI 과제')}${TH('접근')}</tr></thead><tbody>` +
    rows.map(d => `<tr data-go="${d.id}"><td class="mono">${d.id}</td><td>${esc(d.title)}</td><td>${names(d,'2')}</td><td>${names(d,'4')}</td><td>${names(d,'6')}</td><td data-v="${Object.keys(d.tasks).length}">${Object.keys(d.tasks).length}</td><td>${d.access==='공개'?'공개':'제한'}</td></tr>`).join('') + '</tbody></table></div>';
}

