(() => {
  const d=globalThis.ZetaScene,store=d.storage.createStore({chromeApi:chrome});
  const q=id=>document.getElementById(id),msg=t=>q('status').textContent=t;
  const select=q('theme');
  for(const [v,t] of Object.entries(d.theme.themes)){const opt=document.createElement('option');opt.value=v;opt.textContent=t.name;select.append(opt);}
  const update=async()=>{q('count').textContent=(await store.list()).length;select.value=d.theme.normalizePrefs(await store.getPrefs()).theme;};
  chrome.storage.onChanged.addListener(()=>update().catch(e=>msg(e.message)));
  update().catch(e=>msg(e.message));
  select.onchange=async()=>{try{const p=d.theme.normalizePrefs({...await store.getPrefs(),theme:select.value});await store.setPrefs(p);msg('읽기 테마를 저장했어요.');}catch(e){msg(e.message);}};
  q('toggle').onclick=async()=>{try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const req={app:'zeta-scene-deck',action:'toggle',tabId:tab.id};
    let result;try{result=await chrome.tabs.sendMessage(tab.id,req);}catch{/* packaged demo is an extension page, not a content script */}
    if(!result?.ok)result=await chrome.runtime.sendMessage(req);
    if(!result?.ok)throw Error();window.close();
  }catch{msg('제타 채팅이나 체험용 채팅방에서 열어 주세요. 설치 전에 연 탭은 새로고침하세요.');}};
  q('demo').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('demo/mock-zeta.html')});
})();
