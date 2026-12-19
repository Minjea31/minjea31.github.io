# Minjae Kim

[개인 홈페이지](https://minjea31.github.io/)에서 모델 경량화, 자율주행, 로봇 비전 연구와 프로젝트를 소개합니다.

홈 화면은 합성 가중치 표면의 일부 점을 제거하고 연속적인 높이를 이산적인 단계로 변환하는 과정을 시각화합니다. 홈 배경에서 커서를 움직이면 연결망이 나타납니다. 슬라이더로 프루닝 비율과 양자화 비트 수를 조절할 수 있습니다. 실험에서 측정한 값은 각 프로젝트의 저장소에서 확인할 수 있습니다.

## 로컬 실행

빌드 단계 없이 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1`을 실행하고 브라우저로 http://127.0.0.1:8000 을 엽니다.

- `index.html`은 홈 화면이며, research, projects, publications, about 폴더에 각 페이지가 있습니다.
- `wave.js`는 Canvas 시각화를, `main.js`는 탐색과 프로젝트 검색을 처리합니다.
- `projects.js`에는 홈페이지 개설 시점의 공개 저장소 목록이 있습니다.
- `assets/img`에는 소화 로봇 시뮬레이션과 프로젝트 개념 일러스트가 있습니다.
- Inter와 IBM Plex Mono의 라이선스는 `assets/fonts`에 있습니다.

GitHub Pages는 main 브랜치의 루트에서 배포됩니다.
