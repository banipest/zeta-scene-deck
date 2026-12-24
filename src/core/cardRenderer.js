(() => {
  'use strict';
  const deck=globalThis.ZetaScene ??= {};
  const WIDTH=1080, HEIGHT=1350;
  const themes={
    Midnight:{ko:'미드나잇',bg:'#182540',paper:'#213151',ink:'#f4f2ff',soft:'#c3cde9',accent:'#b8b2ff'},
    Noir:{ko:'누아르',bg:'#191919',paper:'#242422',ink:'#fffcef',soft:'#cfccc0',accent:'#edbb67'},
    Romance:{ko:'로맨스',bg:'#f6dfe3',paper:'#fff3f0',ink:'#4d2334',soft:'#765263',accent:'#963e62'},
    Paper:{ko:'페이퍼',bg:'#e8e0cd',paper:'#f8f3e6',ink:'#322e25',soft:'#665f51',accent:'#6e5940'}
  };
  const {parseScene,wrapText,graphemes}=deck.parser;
  const font=(size,kind='')=> (kind ? kind+' ' : '')+size+'px "Noto Sans KR", "Malgun Gothic", sans-serif';
  function trimTo(ctx,text,w) {
    if(ctx.measureText(text).width<=w) return text;
    const chars=graphemes(text);
    while(chars.length && ctx.measureText(chars.join('')+'…').width>w) chars.pop();
    return chars.join('')+'…';
  }
  function cardModel(scene,name='Midnight') {
    return {width:WIDTH,height:HEIGHT,name:Object.hasOwn(themes,name)?name:'Midnight',
      character:String(scene.character||'장면'),parts:parseScene(scene.text),note:String(scene.note||'')};
  }
  function renderCard(scene,name='Midnight') {
    const m=cardModel(scene,name), t=themes[m.name], c=document.createElement('canvas');
    c.width=WIDTH;c.height=HEIGHT;const g=c.getContext('2d'),left=100,w=WIDTH-2*left;
    g.fillStyle=t.bg;g.fillRect(0,0,WIDTH,HEIGHT);g.fillStyle=t.paper;g.fillRect(44,44,WIDTH-88,HEIGHT-88);
    g.strokeStyle=t.accent;g.lineWidth=2;g.strokeRect(65,65,WIDTH-130,HEIGHT-130);
    const write=(str,x,y,style,color,limit=w)=>{g.font=style;g.fillStyle=color;g.fillText(trimTo(g,str,limit),x,y);};
    write('SCENE DECK   /   '+m.name.toUpperCase(),left,151,font(26,'600'),t.accent);
    write(m.character,left,262,font(60,'700'),t.ink);
    g.fillStyle=t.accent;g.fillRect(left,308,80,6);
    let y=420;const end=m.note?970:1125;
    outer: for(const part of m.parts) {
      const stage=part.kind==='stage',size=stage?34:46;
      g.font=font(size,stage?'italic':'500');g.fillStyle=stage?t.soft:t.ink;
      const lines=wrapText(part.text,w,s=>g.measureText(s).width);
      for(const line of lines) {
        if(y>end){write('…',left,end+45,font(34),t.soft);break outer;}
        g.fillText(line,left,y);y+=stage?54:68;
      }
      y+=16;
    }
    if(m.note){
      write('MEMO',left,1078,font(22,'600'),t.accent);g.font=font(30);
      const lines=wrapText(m.note,w,s=>g.measureText(s).width);
      for(let i=0;i<Math.min(2,lines.length);i++) write(lines[i]+(i===1&&lines.length>2?'…':''),left,1130+i*44,font(30),t.soft);
    }
    g.fillStyle=t.accent;g.fillRect(left,1210,w,2);
    write('zeta · Scene Deck',left,1265,font(28,'600'),t.ink);
    return c;
  }
  function downloadBlob(blob,name,doc=document) {
    const url=URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function downloadCard(scene,name){
    const canvas=renderCard(scene,name);
    downloadBlobFrom(canvas,name);
  }
  // canvas.toBlob은 유휴 시간에 처리돼 화면이 바쁘거나 가려지면 몇 초씩 밀린다. 카드 한 장은 작아서 바로 변환한다.
  function pngBlob(canvas){
    const [head,data]=canvas.toDataURL('image/png').split(',');
    if(!data||!head.startsWith('data:image/png')) throw new Error('PNG를 저장할 수 없어요.');
    return new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'});
  }
  function downloadBlobFrom(canvas,name){
    const blob=pngBlob(canvas);
    downloadBlob(blob,'scene-deck-'+name.toLowerCase()+'.png');
  }
  deck.cards={themes,cardModel,renderCard,pngBlob,downloadCard,downloadBlob};
  if(typeof module!=='undefined') module.exports=deck.cards;
})();
