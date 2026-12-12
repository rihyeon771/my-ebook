'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getBook, getEpisodes } from '@/lib/data';
import { useStored } from '@/lib/store';
import Icon from './Icon';
import { Progress } from './ui';

const titles = { toc: '이야기 목록', settings: '읽기 설정', term: '옛말 풀이' };

export default function Reader({ bookId, episodeId }: { bookId: number; episodeId: number }) {
  const book = getBook(bookId)!;
  const episodes = getEpisodes(book);
  const episode = episodes[episodeId - 1];
  const [panel, setPanel] = useState<keyof typeof titles | null>(null);
  const [fontSize, setFontSize] = useStored('reader-font', 22);
  const [dark, setDark] = useStored('reader-dark', false);
  useEffect(() => {
    if (!panel) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [panel]);
  const toggle = (next: 'toc' | 'settings') => setPanel(panel === next ? null : next);

  return <main className={`reader ${dark ? 'reader-dark' : ''}`}>
    <div className="reader-top"><Link href={`/books/${book.id}`} className="flex items-center gap-2"><Icon name="left"/> <span className="max-[700px]:hidden">나가기</span></Link><div><strong>{book.title}</strong><span className="reader-separator">|</span> {episode.id}. {episode.title} {episode.preview && <span className="preview-badge">미리보기</span>}</div><div className="reader-tools"><button onClick={() => toggle('toc')} aria-label="목차"><Icon name="list"/> <span>목차</span></button><button onClick={() => toggle('settings')} aria-label="설정"><Icon name="settings"/> <span>설정</span></button></div></div>
    {episode.preview ? <article className="reader-content" style={{ fontSize }}><div className="reader-chapter">첫 번째 이야기 <span>01</span></div><h1>흥부와 놀부</h1><p className="reader-intro">마음을 나누면 복이 찾아와요</p><div className="reader-divider"><span>✳</span></div><p>옛날 옛적, 한 마을에 흥부와 놀부 형제가 살았어요. 형인 놀부는 욕심이 많았지만, 동생 흥부는 마음씨가 참 고왔어요.</p><p>어느 봄날이었어요. 흥부는 마당에서 다리를 다친 제비 한 마리를 발견했어요. 흥부는 깜짝 놀라 제비를 조심스럽게 안아 들었지요.</p><div className="reader-illustration"><div className="illustration-caption">마음을 다해 돌보는 흥부</div></div><p>흥부는 제비의 다리를 정성껏 묶어 주었어요. 시간이 흘러 다리가 나은 제비는 고맙다는 듯 흥부 곁을 빙글빙글 돌다가 멀리 날아갔어요.</p><p>이듬해 봄, 다시 찾아온 제비가 흥부에게 <button className="term-link" onClick={() => setPanel('term')}>박씨</button> 하나를 물어다 주었어요. 흥부는 그 씨앗을 마당 한편에 심고 매일 물을 주었답니다.</p><div className="reader-end"><Icon name="spark" size={24}/><h2>다음 이야기도 궁금한가요?</h2><p>이 책에 담긴 이야기를 모두 만나보세요.</p><Link className="primary-button" href={`/books/${book.id}`}>책 소개 보기 <Icon name="arrow" size={17}/></Link></div></article> : <div className="reader-content"><div className="reader-end"><Icon name="lock" size={24}/><h2>소장하면 읽을 수 있어요</h2><p>이 책에 담긴 이야기를 모두 만나보세요.</p><Link className="primary-button" href={`/books/${book.id}`}>책 소개 보기 <Icon name="arrow" size={17}/></Link></div></div>}
    <div className="reader-bottom"><Progress value={Math.round(episode.id / book.episodes * 100)}/><span>{episode.id} / {book.episodes}편</span></div>
    {panel && <div className="panel-backdrop" onClick={() => setPanel(null)}><aside className="reader-panel" role="dialog" aria-modal="true" aria-label={titles[panel]} onClick={e => e.stopPropagation()}>
      <div className="panel-heading"><h2>{titles[panel]}</h2><button onClick={() => setPanel(null)} aria-label="닫기"><Icon name="close"/></button></div>
      {panel === 'toc' && <div className="toc-list">{episodes.map(ep => <Link key={ep.id} className={ep.id === episode.id ? 'current' : ''} href={`/read/${book.id}/${ep.id}`} onClick={() => setPanel(null)}><span>{ep.id}</span>{ep.title}<small>{ep.id === episode.id ? '지금 보는 편' : ep.preview ? '무료' : <Icon name="lock" size={16}/>}</small></Link>)}</div>}
      {panel === 'settings' && <div className="setting-content"><h3>글자 크기</h3><div className="segmented">{[18,22,26].map((n,i) => <button className={fontSize === n ? 'active' : ''} onClick={() => setFontSize(n)} key={n}><span style={{fontSize:n}}>가</span><small>{['보통','크게','아주 크게'][i]}</small></button>)}</div><h3>화면</h3><div className="segmented two"><button className={!dark ? 'active' : ''} onClick={() => setDark(false)}>밝게</button><button className={dark ? 'active' : ''} onClick={() => setDark(true)}>어둡게</button></div></div>}{panel === 'term' && <div className="term-content"><div className="term-title">박씨 <span>명사</span></div><h3>① 뜻</h3><p>박의 씨앗을 말해요.</p><h3>② 쉬운 말</h3><p>동그란 박이 자라나는 작은 씨앗이에요.</p><h3>③ 이야기 속 예문</h3><blockquote>“제비가 흥부에게 박씨 하나를 물어다 주었어요.”</blockquote><h3>④ 관련 말</h3><span className="related-word">씨앗</span><span className="related-word">박</span></div>}
    </aside></div>}
  </main>;
}
