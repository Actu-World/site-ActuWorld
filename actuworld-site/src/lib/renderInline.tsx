import type { ReactNode } from 'react';

// Partagé par l'aperçu du Studio et les pages Articles du site.
/**
 * Rendu inline — miroir de renderInlineBold de l'app (common/RichText.tsx) :
 * gras **…** ou __…__, italique *…* ou _…_, italique imbriqué dans le gras.
 */
export function renderInline(text: string, keyPrefix = 'rt-'): ReactNode[] {
  const renderItalic = (s: string, kPref: string): ReactNode[] => {
    const out: ReactNode[] = [];
    let i = 0;
    let buf = '';
    const pushBuf = () => { if (buf) { out.push(buf); buf = ''; } };
    while (i < s.length) {
      const ch = s[i];
      const next = s[i + 1];
      // Ne pas traiter un marqueur double (gras) comme de l'italique
      if ((ch === '*' || ch === '_') && next !== ch) {
        const end = s.indexOf(ch, i + 1);
        if (end > i + 1) {
          pushBuf();
          out.push(<em key={`${kPref}i-${i}`}>{s.slice(i + 1, end)}</em>);
          i = end + 1;
          continue;
        }
      }
      buf += ch;
      i += 1;
    }
    pushBuf();
    return out;
  };

  const nodes: ReactNode[] = [];
  let i = 0;
  let buffer = '';
  const pushBuffer = () => { if (buffer) { nodes.push(buffer); buffer = ''; } };
  while (i < text.length) {
    const two = text.slice(i, i + 2);
    if (two === '**' || two === '__') {
      const end = text.indexOf(two, i + 2);
      if (end > i + 2) {
        pushBuffer();
        nodes.push(
          <strong key={`${keyPrefix}b-${i}`}>{renderItalic(text.slice(i + 2, end), `${keyPrefix}bi-${i}-`)}</strong>
        );
        i = end + 2;
        continue;
      }
    }
    const ch = text[i];
    const next = text[i + 1];
    if ((ch === '*' || ch === '_') && next !== ch) {
      const end = text.indexOf(ch, i + 1);
      if (end > i + 1) {
        pushBuffer();
        nodes.push(<em key={`${keyPrefix}i-${i}`}>{text.slice(i + 1, end)}</em>);
        i = end + 1;
        continue;
      }
    }
    buffer += text[i];
    i += 1;
  }
  pushBuffer();
  return nodes;
}
