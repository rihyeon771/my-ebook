'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ApiFailure, messageOf } from '@/lib/api';
import { CHECK_LABEL, GRADES, STATUS_LABEL, won } from '@/lib/labels';
import type { AdminBook, AdminBookSummary, Check, Theme } from '@/lib/types';
import Icon from './Icon';
import { useToast } from './Toast';
import { Cover } from './ui';

const tone = (status: string) => (status === 'on_sale' ? 'success' : 'warning');
const describe = (c: Check) => `${CHECK_LABEL[c.checkId]}: ${c.items.slice(0, 3).map(i => [i.episodeTitle ?? i.word, i.detail].filter(Boolean).join(' ')).join(', ')}${c.items.length > 3 ? ` 외 ${c.items.length - 3}건` : ''}`;

export default function BookManager({ books, book, themes }: { books: AdminBookSummary[]; book: AdminBook | null; themes: Theme[] }) {
  const notify = useToast();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [adminTab, setAdminTab] = useState<'info' | 'episodes'>('info');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<Check[]>([]);

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    try { await work(); } catch (e) { notify(messageOf(e)); } finally { setBusy(false); }
  };
  const createBook = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    act(async () => {
      const made = await api<AdminBook>('POST', '/admin/books', { title: form.get('title'), price: Number(form.get('price')) });
      setCreating(false);
      notify('새 책을 등록했어요');
      router.push(`/admin/books/${made.bookId}`);
      router.refresh();
    });
  };
  const saveBook = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!book) return;
    const form = new FormData(e.currentTarget);
    const body = {
      title: form.get('title'), description: form.get('description'), grade: form.get('grade') || null, price: Number(form.get('price')), themes: form.getAll('themes'), status: form.get('status'),
      ...(form.get('preview') ? { previewEpisodeId: form.get('preview') } : {}),
    };
    setFailed([]);
    act(async () => {
      const save = (confirmWarnings: boolean) => api('PATCH', `/admin/books/${book.bookId}`, { ...body, confirmWarnings });
      try {
        await save(false);
      } catch (err) {
        if (!(err instanceof ApiFailure) || !err.details?.checks) throw err;
        const checks = (err.details.checks as Check[]).filter(c => !c.passed);
        if (err.code === 'PUBLISH_NEEDS_CONFIRM' && window.confirm(`확인이 필요한 항목이 있어요.\n\n${checks.map(describe).join('\n')}\n\n그래도 판매를 시작할까요?`)) await save(true);
        else { setFailed(checks); throw err; }
      }
      notify('저장했어요');
      router.refresh();
    });
  };
  const addEpisode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!book) return;
    const target = e.currentTarget;
    act(async () => {
      await api('POST', `/admin/books/${book.bookId}/episodes`, { title: new FormData(target).get('title') });
      target.reset();
      notify('이야기를 추가했어요');
      router.refresh();
    });
  };
  const shown = books.filter(b => b.title.includes(search.trim()));
  const input = 'min-h-[39px] rounded border border-[#e2ded6] px-3 text-xs';

  return <><div className="admin-page-heading"><div><div className="kicker">BOOK MANAGEMENT</div><h1>책 관리</h1><p>책 정보와 수록 이야기를 관리해요.</p></div><button className="primary-button admin-btn" onClick={() => setCreating(!creating)} aria-expanded={creating}><Icon name="plus" size={17}/> 새 책 등록</button></div>
    {creating && <form className="panel mb-5 flex flex-wrap items-end gap-3 p-5" onSubmit={createBook}><label className="grid flex-1 gap-2 text-[11px] font-bold">책 제목<input className={input} name="title" maxLength={100} required autoFocus/></label><label className="grid gap-2 text-[11px] font-bold">판매 가격(원)<input className={input} name="price" type="number" min={1} defaultValue={5900} required/></label><button className="primary-button admin-btn" disabled={busy}>등록</button></form>}
    <div className="manage-layout"><section className="manage-list panel"><div className="panel-title"><div><h2>등록된 책 <span>{books.length}</span></h2><p>관리할 책을 선택해 주세요.</p></div></div><div className="manage-search"><Icon name="search" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="책 제목 검색" aria-label="책 제목 검색"/></div><div className="manage-list-header"><span>책 제목</span><span>상태</span></div>
      {shown.map(b => <Link key={b.bookId} href={`/admin/books/${b.bookId}`} className={`manage-book ${book?.bookId === b.bookId ? 'selected' : ''}`}><span><strong>{b.title}</strong><small>{b.episodeCount}편 · {won(b.price)}{b.needsAttention ? ' · 확인 필요' : ''}</small></span><em className={`status ${tone(b.status)}`}>{STATUS_LABEL[b.status]}</em></Link>)}</section>
      {book ? <section className="manage-detail panel"><div className="panel-title"><div><div className="overline">BOOK DETAILS</div><h2>{book.title}</h2></div>{adminTab === 'info' && <button className="primary-button admin-btn" form="book-form" disabled={busy}>저장</button>}</div><div className="admin-tabs"><button className={adminTab === 'info' ? 'active' : ''} onClick={() => setAdminTab('info')}>기본 정보</button><button className={adminTab === 'episodes' ? 'active' : ''} onClick={() => setAdminTab('episodes')}>수록 이야기 <span>{book.episodes.length}</span></button></div>
        {failed.length > 0 && <div role="alert" className="mx-6 mt-5 rounded bg-[#fdf0ea] p-4 text-xs leading-6 text-[#8a3d1c]"><strong>판매를 시작하려면 확인해 주세요. 바꾼 내용은 저장하지 않았어요.</strong><ul>{failed.map(c => <li key={c.checkId}>{c.level === 'block' ? '[필수]' : '[권장]'} {describe(c)}</li>)}</ul></div>}
        {adminTab === 'info' ? <form id="book-form" key={book.updatedAt} className="admin-form" onSubmit={saveBook}><div className="form-row"><label><span>책 제목 <b>*</b></span><input name="title" defaultValue={book.title} maxLength={100} required/></label></div><div className="form-row"><label><span>책 소개 <b>*</b></span><textarea name="description" defaultValue={book.description ?? ''}/></label></div><div className="form-two"><label><span>학년 수준 <b>*</b></span><select name="grade" defaultValue={book.grade ?? ''}><option value="">선택해 주세요</option>{GRADES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label><label><span>판매 가격(원) <b>*</b></span><input name="price" type="number" min={1} defaultValue={book.price} required/></label></div>
          <fieldset className="text-[11px] font-bold text-[#5c5850]"><legend className="mb-2">이야기 주제 <b>*</b></legend><div className="flex flex-wrap gap-4">{themes.map(t => <span key={t.code} className="flex items-center gap-2"><input id={`theme-${t.code}`} style={{ width: 'auto', minHeight: 0 }} type="checkbox" name="themes" value={t.code} defaultChecked={book.themes.includes(t.code)}/><label htmlFor={`theme-${t.code}`}>{t.label}</label></span>)}</div></fieldset>
          <div className="form-two"><label><span>미리보기 이야기 <b>*</b></span><select name="preview" defaultValue={book.previewEpisodeId ?? ''}>{!book.previewEpisodeId && <option value="">선택해 주세요</option>}{book.episodes.map(ep => <option key={ep.episodeId} value={ep.episodeId}>{ep.order}. {ep.title}</option>)}</select></label><label><span>판매 상태 <b>*</b></span><select name="status" defaultValue={book.status}>{Object.entries(STATUS_LABEL).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label></div><div className="form-cover"><div><strong>책 표지 <b>*</b></strong><p>JPG, PNG, WebP · 최대 5MB</p><button type="button" className="outline-button admin-btn" onClick={() => notify('표지 변경은 준비 중이에요')}>이미지 변경</button></div><Cover book={book} size="small"/></div></form>
        : <div className="admin-episode-table"><div className="episode-table-heading"><strong>수록 이야기</strong></div>{book.episodes.map(ep => <Link key={ep.episodeId} href={`/admin/books/${book.bookId}/episodes/${ep.episodeId}`}><span>{String(ep.order).padStart(2, '0')}</span><strong>{ep.title}</strong><span className={`status ${ep.hasManuscript && ep.reviewer ? 'success' : 'warning'}`}>{!ep.hasManuscript ? '원고 없음' : ep.reviewer ? '검수 완료' : '검수 필요'}</span><Icon name="chevron" size={17}/></Link>)}
          <form className="flex gap-3 pt-5" onSubmit={addEpisode}><input className={`${input} flex-1`} name="title" placeholder="새 이야기 제목" aria-label="새 이야기 제목" maxLength={100} required/><button className="outline-button admin-btn" disabled={busy}><Icon name="plus" size={16}/> 편 추가</button></form></div>}</section>
      : <section className="manage-detail panel"><div className="empty-state">새 책을 등록해 주세요.</div></section>}</div></>;
}
