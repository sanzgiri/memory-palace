// NETLIFY FUNCTION: Generate a vivid mnemonic image suggestion
// Uses OpenAI (set OPENAI_API_KEY in Netlify env vars). Falls back gracefully if missing.

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return resp(405, { error: 'Method not allowed' });
  }

  try {
    const { content, stationName, roomName } = JSON.parse(event.body || '{}');
    if (!content) return resp(400, { error: 'content is required' });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      // Local fallback so the app stays usable without a key
      return resp(200, {
        mnemonic: localFallback(content, stationName, roomName),
        source: 'fallback',
      });
    }

    const prompt = buildPrompt(content, stationName, roomName);

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.95,
        max_tokens: 120,
        messages: [
          { role: 'system', content: 'You are a memory champion coach. You craft bizarre, vivid, sensory, kinetic mnemonic images for the method of loci. Output ONE sentence (max 30 words). No preamble.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('OpenAI error:', r.status, errText);
      return resp(200, {
        mnemonic: localFallback(content, stationName, roomName),
        source: 'fallback',
        warning: `OpenAI ${r.status}`,
      });
    }

    const json = await r.json();
    const mnemonic = json.choices?.[0]?.message?.content?.trim();
    if (!mnemonic) {
      return resp(200, {
        mnemonic: localFallback(content, stationName, roomName),
        source: 'fallback',
      });
    }

    return resp(200, { mnemonic, source: 'openai' });
  } catch (err) {
    console.error('generate-mnemonic error:', err);
    return resp(500, { error: err.message });
  }
};

function buildPrompt(content, stationName, roomName) {
  return `Create one bizarre, vivid memory image to link this fact to a location.
Fact: "${content}"
Location: the ${stationName}${roomName ? ` in the ${roomName}` : ''}.
Rules: bizarre, in motion, multi-sensory, interacting with the location. One sentence, max 30 words.`;
}

// Deterministic, simple fallback if no API key is set.
function localFallback(content, stationName, roomName) {
  const where = stationName ? `on the ${stationName}` : 'in front of you';
  return `Picture this scene ${where}${roomName ? ` of the ${roomName}` : ''}: "${content}" — exaggerate it, make it move, give it a smell and a sound, and have it physically interact with the location.`;
}

function resp(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
    body: JSON.stringify(body),
  };
}
