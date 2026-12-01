#!/usr/bin/env node
/* =========================================================================
   checkpoint.mjs — كوميت محلي + نسخة احتياطية (بلا أي نشر)
   -------------------------------------------------------------------------
   ما يفعله:
     1) يعمل كوميت محلي لكل تغييرات المصدر (src, scripts, index.html, إعدادات, .github)
     2) ينشئ نسخة احتياطية مضغوطة في .backups/ (بلا صور/أصوات — هي محفوظة في git)
     3) يضع tag محلي cp-<وقت> يسهّل الرجوع لأي نقطة
     4) يحتفظ بآخر 8 نسخ فقط (تنظيف تلقائي)
     5) يكتب سجلًا في .backups/INDEX.md

   ما لا يفعله إطلاقًا: لا push · لا نشر Pages · لا بناء APK.
   الاستخدام:  node scripts/checkpoint.mjs "وصف التغيير"
   ========================================================================= */

import { execSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, existsSync, appendFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const KEEP = 8;
const BACKUP_DIR = '.backups';
const EXCLUDE = ['docs', 'public/images', 'www', 'node_modules', '.backups', 'android/app/build'];

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'pipe', encoding: 'utf8', ...opts }).trim();
const tryRun = (cmd, opts = {}) => { try { return run(cmd, opts); } catch (e) { return (e.stdout || '').trim(); } };

const now = new Date();
const stamp = now.toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 19);
const d = now.toISOString().slice(0, 10).replace(/-/g, '');
const hhmm = now.toISOString().slice(11, 16).replace(':', '');
const tag = `cp-${d}-${hhmm}`;
const msg = process.argv.slice(2).join(' ').trim();

mkdirSync(BACKUP_DIR, { recursive: true });

/* ---------------------------- 1) الكوميت المحلي ---------------------------- */
const excludeArgs = EXCLUDE.map((p) => `":(exclude)${p}"`).join(' ');
tryRun(`git add -A -- . ${excludeArgs}`);
const staged = tryRun('git diff --cached --name-only');
let committed = false;

if (staged) {
  const files = staged.split('\n').filter(Boolean);
  const head = msg || `checkpoint ${stamp}`;
  tryRun(`git commit -q -m "${head.replace(/"/g, "'")}\n\nنقطة حفظ محلية — لم يُنشر شيء."`);
  tryRun(`git tag -f ${tag}`);
  committed = true;
  console.log(`✅ كوميت محلي · ${files.length} ملف · tag ${tag}`);
  if (files.length <= 12) files.forEach((f) => console.log(`   · ${f}`));
  else console.log(`   · ${files.slice(0, 12).join(' · ')} … +${files.length - 12}`);
} else {
  console.log('ℹ️  لا تغييرات جديدة — لا كوميت.');
}

/* --------------------------- 2) النسخة الاحتياطية --------------------------- */
const tarName = join(BACKUP_DIR, `src-${stamp}.tar.gz`);
const parts = ['src', 'scripts', 'index.html', 'package.json', 'package-lock.json',
  'vite.config.ts', 'tsconfig.json', 'capacitor.config.json', '.github', 'android',
  'README.md', '.gitignore'].filter((p) => existsSync(p));

try {
  const ex = ["--exclude='android/app/src/main/assets'", "--exclude='android/app/build'",
    "--exclude='android/.gradle'", "--exclude='node_modules'", "--exclude='.gradle'"].join(' ');
  run(`tar czf ${tarName} ${ex} ${parts.map((p) => `'${p}'`).join(' ')} 2>/dev/null || true`);
  const size = statSync(tarName).size;
  console.log(`✅ نسخة احتياطية · ${tarName} · ${(size / 1024).toFixed(0)} KB`);

  /* ------------------------- 3) تنظيف النسخ القديمة ------------------------- */
  const olds = readdirSync(BACKUP_DIR).filter((f) => /^src-.*\.tar\.gz$/.test(f)).sort();
  while (olds.length > KEEP) {
    const victim = olds.shift();
    unlinkSync(join(BACKUP_DIR, victim));
    console.log(`   🗑️  حُذفت أقدم نسخة: ${victim}`);
  }

  /* ------------------------------ 4) السجل ------------------------------ */
  const index = join(BACKUP_DIR, 'INDEX.md');
  if (!existsSync(index)) {
    writeFileSync(index, [
      '# سجل نقاط الحفظ (محلية فقط — لا نشر)',
      '',
      '**الرجوع لنسخة احتياطية:**',
      '- الكود كاملًا: `git checkout cp-YYYYMMDD-HHMM` أو `git reset --hard cp-YYYYMMDD-HHMM`',
      '- ملفات المصدر فقط: `tar xzf .backups/src-YYYY-MM-DD_HH-MM-SS.tar.gz`',
      '',
      '| الوقت (UTC) | الكوميت | tag | النسخة |',
      '|---|---|---|---|',
      '',
    ].join('\n'));
  }
  const head = tryRun('git rev-parse --short HEAD');
  appendFileSync(index, `| ${now.toISOString().slice(0, 16).replace('T', ' ')} | \`${head}\`${committed ? '' : ' (بلا تغيير)'} | ${committed ? `\`${tag}\`` : '—'} | \`${tarName.split('/').pop()}\` |\n`);
  console.log(`📝 سجل محدّث · ${index}`);
} catch (e) {
  console.error('⚠️  تعذّر إنشاء النسخة الاحتياطية:', e.message);
  process.exitCode = 1;
}

/* ------------------------- 5) تذكير بحالة النشر ------------------------- */
const local = tryRun('git rev-parse HEAD');
const remote = tryRun('git rev-parse @{u}');
if (local && remote && local !== remote) {
  const ahead = tryRun('git rev-list --count @{u}..HEAD');
  console.log(`\n🔒 محلي متقدّم على البعيد بـ${ahead} كوميت — لم يُنشر شيء (كما طلبت).`);
}
