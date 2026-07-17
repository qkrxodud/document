# naeyong.co.kr — 프로젝트 안내

순수 HTML/CSS/Vanilla JS 정적 사이트(빌드 도구·의존성 없음). GitHub Pages 배포, Google AdSense. 입력은 서버 전송 없이 브라우저에서만 처리한다.

## 하네스: 문서 작성 허브

**목표:** naeyong.co.kr을 내용증명 전용에서 한국 생활 문서 작성 허브로 확장한다. 진행 기준은 `todolist.md`(순차).

**트리거:** 이 사이트 관련 작업(엔진 일반화, 신규 문서 추가, 브랜딩/SEO 갱신, todolist 진행, 다시 실행/이어서/보완) 요청 시 `document-hub-orchestrator` 스킬을 사용하라. 단순 질문은 직접 응답 가능.

**구성:** 에이전트 `engine-architect` / `doc-template-author` / `site-integrator` / `qa-auditor` (`.claude/agents/`), 스킬 `document-hub-orchestrator` / `wizard-engine` / `legal-doc-template` / `site-sync` (`.claude/skills/`). 문제 기록: `.claude/skills/document-hub-orchestrator/references/troubleshooting.md`.

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-06-27 | 초기 구성 | 전체 | 문서 허브 확장 하네스 신규 구축 |
| 2026-06-27 | troubleshooting 3건 + 교훈 3건 기록 | document-hub-orchestrator/references/troubleshooting.md | 캐시 QA 함정·조항 번호·미리보기 일반화·생성기 파라미터화·5곳 동시 갱신 교훈 축적 |
| 2026-06-27 | 진입점 완전성·캐시 버스팅 규칙 + 상시 진화 4단계 명문화 | qa-auditor.md, document-hub-orchestrator/SKILL.md, wizard-engine·site-sync SKILL, troubleshooting.md | 'write.html 일반 진입 시 내용증명만 노출' 결함(허브 진입점 누락) 재발 방지. 문제 발생 시마다 일반화→규칙화하는 진화 규칙 추가 |
| 2026-07-17 | 애드센스 thin content 반려 대응: write.html 정적 콘텐츠 보강·about.html 리다이렉트→독립 리치 페이지 재작성·sitemap/내비 정비 | write.html, about.html, index.html, sitemap.xml, troubleshooting.md | 대표 진입 페이지(write.html JS 위저드)·about.html(리다이렉트 스텁)가 크롤러엔 빈 껍데기 → '가치 낮은 콘텐츠' 판정. 인덱싱 페이지의 정적 콘텐츠 필수화 규칙 추가 |
