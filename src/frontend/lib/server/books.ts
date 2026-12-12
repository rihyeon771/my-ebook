import 'server-only';
import { db } from '@/lib/db';
import type { CartData, CartItem } from '@/lib/types';
import type { Member } from './auth';
import { ApiError } from './http';
import { run } from './query';

export const GRADE_LABEL: Record<string, string> = { grade1: '초등 1학년', grade2: '초등 2학년', together: '함께 읽기' };
// books와 episodes는 서로를 가리키므로(소속, 미리보기) 어느 관계인지 밝혀야 한다
export const EPISODES = 'episodes!episodes_book_id_fkey';

export const coverUrl = (path: string | null) => (path ? db.storage.from('covers').getPublicUrl(path).data.publicUrl : null);
export const gradeOf = (grade: string | null) => ({ grade, gradeLabel: grade ? GRADE_LABEL[grade] : null });
export const byOrder = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;

export async function ownedBookIds(member: Member | null): Promise<Set<string>> {
  if (!member) return new Set();
  const rows = await run<{ book_id: string }[]>(db.from('library_entitlements').select('book_id').eq('user_id', member.id).is('refunded_at', null));
  return new Set(rows.map(r => r.book_id));
}

export async function requireOwned(member: Member, bookId: string) {
  const book = await run(db.from('books').select('id, price, status, preview_episode_id').eq('id', bookId).maybeSingle());
  const owned = book && (await ownedBookIds(member)).has(bookId);
  if (!book || (book.status === 'draft' && !owned)) throw new ApiError('NOT_FOUND');
  if (!owned) throw purchaseRequired(book);
  return book;
}

export const purchaseRequired = (book: { id: string; price: number; status: string; preview_episode_id: string | null }) =>
  new ApiError('PURCHASE_REQUIRED', { bookId: book.id, price: book.price, onSale: book.status === 'on_sale', previewEpisodeId: book.preview_episode_id });

export async function loadCart(member: Member): Promise<CartData> {
  const [rows, owned] = await Promise.all([
    run<any[]>(db.from('cart_items').select('created_at, books(id, title, description, grade, cover_path, price, status)').eq('user_id', member.id).order('created_at')),
    ownedBookIds(member),
  ]);
  const items = rows.map(({ books: b }) => {
    const reason: CartItem['reason'] = owned.has(b.id) ? 'owned' : b.status !== 'on_sale' ? 'not_on_sale' : null;
    return { bookId: b.id, title: b.title, description: b.description, ...gradeOf(b.grade), coverUrl: coverUrl(b.cover_path), price: b.price as number, payable: !reason, reason };
  });
  const payable = items.filter(i => i.payable);
  return { items, itemCount: items.length, payableCount: payable.length, payableTotal: payable.reduce((sum, i) => sum + i.price, 0) };
}
