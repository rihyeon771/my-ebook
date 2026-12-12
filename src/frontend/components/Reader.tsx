'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, loginPath } from '@/lib/api';
import { useStored } from '@/lib/store';
import type { EpisodeContent, Settings, Term, TocItem } from '@/lib/types';
import Icon from './Icon';
import { Paragraph, Picture } from './StoryText';
import { useToast } from './Toast';
import { Progress } from './ui';

const titles = { toc: '이야기 목록', settings: '읽기 설정', term: '옛말 풀이' };
const FONT = [['normal', 18, '보통'], ['large', 22, '크게'], ['xlarge', 26, '아주 크게']] as const;
type Choice = Pick<Settings, 'fontSize' | 'theme'>;
const DEFAULTS: Choice = { fontSize: 'large', theme: 'light' };

type Props = {
  book: { bookId: string; title: string }; episode: { episodeId: string; order: number; title: string; isPreview: boolean };
  toc: TocItem[]; content: EpisodeContent | null; settings: Settings | null; // settings가 null이면 비회원
};

// 산 책에서 읽던 위치를 저장하고, 끝까지 읽으면 완독을 기록한다
function useReadingRecord(content: EpisodeContent | null, completed: boolean, onComplete: () => void) {
  const endRef = useRef<HTMLDivElement>(null);
  const done = useRef(onComplete);
  useEffect(() => { done.current = onComplete; });
  const owned = content?.access === 'owned' && content.blocks.length > 0;
  const bookId = content?.book.bookId;
  const episodeId = content?.episode.episodeId;
  const lastBlockId = content?.lastBlockId;

  useEffect(() => {
    if (!owned) return;
    let saved = '';
    let timer: number | undefined;
    const save = () => {
      const blocks = [...document.querySelectorAll<HTMLElement>('[data-block]')];
      const blockId = (blocks.find(b => b.getBoundingClientRect().bottom > 70) ?? blocks[blocks.length - 1])?.id;
      if (!blockId || blockId === saved) return;
      saved = blockId;
      api('PUT', `/reading/${bookId}/position`, { episodeId, blockId, savedAt: new Date().toISOString() }, { keepalive: true }).catch(() => { saved = ''; });
    };
    const later = () => { window.clearTimeout(timer); timer = window.setTimeout(save, 3000); };
    const hidden = () => { if (document.visibilityState === 'hidden') save(); };
    later();
    window.addEventListener('scroll', later, { passive: true });
    document.addEventListener('visibilitychange', hidden);
    return () => { window.clearTimeout(timer); window.removeEventListener('scroll', later); document.removeEventListener('visibilitychange', hidden); };
  }, [owned, bookId, episodeId]);

  useEffect(() => {
    if (!owned || completed || !endRef.current) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timer);
      if (entry.isIntersecting) timer = window.setTimeout(() => {
        observer.disconnect();
        api('POST', `/reading/${bookId}/episodes/${episodeId}/complete`, { lastBlockId }).then(() => done.current()).catch(() => {});
      }, 1000);
    });
    observer.observe(endRef.current);
    return () => { window.clearTimeout(timer); observer.disconnect(); };
  }, [owned, completed, bookId, episodeId, lastBlockId]);
  return endRef;
}

export default function Reader({ book, episode, toc, content, settings }: Props) {
  const notify = useToast();
  const member = settings !== null;
  const [panel, setPanel] = useState<keyof typeof titles | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const [local, setLocal] = useStored<Choice>('reader-settings', DEFAULTS);
  const [account, setAccount] = useState<Choice>(settings ?? DEFAULTS);
  const { fontSize, theme } = member ? account : local;
  const dark = theme === 'dark';
  const endRef = useReadingRecord(content, toc.some(t => t.episodeId === episode.episodeId && t.completed), () => notify('한 편을 끝까지 읽었어요'));

  const change = (next: Partial<Choice>) => {
    if (!member) return setLocal({ ...local, ...next });
    setAccount({ ...account, ...next });
    api('PUT', '/me/settings', next).catch(() => notify('설정을 저장하지 못했어요'));
  };
  useEffect(() => {
    if (!panel) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [panel]);
  const toggle = (next: 'toc' | 'settings') => setPanel(panel === next ? null : next);
  const bookPath = `/books/${book.bookId}`;
  const nextId = content?.episode.nextEpisodeId;

  return <main className={`reader ${dark ? 'reader-dark' : ''}`}>
    <div className="reader-top"><Link href={content?.access === 'owned' ? '/library' : bookPath} className="flex items-center gap-2"><Icon name="left"/> <span className="max-[700px]:hidden">나가기</span></Link><div><strong>{book.title}</strong><span className="reader-separator">|</span> {episode.order}. {episode.title} {content?.access === 'preview' && <span className="preview-badge">미리보기</span>}</div><div className="reader-tools"><button onClick={() => toggle('toc')} aria-label="목차"><Icon name="list"/> <span>목차</span></button><button onClick={() => toggle('settings')} aria-label="설정"><Icon name="settings"/> <span>설정</span></button></div></div>
    {content ? <article className="reader-content" style={{ fontSize: FONT.find(([key]) => key === fontSize)![1] }}>
      <div className="reader-chapter">{episode.order}번째 이야기 <span>{String(episode.order).padStart(2, '0')}</span></div><h1>{episode.title}</h1><div className="reader-divider"><span>✳</span></div>
      {content.blocks.map(b => <div key={b.blockId} id={b.blockId} data-block className="scroll-mt-20">{b.type === 'paragraph'
        ? <p><Paragraph text={b.text} links={content.termLinks.filter(l => l.blockId === b.blockId)} terms={content.terms} onTerm={t => { setTerm(t); setPanel('term'); }}/></p>
        : <Picture block={b} dark={dark}/>}</div>)}
      <div ref={endRef}/>
      <div className="reader-end"><Icon name="spark" size={24}/>
        {!content.blocks.length ? <><h2>이야기를 준비하고 있어요</h2><p>조금만 기다려 주세요.</p></>
          : content.access === 'preview' ? <><h2>다음 이야기도 궁금한가요?</h2><p>이 책에 담긴 이야기를 모두 만나보세요.</p></>
          : <><h2>{nextId ? '다음 이야기로 넘어갈까요?' : '이 책을 끝까지 읽었어요'}</h2><p>{nextId ? '이어지는 이야기가 기다리고 있어요.' : '다른 이야기도 만나 보세요.'}</p></>}
        {content.access === 'preview' ? <Link className="primary-button" href={bookPath}>책 소개 보기 <Icon name="arrow" size={17}/></Link>
          : nextId ? <Link className="primary-button" href={`/read/${book.bookId}/${nextId}`}>다음 이야기 <Icon name="arrow" size={17}/></Link>
          : <Link className="primary-button" href="/library">내 서재로 <Icon name="arrow" size={17}/></Link>}
      </div></article>
      : <div className="reader-content"><div className="reader-end"><Icon name="lock" size={24}/><h2>소장하면 읽을 수 있어요</h2><p>이 책에 담긴 이야기를 모두 만나보세요.</p><Link className="primary-button" href={bookPath}>책 소개 보기 <Icon name="arrow" size={17}/></Link>{!member && <p className="mt-5">이미 샀다면 <Link className="font-bold underline" href={loginPath(`/read/${book.bookId}/${episode.episodeId}`)}>로그인</Link>해 주세요.</p>}</div></div>}
    <div className="reader-bottom"><Progress value={Math.round(episode.order / toc.length * 100)}/><span>{episode.order} / {toc.length}편</span></div>
    {panel && <div className="panel-backdrop" onClick={() => setPanel(null)}><aside className="reader-panel" role="dialog" aria-modal="true" aria-label={titles[panel]} onClick={e => e.stopPropagation()}>
      <div className="panel-heading"><h2>{titles[panel]}</h2><button onClick={() => setPanel(null)} aria-label="닫기"><Icon name="close"/></button></div>
      {panel === 'toc' && <div className="toc-list">{toc.map(ep => <Link key={ep.episodeId} className={ep.episodeId === episode.episodeId ? 'current' : ''} href={`/read/${book.bookId}/${ep.episodeId}`} onClick={() => setPanel(null)}><span>{ep.order}</span>{ep.title}<small>{ep.episodeId === episode.episodeId ? '지금 보는 편' : ep.locked ? <Icon name="lock" size={16}/> : ep.completed ? '다 읽음' : content?.access === 'owned' ? '' : '무료'}</small></Link>)}</div>}
      {panel === 'settings' && <div className="setting-content"><h3>글자 크기</h3><div className="segmented">{FONT.map(([key, px, label]) => <button className={fontSize === key ? 'active' : ''} onClick={() => change({ fontSize: key })} key={key}><span style={{ fontSize: px }}>가</span><small>{label}</small></button>)}</div><h3>화면</h3><div className="segmented two"><button className={!dark ? 'active' : ''} onClick={() => change({ theme: 'light' })}>밝게</button><button className={dark ? 'active' : ''} onClick={() => change({ theme: 'dark' })}>어둡게</button></div></div>}
      {panel === 'term' && term && <div className="term-content"><div className="term-title">{term.word}</div><h3>① 뜻</h3><p>{term.meaning}</p><h3>② 쉬운 말</h3><p>{term.easyExplanation}</p><h3>③ 이야기 속 예문</h3><blockquote>“{term.example}”</blockquote><h3>④ 관련 말</h3>{term.related.map(r => <span className="related-word" key={r.termId ?? r.word}>{r.word}</span>)}</div>}
    </aside></div>}
  </main>;
}
