import test from 'node:test';
import assert from 'node:assert/strict';
import storage from '../src/core/storage.js';
import theme from '../src/core/themeManager.js';
const sample=(id='a')=>({id,text:'"달이 뜬다."',character:'여울',createdAt:21,tags:['달'],note:'마지막 장면'});
function fakeLocal(){
  const data=new Map();
  return {get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function fakeChrome(){
  const d={};return {storage:{local:{async get(k){return k===null?{...d}:{[k]:d[k]}},async set(kv){Object.assign(d,kv)},async remove(k){delete d[k]}}}};
}
for(const [name,make] of [['file demo',()=>({local:fakeLocal()})],['chrome.storage',()=>({chromeApi:fakeChrome()})]]){
  test(name+' : 독립 키, 편집·삭제 및 저장소 재생성 후 설정 유지',async()=>{
    const opts=make(),a=storage.createStore(opts),b=storage.createStore(opts);
    await Promise.all([a.save(sample()),b.save({...sample('b'),createdAt:34})]);
    assert.deepEqual((await b.list()).map(r=>r.id),['b','a']);
    await b.save({...sample(),note:'수정',tags:['#별',' 별 ']});assert.deepEqual((await a.list())[1].tags,['별']);
    await a.setPrefs({theme:'night'});assert.equal((await b.getPrefs()).theme,'night');
    await a.remove('b');assert.deepEqual((await b.list()).map(r=>r.note),['수정']);
  });
}
test('JSON 내보내기/가져오기: 중복 병합, 기존 편집 보존, 손상 파일 전체 거절',async()=>{
  const s=storage.createStore({local:fakeLocal()});
  await s.save({...sample(),note:'유지'});
  const json=storage.encodeArchive([sample(),sample('b')]);assert.equal(await s.import(json),1);assert.equal(await s.import(json),0);
  assert.equal((await s.list()).find(b=>b.id==='a').note,'유지');
  for(const data of ['!',JSON.stringify({version:2,bookmarks:[]}),JSON.stringify({version:1,bookmarks:[sample('c'),{id:7}]})]){
    await assert.rejects(()=>s.import(data));
  }assert.equal((await s.list()).length,2);
});
test('보관함 검색: 인물·대사·메모·태그 / 태그 필터 동시 적용',()=>{
  const b=[sample(),{...sample('b'),text:'night',character:'나',tags:['별'],note:''}];
  for(const q of ['여울','뜬','마지막','달'])assert.equal(storage.filterBooks(b,q)[0].id,'a');
  assert.equal(storage.filterBooks(b,'NIGHT','별').length,1);assert.equal(storage.filterBooks(b,'NIGHT','달').length,0);
});
test('빈 장면·과도한 입력 거절, 메모 줄바꿈 정리',()=>{
  assert.throws(()=>storage.newBook({text:' '}));assert.throws(()=>storage.newBook({text:'나'.repeat(4501)}));
  assert.equal(storage.newBook({text:'한 줄',note:'둘\n셋'}).note,'둘 셋');
});
test('읽기 설정 범위 / 잘못된 프리셋과 숫자 정규화',()=>{
  assert.deepEqual(theme.normalizePrefs({theme:'constructor',fontSize:80,lineHeight:-1}),{theme:'default',fontSize:20,lineHeight:1.4});
  assert.deepEqual(theme.normalizePrefs({fontSize:'NaN',lineHeight:null}),{theme:'default',fontSize:16,lineHeight:1.6});
  assert.equal(Object.keys(theme.themes).length,4);
  assert.match(theme.themeCss({theme:'paper',fontSize:14,lineHeight:1.8}),/--zsd-size:14px;--zsd-leading:1.8/);
  assert.match(theme.themeCss({theme:'night'}),/\[data-zsd-chat\]/);assert.doesNotMatch(theme.themeCss({theme:'default'}),/background-color/);
});
