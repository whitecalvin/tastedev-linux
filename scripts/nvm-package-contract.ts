import assert from 'node:assert/strict';
import {readFile,lstat} from 'node:fs/promises';
import path from 'node:path';

export const nvmPackageDependencies='bash, libc-bin, adduser, util-linux, bubblewrap, init-system-helpers';
export const packagedNodeLauncher='/usr/lib/tastedev-linux/scripts/node-runtime';

// Keep native addon ABI and the account runtime on the same supported major.
export function nvmRuntimeMajor(version:string):22|24 {
 const match=/^(22|24)\.(\d+)\.(\d+)$/.exec(version);
 assert(match,'패키지는 보안 패치된 Node.js 22 또는 24에서 생성하세요.');
 const major=Number(match[1]),minor=Number(match[2]),patch=Number(match[3]);
 assert(major===22?minor>23||(minor===23&&patch>=4):minor>22||(minor===22&&patch>=2),
  '패키지 빌드에는 Node.js 22.23.4+ 또는 24.22.2+가 필요합니다.');
 return major===22?22:24;
}

export async function assertNvmPackageContract(root:string,control:string):Promise<void> {
 const dependencies=/^Depends:\s*(.*(?:\n[ \t]+.*)*)/m.exec(control)?.[1].replace(/\n\s+/g,' ');
 assert(dependencies,'패키지 Depends 항목이 없습니다.');
 assert(!/(?:^|[,|])\s*nodejs(?::[\w-]+)?(?=\s|\(|[,|]|$)/i.test(dependencies),
  '시스템 nodejs 패키지 의존성을 다시 추가할 수 없습니다.');
 for(const name of ['bash','libc-bin'])assert(dependencies.split(',').some(value=>value.trim()===name),
  '전용 nvm 실행기의 패키지 의존성이 없습니다: '+name);
 const major=/^X-Tastedev-Node-Major: (22|24)$/m.exec(control)?.[1];
 assert(major,'네이티브 의존성에 맞는 Node major 기록이 없습니다.');
 const launcher=path.join(root,packagedNodeLauncher.slice(1));
 assert((await lstat(launcher)).mode&0o111,'전용 nvm 실행기에 실행 권한이 없습니다.');
 const source=await readFile(launcher,'utf8');
 assert(source.includes('nvm use --silent '+major),'빌드와 설치 실행기의 Node major가 다릅니다.');
 for(const file of ['DEBIAN/postinst','usr/bin/tastedev-linux','lib/systemd/system/tastedev-linux.service',
  'usr/lib/tastedev-linux/scripts/admin/linux-admin','usr/lib/tastedev-linux/scripts/configure-service-account.mjs',
  'usr/lib/tastedev-linux/scripts/admin/runtime/admin-native-exec.mjs']) {
  const text=await readFile(path.join(root,file),'utf8');
  assert(!text.includes('/usr/bin/node'),'시스템 Node 실행 경로가 다시 들어갔습니다: '+file);
  assert(text.includes((file.endsWith('configure-service-account.mjs')||file.endsWith('admin-native-exec.mjs'))?'process.execPath':packagedNodeLauncher),
   '전용 nvm 실행 경로가 없습니다: '+file);
 }
}
