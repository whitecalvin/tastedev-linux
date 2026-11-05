import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {nvmRuntimeMajor,nvmPackageDependencies,packagedNodeLauncher,assertNvmPackageContract} from '../scripts/nvm-package-contract.ts';

test('nvm package runtime rejects unpatched versions and unsupported ABI majors',()=>{
 for(const version of ['22.23.4','22.24.0','24.22.2','24.23.0'])assert.equal(nvmRuntimeMajor(version),Number(version.split('.')[0]));
 for(const version of ['22.23.3','24.13.1','24.22.1','26.0.0','24.22.2\nInjected'])assert.throws(()=>nvmRuntimeMajor(version));
});

test('package contract rejects system dependency, entrypoint and ABI regressions',async()=>{
 const parent=process.env.TMPDIR;
 assert(parent?.startsWith('/mnt/data/build/tastedev-linux'),'Set the approved project TMPDIR before running this Linux test.');
 const root=await mkdtemp(path.join(parent,'nvm-contract-'));
 const control=`Package: tastedev-linux\nDepends: ${nvmPackageDependencies}\nX-Tastedev-Node-Major: 22\n`;
 const files=['DEBIAN/postinst','usr/bin/tastedev-linux','lib/systemd/system/tastedev-linux.service',
  'usr/lib/tastedev-linux/scripts/admin/linux-admin','usr/lib/tastedev-linux/scripts/configure-service-account.mjs','usr/lib/tastedev-linux/scripts/admin/runtime/admin-native-exec.mjs'];
 try {
  for(const file of [...files,packagedNodeLauncher.slice(1)]) {
   await mkdir(path.dirname(path.join(root,file)),{recursive:true});
   await writeFile(path.join(root,file),file===packagedNodeLauncher.slice(1)?'#!/bin/bash\nnvm use --silent 22\n':(file.endsWith('configure-service-account.mjs')||file.endsWith('admin-native-exec.mjs'))?'spawn(process.execPath, []);':packagedNodeLauncher,{mode:0o755});
  }
  await assertNvmPackageContract(root,control);
  for(const dependency of ['nodejs (>= 22)','nodejs','nodejs:any | bash'])
   await assert.rejects(assertNvmPackageContract(root,control.replace('Depends: ','Depends: '+dependency+', ')),/시스템 nodejs/);
  await assert.rejects(assertNvmPackageContract(root,control.replace('Major: 22','Major: 24')),/major가 다릅니다/);
  for(const file of files) {
   const target=path.join(root,file),original=await readFile(target,'utf8');
   await writeFile(target,'/usr/bin/node');
   await assert.rejects(assertNvmPackageContract(root,control),/시스템 Node/);
   await writeFile(target,original);
  }
 } finally {await rm(root,{recursive:true,force:true});}
});
