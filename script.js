// Chapter 01–02: 프로젝트 객체의 상태와 유효성 검사를 한 클래스에서 관리한다.
class Project {
  #title;
  #description;
  #skills;

  constructor(title, description, skills) {
    if (typeof title !== 'string' || !title.trim() ||
        typeof description !== 'string' || !description.trim()) {
      throw new Error('제목과 설명은 비어 있을 수 없습니다.');
    }
    if (!Array.isArray(skills) || skills.length === 0 ||
        skills.some(skill => typeof skill !== 'string' || !skill.trim())) {
      throw new Error('기술 목록에는 비어 있지 않은 문자열이 필요합니다.');
    }
    this.#title = title.trim();
    this.#description = description.trim();
    this.#skills = [...skills];
  }

  get title() { return this.#title; }
  get description() { return this.#description; }
  get skills() { return [...this.#skills]; }
  get category() { return 'general'; }
  get label() { return 'PROJECT'; }
  detail() { return this.description; }
  matches(query) {
    return [this.title, this.description, ...this.skills]
      .some(text => text.toLowerCase().includes(query.toLowerCase()));
  }
}

// Chapter 04: 공통 기능을 상속하고 유형별 표시 동작을 재정의한다.
class AnalysisProject extends Project {
  get category() { return 'data'; }
  get label() { return 'DATA ANALYSIS / AI'; }
  detail() { return '분석 및 모델링 관점 · ' + this.description; }
}

class CodingProject extends Project {
  get category() { return 'coding'; }
  get label() { return 'PROGRAMMING / DATABASE'; }
  detail() { return '구현 및 설계 관점 · ' + this.description; }
}

// 원본 목록과 등록 규칙을 관리한다.
class ProjectCatalog {
  #projects = [];

  constructor(projects = []) {
    for (const project of projects) this.add(project);
  }

  add(project) {
    if (!(project instanceof Project) || !['data', 'coding'].includes(project.category)) {
      throw new Error('지원하는 유형의 Project 객체가 필요합니다.');
    }
    if (this.#projects.some(p => p.title.toLowerCase() === project.title.toLowerCase())) {
      throw new Error('같은 제목의 프로젝트는 등록할 수 없습니다.');
    }
    this.#projects.push(project);
  }

  get size() { return this.#projects.length; }

  find(criteria) {
    return this.#projects.filter(project => criteria.matches(project));
  }
}

// 검색 조건을 저장하고 유효한 값만 허용한다.
class SearchCriteria {
  #query = '';
  #category = 'all';

  get query() { return this.#query; }
  get category() { return this.#category; }

  setQuery(query) {
    if (typeof query !== 'string') throw new Error('검색어는 문자열이어야 합니다.');
    this.#query = query.trim();
  }

  setCategory(category) {
    if (!['all', 'data', 'coding'].includes(category)) {
      throw new Error('지원하지 않는 프로젝트 유형입니다.');
    }
    this.#category = category;
  }

  reset() {
    this.#query = '';
    this.#category = 'all';
  }

  matches(project) {
    return (this.#category === 'all' || project.category === this.#category)
      && project.matches(this.#query);
  }
}

// 전달받은 결과를 카드와 개수로 표시한다.
class ProjectView {
  #list;
  #count;

  constructor(list, count) {
    this.#list = list;
    this.#count = count;
  }

  render(projects) {
    this.#list.replaceChildren();
    for (const project of projects) this.#list.append(this.createCard(project));
    if (projects.length === 0) {
      const message = document.createElement('p');
      message.className = 'empty-result';
      message.textContent = '검색 조건에 맞는 프로젝트가 없습니다.';
      this.#list.append(message);
    }
    this.#count.textContent = `${projects.length}개 프로젝트`;
  }

  createCard(project) {
    const card = document.createElement('article');
    card.className = 'project';
    const category = document.createElement('span');
    category.className = 'category';
    category.textContent = project.label;
    const heading = document.createElement('h3');
    heading.textContent = project.title;
    const tags = document.createElement('div');
    tags.className = 'tags';
    for (const skill of project.skills) {
      const tag = document.createElement('span');
      tag.textContent = skill;
      tags.append(tag);
    }
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '프로젝트 내용 보기';
    const description = document.createElement('p');
    // 같은 메서드 호출이지만 실제 객체의 클래스에 따라 다른 구현이 실행된다.
    description.textContent = project.detail();
    details.append(summary, description);
    card.append(category, heading, tags, details);
    return card;
  }
}

// 사용자 요청을 받아 검색 조건과 목록, 화면을 연결한다.
class PortfolioController {
  constructor(catalog, criteria, view, input, buttons, resetButton) {
    this.catalog = catalog;
    this.criteria = criteria;
    this.view = view;
    this.input = input;
    this.buttons = buttons;
    input.addEventListener('input', () => {
      criteria.setQuery(input.value);
      this.refresh();
    });
    for (const button of buttons) {
      button.addEventListener('click', () => {
        criteria.setCategory(button.dataset.filter);
        this.refresh();
      });
    }
    resetButton.addEventListener('click', () => {
      criteria.reset();
      input.value = criteria.query;
      this.refresh();
    });
    this.refresh();
  }

  refresh() {
    for (const button of this.buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === this.criteria.category));
    }
    this.view.render(this.catalog.find(this.criteria));
  }
}

// 프로젝트 추가 시 이 배열에 객체를 추가한다.
const projects = [
  new AnalysisProject('고객 이탈 예측 및 데이터 분석',
    '고객 데이터의 결측치와 이상치를 살펴보고, 로지스틱 회귀와 의사결정나무를 활용하여 고객 이탈 분류 성능을 비교했습니다. 고객 특성에 따른 군집 분석도 학습했습니다.',
    ['Python', 'Pandas', 'Scikit-learn', 'EDA']),
  new AnalysisProject('CNN 기반 이미지 분류',
    '합성곱 신경망을 이용한 이미지 분류 과제를 수행하며 모델의 학습 과정과 평가 결과를 비교하고 정리했습니다.',
    ['Python', 'PyTorch', 'CNN']),
  new CodingProject('도서관 관리 데이터베이스 설계',
    '도서관 관리에 필요한 개체와 관계를 ERD로 설계하고, SQL을 활용한 데이터 관리 및 트리거의 역할을 학습했습니다.',
    ['SQL', 'MySQL', 'ERD']),
  new CodingProject('알고리즘 성능 분석',
    '서로 다른 시간 복잡도를 가지는 알고리즘을 구현하고, 입력 크기에 따른 실행 시간의 차이를 비교하는 실습을 수행했습니다.',
    ['Python', 'Algorithm', 'Time Complexity'])
];

const catalog = new ProjectCatalog(projects);
const criteria = new SearchCriteria();
const view = new ProjectView(document.querySelector('#project-list'),
  document.querySelector('#project-count'));
const controller = new PortfolioController(catalog, criteria, view,
  document.querySelector('#project-search'), document.querySelectorAll('#filters button'),
  document.querySelector('#reset-search'));
