import Link from 'next/link';

export default function NotFound() {
  return <main className="empty-state"><h1 className="text-2xl font-bold">페이지를 찾을 수 없어요</h1><Link className="text-link" href="/">홈으로 가기</Link></main>;
}
