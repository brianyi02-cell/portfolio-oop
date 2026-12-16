# 개인 포트폴리오 객체지향 개선 과제

## 1. 개선 목적 및 실행 방법

기존 포트폴리오의 학업 프로젝트 4개와 자기소개, 기술 소개, 카드 디자인을 유지하면서 제목·설명·기술 검색과 검색 조건 초기화 기능을 추가했다. 기존에는 `Portfolio`가 목록 보관, 분야 필터링, 화면 출력까지 담당했고 버튼 이벤트는 클래스 밖에서 처리했다. 개선 후에는 원본 목록, 검색 조건, 표시, 사용자 요청 처리의 책임을 각각 분리했다.

- 실행: `index.html`, `style.css`, `script.js`를 같은 폴더에 두고 `index.html`을 브라우저에서 열면 된다. 별도 서버나 라이브러리는 필요 없다.
- 게시: 새 public 저장소의 루트에 압축을 푼 파일을 올리고 Settings → Pages → Deploy from a branch → main / (root) → Save를 선택한다.
- 비교: [기존 HTML](before/index.html), [기존 CSS](before/style.css), [기존 JS](before/script.js)는 1차 과제에서 보관된 원본이다. 개선 파일은 [HTML](index.html), [CSS](style.css), [JS](script.js)이다.

## 2. 주요 객체 및 협력

| 객체 | 관리하는 상태 | 책임 및 주요 메서드 |
|---|---|---|
| Project | 제목, 설명, 기술 | 필수 정보 검증, `matches()`로 검색어 일치 판단 |
| AnalysisProject / CodingProject | 부모 객체의 정보 | 분야와 표시 문구를 재정의 |
| ProjectCatalog | 프로젝트 원본 목록 | `add()` 등록 및 중복 검증, `find()` 조건에 맞는 새 배열 반환 |
| SearchCriteria | 검색어, 분야 | `setQuery()`, `setCategory()`, `reset()`, `matches()`로 조건 관리 |
| ProjectView | 목록 및 개수 DOM 요소 | `render()`로 카드·개수·빈 결과 표시 |
| PortfolioController | 위 객체 및 입력 요소 참조 | 이벤트를 받아 조건을 바꾸고 `refresh()`로 협력 연결 |

사용자가 Python을 입력한 뒤 프로그래밍·DB 필터를 선택하면 Controller가 SearchCriteria에 변경을 요청한다. Catalog는 각 프로젝트가 조건에 맞는지 SearchCriteria에 확인하고, SearchCriteria는 프로젝트의 분야와 `Project.matches()` 결과를 함께 검사한다. Controller는 결과를 View에 전달하여 카드와 개수를 갱신한다.

```
사용자 → PortfolioController → SearchCriteria (조건 변경)
                  ↓
          ProjectCatalog.find(criteria)
                  ↓
       SearchCriteria.matches(project)
                  ↓
            Project.matches(query)
                  ↓ (검색 결과 반환)
          PortfolioController → ProjectView.render()
```

## 3. 설계 결정과 규칙

**결정 1. 원본 목록과 조건을 분리:** ProjectCatalog의 private 배열과 SearchCriteria의 private 필드로 상태를 캡슐화했다. 검색은 `filter()`로 새 배열을 반환하므로 원본 목록을 바꾸지 않는다. 빈 제목, 중복 제목(대소문자 무시), 지원하지 않는 분야는 거부하며, 검증 후 상태를 변경하기 때문에 잘못된 요청 후 기존 값이 유지된다. 검색어는 앞뒤 공백과 대소문자를 무시하며 제목·설명·기술 중 하나에 포함되고 분야도 일치해야 한다. 초기화 시 검색어와 분야를 모두 기본값으로 되돌린다.

**결정 2. 화면과 데이터의 책임 분리:** 기존 Portfolio 하나에 기능을 계속 추가하는 대신 View와 Controller로 나누고 객체를 전달하여 협력하도록 했다(합성 및 책임 분리). 기존 상속과 다형성도 유지하여 분석/코딩 프로젝트의 `detail()`이 같은 호출에 대해 다른 문구를 반환한다. 새 프로젝트는 `script.js` 하단의 `projects` 배열에 객체 한 개를 추가하면 검색과 카드 출력에 자동 반영된다. 클래스 간 호출이 늘어 코드가 길어지는 비용은 있지만 검색 규칙이나 카드 디자인을 독립적으로 수정하기 쉽다. 현재 지원 분야는 두 가지이며 새 분야 추가 시 유효성 검사와 버튼도 변경해야 한다. 별도 저장 기능은 없고 새로고침하면 기본 상태로 돌아간다.

## 4. 확인 사례

Chromium에서 원본 및 개선 HTML에 각 파일의 CSS/JS를 직접 삽입해 브라우저 이벤트와 실제 DOM 결과를 검사했다. 실행 환경의 로컬 URL 접근 제한으로 파일 주소/HTTP 직접 접속과 GitHub Pages 배포는 확인하지 못했다. 아래 결과는 직접 로드 테스트에서 실제 확인한 값이다. [전체 실행 로그](test-results.txt)와 [테스트 코드](test-browser.py)를 제공한다.

| 입력·요청 | 예상 결과 | 실제 확인 결과 |
|---|---|---|
| 원본·개선 페이지 전체 → 데이터 분야 | 4개 → 2개 | 양쪽 모두 4개 → 2개, 통과 |
| `  python  ` + 프로그래밍·DB | 알고리즘 성능 분석 1개 | 1개, 통과 |
| `zzzz-no-result` | 0개와 안내 문구 | 0개 및 안내 표시, 통과 |
| 조건 초기화 | 전체 4개, 빈 검색어, 전체 버튼 선택 | 모두 일치, 통과 |
| 상세 보기 클릭 | 설명 펼침 | 펼침, 통과 |
| data 설정 후 invalid 요청 | 오류 및 data 유지 | 기존 값 유지, 통과 |
| 동일 제목 객체 등록 | 오류 및 목록 4개 유지 | 4개 유지, 통과 |
| 공백 제목 객체 생성 | 생성 거부 | 오류 발생, 통과 |
| 테스트용 Java 프로젝트 추가 후 검색 | 전체 5개, Java 결과 1개 | 5개 및 1개, 통과 |

테스트용 프로젝트는 브라우저 메모리에만 추가했으며 실제 포트폴리오에는 포함하지 않았다. 자동 검사 전체 11개 통과(오류 없음 검사 포함).

수동 확인은 페이지에서 검색, 분야 선택, 결과 없음, 초기화, 상세 보기 순서로 조작하면 된다. 자동 테스트 재현은 Python 환경에서 `pip install playwright`, `python -m playwright install chromium`, `python test-browser.py` 순으로 실행한다(Python은 테스트 전용이며 페이지 실행에는 불필요하다).

## 5. 참고 및 AI 활용

1차 과제의 자체 포트폴리오 소스를 바탕으로 개선했다. 외부 템플릿이나 라이브러리 코드는 페이지에 추가하지 않았다. ChatGPT를 활용하여 개선 코드와 설명, 테스트를 작성했다. 제출 전 직접 실행하고 객체별 역할과 테스트 결과를 숙지할 필요가 있다.
