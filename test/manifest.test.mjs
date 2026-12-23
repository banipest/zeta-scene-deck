import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const root=new URL('../',import.meta.url), read=p=>readFile(new URL(p,root));
test('MV3 리소스, 최소 권한 및 PNG 실제 해상도',async()=>{
  const m=JSON.parse(await read('manifest.json'));assert.equal(m.manifest_version,3);assert.deepEqual(m.permissions,['storage']);
  assert.deepEqual(m.content_scripts[0].matches,['https://zeta-ai.io/*','https://*.zeta-ai.io/*','file:///*mock-zeta.html*']);
  for(const path of [m.action.default_popup,...Object.values(m.action.default_icon),...m.content_scripts[0].js])await access(new URL(path,root));
  for(const [size,p] of Object.entries(m.icons)){const f=await read(p);assert.equal(f.subarray(1,4).toString(),'PNG');assert.deepEqual([f.readUInt32BE(16),f.readUInt32BE(20)],[+size,+size]);}
});
