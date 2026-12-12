import 'server-only';
import { db } from '@/lib/db';
import type { Block, Settings, Term } from '@/lib/types';
import { byOrder } from './books';
import { kst } from './http';
import { run } from './query';

const SIGNED_URL_TTL = Number(process.env.SIGNED_URL_TTL_SECONDS) || 3600;
const WIDTHS = [480, 960, 1440];
export const KIND_LABEL: Record<string, string> = { character_map: '인물 관계도', story_flow: '이야기 흐름도', lesson: '교훈 정리' };

export const loadBlocks = (episodeId: string) =>
  run<any[]>(db.from('episode_blocks').select('id, type, sort_order, text_content, text_hash, marker, illustration_id, illustrations(alt, asset_base_path)').eq('episode_id', episodeId).order('sort_order'));

const loadDiagramLinks = (episodeId: string) =>
  run<any[]>(db.from('diagram_links').select('id, after_block_id, sort_order, status, diagrams(id, title, kind, alt, diagram_assets(mode, width, path))').eq('episode_id', episodeId).order('sort_order'));

type Placed = { id: string; block?: any; link?: any };

// 도식은 연결된 문단 바로 뒤에 끼워 넣는다(DB설계서 5.2)
const assemble = (blocks: any[], links: any[]): Placed[] => blocks.flatMap(b => [
  { id: b.id, block: b },
  ...links.filter(l => l.status === 'ok' && l.after_block_id === b.id).map(l => ({ id: `d-${l.id}`, link: l })),
]);

export async function loadBlockIds(episodeId: string): Promise<string[]> {
  const [blocks, links] = await Promise.all([loadBlocks(episodeId), loadDiagramLinks(episodeId)]);
  return assemble(blocks, links).map(p => p.id);
}

async function signImages(paths: string[]): Promise<Map<string, string>> {
  if (!paths.length) return new Map();
  const { data, error } = await db.storage.from('content-images').createSignedUrls(paths, SIGNED_URL_TTL);
  if (error) console.error('[storage] 서명 URL 발급 실패', error.message);
  return new Map((data ?? []).flatMap(d => (d.path && d.signedUrl && !d.error ? [[d.path, d.signedUrl] as const] : [])));
}

const toTerm = (t: any): Term => ({
  termId: t.id, word: t.word, meaning: t.meaning, easyExplanation: t.easy_explanation, example: t.example,
  related: [...t.term_relations].sort(byOrder).map((r: any) => ({ termId: r.related_term_id, word: r.related?.word ?? r.related_word })),
});

// 뷰어(confirmedOnly)와 관리자 미리보기가 함께 쓰는 편 본문
export async function loadEpisodeBody(episodeId: string, confirmedOnly: boolean) {
  let linkQuery = db.from('term_links').select(`id, block_id, start_pos, length, matched_text, status,
    terms(id, word, meaning, easy_explanation, example, term_relations!term_relations_term_id_fkey(sort_order, related_term_id, related_word, related:terms!term_relations_related_term_id_fkey(word)))`)
    .eq('episode_id', episodeId).order('created_at');
  if (confirmedOnly) linkQuery = linkQuery.eq('status', 'confirmed');
  const [rawBlocks, diagramLinks, rawLinks] = await Promise.all([loadBlocks(episodeId), loadDiagramLinks(episodeId), run<any[]>(linkQuery)]);

  const placed = assemble(rawBlocks, diagramLinks);
  const urls = await signImages(placed.flatMap(({ block, link }) =>
    link ? link.diagrams.diagram_assets.map((a: any) => a.path)
      : block.illustrations ? WIDTHS.map(w => `${block.illustrations.asset_base_path}_${w}.webp`) : []));

  const srcset = (items: { width: number; path: string }[]) =>
    items.filter(i => urls.has(i.path)).sort((a, b) => a.width - b.width).map(i => ({ width: i.width, url: urls.get(i.path)! }));
  const diagramImage = (assets: any[], mode: string) => {
    const set = srcset(assets.filter(a => a.mode === mode));
    return set.length ? { srcset: set.filter(s => s.width <= 1440), zoom: set[set.length - 1].url } : null;
  };

  const blocks = placed.map(({ id, block, link }): Block => {
    if (link) {
      const d = link.diagrams;
      const light = diagramImage(d.diagram_assets, 'light');
      return { blockId: id, type: 'diagram', diagramId: d.id, kind: d.kind, kindLabel: KIND_LABEL[d.kind], alt: d.alt, image: light && { light, dark: diagramImage(d.diagram_assets, 'dark') } };
    }
    if (block.type === 'paragraph') return { blockId: id, type: 'paragraph', text: block.text_content as string };
    const base = block.illustrations?.asset_base_path;
    const set = base ? srcset(WIDTHS.map(width => ({ width, path: `${base}_${width}.webp` }))) : [];
    return { blockId: id, type: 'illustration', alt: block.illustrations?.alt ?? null, image: set.length ? { src: (set.find(s => s.width === 960) ?? set[0]).url, srcset: set } : null };
  });

  const textOf = new Map<string, string>(rawBlocks.map(b => [b.id, b.text_content ?? '']));
  const links = rawLinks.filter(l => {
    if (!confirmedOnly) return true;
    const matches = textOf.get(l.block_id)?.slice(l.start_pos, l.start_pos + l.length) === l.matched_text;
    if (!matches) console.error('[term-link] 본문과 위치가 맞지 않아 제외', l.id);
    return matches;
  });

  return {
    rawBlocks, diagramLinks, blocks,
    lastBlockId: placed[placed.length - 1]?.id ?? null,
    termLinks: links.map(l => ({ linkId: l.id, blockId: l.block_id, start: l.start_pos, length: l.length, termId: l.terms.id, ...(confirmedOnly ? {} : { status: l.status }) })),
    terms: Object.fromEntries(links.map(l => [l.terms.id, toTerm(l.terms)])),
    imageUrlExpiresAt: urls.size ? new Date(Date.now() + SIGNED_URL_TTL * 1000).toISOString() : null,
  };
}

const toSettings = (row: any): Settings => ({ fontSize: row?.font_size ?? 'large', theme: row?.theme ?? 'light', updatedAt: kst(row?.updated_at) });
export const loadSettings = async (userId: string) => toSettings(await run(db.from('user_settings').select('*').eq('user_id', userId).maybeSingle()));
export const saveSettings = async (userId: string, change: { font_size?: unknown; theme?: unknown }) =>
  toSettings(await run(db.from('user_settings').upsert({ user_id: userId, ...change }).select().single()));
