import { redirect } from 'next/navigation';
import BookManager from '@/components/BookManager';
import { listAdminBooks } from '@/lib/server/admin-views';
import { requireAdmin } from '@/lib/server/auth';

export default async function AdminBooksPage() {
  await requireAdmin('/admin/books');
  const books = await listAdminBooks();
  if (books.length) redirect(`/admin/books/${books[0].bookId}`);
  return <BookManager books={[]} book={null} themes={[]}/>;
}
