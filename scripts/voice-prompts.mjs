#!/usr/bin/env node
/**
 * يولّد برومبتات جاهزة لـ Google AI Studio (Gemini TTS / Voice Design)
 * لكل شخصية وكل حدث، ويكتبها في مجلد audio-prompts/.
 *
 * الاستخدام:
 *   node scripts/voice-prompts.mjs            # يولّد كل الملفات
 *   node scripts/voice-prompts.mjs youssef    # شخصية واحدة
 *   node scripts/voice-prompts.mjs --print    # يطبع البرومبت في التيرمنال فقط
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CHARACTERS, EVENTS, EVENT_AR, voiceDesignPrompt } from './voice-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'audio-prompts');
const args = process.argv.slice(2);
const printOnly = args.includes('--print');
const picked = args.filter((a) => !a.startsWith('--'));
const list = picked.length ? CHARACTERS.filter((c) => picked.includes(c.id)) : CHARACTERS;

if (!printOnly) fs.mkdirSync(outDir, { recursive: true });

for (const ch of list) {
  const design = voiceDesignPrompt(ch);
  const clips = EVENTS.map((event) => ({
    event,
    eventAr: EVENT_AR[event],
    file: `public/audio/characters/${ch.id}/${event}.wav`,
    text: ch.lines[event],
    /** توجيه الأداء الخاص بالجملة — يُضاف بعد نص الجملة */
    styleHint: '',
  }));

  const payload = {
    character: { id: ch.id, name: ch.name, looks: ch.looks },
    voiceDesign: ch.voice,
    language: 'ar-EG',
    model: 'Gemini TTS (Google AI Studio → Voice Design / Text-to-speech)',
    designPrompt: design,
    clips,
  };

  if (!printOnly) {
    fs.writeFileSync(path.join(outDir, `${ch.id}.json`), JSON.stringify(payload, null, 2) + '\n', 'utf8');
  }

  // برومبت نصي واحد جاهز للصق في AI Studio
  const transcript = clips.map((c) => `[${c.event}] ${c.text}`).join('\n');
  const full = `${design}\n\n# الجمل المطلوب تسجيلها (كل جملة ملف منفصل)\n${transcript}\n\n# أسماء الملفات المطلوبة\n${clips.map((c) => c.file).join('\n')}`;
  if (!printOnly) fs.writeFileSync(path.join(outDir, `${ch.id}.prompt.txt`), full + '\n', 'utf8');

  console.log(`✅ ${ch.name} (${ch.id}) — ${clips.length} جملة${printOnly ? '' : ` → audio-prompts/${ch.id}.json + .prompt.txt`}`);
}

if (printOnly && list.length === 1) {
  const ch = list[0];
  console.log('\n' + voiceDesignPrompt(ch) + '\n\n# الجمل:\n' + EVENTS.map((e) => `[${e}] ${ch.lines[e]}`).join('\n'));
}

console.log(`\nالإجمالي: ${list.length} شخصية · ${list.length * EVENTS.length} ملف WAV مطلوب.`);
console.log('بعد إنتاج الملفات: node scripts/voice-status.mjs');
