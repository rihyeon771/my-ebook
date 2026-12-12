import { getLaunchChecklist } from '@/lib/server/admin-views';
import { withAdmin } from '@/lib/server/auth';
import { ok } from '@/lib/server/http';

// API-056 출시 체크리스트
export const GET = withAdmin(async () => ok(await getLaunchChecklist()));
