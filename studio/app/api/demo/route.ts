import { submitDemo } from '../../../lib/demo-request.mjs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  return submitDemo(request, fetch, {
    url: process.env.CONTACT_GOOGLE_URL,
    token: process.env.CONTACT_GOOGLE_TOKEN,
  });
}
