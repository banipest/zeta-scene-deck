(() => {
  'use strict';
  const deck = globalThis.ZetaScene ??= {};
  const PREFIX = 'zeta-scene-deck:v1:', BOOK = PREFIX + 'book:', PREFS = PREFIX + 'prefs';
  const VERSION = 1, MAX_BOOKS = 1000, MAX_TEXT = 4500;
  const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function normalizeBook(v) {
    if (!isRecord(v) || typeof v.id !== 'string' || !/^[\w-]{1,80}$/.test(v.id) ||
        typeof v.text !== 'string' || !v.text.trim() || v.text.length > MAX_TEXT ||
        !Number.isFinite(v.createdAt) || v.createdAt < 0 || v.createdAt > 8640000000000000)
      throw new Error('장면의 형식 또는 길이를 확인해 주세요.');
    if (v.tags !== undefined && (!Array.isArray(v.tags) || v.tags.some(t => typeof t !== 'string')))
      throw new Error('태그 목록을 읽을 수 없어요.');
    return {id:v.id, createdAt:v.createdAt, text:v.text.trim(), character:String(v.character || '장면').slice(0,80),
      note:String(v.note ?? '').replace(/[\r\n]+/g,' ').slice(0,140),
      tags:[...new Set((v.tags ?? []).map(t=>t.trim().replace(/^#/,'').slice(0,24)).filter(Boolean))].slice(0,8)};
  }
  function newBook(scene) {
    return normalizeBook({...scene,id:globalThis.crypto.randomUUID(),createdAt:Date.now()});
  }
  function decodeArchive(raw) {
    let parsed;
    try { parsed = JSON.parse(raw); } catch { throw new Error('올바른 JSON 파일이 아니에요.'); }
    if (parsed?.version !== VERSION || !Array.isArray(parsed.bookmarks) || parsed.bookmarks.length > MAX_BOOKS)
      throw new Error('Scene Deck v1 보관함 파일만 가져올 수 있어요.');
    return [...new Map(parsed.bookmarks.map(b=>{const clean=normalizeBook(b);return [clean.id,clean]})).values()];
  }
  const encodeArchive = items => JSON.stringify({version:VERSION,bookmarks:items.map(normalizeBook)},null,2);
  function filterBooks(items, query='', tag='') {
    const q=query.trim().toLocaleLowerCase();
    return items.filter(b=>(!tag || b.tags.includes(tag)) &&
      [b.character,b.text,b.note,...b.tags].join('\n').toLocaleLowerCase().includes(q));
  }
  // One key per bookmark: writes to one card never replace another tab's deck.
  function createStore({chromeApi,local}={}) {
    const area=chromeApi?.storage?.local;
    if (!area && !local) throw new Error('사용 가능한 로컬 저장 공간이 없어요.');
    const readAll = async () => {
      if (area) return area.get(null);
      const result={};
      for(let i=0;i<local.length;i++){const k=local.key(i); if(k?.startsWith(PREFIX)) result[k]=JSON.parse(local.getItem(k));}
      return result;
    };
    const write = async entries => {
      if(area) return area.set(entries);
      for(const [key,val] of Object.entries(entries)) local.setItem(key,JSON.stringify(val));
    };
    const readKey = async key => area ? (await area.get(key))[key] : JSON.parse(local.getItem(key) || 'null');
    const store = {
      async list(){return Object.entries(await readAll()).filter(([k])=>k.startsWith(BOOK))
        .map(([,v])=>normalizeBook(v)).sort((a,b)=>b.createdAt-a.createdAt || a.id.localeCompare(b.id));},
      async save(book) {const b=normalizeBook(book);await write({[BOOK+b.id]:b});return b;},
      async remove(id){if(area) return area.remove(BOOK+id);local.removeItem(BOOK+id);},
      async import(raw){const incoming=decodeArchive(raw);const current=new Set((await store.list()).map(b=>b.id));
        const additions=incoming.filter(b=>!current.has(b.id)); if(additions.length) await write(Object.fromEntries(additions.map(b=>[BOOK+b.id,b])));
        return additions.length;},
      async getPrefs(){return (await readKey(PREFS)) ?? {};},
      async setPrefs(prefs){await write({[PREFS]:prefs});}
    };
    return store;
  }
  deck.storage={PREFIX,MAX_TEXT,normalizeBook,newBook,decodeArchive,encodeArchive,filterBooks,createStore};
  if(typeof module!=='undefined') module.exports=deck.storage;
})();
