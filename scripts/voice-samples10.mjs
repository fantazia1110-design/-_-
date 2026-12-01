const KEY = process.env.GEMINI_API_KEY;
for (const model of ['gemini-2.5-flash-preview-tts','gemini-2.5-pro-preview-tts','gemini-3.1-flash-tts-preview']) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'ارمي' }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } } } }) });
  const t = await r.text();
  console.log('MODEL', model, 'STATUS', r.status, t.slice(0, 600).replace(/AIza[0-9A-Za-z_-]+/g, 'KEY'));
}
