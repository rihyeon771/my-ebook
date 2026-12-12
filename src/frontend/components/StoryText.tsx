import type { Block, Term, TermLink } from '@/lib/types';

// 문단 안의 옛말을 누를 수 있게 나눠 그린다
export function Paragraph({ text, links, terms, onTerm }: { text: string; links: TermLink[]; terms: Record<string, Term>; onTerm?: (term: Term) => void }) {
  const parts = [];
  let at = 0;
  for (const l of [...links].sort((a, b) => a.start - b.start)) {
    if (l.start < at) continue;
    const word = text.slice(l.start, l.start + l.length);
    parts.push(text.slice(at, l.start), onTerm ? <button key={l.linkId} className="term-link" onClick={() => onTerm(terms[l.termId])}>{word}</button> : <mark key={l.linkId}>{word}</mark>);
    at = l.start + l.length;
  }
  return <>{parts}{text.slice(at)}</>;
}

export function Picture({ block, dark }: { block: Exclude<Block, { type: 'paragraph' }>; dark: boolean }) {
  const set = block.type === 'illustration' ? block.image?.srcset : (dark && block.image?.dark ? block.image.dark : block.image?.light)?.srcset;
  // 이미지를 쓸 수 없으면 대체 텍스트를 보여준다
  if (!set?.length) return block.alt ? <div className="my-8 rounded-md border border-dashed border-[#d8c9ab] p-6 text-center text-sm">{block.alt}</div> : null;
  return <figure className="my-8"><img className="w-full rounded-md" src={set[set.length - 1].url} srcSet={set.map(s => `${s.url} ${s.width}w`).join(', ')} sizes="(max-width: 700px) 100vw, 640px" alt={block.alt ?? ''}/></figure>;
}
