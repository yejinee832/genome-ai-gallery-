# K-BDS 유전체 AI 갤러리 (시제품)

**사이트 바로가기: https://yejinee832.github.io/genome-ai-gallery-/**

K-BDS(국가 바이오 데이터 스테이션) 공개 데이터를 찾고, 고르고, 분석 도구에 바로 넣어 보는 흐름을 보여 주는 개인 시제품임. **K-BDS 공식 서비스가 아님.**

![첫 화면](docs/screenshots/home.jpg)

## 사이트에서 볼 수 있는 것

| 메뉴 | 안쪽 탭 | 내용 |
|---|---|---|
| 데이터 탐색 (모듈 1) | AI 에이전트 탐색, 데이터셋 둘러보기, K-BDS 전체 목록 | 연구 질문을 문장으로 넣으면 질병, 기법, 유전자, 데이터 유형을 뽑아 K-BDS 공개 과제 3,721개에서 찾고, 후보를 골라 추천과 요약을 보여 줌 (조건 추출은 규칙으로 흉내 낸 것, 실제 LLM 아님) |
| Human-Model 비교 (모듈 2) | 단계별 비교와 보완, 내 데이터 공간 | 5단계를 한 화면에 하나씩 보여 줌: 1) 환자 데이터 입력(질병, 아형, 주요 변이, 가진 데이터 층) 2) K-BDS에서 비슷한 아형의 모델(세포주, 오가노이드, PDX, 마우스) 찾기 3) 유전체 Reference(GRCh38, GRCm39)와 층별 비교 기준 시료 정하기 4) Reference 기준 모델 사이 차이 5) 환자 데이터에 없는 층을 모델로 채우기 (차이 값은 예시) |
| 기법과 AI 과제 | 실험 기법, AI 과제 | 실험 기법 5개와 이어지는 AI 과제 25개, 과제별 실행 데모 6개 |
| 분석 도구와 AI 모델 | 내 파일로 분석, 분석 도구, AI 모델 논문, 데이터에 맞는 논문, 결합 통계 | 카운트 표, 단일세포 행렬, VCF를 넣으면 브라우저 안에서 바로 분석하고 같은 설정의 R/Python 스크립트를 줌, 많이 쓰는 도구, AI 모델 논문 178편, K-BDS 데이터에 맞는 논문 추천, 메타분석과 디컨볼루션 데모 |
| 연관성 | | 두 데이터를 함께 쓸 만한지 매긴 연관성 점수와 논문 추천 점수의 계산 방법 |

홈 화면의 동그라미 연결도에서 범주(생물종, 시료 유형, 질병, 조직과 장기, 연구 성격, 파일 형식)를 누르면 그 범주의 데이터 표가 열림.

## K-BDS에서 찾기

![K-BDS에서 찾기](docs/screenshots/kbds.jpg)

2026-12-02에 K-BDS 공식 검색 Open API로 받은 목록을 사이트 안에 넣어 둔 것임. 실시간 연결은 아니고, 인증키나 제출자 개인 정보는 들어 있지 않음.

## 분석 데모 6개

각 AI 과제 페이지의 "이 과제 실행해 보기"를 누르면 열림. 유전자 이름, Ensembl ID, 좌표는 Ensembl 공개 주석에서 받은 실제 값임. "실제 데이터" 표시가 없는 점수와 호출 값은 계산하지 않은 보기용 예시 값임.

| 데모 | 도구 | 바로가기 |
|---|---|---|
| 스플라이싱 예측 | SpliceAI | [#/run](https://yejinee832.github.io/genome-ai-gallery-/#/run) |
| 변이 호출 | DeepVariant | [#/run-dv](https://yejinee832.github.io/genome-ai-gallery-/#/run-dv) |
| 처리 반응 예측 (차등 발현) | DESeq2 | [#/run-de](https://yejinee832.github.io/genome-ai-gallery-/#/run-de) |
| 세포 유형 분류 | Scanpy | [#/run-sc](https://yejinee832.github.io/genome-ai-gallery-/#/run-sc) |
| 접근성 피크 분류 | MACS | [#/run-pk](https://yejinee832.github.io/genome-ai-gallery-/#/run-pk) |
| 크로마틴 상태 나누기 (생쥐 GRCm39) | ChromHMM | [#/run-ch](https://yejinee832.github.io/genome-ai-gallery-/#/run-ch) |

| 스플라이싱 예측 | 변이 호출 |
|---|---|
| ![SpliceAI 데모](docs/screenshots/splice.jpg) | ![DeepVariant 데모](docs/screenshots/dv.jpg) |
| **차등 발현** (GEO 공개 파일로 실제 계산) | **세포 유형 분류** (GEO 공개 파일로 실제 계산) |
| ![DESeq2 데모](docs/screenshots/de.jpg) | ![Scanpy 데모](docs/screenshots/sc.jpg) |
| **접근성 피크** | **크로마틴 상태** |
| ![MACS 데모](docs/screenshots/pk.jpg) | ![ChromHMM 데모](docs/screenshots/ch.jpg) |

## 쓴 데이터

- K-BDS 공개 목록의 메타데이터 (공식 검색 Open API, 2026-12-02 받음)
- Ensembl 공개 주석 (GRCh38, 생쥐 GRCm39)
- NCBI GEO에 공개된 처리 파일 (GSE291852, GSE203099)의 요약 값
- 장예진의 시퀀싱 AI 모델 논문 DB (2026-12-11 내려받음)
- 과제와 기법 내용의 원본: 조혜인 선생님의 Genomic AI Data Gallery

환자 데이터나 개인 정보는 들어 있지 않음.

## 파일 구성

기능별로 파일을 나눠 둠. `index.html`이 아래 파일을 순서대로 불러오며, 순서는 `build/parts.txt`에 적혀 있음 (앞 파일의 함수와 값을 뒤 파일이 쓰므로 순서를 바꾸면 안 됨).

| 폴더 | 파일 | 내용 |
|---|---|---|
| (맨 위) | `index.html` | 화면 뼈대 (상단 메뉴, 본문 자리, 옆 창, 아래 문구)와 css, js 연결 |
| `css/` | `site.css` | 사이트 전체 스타일 |
| `js/data/` | `gallery-data.js` | 기법, AI 과제, 데이터셋 목록, K-BDS 공개 과제 목록 (약 4.3MB) |
| | `papers-data.js` | AI 모델 논문 DB(Notion 정리) 목록, 본문, 그림 정보 |
| `js/core/` | `helpers.js` | 여러 화면이 같이 쓰는 함수 (`$`, `esc`, `chip`, `rbar` 등) |
| | `menu.js` | 상단 메뉴 5개와 안쪽 탭 묶음 |
| | `router.js` | 주소 뒤 `#/...`를 보고 화면을 바꿈 (마지막에 불러옴) |
| `js/pages/` | `home.js` | 첫 화면과 동그라미 연결도 |
| | `techniques.js`, `tasks.js` | 실험 기법, AI 과제 페이지 |
| | `datasets.js` | 데이터셋 둘러보기와 데이터 카드 (버튼 3개: 연관 데이터, 논문, AI 과제) |
| | `kbds-search.js` | K-BDS 전체 목록 검색 |
| | `method-about.js` | 연관성 계산 방법, 출처와 안내 |
| `js/features/` | `related-data.js` | 연관성 점수 계산과 연관 데이터 표 |
| | `papers.js` | AI 모델 논문 목록, 논문 상세, 데이터에 맞는 논문 점수 |
| | `paper-recommend.js` | "데이터에 맞는 논문" 탭 화면 |
| `js/modules/` | `module1-explore.js` | 모듈 1. AI 에이전트 기반 데이터 탐색 |
| | `module2-match.js` | 모듈 2. Human-Model 비교 5단계 (예시 값 모드) |
| | `module2-hcmi.js` | 모듈 2. HCMI 공개 데이터 실제 값 모드 |
| `js/tools/` | `run-demo.js`, `deepvariant-demo.js`, `more-tool-demos.js` | 과제별 실행 데모 6개 |
| | `tools-stats-space.js` | 분석 도구, 결합 통계, 내 데이터 공간 |
| | `my-file-analysis.js` | 내 파일로 분석 (브라우저 안에서 계산) |
| `js/results/` | `deg-result.js`, `single-cell-result.js` | GEO 공개 파일로 실제 계산한 결과 화면 |
| `build/` | `bundle.py`, `parts.txt` | 위 파일을 다시 한 파일로 합침 |
| `figures/` | | 재사용이 허용된 논문 그림 (논문마다 저자와 라이선스는 사이트의 상세 화면에 표시) |
| `docs/screenshots/` | | 이 README에 쓴 화면 |
| (맨 위) | `.nojekyll` | GitHub Pages가 파일을 그대로 내보내게 함 |

### 한 파일로 합치기

메일로 보내거나 인터넷 없이 열 한 파일이 필요하면 저장소 맨 위 폴더에서 `python build/bundle.py`를 실행함. `dist/K-BDS_유전체_AI_갤러리_통합.html`이 만들어지며, 이 파일은 저장소에 올리지 않음(`.gitignore`). 논문 그림은 `figures/` 폴더를 함께 둬야 보임.

## 작성

장예진 (아주대학교), 2026-11 ~ 12
