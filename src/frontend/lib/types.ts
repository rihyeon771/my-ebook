// API 응답 형식. 서버 함수와 화면이 함께 쓴다
export type Theme = { code: string; label: string };
export type Grade = { grade: string | null; gradeLabel: string | null };
export type CoverInfo = Grade & { title: string; description: string | null; coverUrl: string | null };

export type BookSummary = CoverInfo & { bookId: string; themes: Theme[]; episodeCount: number; hasTextbookStory: boolean; price: number; owned: boolean };
export type BookDetail = CoverInfo & {
  bookId: string; themes: Theme[]; price: number; status: string; onSale: boolean;
  episodes: { episodeId: string; order: number; title: string; isTextbook: boolean; isPreview: boolean }[];
  previewEpisodeId: string | null; termCount: number; diagramCount: number; owned: boolean; inCart: boolean;
};
export type CartItem = CoverInfo & { bookId: string; price: number; payable: boolean; reason: 'owned' | 'not_on_sale' | null };
export type CartData = { items: CartItem[]; itemCount: number; payableCount: number; payableTotal: number };
export type LibraryBook = CoverInfo & {
  bookId: string; purchasedAt: string | null; lastReadAt: string | null; completedEpisodeCount: number; totalEpisodeCount: number;
  bookCompleted: boolean; bookCompletedAt: string | null;
  resume: { episodeId: string; blockId: string | null; episodeTitle: string } | null;
  episodes: { episodeId: string; order: number; title: string; completed: boolean }[];
};

type ImageSet = { width: number; url: string }[];
export type Block =
  | { blockId: string; type: 'paragraph'; text: string }
  | { blockId: string; type: 'illustration'; alt: string | null; image: { src: string; srcset: ImageSet } | null }
  | { blockId: string; type: 'diagram'; diagramId: string; kind: string; kindLabel: string; alt: string; image: { light: { srcset: ImageSet; zoom: string }; dark: { srcset: ImageSet; zoom: string } | null } | null };
export type TermLink = { linkId: string; blockId: string | null; start: number; length: number; termId: string; status?: string };
export type Term = { termId: string; word: string; meaning: string | null; easyExplanation: string | null; example: string | null; related: { termId: string | null; word: string }[] };
export type TocItem = { episodeId: string; order: number; title: string; isPreview: boolean; locked: boolean; completed: boolean };
export type EpisodeContent = {
  access: 'owned' | 'preview'; book: { bookId: string; title: string };
  episode: { episodeId: string; order: number; title: string; isPreview: boolean; prevEpisodeId: string | null; nextEpisodeId: string | null };
  blocks: Block[]; lastBlockId: string | null; termLinks: TermLink[]; terms: Record<string, Term>; toc: TocItem[];
  purchase: { price: number; onSale: boolean; owned: boolean; inCart: boolean } | null; imageUrlExpiresAt: string | null;
};
export type Settings = { fontSize: 'normal' | 'large' | 'xlarge'; theme: 'light' | 'dark'; updatedAt: string | null };

export type AdminBookSummary = { bookId: string; title: string; episodeCount: number; status: string; price: number; needsAttention: boolean; missingManuscriptCount: number; updatedAt: string | null };
export type AdminEpisodeSummary = {
  episodeId: string; order: number; title: string; isTextbook: boolean; hasManuscript: boolean; termLinkCount: number; termLinkNeedsRecheck: number;
  diagramCount: number; diagramKinds: Record<string, number>; reviewer: string | null; reviewedAt: string | null;
};
export type AdminBook = {
  bookId: string; title: string; description: string | null; themes: string[]; grade: string | null; price: number; coverUrl: string | null; status: string;
  previewEpisodeId: string | null; buyerCount: number; episodes: AdminEpisodeSummary[]; publishConfirmedBy: string | null; publishConfirmedAt: string | null; updatedAt: string | null;
};
export type AdminEpisode = {
  episodeId: string; bookId: string; bookTitle: string; order: number; title: string; isTextbook: boolean; isPreview: boolean;
  manuscript: { fileName: string | null; uploadedAt: string | null; blockCount: number } | null; reviewer: string | null; reviewedAt: string | null;
  blocks: Block[]; termLinks: TermLink[]; terms: Record<string, Term>;
  diagramLinks: { linkId: string; diagramId: string; kind: string; title: string; afterBlockId: string | null; status: string }[];
  illustrationWarnings: { marker: string; reason: string }[];
};
export type Candidate = {
  linkId: string; termId: string; word: string; matchedText: string; status: 'pending' | 'confirmed' | 'excluded' | 'needs_recheck'; linkable: boolean;
  blockId: string | null; blockNumber: number | null; start: number; length: number; context: string | null;
  occurrences: { blockId: string; blockNumber: number; start: number; context: string | null }[];
};
export type Candidates = { items: Candidate[]; counts: Record<Candidate['status'], number> };
export type Check = { checkId: string; level: 'block' | 'warn'; passed: boolean; items: { episodeTitle?: string; word?: string; detail?: string }[] };
