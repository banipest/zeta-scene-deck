(() => {
  'use strict';
  const deck = globalThis.ZetaScene ??= {};
  const tiers = ['[data-scene-message], [data-testid*="message" i]', '[class*="message" i]', '[role="listitem"]'];
  const editable = 'input, textarea, [contenteditable="true"], [data-zsd-host]';
  const controls = editable + ', form, button, nav, header';
  const collection = /(?:message|chat)[\s_-]*(?:list|feed|history|stream|scroller|viewport)/i;
  const part = /(?:message)[\s_-]*(?:toolbar|action|menu|timestamp|avatar|author|sender|speaker)/i;
  function extract(el) {
    const content = el.querySelector('[data-scene-body], [data-message-body], [data-testid*="message-content" i], [class*="message-content" i]') || el;
    const character = (el.getAttribute('data-character') || el.querySelector('[data-speaker]')?.textContent || '장면').trim();
    const text = (content.innerText ?? content.textContent ?? '').trim();
    return text && text.length <= deck.storage.MAX_TEXT ? {character, text} : null;
  }
  function detect(root=document) {
    for (const selector of tiers) {
      const candidates = Array.from(root.querySelectorAll(selector)).filter(el => {
        const name = [el.getAttribute('class'), el.getAttribute('data-testid')].join(' ');
        return !collection.test(name) && !part.test(name) && !el.closest(controls) &&
          !el.matches('[role="list"], [role="log"]') && !el.hidden && el.getClientRects().length;
      });
      const allowed = new Set(candidates);
      const rows = candidates.filter(el => {
        // Prefer explicit row wrappers so the author isn't lost. Otherwise keep leaves.
        if (el.matches('[data-scene-message]')) return true;
        if (el.closest('[data-scene-message]')) return false;
        return !Array.from(el.querySelectorAll(selector)).some(child => allowed.has(child));
      }).map(el => ({el, scene:extract(el)})).filter(row => row.scene);
      if (rows.length) return rows;
    }
    return [];
  }
  function selectedScene(sel=document.getSelection()) {
    if (!sel?.rangeCount || sel.isCollapsed) return null;
    const node = sel.anchorNode, el = node?.nodeType===1 ? node : node?.parentElement;
    if (!el || el.closest(editable) || el.getRootNode()!==document) return null;
    const text = sel.toString().trim();
    if (!text || text.length > deck.storage.MAX_TEXT) return null;
    const owner = el.closest('[data-character], [data-zsd-msg]');
    return {text, character:owner?.getAttribute('data-character') || '선택한 장면'};
  }
  deck.selectors = {tiers, detect, selectedScene};
})();
