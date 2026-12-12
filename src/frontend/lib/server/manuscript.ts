import { createHash } from 'node:crypto';

export type ParsedBlock = { type: 'paragraph'; text: string; hash: string } | { type: 'illustration'; marker: string; fileName: string };
export type Dictionary = { termId: string; words: string[] }[];
export type Occurrence = { termId: string; blockId: string; blockNumber: number; start: number; length: number; matchedText: string };
type TextBlock = { id: string; sort_order: number; text_content: string | null };

const MARKER = /^\[삽화:\s*(.+?)\s*\]$/;

// 빈 줄로 문단을 나눈다. 한 줄을 다 차지하는 [삽화:파일명]은 별도 블록이 된다
export function parseManuscript(source: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  let lines: string[] = [];
  const flush = () => {
    const text = lines.join(' ');
    if (text) blocks.push({ type: 'paragraph', text, hash: createHash('sha256').update(text).digest('hex') });
    lines = [];
  };
  for (const raw of source.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    const line = raw.trim();
    const marker = MARKER.exec(line);
    if (!line || marker) flush();
    if (marker) blocks.push({ type: 'illustration', marker: line, fileName: marker[1] });
    else if (line) lines.push(line);
  }
  flush();
  return blocks;
}

// 본문에서 옛말이 나오는 위치를 모두 찾는다. 긴 낱말이 차지한 자리에는 짧은 낱말을 맞추지 않는다
export function findOccurrences(blocks: TextBlock[], dictionary: Dictionary): Occurrence[] {
  const words = dictionary.flatMap(t => t.words.map(word => ({ word, termId: t.termId }))).sort((a, b) => b.word.length - a.word.length);
  return blocks.flatMap(block => {
    const text = block.text_content ?? '';
    const taken = new Array<boolean>(text.length).fill(false);
    const found: Occurrence[] = [];
    for (const { word, termId } of words) {
      for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
        if (taken.slice(at, at + word.length).some(Boolean)) continue;
        taken.fill(true, at, at + word.length);
        found.push({ termId, blockId: block.id, blockNumber: block.sort_order, start: at, length: word.length, matchedText: word });
      }
    }
    return found.sort((a, b) => a.start - b.start);
  });
}

export const contextOf = (text: string, start: number, length: number) => text.slice(Math.max(0, start - 20), start + length + 20);
