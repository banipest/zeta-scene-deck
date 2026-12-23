(() => {
  'use strict';
  const D=globalThis.ZetaScene, ext=globalThis.chrome?.runtime?.id ? globalThis.chrome : null;
  // A local demo also runs standalone. Let the isolated extension instance take
  // ownership if both scripts were eligible on the same file:// document.
  const old=document.querySelector('[data-zsd-host]');
  if(old){if(!ext || old.dataset.zsdHost==='extension')return;old.dispatchEvent(new Event('zsd-dispose'));old.remove();}
  const host=document.createElement('div');host.dataset.zsdHost=ext?'extension':'standalone';
  const sheet=document.createElement('style');document.head.append(sheet);document.body.append(host);
  const store=D.storage.createStore(ext ? {chromeApi:ext}:{local:window.localStorage});
  const events=new AbortController();let ui,observer,frame=0,lastSceneKey,marked=[],roots=[],prefs=D.theme.normalizePrefs();
  function setPrefs(raw){prefs=D.theme.normalizePrefs(raw);sheet.textContent=D.theme.themeCss(prefs);ui.setPrefs(prefs);}
  async function syncBooks(){ui.setBooks(await store.list());}
  function scan(){
    frame=0;
    const rows=D.selectors.detect();
    marked.forEach(e=>e.removeAttribute('data-zsd-msg'));roots.forEach(e=>e.removeAttribute('data-zsd-chat'));
    marked=rows.map(r=>r.el);marked.forEach(e=>e.setAttribute('data-zsd-msg',''));
    roots=[...new Set(marked.map(e=>e.closest('[data-scene-feed], [role="log"], [role="list"], main')||e.parentElement).filter(Boolean))];
    roots.forEach(e=>e.setAttribute('data-zsd-chat',''));
    const recent=rows.slice(-15).map(r=>r.scene),key=JSON.stringify(recent);
    if(key!==lastSceneKey){lastSceneKey=key;ui.setScenes(recent);}
  }
  const queue=()=>{if(!frame)frame=requestAnimationFrame(scan);};
  const refresh=()=>{queue();syncBooks().catch(e=>ui.status(e.message));};
  ui=D.panel.mount(host,{
    refresh,async save(b){await store.save(b);await syncBooks();},async remove(id){await store.remove(id);await syncBooks();},
    async import(raw){const n=await store.import(raw);await syncBooks();return n;},
    async export(){D.cards.downloadBlob(new Blob([D.storage.encodeArchive(await store.list())],{type:'application/json'}),'scene-deck.json');},
    async setPrefs(p){setPrefs(p);await store.setPrefs(prefs);}
  });
  // Event handlers inside the Shadow DOM do not overwrite the last page selection.
  function captureSelection(){const chosen=D.selectors.selectedScene();if(chosen)ui.selectScene(chosen);}
  for(const ev of ['selectionchange','pointerup','keyup'])document.addEventListener(ev,captureSelection,{signal:events.signal});
  // Observe no attributes: our own theme markers should never schedule another scan.
  observer=new MutationObserver(changes=>{
    if(changes.some(c=>c.target!==sheet && c.target.parentNode!==sheet))queue();
  });observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  function onChange(changes,area){if(area!=='local')return;
    if(changes[D.storage.PREFIX+'prefs'])setPrefs(changes[D.storage.PREFIX+'prefs'].newValue||{});
    if(Object.keys(changes).some(k=>k.startsWith(D.storage.PREFIX+'book:')))syncBooks().catch(e=>ui.status(e.message));
  }
  const isPackagedDemo=location.protocol==='chrome-extension:';
  let pageTabId=null;
  if(isPackagedDemo)ext?.tabs?.getCurrent().then(t=>{pageTabId=t?.id;});
  function onMsg(m,_sender,reply){
    if(!m||m.app!=='zeta-scene-deck'||m.action!=='toggle')return;
    if(isPackagedDemo && (m.tabId==null||m.tabId!==pageTabId))return;
    ui.open();reply({ok:true});
  }
  ext?.runtime?.onMessage?.addListener(onMsg);ext?.storage?.onChanged?.addListener(onChange);
  window.addEventListener('storage',e=>{if(e.key?.startsWith(D.storage.PREFIX))start();},{signal:events.signal});
  host.addEventListener('zsd-dispose',()=>{
    events.abort();observer.disconnect();if(frame)cancelAnimationFrame(frame);
    ext?.runtime?.onMessage?.removeListener(onMsg);ext?.storage?.onChanged?.removeListener(onChange);sheet.remove();
    marked.forEach(e=>e.removeAttribute('data-zsd-msg'));roots.forEach(e=>e.removeAttribute('data-zsd-chat'));
  },{once:true});
  async function start(){try{setPrefs(await store.getPrefs());await syncBooks();queue();}catch(e){ui.status(e.message);}}
  start();
})();
