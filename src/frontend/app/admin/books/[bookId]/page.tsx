import BookManager from '@/components/BookManager';
import { adminBookDetail } from '@/lib/server/admin';
import { listAdminBooks } from '@/lib/server/admin-views';
import { requireAdmin } from '@/lib/server/auth';
import { listThemes } from '@/lib/server/catalog';
import { orNotFound } from '@/lib/server/page';

export default async function AdminBookPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  await requireAdmin('/admin/books');
  const [book, books, themes] = await Promise.all([orNotFound([bookId], () => adminBookDetail(bookId)), listAdminBooks(), listThemes()]);
  return <BookManager key={bookId} books={books} book={book} themes={themes}/>;
}
