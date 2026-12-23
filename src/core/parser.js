// Classic scripts run in MV3's isolated world and on file:// without a module loader.
(() => {
  'use strict';
  const deck = globalThis.ZetaScene ??= {};
  const marks = /("[^"\n]+"|“[^”\n]+”|\*[^*\n]+\*|\([^()\n]+\))/gu;
  function parseScene(value) {
    const parts = [];
    for (const line of String(value ?? '').split(/\r?\n/)) {
      let end = 0;
      const push = (kind, text) => { if (text.trim()) parts.push({kind, text: text.trim()}); };
      for (const m of line.matchAll(marks)) {
        push('plain', line.slice(end, m.index));
        const marked = m[0];
        const direction = marked[0] === '*' || marked[0] === '(';
        push(direction ? 'stage' : 'speech', direction ? marked.slice(1,-1) : marked);
        end = m.index + marked.length;
      }
      push('plain', line.slice(end));
    }
    return parts;
  }

  const segmenter = new Intl.Segmenter('ko', {granularity:'grapheme'});
  const graphemes = s => Array.from(segmenter.segment(s), g => g.segment);
  // Prefer word boundaries, but an unspaced Korean word may be longer than a line.
  function wrapText(text, width, measure) {
    const lines = [];
    for (const paragraph of String(text).split(/\r?\n/)) {
      let line = '';
      for (const word of paragraph.trim().split(/\s+/u).filter(Boolean)) {
        const next = line ? line + ' ' + word : word;
        if (measure(next) <= width) { line = next; continue; }
        if (line) { lines.push(line); line = ''; }
        if (measure(word) <= width) { line = word; continue; }
        for (const ch of graphemes(word)) {
          if (line && measure(line + ch) > width) { lines.push(line); line = ''; }
          line += ch;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  deck.parser = {parseScene, wrapText, graphemes};
  if (typeof module !== 'undefined') module.exports = deck.parser;
})();
