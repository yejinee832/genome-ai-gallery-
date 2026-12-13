// ================= router =================
const RUNMAP = {'run-de':'treatment-response-prediction','run-sc':'cell-type-classification','run-pk':'accessibility-peak-classification','run-ch':'chromatin-state-classification'};
function route() {
  closeDrawer();
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const r = p[0] || '';
  const V = $('#view'); document.body.classList.toggle('sub', r !== '');
  if (r === '') { V.innerHTML = viewHome(); initHome(); }
  else if (r === 'explore') { V.innerHTML = viewExplore(); initExplore(); }
  else if (r === 'match') { V.innerHTML = viewMatch(); initMatch(); }
  else if (r === 'prec') { V.innerHTML = viewPrec(); initPrec(p[1]); }
  else if (r === 'techs') V.innerHTML = viewTechs();
  else if (r === 'tech') V.innerHTML = viewTech(p[1]);
  else if (r === 'tasks') { V.innerHTML = viewTasks(); initTasks(); }
  else if (r === 'task') V.innerHTML = viewTask(p[1]);
  else if (r === 'run') { V.innerHTML = viewTask('splicing-prediction'); setTimeout(() => $('#demo').scrollIntoView(), 30); }
  else if (r === 'run-dv') { V.innerHTML = viewTask('variant-calling'); setTimeout(() => $('#demo').scrollIntoView(), 30); }
  else if (r === 'real-sc') { V.innerHTML = viewTask('cell-type-classification'); setTimeout(() => $('#screal').scrollIntoView(), 30); }
  else if (r === 'real-de') { V.innerHTML = viewTask('treatment-response-prediction'); setTimeout(() => $('#real').scrollIntoView(), 30); }
  else if (RUNMAP[r]) { V.innerHTML = viewTask(RUNMAP[r]); setTimeout(() => $('#demo').scrollIntoView(), 30); }
  else if (r === 'data') { V.innerHTML = viewData(); initData(p[1]); }
  else if (r === 'method') V.innerHTML = viewMethod();
  else if (r === 'analyze') { V.innerHTML = viewAnalyze(); initAnalyze(); }
  else if (r === 'tools') V.innerHTML = viewTools();
  else if (r === 'stats') V.innerHTML = viewStats(p[1]);
  else if (r === 'space') { V.innerHTML = viewSpace(); initSpace(); }
  else if (r === 'kbds') { V.innerHTML = viewKbds(); initKbds(); }
  else if (r === 'papers') { V.innerHTML = viewPapers(); initPapers(p[1]); }
  else if (r === 'about') V.innerHTML = viewAbout();
  else V.innerHTML = notFound();
  if (r) V.insertAdjacentHTML('afterbegin', subnav(r));
  $$('#view table.rt').forEach(sortable);
  const nav = GROUP_OF[r] || (RUNMAP[r] ? 'techs' : r);
  $$('#mainnav a').forEach(a => a.classList.toggle('on', a.dataset.r === nav));
  if (!(r === 'data' && p[1])) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
