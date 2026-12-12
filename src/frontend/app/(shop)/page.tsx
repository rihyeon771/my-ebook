import Link from 'next/link';
import HomeShelf from '@/components/HomeShelf';
import Icon from '@/components/Icon';
import { getMember } from '@/lib/server/auth';
import { getBookDetail, listAllBooks, listThemes } from '@/lib/server/catalog';

export default async function HomePage() {
  const [books, themes] = await Promise.all([getMember().then(listAllBooks), listThemes()]);
  const first = books[0] && await getBookDetail(books[0].bookId, null);
  return <main>
    <section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span/> 우리 아이 첫 전래동화</div><h1>옛말도 술술,<br/><em>이야기도 술술.</em></h1><p>오래도록 사랑받아 온 우리 옛이야기,<br/>아이의 눈높이에 맞춰 새롭게 만나요.</p><div className="hero-tags"><span className="tag">모음집 {books.length}권</span><span className="tag">옛말 풀이 200개</span></div><Link className="primary-button hero-button" href="/books">이야기 만나러 가기 <Icon name="arrow" size={18}/></Link></div><div className="hero-art"/><div className="hero-caption"><span>01 / 03</span><div><b/> <b/> <b/></div><span>우리 이야기, 처음부터 끝까지</span></div><div className="hero-seal">옛<br/>이야기</div></section>
    <HomeShelf books={books}/>
    <section className="reading-section"><div className="wrap"><div className="section-heading"><div><div className="kicker">A LITTLE HELP FOR BIG READERS</div><h2>혼자서도 끝까지 읽을 수 있도록</h2><p>어려운 이야기도 차근차근, 읽는 즐거움은 오래오래.</p></div></div><div className="feature-grid"><div className="feature-card"><span className="feature-icon peach"><Icon name="spark" size={25}/></span><div><small>01 &nbsp; EASY WORDS</small><h3>낯선 옛말은 바로 풀이</h3><p>모르는 말을 누르면 쉬운 말로<br/>친절하게 알려줘요.</p></div></div><div className="feature-card"><span className="feature-icon blue"><Icon name="diagram" size={25}/></span><div><small>02 &nbsp; STORY MAP</small><h3>그림으로 한눈에 쏙</h3><p>인물과 이야기의 흐름을<br/>그림으로 정리해요.</p></div></div><div className="feature-card"><span className="feature-icon yellow"><Icon name="book" size={25}/></span><div><small>03 &nbsp; MY BOOKSHELF</small><h3>읽던 곳부터 이어서</h3><p>내 서재에 읽은 자리가 남아<br/>언제든 다시 만날 수 있어요.</p></div></div></div></div></section>
    <section className="wrap theme-section"><div><div className="kicker">PICK A THEME</div><h2>어떤 이야기를 좋아하나요?</h2></div><div className="theme-chips">{themes.map(t => <Link key={t.code} className="flex items-center gap-[13px] rounded-full border border-[#dedbd4] px-[15px] py-3 text-[13px] text-[#4a4943] hover:border-[#2f4a7a] hover:text-[#2f4a7a]" href={`/books?theme=${t.code}`}># {t.label} <Icon name="arrow" size={16}/></Link>)}</div></section>
    {first?.previewEpisodeId && <div className="free-banner wrap"><Icon name="spark" size={21}/><span><strong>처음 만나는 이야기는 무료로!</strong> 모든 책에서 한 편을 가입 없이 읽을 수 있어요.</span><Link className="ml-auto flex items-center gap-2 font-bold whitespace-nowrap max-[700px]:ml-[33px]" href={`/read/${first.bookId}/${first.previewEpisodeId}`}>무료로 읽어보기 <Icon name="arrow" size={16}/></Link></div>}
  </main>;
}
