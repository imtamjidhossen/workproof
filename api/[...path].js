// Catch-all so /api/session, /api/workflows/:id/test etc. reach the same
// handler as /api. Without this, Vercel only routes the exact /api path.
import handler from './index.js';
export default handler;
