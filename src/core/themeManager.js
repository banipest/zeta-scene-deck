(() => {
  'use strict';
  const deck=globalThis.ZetaScene ??= {};
  const themes=Object.freeze({
    default: {name:'기본'},
    night: {name:'야간 몰입',bg:'#18243a',bubble:'#23324b',ink:'#f2f4fd'},
    paper: {name:'따뜻한 종이',bg:'#f1e9d9',bubble:'#fffbf1',ink:'#3c322c'},
    cinema: {name:'시네마틱 다크',bg:'#15141b',bubble:'#25202d',ink:'#f4edf6'}
  });
  const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n)) && n!==null && n!=='' ? Math.min(max,Math.max(min,Number(n))) : fallback;
  function normalizePrefs(raw={}) {
    return {theme:Object.hasOwn(themes,raw.theme)?raw.theme:'default',fontSize:Math.round(clamp(raw.fontSize,13,20,16)),
      lineHeight:Math.round(clamp(raw.lineHeight,1.4,2,1.6)*10)/10};
  }
  function themeCss(raw) {
    const p=normalizePrefs(raw),t=themes[p.theme],scope='[data-zsd-msg]';
    let css=':root{--zsd-size:'+p.fontSize+'px;--zsd-leading:'+p.lineHeight+';}'+scope+','+scope+' :where(p,span){font-size:var(--zsd-size)!important;line-height:var(--zsd-leading)!important;}';
    if(t.bg) css+='[data-zsd-chat]{background-color:'+t.bg+'!important;}'+scope+'{background-color:'+t.bubble+'!important;color:'+t.ink+'!important;}'+scope+' :where(p,span,em,strong){color:inherit!important;}';
    return css;
  }
  deck.theme={themes,normalizePrefs,themeCss};
  if(typeof module!=='undefined') module.exports=deck.theme;
})();
