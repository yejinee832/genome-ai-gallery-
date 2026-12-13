// ================= METHOD / ABOUT =================
function viewMethod() {
  const IC2 = (n, g) => `<div class="ic" style="background:${g}">${n}</div>`;
  return phero('<a href="#/">홈</a> / 연관성 점수', '연관성 점수 계산 방법', 'K-BDS에 등록된 데이터는 이미 검토를 거친 것이라 데이터마다 점수를 매기지 않음. 대신 두 데이터를 함께 쓸 만한지를 범주 번호로 0~100점으로 계산해 연관 데이터를 추천함. 지금 값은 범주 번호만으로 낸 시범 값임.')
  + `<div class="wrap" style="margin-top:20px"><div class="mgrid">
    <div class="mc">${IC2(1,'linear-gradient(135deg,#06b6d4,#3b82f6)')}<h6>같은 대상 40점</h6><p>조직과 장기가 같으면 <code>25</code>, 질병이 같으면 <code>15</code>. 생물종이 서로 다르면 다른 항목과 상관없이 <code>0점</code></p></div>
    <div class="mc">${IC2(2,'linear-gradient(135deg,#3b82f6,#6366f1)')}<h6>기법 20점</h6><p>같은 기법 <code>20</code>, 조직이 같고 기법이 다르면 <code>15</code> (다중 오믹스로 묶을 수 있음)</p></div>
    <div class="mc">${IC2(3,'linear-gradient(135deg,#6366f1,#7c3aed)')}<h6>시료 유형 10점</h6><p>환자 조직끼리, 오가노이드끼리, 세포주끼리처럼 시료 유형이 같으면 <code>10</code></p></div>
    <div class="mc">${IC2(4,'linear-gradient(135deg,#7c3aed,#a855f7)')}<h6>연구 성격 10점</h6><p>둘 다 처리 실험이거나 둘 다 질병 모델처럼 연구 성격이 같으면 <code>10</code></p></div>
    <div class="mc">${IC2(5,'linear-gradient(135deg,#16a34a,#22c55e)')}<h6>결합 통계 20점</h6><p>생물종과 기법이 같고, 같은 질병이나 같은 비교 설계(질병 모델, 처리 실험)가 있으면 <code>20</code></p></div>
  </div>
  <div class="box"><h3>추천 종류</h3><div style="margin-bottom:6px">${rwhy({kinds:['rep','omx','comb'], why:[]})}</div><ul style="margin:0;padding-left:18px"><li><b>재현용</b>: 같은 기법이고 조직이나 질병이 같음. 내 결과가 다른 데이터에서도 나오는지 볼 때 씀.</li><li><b>다중 오믹스</b>: 같은 조직을 다른 기법으로 잼 (예: RNA-seq와 ATAC-seq). 발현 변화와 조절 부위를 함께 볼 때 씀.</li><li><b>결합 통계 가능</b>: 같은 기법, 같은 비교로 묶여 <a class="tlink" href="#/stats/meta">메타분석</a>에 함께 넣을 수 있음.</li></ul></div>
  <div class="box"><h3>논문 추천 점수</h3><p style="margin:0 0 8px">K-BDS 데이터마다 관련 있는 AI 모델 논문을 ${PAPERS.length}편 중에서 골라 100점 만점으로 매김.</p><div class="rwrap"><table class="rt st"><thead><tr><th>항목</th><th>점수</th><th>계산</th></tr></thead><tbody>
    <tr><td><b>실험 기법</b></td><td>40</td><td>데이터의 기법 번호(5.1~5.5)와 논문의 기법이 같으면 40점. 다르면 추천하지 않음</td></tr>
    <tr><td><b>AI 과제</b></td><td>25</td><td>데이터로 할 수 있는 과제와 논문의 과제가 하나라도 같으면 25점</td></tr>
    <tr><td><b>적용 구분</b></td><td>15</td><td>논문 DB의 구분이 직접 대응이면 15점, 관련 모델이면 8점, 설계 근거면 3점</td></tr>
    <tr><td><b>대상</b></td><td>10</td><td>마우스 데이터이고 논문에 마우스가 나오면 5점, 암 데이터이고 논문에 암이 나오면 5점</td></tr>
    <tr><td><b>최신성</b></td><td>10</td><td>동료평가를 거친 논문이면 5점, 2024년 이후 논문이면 5점</td></tr></tbody></table></div>
    <p class="small" style="margin:8px 0 0">점수가 같으면 최근 논문을 먼저 둠. 입력 파일은 꼬리표로만 보여 주고 점수에는 넣지 않음. K-BDS 목록의 파일 종류가 "시퀀싱 원시 데이터" 정도로만 나뉘어 있기 때문임. 마우스와 암은 논문의 제목, 하는 일, 적용 한계에 그 단어가 있는지만 본 것이라 틀릴 수 있음.</p></div>
  <div class="box"><h3>화면에서 쓰는 곳</h3><p style="margin:0">데이터 카드 아래의 "추천 연관 데이터" 버튼을 누르면 기본 40점 이상을 점수 높은 순으로 보여 주고 이유 꼬리표를 붙임. 같은 논문이나 같은 기관 점수도 넣을 만하지만, K-BDS 공개 목록에 그 정보가 거의 없어 지금은 뺌.</p></div>
  <div class="box"><h3>범주 번호 <span class="en">설명용 초안</span></h3><div class="rwrap"><table class="rt st"><thead><tr><th>축</th><th>쓰인 번호</th></tr></thead><tbody>${Object.entries(DB.axes).map(([a,n]) => `<tr><td><b>${a}. ${n}</b></td><td>${Object.keys(DB.codes).filter(c => c.split('.')[0]===a).map(chip).join(' ')}</td></tr>`).join('')}</tbody></table></div><div class="small" style="margin-top:6px">4.1 간, 5.6 DNA 메틸화 같은 번호는 K-BDS 공개 목록에 자동으로 번호를 붙이면서 더함. 아주대병원 데이터가 들어오면 항목을 더 늘릴 예정임.</div></div></div>`;
}
function viewAbout() {
  return phero('<a href="#/">홈</a> / 출처와 안내', '출처와 안내', '이 사이트는 혜인선생님 사이트를 바탕으로 K-BDS 데이터 탐색 기능을 붙여 본 시제품임.')
  + `<div class="wrap"><div class="kpanel"><div class="ktitle"><h2>전체 흐름</h2></div><div class="ovwrap">${G.ovw}</div></div><div class="box"><h3>원본</h3><p style="margin:0">조혜인 선생님, <a href="https://genomic-ai-task-guide.chi0618.chatgpt.site/" target="_blank" rel="noopener">Genomic AI Data Gallery</a>. 기법 5개의 설명과 산출물, 파일 형식, AI 과제 25개의 정의와 평가 고려 사항, 참고 문헌, K-BDS 후보 데이터 판단 기록(2026-11-25 조사)을 가져옴. 영어 원문은 고치지 않고 그대로 보여 줌.</p></div>
  <div class="box"><h3>원본과 이 사이트의 차이</h3><div class="rwrap"><table class="cmp"><thead><tr><th>항목</th><th>원본 사이트</th><th>이 사이트</th></tr></thead><tbody>
    <tr><td>언어</td><td>영어</td><td>한국어 요약과 과제 이름을 더하고 영어 원문은 함께 보여 줌</td></tr>
    <tr><td>시작점</td><td>기법에서 과제로</td><td>기법, 과제, 데이터셋 어느 쪽에서도 시작하는 통합 검색</td></tr>
    <tr><td>데이터 묶기</td><td>과제마다 후보 데이터 나열</td><td>6개 축 범주 번호로 데이터를 묶고, 범주별 데이터 표를 띄움</td></tr>
        <tr><td>데이터 간 관계</td><td>없음</td><td>연관성 점수(0~100)로 연관 데이터를 추천하고, 재현용, 다중 오믹스, 결합 통계 가능으로 나눔</td></tr>
    <tr><td>과제와 데이터 연결</td><td>과제 페이지 안의 후보 목록</td><td>과제에서 데이터 카드로, 데이터에서 다른 과제로 양방향 이동</td></tr>
    <tr><td>과제 실행</td><td>없음 (안내만)</td><td>실행 흐름 데모. 실제 실행은 K-BDS API와 모델 서버가 생겨야 가능</td></tr>
    <tr><td>분석 도구와 통계</td><td>없음</td><td>많이 쓰는 도구 모음, 결합 통계 분석 데모 2개 (VarNexus의 MR과 공동 위치 분석 결합에서 착안)</td></tr>
    <tr><td>내 데이터</td><td>없음</td><td>내 데이터 공간 데모 (UCSC Genome Browser의 HubSpace 참고)</td></tr>
  </tbody></table></div></div>
  ${apiBanner()}
  <div class="box"><h3>주의할 점</h3><ul style="margin:0;padding-left:18px"><li>K-BDS 공식 서비스가 아님.</li><li>연관성 점수는 범주 번호만으로 계산한 시범 값이며, K-BDS가 공식으로 매긴 값이 아님.</li><li>후보 데이터는 공개 메타데이터만 보고 고른 것이며, 내려받거나 처리해서 확인한 것이 아님 (원본 사이트의 안내와 같음).</li><li>범주 번호는 「K-BDS 활용 프로젝트 제안」 문서의 설명용 초안임.</li></ul></div>
  <div class="box"><h3>만든 사람</h3><p style="margin:0">원본: 조혜인. 통합과 추가 기능: 장예진 (2026-11-28). 화면은 K-BDS 사이트 스타일을 따르고, CTD의 동그라미 연결도와 연관 데이터 표, CircaVal 그래픽 초록의 흐름 배치를 참고함.</p></div></div>`;
}
function notFound() { return phero('<a href="#/">홈</a>', '페이지를 찾을 수 없음', '주소를 다시 확인하세요.'); }

