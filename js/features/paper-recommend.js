// ================= 데이터에 맞는 AI 모델 논문 (분석 도구와 AI 모델 안의 탭) =================
function viewPrec() {
  return phero('<a href="#/">홈</a> / <a href="#/tools">분석 도구와 AI 모델</a> / 데이터에 맞는 논문', '데이터에 맞는 AI 모델 논문', 'K-BDS 데이터를 하나 고르면 AI 모델 논문 178편 가운데 같은 기법, 같은 과제의 논문을 점수 순으로 추천함.')
  + `<div class="wrap"><div class="box" style="margin-top:16px"><h3>데이터 고르기</h3><input id="prq" placeholder="과제 번호나 제목 (예: KAP230667, pancreatic, 대장)" style="width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font:14px var(--sans)"><div id="prl" style="margin-top:8px"></div></div><div id="prr"></div></div>`;
}
function initPrec(id) {
  const show = d => { const rs = papersFor(d), top = rs.slice(0, 15);
    $('#prr').innerHTML = `<div class="box"><h3>${esc(d.id)} <span class="en">${esc(d.title)}</span></h3><div class="chips">${d.codes.map(chip).join('')}</div>
      ${dTechs(d).length ? `<p class="small">같은 실험 기법의 논문 ${rs.length}편 중 상위 ${top.length}편. 행을 누르면 논문 상세. <a class="tlink" href="#/method">점수 계산 방법</a></p><div class="rwrap"><table class="rt"><thead><tr>${TH('모델')}${TH('점수')}${TH('추천 이유와 입력')}${TH('연도')}</tr></thead><tbody>${top.map(r => `<tr data-paper="${r.p.n}"><td><b>${esc(r.p.m)}</b><div class="small">${esc(r.p.d)}</div></td><td data-v="${r.score}" style="white-space:nowrap">${rbar(r.score)}</td><td>${rwhy(r)}${ptags(r)}</td><td>${r.p.y}</td></tr>`).join('')}</tbody></table></div>` : '<div class="small" style="margin-top:8px">실험 기법 번호(5.1~5.5)가 없어 추천할 수 없음. 다른 데이터를 골라 보세요.</div>'}</div>`;
    $$('#prr table.rt').forEach(sortable); };
  const list = () => { const q = $('#prq').value.trim().toLowerCase();
    const ds = DB.data.filter(d => dTechs(d).length && (!q || (d.id + ' ' + d.title + ' ' + qText(d.id)).toLowerCase().includes(q))).sort(byOrig).slice(0, 12);
    $('#prl').innerHTML = ds.map(d => `<button class="pl prp" data-id="${d.id}" style="background:#eef4ff;color:#1a4fa0;border-color:#cfe0fb;margin:2px">${d.id} ${esc(d.title.slice(0, 40))}</button>`).join('') || '<span class="small">맞는 데이터가 없음</span>';
    $$('.prp').forEach(b => b.onclick = () => show(DS(b.dataset.id))); };
  $('#prq').addEventListener('input', list); list(); show(DS(id) || DS('KAP230667'));
}

