# nvm 기반 Debian 패키지

원본 개발 브랜치는 `whitecalvin/tastedev-linux`의 `main`이다. 기본 `master`의 README만으로 패키지를 생성하지 않는다.

## 런타임 준비

패키지는 시스템 `nodejs`를 설치하지 않는다. 실제 서비스 계정과 관리자 계정(root) 각각에 [공식 nvm](https://github.com/nvm-sh/nvm)을 설치한 뒤 같은 Node 메이저를 준비한다. root는 서비스 사용자의 nvm이나 셸 프로필을 읽지 않는다.

예를 들어 Node 24에서 빌드한 패키지는 다음과 같이 준비한다. Node 22 패키지는 버전을 `22.23.4` 이상 22.x로 바꾼다.

```bash
# 실제 서비스 계정으로 실행
. "$HOME/.nvm/nvm.sh"
nvm install 24.22.2

# root의 nvm 설치가 끝난 뒤 관리자 런타임 준비
sudo -H bash -c '. "$HOME/.nvm/nvm.sh"; nvm install 24.22.2'
```

빌드·의존성 설치·패키징은 동일한 Node 메이저와 CPU 아키텍처를 사용한다. 최소 보안 기준은 22.23.4 또는 24.22.2이다. 다른 메이저나 이전 패치 버전에서는 패키지 생성을 중단한다. 네이티브 의존성을 다른 Node 메이저에서 만든 채 재사용하지 않는다.

DEB의 실행 메이저는 설치 전에 다음으로 확인한다.

```bash
dpkg-deb --field /path/to/tastedev-linux.deb X-Tastedev-Node-Major
```

## 패키지 계약

- `Depends`에는 bash·libc-bin 등 실행 도구만 명시하며 `nodejs`를 추가하지 않는다.
- 서비스·제품 CLI·postinst·관리자 helper는 `/usr/lib/tastedev-linux/scripts/node-runtime`을 사용한다. 실행기는 현재 UID의 passwd 홈에서 nvm을 읽고 패키지 빌드와 같은 Node 메이저를 선택한다.
- 서비스 계정 설정은 상태 파일을 변경하기 전에 해당 계정으로 권한을 낮춰 nvm 실행 가능 여부를 확인한다.
- 관리자 helper와 잠금 감독 하위 프로세스는 `process.execPath`를 재사용한다. root용 nvm 경로는 root 소유이고 다른 사용자가 쓰거나 링크로 대체할 수 없어야 한다.
- 개발용 관리자 helper를 별도 설치하는 경우에도 검토한 전용 실행기를 위 제품 경로에 root 소유 0755로 함께 설치한다. 기본 소스 템플릿은 Node 22용이며 패키지 생성기가 빌드 메이저에 맞게 렌더링한다.
- `/usr/bin/node` 전달기를 만들거나 가상 nodejs 제공 패키지로 의존성을 우회하지 않는다.

`build-deb.ts`는 DEB 생성 직전, `verify-deb.ts`는 기존 DEB를 검사할 때 같은 계약을 확인한다. nodejs 의존성·시스템 Node 경로·실행 권한 누락·Node 메이저 불일치가 있으면 실패한다. 검사만 실행하기 위해 앱을 재컴파일하지 않는다.

## 변경 범위 검사

프로젝트의 지정된 `/mnt/data/build/tastedev-linux` 아래에서 TMPDIR·TMP·TEMP를 설정하고 실행한다.

```bash
npm test -- tests/nvm-package-contract.test.ts tests/nvm-helper-status.test.ts tests/admin-native-exec-source.test.ts tests/admin-native-runtime.test.ts tests/admin-helper-source.test.ts
```

이 검사는 패키지 생성이나 실제 설치·서비스 변경을 수행하지 않는다. 실제 DEB 생성·설치·업그레이드 시험은 별도 게이트다. 기존 버전·태그를 변경하지 않는다.
