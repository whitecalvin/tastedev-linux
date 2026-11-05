import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readRuntimeModule} from '../scripts/runtime-source.ts';

test('helper status trusts only protected app nvm entrypoints without requiring system node',async()=>{
 const compiled=(await readRuntimeModule('lib/privilege.mjs',['lib/privilege.mjs','lib/helper-error.mjs','lib/redis-validation-error.mjs','lib/helper-json-output.mjs','lib/helper-actions.mjs'])).toString();
 const start=compiled.indexOf('export function helperStatus('),end=compiled.indexOf('\n}',start)+2;
 assert(start>=0&&end>start);
 const source=compiled.slice(start,end).replace('export function','function')+'\nhelperStatus();';
 const launcher='/usr/lib/tastedev-linux/scripts/node-runtime',helper='/usr/lib/tastedev-linux/scripts/admin/linux-admin';
 const helperBytes=Buffer.from('protected helper'),digest=createHash('sha256').update(helperBytes).digest('hex');
 for(const broken of [null,'missing','owner','mode','symlink']) {
  const observed:string[]=[];
  const context={packaged:true,NODE_LAUNCHER:launcher,HELPER:helper,createHash,
   lstatSync(name:string){
    observed.push(name);
    if(name===launcher&&broken==='missing')throw Object.assign(Error('missing'),{code:'ENOENT'});
    const file=name===launcher||name===helper||name.endsWith('admin-helper.sha256');
    return {uid:name===launcher&&broken==='owner'?1000:0,mode:name===launcher&&broken==='mode'?0o777:0o755,
     isSymbolicLink:()=>name===launcher&&broken==='symlink',isFile:()=>file,isDirectory:()=>!file};
   },
   readFileSync(name:string){return name===helper?helperBytes:digest;}
  };
  const result=vm.runInNewContext(source,context);
  assert.equal(result.ready,broken===null);
  assert(!observed.includes('/usr/bin/node'));
 }
});
