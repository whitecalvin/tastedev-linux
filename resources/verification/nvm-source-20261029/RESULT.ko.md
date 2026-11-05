# 원본 nvm 패키지 계약 수정

- 원본: https://github.com/whitecalvin/tastedev-linux, 개발 브랜치 `main`, 기준 `3047240`. 기본 `master`는 README만 포함한다. 표준 로컬 경로에 새로 복제했으며 기준 작업 트리는 깨끗했다.
- DEB 생성기의 시스템 nodejs 의존성을 제거하고 bash/libc-bin을 명시했다. 앱 전용 nvm 실행기를 포함하며 실행 권한과 LF를 보장한다.
- Node 22.23.4+ 또는 24.22.2+에서 빌드하고 `X-Tastedev-Node-Major`와 실행기에 같은 메이저를 기록하여 네이티브 모듈 ABI가 다른 런타임을 선택하지 않도록 했다.
- CLI/postinst/systemd/helper shebang은 제품 전용 실행기를 사용한다. 관리자 계정 설정과 두 종류의 잠금 감독 하위 프로세스는 process.execPath를 사용한다.
- 서비스 계정의 nvm 확인은 runuser로 권한을 낮춘 뒤, 상태 파일 변경 전에 수행한다. helper 상태 확인은 root 소유의 제품 실행기·부모 디렉터리를 검사하며 사용자 쓰기·심볼릭 링크를 거부한다.
- 생성된 helper는 원본과 동일한 Next.js 16.3.8 컴파일러로 재생성한 결과와 SHA-256이 같다: `1f27d705defd4da0b6fb4fc7911edaf779727f32131ff4adb2c830920180e892`.
- 생성 직전과 DEB 검증 시 동일 계약으로 nodejs 의존성, /usr/bin/node 경로, 실행 권한 누락, Node 메이저 불일치를 거부한다.
- 설치 안내와 29개 언어의 사용자용 next.md 원고를 추가했다. 버전·태그는 변경하지 않았다.

## 변경 범위 검증

103 서버의 `/mnt/data/build/tastedev-linux/nvm-source-20261029` 격리 복사본에서 실행했다. 테스트 작업물과 하위 프로세스 TMPDIR/TMP/TEMP도 지정된 경로를 사용했다. 운영 앱 파일·서비스·패키지는 이번 원본 수정 검사에서 변경하지 않았다.

- nvm-package-contract: 2개 통과. 최소 패치/ABI 메이저, 시스템 의존성 및 실행 경로 회귀 거부.
- admin-native-exec-source: 3개 통과. 현재 Node 재사용, 잠금 감독 인자·상속 FD·Unicode·실패 전달 보존.
- admin-native-runtime: 1개 통과. 시스템 Node 없이 생성된 JavaScript 런타임 실행.
- admin-helper-source: 2개 통과. 전체 생성 일치와 변경된 소스/템플릿 탐지.
- nvm-helper-status: 1개 통과. 전용 실행기의 누락/소유권/쓰기 권한/심볼릭 링크 거부.
- web-package-builder-runtime 및 web-package-verifier-runtime: 각 1개 통과. 실제 패키지를 생성하지 않고 잘못된 메타데이터 거부 경로 확인.
- 처음의 기존 shebang 가정과 새 검사 모듈 목록 실패는 수정 후 해당 검사만 재개했다. 총 11개 관련 검사에 성공 결과가 있으며 무관한 앱 전체 검사는 실행하지 않았다.
- 성공 기록: `/mnt/data/build/tastedev-linux/tastedev-linux-tests-m1w1y6/test.log`의 변경되지 않은 개별 성공 항목, `tastedev-linux-tests-ZKb5W6/test.log`의 helper 2개 성공 항목, `tastedev-linux-tests-q1Tuvf/result.json`, `tastedev-linux-tests-1e98JK/result.json`. 실패가 포함된 실행 전체를 PASS로 취급하지 않는다.
- 새 패키지 계약과 회귀 테스트의 TypeScript noEmit 검사 통과. Linux Bash/Sh 구문과 root Node 22 / Jenkins 계정 Node 24의 메이저 선택 실행 검사 통과.
- 관리자 계정 스크립트의 실제 startup JavaScript 생성 경로 통과. git diff 공백 검사 통과.
- 실제 앱 빌드·DEB 생성·설치·공개 게시·커밋·푸시는 실행하지 않았다. 다음 패키지 검수는 사용자 담당이다.
