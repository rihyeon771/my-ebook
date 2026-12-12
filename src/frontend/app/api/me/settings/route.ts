import { withMember } from '@/lib/server/auth';
import { loadSettings, saveSettings } from '@/lib/server/episodes';
import { invalid, ok, readBody } from '@/lib/server/http';

const FONT_SIZES = ['normal', 'large', 'xlarge'];
const THEMES = ['light', 'dark'];

// API-024 읽기 설정 조회
export const GET = withMember(async (_req, _params, member) => ok(await loadSettings(member.id)));

// API-025 읽기 설정 저장. 보낸 항목만 바꾼다
export const PUT = withMember(async (req, _params, member) => {
  const { fontSize, theme } = await readBody(req);
  const fields: Record<string, string> = {};
  if (fontSize !== undefined && !FONT_SIZES.includes(fontSize as string)) fields.fontSize = '없는 글자 크기예요';
  if (theme !== undefined && !THEMES.includes(theme as string)) fields.theme = '없는 화면 모드예요';
  if (fontSize === undefined && theme === undefined) fields.fontSize = '바꿀 설정을 보내 주세요';
  if (Object.keys(fields).length) throw invalid(fields);
  return ok(await saveSettings(member.id, { ...(fontSize === undefined ? {} : { font_size: fontSize }), ...(theme === undefined ? {} : { theme }) }));
});
