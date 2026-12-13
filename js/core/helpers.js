const DB = G.db, TECH = G.tech, TASKS = G.tasks;
const TC = {'wgs-wes':'linear-gradient(135deg,#06b6d4,#3b82f6)','bulk-rna-seq':'linear-gradient(135deg,#3b82f6,#6366f1)','sc-rna-seq':'linear-gradient(135deg,#6366f1,#7c3aed)','atac-seq':'linear-gradient(135deg,#7c3aed,#c026d3)','chip-seq':'linear-gradient(135deg,#c026d3,#e11d48)'};
const FIT = {M:'처리 후 일치', P:'부분 일치'};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DS = id => DB.data.find(d => d.id === id);
const AX = ['2','3','4','5','6'];
const axset = (d,a) => d.codes.filter(c => c.split('.')[0] === a);
const names = (e,a) => axset(e,a).map(c => DB.codes[c]).join(', ');
const RK = {rep:'재현용', omx:'다중 오믹스', comb:'결합 통계 가능'};
const byOrig = (a,b) => !!a.auto - !!b.auto;
const rbar = s => `<span class="rsc"><i style="width:${s}%"></i></span><b class="rsn">${s}</b>`;
const rwhy = r => r.kinds.map(k => `<span class="rkind ${k}">${RK[k]}</span>`).join('') + r.why.map(w => `<span class="rwhy">${esc(w)}</span>`).join('');
const TH = l => `<th>${l}<span class="ar">↕</span></th>`;
const techOfCode = c => Object.keys(TECH).find(k => TECH[k].code === c);
const taskLink = s => `<a class="tk" href="#/task/${s}">${esc(TASKS[s].ko)}</a>`;
const chip = c => `<span class="chip" data-code="${c}" title="이 범주의 데이터 표 보기"><i>${c}</i>${DB.codes[c]}</span>`;
const nCand = new Set(Object.values(TASKS).flatMap(t => t.cand.map(c => c.id))).size;

function phero(crumb, title, sub, extra='') {
  return `<section class="phero"><div class="in"><div class="crumb">${crumb}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}${extra}</div></section>`;
}
const srcNote = path => `<span class="src">원본: 혜인선생님 사이트 <a href="https://genomic-ai-task-guide.chi0618.chatgpt.site/${path}" target="_blank" rel="noopener">${path ? path : '첫 화면'} ↗</a></span>`;

