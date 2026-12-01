import fs from 'node:fs';
const KEY = process.env.GEMINI_API_KEY;
const MODEL = 'gemini-3.1-flash-tts-preview';
const list = JSON.parse(fs.readFileSync('scripts/all.json', 'utf8'));
for (const c of ['youssef','layla','karim','mona','orus','zephyr']) fs.mkdirSync('public/audio/samples10/'+c, { recursive: true });
function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
const n = Number(process.argv[process.argv.indexOf('--limit')+1]);
const T0=Date.now();
for (const it of list.items.slice((n-1)*10, n*10)) {
  const body = { contents: [{ parts: [{ text: `${it.style}\n\n${it.spoken}` }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: it.voice } } } } };
  if (Date.now()-T0 > 11*60*1000) { console.log('deadline'); break; }
  await new Promise((s) => setTimeout(s, 4000));
  let ok = false;
  for (let a = 1; a <= 7 && !ok; a++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (r.ok) {
      const j = await r.json();
      const p = j.candidates?.[0]?.content?.parts?.find((x) => x.inlineData);
      if (p) { fs.writeFileSync(`public/audio/samples10/${it.character}/${it.event}_${it.take}.wav`, wav(Buffer.from(p.inlineData.data, 'base64'))); console.log('ok', it.event); ok = true; }
    } else console.log('status', r.status);
    if (!ok) await new Promise((s) => setTimeout(s, 5000 * a));
  }
}
