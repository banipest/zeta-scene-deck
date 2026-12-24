import test from 'node:test';
import assert from 'node:assert/strict';
import parser from '../src/core/parser.js';
import cards from '../src/core/cardRenderer.js';
const {parseScene,wrapText,graphemes}=parser;

test('지문과 대사가 섞인 장면의 순서·인용부호 유지',()=>{
  assert.deepEqual(parseScene('*웃으며* “지금?” (끄덕인다) "네."'),[
    {kind:'stage',text:'웃으며'},{kind:'speech',text:'“지금?”'},{kind:'stage',text:'끄덕인다'},{kind:'speech',text:'"네."'}]);
});
test('평문, 줄 경계, 닫히지 않은 강조 기호 보존',()=>{
  assert.deepEqual(parseScene('  별이 뜬다.\n*미완성'),[{kind:'plain',text:'별이 뜬다.'},{kind:'plain',text:'*미완성'}]);
  assert.deepEqual(parseScene('  \n'),[]);
});
test('어절 우선 줄바꿈과 긴 한글 어절 분할',()=>{
  assert.deepEqual(wrapText('우리 둘이 길을 걸었다',5,s=>s.length),['우리 둘이','길을','걸었다']);
  assert.deepEqual(wrapText('가나다라마바',2,s=>s.length),['가나','다라','마바']);
  assert.deepEqual(wrapText('밤\n낮',9,s=>s.length),['밤','낮']);
});
test('복합 이모지를 중간에서 끊지 않는다',()=>{
  assert.deepEqual(wrapText('👩‍🚀👩‍🚀별',1,s=>graphemes(s).length),['👩‍🚀','👩‍🚀','별']);
});
test('카드 모델: 4종 이름, 크기와 메모, 알 수 없는 테마 폴백',()=>{
  for(const name of ['Midnight','Noir','Romance','Paper']){
    const m=cards.cardModel({character:'여울',text:'*잠시* "네"',note:'첫 만남'},name);
    assert.equal(m.name,name);assert.deepEqual([m.width,m.height],[1080,1350]);assert.equal(m.note,'첫 만남');assert.equal(m.parts[0].kind,'stage');
  }
  assert.equal(cards.cardModel({text:'밤'},'constructor').name,'Midnight');
});

test('PNG 카드는 canvas.toBlob을 기다리지 않고 바로 변환한다', async () => {
  const png=Buffer.from([0x89,0x50,0x4e,0x47]);
  const blob=cards.pngBlob({toDataURL:()=>'data:image/png;base64,'+png.toString('base64'),toBlob(){throw new Error('사용하지 않음');}});
  assert.equal(blob.type,'image/png');
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()),png);
  assert.throws(()=>cards.pngBlob({toDataURL:()=>'data:,'}),/PNG를 저장할 수 없어요/);
});
