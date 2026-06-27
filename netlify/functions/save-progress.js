// NETLIFY FUNCTION: Save Memory Palace progress to Blobs
import { getStore } from '@netlify/blobs';

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return resp(405, { error: 'Method not allowed' });
  }

  try {
    const { userId, progressData } = JSON.parse(event.body || '{}');
    if (!userId) return resp(400, { error: 'userId is required' });
    if (!progressData) return resp(400, { error: 'progressData is required' });

    const store = openStore();
    if (!store) {
      return resp(200, { success: true, source: 'no-blobs', warning: 'Not linked to a Netlify site — progress saved locally only.' });
    }

    await store.set(userId, JSON.stringify({
      ...progressData,
      savedAt: new Date().toISOString(),
    }));

    return resp(200, { success: true });
  } catch (err) {
    console.error('save-progress error:', err);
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
