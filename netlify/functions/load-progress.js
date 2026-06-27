// NETLIFY FUNCTION: Load Memory Palace progress from Blobs
import { getStore } from '@netlify/blobs';

export const handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return resp(405, { error: 'Method not allowed' });
  }

  try {
    const userId = event.queryStringParameters?.userId;
    if (!userId) {
      return resp(400, {
        error: 'userId query parameter is required',
        example: '/.netlify/functions/load-progress?userId=u_abc123',
      });
    }

    const store = openStore();
    if (!store) {
      // Not linked to a Netlify site locally — that's fine, client falls back to localStorage.
      return resp(200, { progressData: null, source: 'no-blobs' });
    }

    const raw = await store.get(userId);
    if (!raw) return resp(200, { progressData: null });

    return resp(200, { progressData: JSON.parse(raw) });
  } catch (err) {
    console.error('load-progress error:', err);
    return resp(500, { error: err.message });
  }
};

function openStore() {
  try {
    return getStore({
      name: 'memory-palace',
      siteID: process.env.SITE_ID,
      token: process.env.NETLIFY_TOKEN || process.env.NETLIFY_AUTH_TOKEN || process.env.NETLIFY_BLOBS_TOKEN,
    });
  } catch {
    return null;
  }
}

function resp(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
    body: JSON.stringify(body),
  };
}
