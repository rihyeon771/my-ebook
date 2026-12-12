'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { api, messageOf } from '@/lib/api';
import type { AdminEpisode, Candidate, Candidates } from '@/lib/types';
import Icon from './Icon';
import { Paragraph, Picture } from './StoryText';
import { useToast } from './Toast';

const LINK_STATUS = { pending: '미처리', confirmed: '확정', excluded: '제외', needs_recheck: '재확인 필요' };
const KINDS = [['character_map', '인물 관계도'], ['story_flow', '이야기 흐름도'], ['lesson', '교훈 정리']] as const;

export default function EpisodeEditor({ episode, candidates }: { episode: AdminEpisode; candidates: Candidates }) {
  const notify = useToast();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editorTab, setEditorTab] = useState<'manuscript' | 'terms' | 'diagrams'>('manuscript');
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const { counts } = candidates;
  const diagrams = episode.diagramLinks.filter(d => d.status === 'ok');

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    try { notify(await work()); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); }
    router.refresh();
  };
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    act(async () => {
      await api('PATCH', `/admin/episodes/${episode.episodeId}`, { title: form.get('title'), isTextbook: form.has('isTextbook'), reviewer: form.get('reviewer') || null, reviewedAt: form.get('reviewedAt') || null });
      return '저장했어요';
    });
  };
  const upload = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file || busy) return;
    if (episode.manuscript && !window.confirm('원고를 바꾸면 검수 정보가 비워지고, 바뀐 문단의 옛말 연결은 다시 확인해야 해요. 계속할까요?')) return;
    const body = new FormData();
    body.append('file', file);
    act(async () => {
      const r = await api('POST', `/admin/episodes/${episode.episodeId}/manuscript`, body);
      return r.termCandidates.created ? `원고를 올렸어요. 옛말 후보 ${r.termCandidates.created}개를 찾았어요` : '원고를 올렸어요';
    });
  };
  const decide = (c: Candidate, action: string, occurrenceIndex?: number) => act(async () => {
    await api('PATCH', `/admin/term-links/${c.linkId}`, { action, occurrenceIndex });
    return action === 'move' ? '위치를 바꿨어요' : action === 'reset' ? '미처리로 되돌렸어요' : action === 'confirm' ? '확정했어요' : '제외했어요';
  });
  const confirmAll = () => act(async () => {
    const r = await api('POST', `/admin/episodes/${episode.episodeId}/term-links/bulk`, { action: 'confirm', scope: 'all_pending' });
    return `${r.processed}건을 확정했어요${r.skipped.length ? `. ${r.skipped.length}건은 건너뛰었어요` : ''}`;
  });
  const illustrations = episode.blocks.filter(b => b.type === 'illustration');

  return <><div className="admin-page-heading"><div><div className="kicker">EPISODE EDITOR</div><h1>편 편집</h1><p>책 관리 &nbsp; / &nbsp; {episode.bookTitle} &nbsp; / &nbsp; {episode.title}</p></div><div className="admin-heading-actions"><button className="outline-button admin-btn" disabled={!episode.manuscript} onClick={() => setPreview(!preview)} aria-expanded={preview}>{preview ? '미리보기 닫기' : '원고 미리보기'}</button><button className="primary-button admin-btn" form="episode-form" disabled={busy}>저장</button></div></div>
    <form id="episode-form" key={`${episode.title}-${episode.reviewer}-${episode.reviewedAt}-${episode.isTextbook}`} className="editor-info panel" onSubmit={save}><div><label>편 제목<input name="title" defaultValue={episode.title} maxLength={100} required/></label><label>검수자<input name="reviewer" defaultValue={episode.reviewer ?? ''} maxLength={50}/></label><label>검수일<input name="reviewedAt" type="date" defaultValue={episode.reviewedAt ?? ''}/></label></div><p><input type="checkbox" id="isTextbook" name="isTextbook" style={{ width: 'auto', minHeight: 0 }} defaultChecked={episode.isTextbook}/> <label htmlFor="isTextbook" style={{ display: 'inline' }}>교과서 수록</label> &nbsp; <Icon name="info" size={17}/> 원고나 삽화를 바꾸면 검수 정보가 비워져요.</p></form>
    {preview && <div className="panel mb-5 p-8 leading-8">{episode.blocks.map(b => <div key={b.blockId} className="mb-5">{b.type === 'paragraph' ? <p><Paragraph text={b.text} links={episode.termLinks.filter(l => l.blockId === b.blockId && l.status === 'confirmed')} terms={episode.terms}/></p> : <Picture block={b} dark={false}/>}</div>)}</div>}
    <div className="editor-panel panel"><div className="admin-tabs"><button className={editorTab === 'manuscript' ? 'active' : ''} onClick={() => setEditorTab('manuscript')}>원고 · 삽화</button><button className={editorTab === 'terms' ? 'active' : ''} onClick={() => setEditorTab('terms')}>옛말 연결 <span>{candidates.items.length}</span></button><button className={editorTab === 'diagrams' ? 'active' : ''} onClick={() => setEditorTab('diagrams')}>도식 <span>{diagrams.length} / 3</span></button></div>
      {editorTab === 'manuscript' && <div className="editor-columns"><div><div className="editor-section-heading"><div><h2>원고</h2><p>이야기 원고를 올려 주세요.</p></div><span className={`status ${episode.manuscript ? 'success' : 'warning'}`}>● &nbsp; {episode.manuscript ? '업로드 완료' : '원고 없음'}</span></div>
        {episode.manuscript && <div className="uploaded-file"><span className="file-icon">MD</span><div><strong>{episode.manuscript.fileName ?? '등록된 원고'}</strong><p>{episode.manuscript.uploadedAt ? `${episode.manuscript.uploadedAt.slice(0, 10)} 업로드 · ` : ''}블록 {episode.manuscript.blockCount}개</p></div></div>}
        <input ref={fileRef} type="file" accept=".md" hidden onChange={e => upload(e.target.files?.[0])}/>
        <button className="dropzone" disabled={busy} onClick={() => fileRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}><Icon name="upload" size={25}/><strong>{busy ? '처리하고 있어요' : '파일을 끌어 놓거나 눌러서 올리기'}</strong><span>Markdown (.md), UTF-8, 1MB 이하</span></button>
        {counts.needs_recheck > 0 && <div className="notice"><Icon name="info" size={17}/> 재확인이 필요한 옛말 연결이 {counts.needs_recheck}건 있어요. <button onClick={() => setEditorTab('terms')}>확인하기 →</button></div>}</div>
        <div><div className="editor-section-heading"><div><h2>삽화</h2><p>원고의 [삽화:파일명] 표시를 보여줘요.</p></div><button className="outline-button admin-btn" onClick={() => notify('삽화 업로드는 준비 중이에요')}><Icon name="plus" size={16}/> 삽화 올리기</button></div>
          {illustrations.filter(b => b.image || b.alt).map(b => <div className="illustration-file" key={b.blockId}><div className="file-thumb"/><div><strong>{b.alt}</strong></div><span className="status success">매칭됨</span></div>)}
          {episode.illustrationWarnings.map((w, i) => <div className="illustration-file" key={i}><div className="file-thumb"/><div><strong>{w.marker}</strong></div><span className="status warning">파일 없음</span></div>)}
          {!illustrations.length && <p className="py-5 text-xs text-[#8a8275]">원고에 삽화 표시가 없어요.</p>}</div></div>}
      {editorTab === 'terms' && <div className="editor-alt"><div className="editor-section-heading"><div><h2>옛말 연결</h2><p>확정한 옛말만 본문에 밑줄로 나와요.</p></div><div className="flex items-center gap-3"><span className={`status ${counts.pending + counts.needs_recheck ? 'warning' : 'success'}`}>미처리 {counts.pending}건</span>{counts.pending > 0 && <button className="outline-button admin-btn" disabled={busy} onClick={confirmAll}>모두 확정</button>}</div></div>
        {candidates.items.map(c => <div className="term-row flex-wrap" key={c.linkId}><strong>{c.word}</strong><span>{c.blockNumber ? `블록 ${c.blockNumber}` : '위치 없음'}</span><p>{c.context ?? '바뀐 원고에서 위치를 다시 골라 주세요'}{!c.linkable && <em className="ml-2 text-[#b2562c]">사전에서 4단을 채워 주세요</em>}</p><span>{LINK_STATUS[c.status]}</span>
          {(c.occurrences.length > 1 || (!c.blockId && c.occurrences.length > 0)) && <select aria-label={`${c.word} 위치`} className="rounded border border-[#e2ded6] p-1 text-xs" disabled={busy} value={c.occurrences.findIndex(o => o.blockId === c.blockId && o.start === c.start)} onChange={e => decide(c, 'move', Number(e.target.value))}><option value={-1} disabled>위치 고르기</option>{c.occurrences.map((o, i) => <option key={i} value={i}>블록 {o.blockNumber} · {i + 1}번째</option>)}</select>}
          {(c.status === 'pending' || c.status === 'needs_recheck') && <><button disabled={busy || !c.linkable || !c.blockId} className="disabled:opacity-40" onClick={() => decide(c, 'confirm')}>확정</button><button disabled={busy} onClick={() => decide(c, 'exclude')}>제외</button></>}
          {(c.status === 'confirmed' || c.status === 'excluded') && <button disabled={busy} onClick={() => decide(c, 'reset')}>되돌리기</button>}</div>)}
        {!candidates.items.length && <p className="py-8 text-center text-xs text-[#8a8275]">{episode.manuscript ? '사전에 있는 옛말을 찾지 못했어요.' : '원고를 올리면 옛말을 찾아 드려요.'}</p>}</div>}
      {editorTab === 'diagrams' && <div className="editor-alt"><div className="editor-section-heading"><div><h2>이야기 도식</h2><p>이야기를 이해할 수 있도록 도식을 연결해요.</p></div><span className={`status ${diagrams.length >= 3 ? 'success' : 'warning'}`}>{diagrams.length} / 3개 연결</span></div>{KINDS.map(([kind, label]) => { const linked = diagrams.filter(d => d.kind === kind); return <div className="diagram-row" key={kind}><span className="feature-icon blue"><Icon name="diagram"/></span><div><strong>{label}</strong><p>{linked.length ? linked.map(d => d.title).join(', ') : '아직 연결된 도식이 없어요'}</p></div><button className="outline-button admin-btn" onClick={() => notify('도식 연결은 준비 중이에요')}>{linked.length ? '변경' : '도식 연결'}</button></div>; })}</div>}
    </div></>;
}
