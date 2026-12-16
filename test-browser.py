from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
# 실제 파일의 CSS/JS를 동일한 HTML에 삽입하여 로컬 URL 제한 없이 검사한다.
def load(page, folder):
    html = (folder / 'index.html').read_text(encoding='utf-8')
    css = (folder / 'style.css').read_text(encoding='utf-8')
    js = (folder / 'script.js').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
    html = html.replace('<script src="script.js" defer></script>', '')
    html = html.replace('</body>', '<script>' + js + '</script></body>')
    page.set_content(html)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None, args=['--no-sandbox'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    load(page, root / 'before')
    assert page.locator('.project').count() == 4
    page.locator('[data-filter="data"]').click()
    assert page.locator('.project').count() == 2
    print('PASS 1: 기존 페이지 전체 4개 / 데이터 분야 2개')
    page.close()
    page = browser.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    load(page, root)
    assert page.locator('.project').count() == 4
    page.locator('[data-filter="data"]').click()
    assert page.locator('.project').count() == 2
    print('PASS 2: 개선 페이지 기존 필터 유지 (4개 → 2개)')
    page.locator('#project-search').fill('  python  ')
    assert page.locator('.project').count() == 2
    page.locator('[data-filter="coding"]').click()
    assert page.locator('.project h3').all_text_contents() == ['알고리즘 성능 분석']
    assert page.locator('#project-count').inner_text() == '1개 프로젝트'
    print('PASS 3: 공백·대소문자 무시, Python + 코딩 필터 → 알고리즘 1개')
    page.locator('#project-search').fill('zzzz-no-result')
    assert page.locator('.project').count() == 0
    assert page.locator('.empty-result').is_visible()
    assert page.locator('#project-count').inner_text() == '0개 프로젝트'
    print('PASS 4: 검색 결과 없음 안내 및 0개 표시')
    page.locator('#reset-search').click()
    assert page.locator('.project').count() == 4
    assert page.locator('#project-search').input_value() == ''
    assert page.locator('[data-filter="all"]').get_attribute('aria-pressed') == 'true'
    print('PASS 5: 초기화 후 전체 4개 및 화면 조건 복구')
    page.locator('.project summary').first.click()
    assert page.locator('.project details').first.get_attribute('open') is not None
    print('PASS 6: 기존 상세 설명 펼치기 유지')
    assert page.evaluate('''() => { const c = new SearchCriteria(); c.setCategory('data'); try { c.setCategory('invalid'); } catch (e) { return c.category === 'data'; } return false; }''')
    print('PASS 7: 잘못된 유형 거부 및 기존 조건 유지')
    assert page.evaluate('''() => { const c = new ProjectCatalog(projects); try { c.add(new AnalysisProject(projects[0].title, '중복', ['Python'])); } catch(e) { return c.size === 4; } return false; }''')
    print('PASS 8: 중복 제목 등록 거부 및 원본 4개 유지')
    assert page.evaluate('''() => { try { new AnalysisProject('  ', '설명', ['Python']); } catch (e) { return true; } return false; }''')
    print('PASS 9: 빈 제목 거부')
    assert page.evaluate('''() => { catalog.add(new CodingProject('테스트 프로젝트', '테스트 설명', ['Java'])); controller.refresh(); return catalog.size === 5; }''')
    assert page.locator('.project').count() == 5
    page.locator('#project-search').fill('Java')
    assert page.locator('.project h3').all_text_contents() == ['테스트 프로젝트']
    print('PASS 10: 새 객체 추가 → 카드 5개, Java 검색 1개')
    assert not errors, errors
    print('PASS 11: 브라우저 JavaScript 오류 없음')
    browser.close()
