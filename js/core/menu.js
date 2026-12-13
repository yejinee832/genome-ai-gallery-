// ================= 메뉴 묶음 (상단 메뉴 5개 + 안쪽 탭) =================
const GROUPS = [
  {r:'explore', t:'데이터 탐색', tabs:[['explore','AI 에이전트 탐색'],['data','데이터셋 둘러보기'],['kbds','K-BDS 전체 목록']]},
  {r:'match', t:'Human-Model 비교', tabs:[['match','단계별 비교와 보완'],['space','내 데이터 공간']]},
  {r:'techs', t:'기법과 AI 과제', tabs:[['techs','실험 기법'],['tasks','AI 과제']]},
  {r:'tools', t:'분석 도구와 AI 모델', tabs:[['analyze','내 파일로 분석'],['tools','분석 도구'],['papers','AI 모델 논문'],['prec','데이터에 맞는 논문'],['stats','결합 통계']]},
  {r:'method', t:'연관성', tabs:[]}];
const GROUP_OF = {explore:'explore', data:'explore', kbds:'explore', match:'match', space:'match', techs:'techs', tech:'techs', tasks:'techs', task:'techs', run:'techs', 'run-dv':'techs', 'real-de':'techs', 'real-sc':'techs', tools:'tools', analyze:'tools', papers:'tools', stats:'tools', prec:'tools', method:'method'};
function subnav(r) {
  const g = GROUPS.find(x => x.r === (GROUP_OF[r] || (RUNMAP[r] ? 'techs' : ''))); if (!g || !g.tabs.length) return '';
  const cur = {tech:'techs', task:'tasks', run:'tasks', 'run-dv':'tasks', 'real-de':'tasks', 'real-sc':'tasks', prec:'prec'}[r] || (RUNMAP[r] ? 'tasks' : r);
  return `<div class="subnav"><div class="in"><b>${g.t}</b>${g.tabs.map(([k, l]) => `<a href="#/${k}" class="${k === cur ? 'on' : ''}">${l}</a>`).join('')}</div></div>`;
}

