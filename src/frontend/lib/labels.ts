export const GRADES = [['grade1', '초등 1학년'], ['grade2', '초등 2학년'], ['together', '함께 읽기']] as const;
export const STATUS_LABEL: Record<string, string> = { on_sale: '판매중', draft: '준비중', suspended: '판매중지' };
export const CHECK_LABEL: Record<string, string> = {
  required_info: '필수 정보', preview_episode: '미리보기 편', episode_count: '편 수', manuscript: '원고', diagram_alt: '도식 대체 텍스트',
  diagrams_per_episode: '편당 도식', term_links: '옛말 연결', term_review: '옛말 검수', episode_review: '편 검수 기록',
};
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
