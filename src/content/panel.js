(() => {
  'use strict';
  const deck=globalThis.ZetaScene ??= {};
  function el(tag,cls,text){
    const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;
  }
  function button(label,fn,cls=''){const e=el('button',cls,label);e.type='button';e.addEventListener('click',fn);return e;}
  function choices(obj){return Object.entries(obj).map(([k,v])=>[k,v.name||v.ko||v]);}
  function select(values,label){
    const e=el('select');e.setAttribute('aria-label',label);
    for(const [k,v] of values){const o=el('option','',v);o.value=k;e.append(o);}return e;
  }
  function labeled(title,control){const label=el('label','field',title);label.append(control);return label;}
  const styles=':host{all:initial;--ink:#f7f4ed;--muted:#c4c1ce;--line:#474353;--surface:#272433;--accent:#d4c2ff;color-scheme:dark;font:14px/1.5 system-ui,"Malgun Gothic",sans-serif;color:var(--ink)}*{box-sizing:border-box}button,select,input{font:inherit;color:inherit}button,select{cursor:pointer}button{background:transparent;border:1px solid var(--line);border-radius:7px;padding:6px 10px}button:hover{background:#393348}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.launcher{position:fixed;z-index:2147483646;right:16px;bottom:20px;border-radius:22px;background:#262333;color:#e7d9ff;box-shadow:0 3px 14px #0004;padding:10px 16px;border:1px solid #a58ccd}.panel{z-index:2147483647;position:fixed;inset:12px 12px 12px auto;display:flex;flex-direction:column;width:min(390px,calc(100vw - 24px));background:#211e2a;color:var(--ink);border:1px solid #62586f;border-radius:14px;box-shadow:0 16px 50px #0005;overflow:hidden}.panel[hidden],.launcher[hidden],section[hidden]{display:none}.head,.tabs,.body,.foot{padding:14px 18px}.head,.row,.tabs,.cover{display:flex;align-items:center;gap:8px}.head{justify-content:space-between}.eyebrow{font-size:10px;letter-spacing:.17em;color:var(--accent)}h2,h3,p{margin:0}h2{font-size:22px;font-weight:650}.tabs{padding-top:0;border-bottom:1px solid var(--line)}.tabs button{flex:1}.tabs button[aria-pressed=true]{background:var(--accent);color:#251934;border-color:transparent}.body{overflow:auto;flex:1;overscroll-behavior:contain}.foot{min-height:46px;color:var(--accent);font-size:12px;border-top:1px solid var(--line)}.field{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--muted);margin:10px 0}.field input,.field select{border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:7px;color:var(--ink);min-width:0}.field input[type=range]{padding:2px}.entry{margin-top:10px;padding:12px;border:1px solid var(--line);background:var(--surface);border-radius:9px;overflow-wrap:anywhere}.entry h3{color:var(--accent);font-size:13px}.quote{white-space:pre-wrap;margin:4px 0}.stage,.hint,.meta{color:var(--muted)}.stage{font-style:italic}.meta,.hint{font-size:12px}.row{flex-wrap:wrap;margin:8px 0}.row button{font-size:12px}.primary{background:var(--accent);color:#261b35;font-weight:650}.primary:hover{background:#e3d8ff}.field input[type=file]{width:100%}details{margin:6px 0}summary{cursor:pointer;color:var(--muted)}';
  function mount(host,api){
    const root=host.attachShadow({mode:'open'}),style=el('style');style.textContent=styles;
    const launcher=button('▤  Scene Deck',()=>open(true),'launcher'), panel=el('aside','panel');panel.hidden=true;panel.setAttribute('aria-label','Scene Deck');
    const head=el('header','head'),title=el('div');title.append(el('div','eyebrow','ZETA   /   PERSONAL ARCHIVE'),el('h2','','Scene Deck'));
    const close=button('닫기',()=>open(false));head.append(title,close);
    const tabs=el('nav','tabs'),body=el('div','body'),foot=el('p','foot');foot.setAttribute('role','status');
    const panes={},tabButtons={};let active='현재 장면',sceneList=[],books=[],prefs={},chosen=null;
    function tab(key){active=key;for(const name of Object.keys(panes)){panes[name].hidden=name!==key;tabButtons[name].setAttribute('aria-pressed',String(name===key));}}
    for(const key of ['현재 장면','보관함','읽기 설정']){const b=button(key,()=>tab(key));tabs.append(b);tabButtons[key]=b;const s=el('section');body.append(s);panes[key]=s;}
    panel.append(head,tabs,body,foot);root.append(style,launcher,panel);
    function status(msg){foot.textContent=msg;}
    async function run(f,done){try{const result=await f();if(done)status(typeof done==='function'?done(result):done);}catch(err){status(err.message||'저장할 수 없어요.');}}
    function open(on){const show=on??panel.hidden;panel.hidden=!show;launcher.hidden=show;if(show){close.focus();api.refresh();}else launcher.focus();}
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();open(false);}});
    const cardTheme=select(choices(deck.cards.themes),'공유 카드 테마');cardTheme.id='card-theme';
    const selectedBar=el('div','row');
    const saveSelected=button('선택 영역 북마크',()=>chosen?save(chosen):status('페이지의 대사나 지문을 먼저 드래그하세요.'),'primary');
    const pngSelected=button('선택 영역 PNG',()=>chosen?png(chosen):status('페이지에서 텍스트를 먼저 선택하세요.'));
    selectedBar.append(saveSelected,pngSelected);
    const guide=el('p','hint','대사를 드래그하거나 아래 목록에서 한 장면을 골라 보세요.');
    const recent=el('div');panes['현재 장면'].append(guide,selectedBar,recent);
    const query=el('input');query.type='search';query.placeholder='대사, 인물, 메모 또는 태그';const tagFilter=select([['','모든 태그']],'태그 필터');
    query.addEventListener('input',drawBooks);tagFilter.addEventListener('change',drawBooks);
    const archiveList=el('div'),file=el('input');file.type='file';file.accept='application/json,.json';
    file.addEventListener('change',()=>run(async()=>{const f=file.files[0];if(!f)return 0;try{if(f.size>10*1024*1024)throw Error('10MB 이하 JSON을 선택하세요.');const n=await api.import(await f.text());return n;}finally{file.value='';}},n=>n+'개 장면을 가져왔어요.'));
    const exp=button('JSON 내보내기',()=>run(()=>api.export(),'보관함 파일을 저장했어요.'));
    panes['보관함'].append(labeled('검색',query),labeled('태그 필터',tagFilter),exp,labeled('JSON 가져오기',file),archiveList);
    const reader=select(choices(deck.theme.themes),'읽기 테마');
    function slider(min,max,step){const e=el('input');e.type='range';e.min=min;e.max=max;e.step=step;return e;}
    const size=slider(13,20,1),leading=slider(1.4,2,0.1),sizeValue=el('output'),leadingValue=el('output');
    const sizeLabel=labeled('글자 크기',size),leadingLabel=labeled('줄 간격',leading);sizeLabel.append(sizeValue);leadingLabel.append(leadingValue);
    panes['읽기 설정'].append(labeled('채팅 화면',reader),sizeLabel,leadingLabel,labeled('PNG 카드 테마',cardTheme),el('p','hint','읽기 설정은 자동 저장돼요. 카드 테마는 다음 PNG에 적용돼요.'));
    for(const e of [reader,size,leading])e.addEventListener('input',()=>run(()=>api.setPrefs({theme:reader.value,fontSize:Number(size.value),lineHeight:Number(leading.value)})));
    function png(scene){run(()=>deck.cards.downloadCard(scene,cardTheme.value),'4:5 PNG 카드를 저장했어요.');}
    function save(scene){run(()=>api.save(deck.storage.newBook(scene)),'보관함에 저장했어요. 태그와 메모는 보관함에서 편집하세요.');}
    function entry(scene,stored){
      const a=el('article','entry');a.append(el('h3','',scene.character));
      for(const p of deck.parser.parseScene(scene.text)){a.append(el('p','quote '+p.kind,p.text));}
      const row=el('div','row');
      if(!stored){row.append(button('북마크',()=>save(scene),'primary'),button('PNG 저장',()=>png(scene)));a.append(row);return a;}
      if(scene.tags.length||scene.note)a.append(el('p','meta',[scene.tags.map(t=>'#'+t).join(' '),scene.note].filter(Boolean).join(' · ')));
      row.append(button('PNG 저장',()=>png(scene)),button('삭제',()=>run(()=>api.remove(scene.id),'장면을 삭제했어요.')));a.append(row);
      const edit=el('details'),note=el('input'),tags=el('input');note.maxLength=140;note.value=scene.note;tags.value=scene.tags.join(', ');
      edit.append(el('summary','','메모 · 태그 편집'),labeled('메모',note),labeled('태그 (쉼표로 구분)',tags),
        button('변경 저장',()=>run(()=>api.save({...scene,note:note.value,tags:tags.value.split(',')}),'변경했어요.')));a.append(edit);
      return a;
    }
    function drawBooks(){
      const matches=deck.storage.filterBooks(books,query.value,tagFilter.value);
      archiveList.replaceChildren(...matches.map(b=>entry(b,true)));
      if(!matches.length)archiveList.append(el('p','hint',books.length?'검색과 일치하는 장면이 없어요.':'아직 저장한 장면이 없어요.'));
    }
    function setBooks(items){
      books=items;const old=tagFilter.value;tagFilter.replaceChildren();
      for(const t of ['',...new Set(books.flatMap(b=>b.tags))]){const opt=el('option','',t||'모든 태그');opt.value=t;tagFilter.append(opt);}tagFilter.value=old;drawBooks();
    }
    function setScenes(items){
      sceneList=items;recent.replaceChildren(...sceneList.slice(-15).reverse().map(s=>entry(s,false)));
      if(!sceneList.length)recent.append(el('p','hint','감지된 메시지가 없어요. 드래그 북마크는 계속 쓸 수 있어요.'));
    }
    function setPrefs(next){prefs=next;reader.value=prefs.theme;size.value=prefs.fontSize;leading.value=prefs.lineHeight;sizeValue.value=prefs.fontSize+'px';leadingValue.value=prefs.lineHeight.toFixed(1);}
    function selectScene(s){chosen=s;guide.textContent='선택됨: '+s.text.slice(0,55)+(s.text.length>55?'…':'');}
    tab(active);return {open,setScenes,setBooks,setPrefs,selectScene,status};
  }
  deck.panel={mount};
})();
