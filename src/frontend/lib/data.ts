// 샘플 데이터. API(M1~M4: app/api) 연동 시 이 파일의 조회 함수만 교체한다.
export type Grade = '초등 1학년' | '초등 2학년' | '함께 읽기';
export type Book = {
  id: number; title: string; subtitle: string; grade: Grade; themes: string[];
  episodes: number; terms: number; price: number; onSale: boolean; className: string;
};

export const PRICE = 5900;
export const GRADES = ['전체', '초등 1학년', '초등 2학년', '함께 읽기'] as const;
export const THEMES = ['전체', '지혜', '용기', '효', '은혜', '우정'] as const;

export const books: Book[] = [
  { id: 1, title: '교과서에 나오는 옛이야기', subtitle: '처음 만나는 우리 이야기', grade: '초등 1학년', themes: ['효', '은혜'], episodes: 7, terms: 32, price: PRICE, onSale: true, className: 'cover-gold' },
  { id: 2, title: '지혜로운 옛이야기', subtitle: '생각이 자라는 우리 이야기', grade: '초등 2학년', themes: ['지혜', '용기'], episodes: 6, terms: 28, price: PRICE, onSale: false, className: 'cover-blue' },
  { id: 3, title: '은혜 갚은 옛이야기', subtitle: '마음이 따뜻해지는 이야기', grade: '함께 읽기', themes: ['은혜', '우정'], episodes: 8, terms: 35, price: PRICE, onSale: false, className: 'cover-coral' },
];

const episodeTitles = ['흥부와 놀부', '해님 달님', '은혜 갚은 까치', '혹부리 영감', '금도끼 은도끼', '호랑이와 곶감', '견우와 직녀', '콩쥐 팥쥐'];

export const getBook = (id: string | number) => books.find(b => b.id === Number(id));
export const getEpisodes = (book: Book) => episodeTitles.slice(0, book.episodes).map((title, i) => ({ id: i + 1, title, preview: i === 0 }));
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

// 내 서재 샘플: 읽은 편 수
export const library = [
  { bookId: 1, read: 3 },
  { bookId: 2, read: 6 },
  { bookId: 3, read: 0 },
];
