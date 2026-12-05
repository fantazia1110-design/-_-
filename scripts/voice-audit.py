#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
فحص صوتي لعيّنات «بنك الحظ 2027» — بلا أي مكتبات خارجية (Python 3.8+ stdlib فقط).

الاستخدام:
    python3 scripts/voice-audit.py public/audio/characters \
        --json voice-reports/voice-audit.json \
        --md   voice-reports/voice-audit.md \
        --summary "$GITHUB_STEP_SUMMARY" \
        --tts-report voice-reports/tts-report.json

الخيارات:
    --json <path>        تقرير JSON كامل (يُنشأ المجلد تلقائيًا)
    --md <path>          تقرير Markdown مستقل (يُستبدل)
    --summary <path>     يُضاف Markdown إلى هذا الملف (GitHub Step Summary)
    --tts-report <path>  تقرير التوليد للمطابقة: الملف ↔ الشخصية ↔ الصوت المطلوب (اختياري)
    --quiet              بلا طباعة على stdout (يبقى كود الخروج)

رموز الخروج:
    0 = كل الملفات PASS/WARN · 1 = يوجد FAIL واحد أو أكثر · 2 = لا ملفات WAV
"""
import sys, os, json, math, struct, zipfile, tempfile, statistics

LIMITS = {'channels': 1, 'rate': 24000, 'bits': 16, 'dur_min': 1.2, 'dur_max': 5.0, 'dur_target': (1.5, 4.0)}

# المدى المتوقع لطبقة الصوت (F0) لكل شخصية — من وصف voice-data.mjs
EXPECT = {
    'youssef': {'name': 'يوسف', 'gender': 'ذكر', 'f0': (105, 170), 'voice': 'Puck', 'tone': 'متوسط فاتح، حيوي'},
    'layla':   {'name': 'ليلى', 'gender': 'أنثى', 'f0': (160, 240), 'voice': 'Kore', 'tone': 'متوسط منخفض، هادئ'},
    'karim':   {'name': 'كريم', 'gender': 'ذكر', 'f0': (85, 140),  'voice': 'Charon', 'tone': 'عميق صدري'},
    'mona':    {'name': 'منى', 'gender': 'أنثى', 'f0': (170, 260), 'voice': 'Aoede', 'tone': 'متوسط فاتح، مرح'},
}
BADGE = {'PASS': '✅ PASS', 'WARN': '⚠️ WARN', 'FAIL': '❌ FAIL'}


def db(x):
    return -99.0 if x <= 1e-9 else 20.0 * math.log10(x)


def parse_wav(path):
    """قراءة RIFF بمقاطعه بلا الاعتماد على مكتبة wave (لكشف الترويسة التالفة)."""
    with open(path, 'rb') as f:
        buf = f.read()
    out = {'file': os.path.basename(path), 'path': path, 'bytes': len(buf), 'chunks': [], 'problems': []}
    if len(buf) < 12 or buf[0:4] != b'RIFF' or buf[8:12] != b'WAVE':
        out['problems'].append('ليس ملف RIFF/WAVE صالحًا')
        return out, None
    riff_size = struct.unpack('<I', buf[4:8])[0]
    pos, fmt, data = 12, None, None
    while pos + 8 <= len(buf):
        cid = buf[pos:pos + 4]
        size = struct.unpack('<I', buf[pos + 4:pos + 8])[0]
        body = buf[pos + 8: pos + 8 + size]
        out['chunks'].append({'id': cid.decode('latin1'), 'size': size, 'actual': len(body)})
        if cid == b'fmt ' and len(body) >= 16:
            af, ch, rate, byte_rate, align, bits = struct.unpack('<HHIIHH', body[:16])
            fmt = {'audioFormat': af, 'channels': ch, 'rate': rate,
                   'byteRate': byte_rate, 'blockAlign': align, 'bits': bits}
        elif cid == b'data':
            data = body
            if size == 0 or size == 0xFFFFFFFF:
                out['problems'].append('حجم مقطع data غير محدد (ترويسة غير مكتملة / بثّ)')
            elif pos + 8 + size > len(buf):
                out['problems'].append(f'حجم data أكبر من الملف ({size} > {len(buf) - pos - 8}) — ترويسة قديمة')
        pos += 8 + size + (size & 1)
    if riff_size + 8 != len(buf):
        out['problems'].append(f'RIFF size={riff_size} لا يطابق حجم الملف ({len(buf) - 8})')
    if not fmt or data is None:
        out['problems'].append('مقطع fmt أو data مفقود')
        return out, None
    if fmt['audioFormat'] != 1:
        out['problems'].append(f"audioFormat={fmt['audioFormat']} (يجب 1=PCM)")
    return out, {'fmt': fmt, 'data': data}


def analyze(path):
    meta, payload = parse_wav(path)
    if not payload:
        meta['verdict'] = 'FAIL'
        return meta
    fmt, raw = payload['fmt'], payload['data']
    n = len(raw) // 2
    pcm = struct.unpack('<%dh' % n, raw[:n * 2]) if n else []
    rate, ch, bits = fmt['rate'], fmt['channels'], fmt['bits']
    if not n or not rate or not ch:
        meta['problems'].append('لا عيّنات صوتية أو ترويسة غير صالحة')
        meta['verdict'] = 'FAIL'
        return meta
    dur = n / (rate * ch)
    fs = float(1 << (bits - 1))

    peak = max((abs(v) for v in pcm), default=0) / fs
    rms = math.sqrt(sum(float(v) * v for v in pcm) / n) / fs
    dc = (sum(pcm) / n / fs)
    clip = sum(1 for v in pcm if abs(v) >= fs - 1)
    near = sum(1 for v in pcm if abs(v) >= 0.99 * fs)

    win = max(1, int(rate * 0.02))
    frames = []
    for i in range(0, n - win + 1, win):
        seg = pcm[i:i + win]
        frames.append(db(math.sqrt(sum(float(v) * v for v in seg) / len(seg)) / fs))

    thr = -45.0
    voiced = [d > thr for d in frames]
    lead = 0
    for v in voiced:
        if v: break
        lead += 1
    trail = 0
    for v in reversed(voiced):
        if v: break
        trail += 1
    # فجوات داخلية فقط (بين أول إطار صوتي وآخر إطار صوتي) — الصمت الطرفي يُقاس منفصلًا
    first = voiced.index(True) if True in voiced else 0
    last = len(voiced) - 1 - voiced[::-1].index(True) if True in voiced else 0
    gaps, run = [], 0
    for v in voiced[first:last + 1]:
        if not v:
            run += 1
        else:
            if run: gaps.append(run * 0.02)
            run = 0
    if run: gaps.append(run * 0.02)

    noise = statistics.quantiles(frames, n=10)[0] if len(frames) > 10 else min(frames or [thr])
    speech = statistics.quantiles(frames, n=10)[8] if len(frames) > 10 else max(frames or [thr])
    snr = speech - noise

    f0s, hop = [], max(1, int(rate * 0.04))
    lo, hi = max(2, int(rate / 320)), max(3, int(rate / 70))
    for i in range(0, n - hop, hop):
        seg = pcm[i:i + hop]
        if max((abs(v) for v in seg), default=0) / fs < 0.03:
            continue
        m = sum(seg) / len(seg)
        x = [v - m for v in seg]
        e0 = sum(float(v) * v for v in x)
        if e0 <= 0:
            continue
        best, bestlag = 0.0, 0
        for lag in range(lo, min(hi, len(x) - 1)):
            s = 0.0
            for j in range(len(x) - lag):
                s += x[j] * x[j + lag]
            s /= (len(x) - lag)
            if s > best:
                best, bestlag = s, lag
        if bestlag and best / (e0 / len(x)) > 0.30:
            f0s.append(rate / bestlag)
    f0_med = statistics.median(f0s) if f0s else None
    f0_iqr = (round(statistics.quantiles(f0s, n=4)[0], 1), round(statistics.quantiles(f0s, n=4)[2], 1)) if len(f0s) > 8 else None

    peaks, k = 0, 3
    for i in range(k, len(frames) - k):
        if frames[i] > thr and frames[i] == max(frames[i - k:i + k + 1]) and frames[i] > speech - 12:
            peaks += 1
    syll = peaks / dur if dur else 0

    d = [pcm[i] - pcm[i - 1] for i in range(1, n)]
    hf = math.sqrt(sum(float(v) * v for v in d) / max(1, len(d))) / fs if d else 0

    problems, warns = list(meta['problems']), []
    if ch != LIMITS['channels']: problems.append(f'قنوات={ch} (المطلوب 1)')
    if rate != LIMITS['rate']: problems.append(f'sampleRate={rate} (المطلوب 24000)')
    if bits != LIMITS['bits']: problems.append(f'bits={bits} (المطلوب 16)')
    if dur < LIMITS['dur_min'] or dur > LIMITS['dur_max']:
        problems.append(f'مدة {dur:.2f}s خارج {LIMITS["dur_min"]}–{LIMITS["dur_max"]}s')
    elif not (LIMITS['dur_target'][0] <= dur <= LIMITS['dur_target'][1]):
        warns.append(f'مدة {dur:.2f}s خارج المدى المستهدف 1.5–4s')
    if peak >= 0.999: problems.append('Clipping فعلي (ذروة عند الحد الأقصى)')
    elif near > 0: warns.append(f'قرب القصّ: {near} عيّنة ≥99%')
    if db(rms) < -35: problems.append(f'مستوى منخفض جدًا (RMS {db(rms):.1f} dBFS)')
    if abs(dc) > 0.01: problems.append(f'إزاحة DC عالية ({dc:+.3f})')
    if lead * 0.02 > 0.6: problems.append(f'صمت بداية طويل ({lead * 0.02:.2f}s)')
    if trail * 0.02 > 1.2: problems.append(f'صمت نهاية طويل ({trail * 0.02:.2f}s)')
    if snr < 20: warns.append(f'SNR منخفض ({snr:.1f} dB)')
    if any(g > 0.45 for g in gaps): warns.append(f'فجوة داخلية {max(gaps):.2f}s')

    meta.update({
        'format': {'audioFormat': fmt['audioFormat'], 'channels': ch, 'sampleRate': rate, 'bits': bits},
        'durationSec': round(dur, 3), 'frames': n,
        'peakDbfs': round(db(peak), 2), 'rmsDbfs': round(db(rms), 2),
        'crestDb': round(db(peak) - db(rms), 2) if rms else None, 'dc': round(dc, 5),
        'clippedSamples': clip, 'nearClipSamples': near,
        'leadSilenceSec': round(lead * 0.02, 2), 'trailSilenceSec': round(trail * 0.02, 2),
        'maxGapSec': round(max(gaps), 2) if gaps else 0.0,
        'noiseFloorDbfs': round(noise, 1), 'speechLevelDbfs': round(speech, 1), 'snrDb': round(snr, 1),
        'f0MedianHz': round(f0_med, 1) if f0_med else None, 'f0Iqr': f0_iqr, 'voicedFrames': len(f0s),
        'syllablesPerSec': round(syll, 2), 'hfEnergy': round(hf, 4),
        'problems': problems, 'warnings': warns,
        'verdict': 'FAIL' if problems else ('WARN' if warns else 'PASS'),
    })
    return meta


def char_of(path):
    p = path.replace('\\', '/').lower()
    for c in EXPECT:
        if f'/{c}/' in p or p.endswith(f'{c}.wav') or f'_{c}_' in p:
            return c
    return None


def collect(args):
    files = []
    for a in args:
        if a.lower().endswith('.zip') and os.path.isfile(a):
            tmp = tempfile.mkdtemp(prefix='va-')
            with zipfile.ZipFile(a) as z:
                z.extractall(tmp)
            for r, _, fs in os.walk(tmp):
                files += [os.path.join(r, f) for f in fs if f.lower().endswith('.wav')]
        elif os.path.isdir(a):
            for r, _, fs in os.walk(a):
                files += [os.path.join(r, f) for f in fs if f.lower().endswith('.wav')]
        elif os.path.isfile(a):
            files.append(a)
    return sorted(files)


def rel(path, base):
    try:
        return os.path.relpath(path, base).replace('\\', '/')
    except Exception:
        return path.replace('\\', '/')


def cross_check(reports, tts_report_path, base):
    """مطابقة كل ملف مع تقرير التوليد: الشخصية ↔ الصوت المطلوب ↔ الحجم/المدة."""
    if not tts_report_path or not os.path.isfile(tts_report_path):
        return {'checked': False, 'reason': 'لا تقرير توليد (tts-report.json) — تم تجاوز المطابقة'}
    try:
        with open(tts_report_path, encoding='utf-8') as fh:
            rep = json.load(fh)
    except Exception as e:
        return {'checked': False, 'reason': f'تعذّر قراءة تقرير التوليد: {e}'}
    entries = {}
    for e in rep.get('files', []):
        p = str(e.get('path', '')).replace('\\', '/').lstrip('./')
        entries[p] = e
    # فهرس بلاحقة آخر مقطعَين (شخصية/ملف) لمطابقة أي بادئة في المسار
    by_tail = {}
    for p, e in entries.items():
        by_tail['/'.join(p.split('/')[-2:])] = e
    notes, missing = [], []
    for r in reports:
        key = rel(r['path'], base)
        e = entries.get(key) or by_tail.get(key) or entries.get(key.lstrip('./'))
        if not e:
            r['warnings'].append('الملف غير مذكور في تقرير التوليد')
            if r['verdict'] == 'PASS':
                r['verdict'] = 'WARN'
            continue
        c = r.get('character') or e.get('char')
        want = EXPECT.get(c, {}).get('voice')
        if want and e.get('voice') and e['voice'] != want:
            r['problems'].append(f"الصوت في تقرير التوليد «{e['voice']}» ≠ المطلوب «{want}»")
            r['verdict'] = 'FAIL'
        if e.get('bytes') and int(e['bytes']) != r['bytes']:
            r['problems'].append(f"حجم الملف {r['bytes']} ≠ المسجّل في التقرير {e['bytes']} (ملف قديم/مختلف)")
            r['verdict'] = 'FAIL'
        if e.get('durationSec') and r.get('durationSec') and abs(float(e['durationSec']) - r['durationSec']) > 0.15:
            r['warnings'].append(f"المدة {r['durationSec']}s لا تطابق تقرير التوليد {e['durationSec']}s")
            if r['verdict'] == 'PASS':
                r['verdict'] = 'WARN'
        notes.append(key)
    on_disk = {rel(r['path'], base) for r in reports}
    for p in entries:
        if p not in on_disk and os.path.basename(p) not in {os.path.basename(x) for x in on_disk}:
            missing.append(p)
    covered = sorted({r['character'] for r in reports if r.get('character')})
    return {'checked': True, 'matched': len(notes), 'missingOnDisk': missing,
            'missingCharacters': [c for c in EXPECT if c not in covered],
            'characters': covered,
            'model': rep.get('model'), 'mode': rep.get('mode'),
            'succeeded': rep.get('succeeded'), 'requested': rep.get('requested')}


def md_report(summary, cross, base):
    L = []
    L.append('## 🎧 فحص صوتي آلي للعيّنات (voice-audit)')
    L.append('')
    L.append(f"- الملفات: **{summary['files']}** · ✅ {summary['pass']} · ⚠️ {summary['warn']} · ❌ {summary['fail']}")
    if cross.get('checked'):
        L.append(f"- مطابقة تقرير التوليد: `{cross.get('mode')}` · موديل `{cross.get('model')}` · "
                 f"نجح {cross.get('succeeded')}/{cross.get('requested')} · تمت مطابقة {cross.get('matched')} ملفًا")
        if cross.get('missingOnDisk'):
            L.append(f"- ⚠️ مذكور في التقرير وغير موجود على القرص: {', '.join(cross['missingOnDisk'])}")
        if cross.get('missingCharacters'):
            names = '، '.join(EXPECT[c]['name'] for c in cross['missingCharacters'])
            L.append(f"- ⚠️ شخصيات بلا ملف صوتي: {names}")
    else:
        L.append(f"- مطابقة تقرير التوليد: {cross.get('reason')}")
    L.append('')
    L.append('| # | الملف | KB | ث | Peak dBFS | RMS dBFS | SNR dB | النتيجة |')
    L.append('|---|---|---|---|---|---|---|---|')
    for i, r in enumerate(summary['reports'], 1):
        L.append(f"| {i} | `{rel(r['path'], base)}` | {r['bytes'] / 1024:.1f} | {r.get('durationSec', '—')} | "
                 f"{r.get('peakDbfs', '—')} | {r.get('rmsDbfs', '—')} | {r.get('snrDb', '—')} | {BADGE[r['verdict']]} |")
    L.append('')
    for r in summary['reports']:
        c = r.get('character')
        meta = EXPECT.get(c, {})
        title = f"{meta.get('name', '—')} · `{c or '؟'}`" + (f" · صوت {meta['voice']}" if meta.get('voice') else '')
        L.append(f"### {title} — {BADGE[r['verdict']]}")
        L.append('')
        if not r.get('format'):
            L.append('> ملف تالف: ' + ('; '.join(r.get('problems') or ['غير معروف'])))
            L.append('')
            continue
        f = r['format']
        L.append('| البند | القيمة |')
        L.append('|---|---|')
        L.append(f"| الملف | `{rel(r['path'], base)}` |")
        L.append(f"| الحجم | {r['bytes'] / 1024:.1f} KB ({r['bytes']} بايت) |")
        L.append(f"| المدة | {r['durationSec']} ث ({r['frames']} عيّنة) |")
        L.append(f"| التنسيق | PCM {f['bits']}-bit · {'أحادي' if f['channels'] == 1 else str(f['channels']) + ' قنوات'} |")
        L.append(f"| Sample Rate | {f['sampleRate']} Hz |")
        L.append(f"| Peak / RMS | {r['peakDbfs']} / {r['rmsDbfs']} dBFS (crest {r['crestDb']} dB) |")
        L.append(f"| القصّ (Clipping) | {r['clippedSamples']} عيّنة عند الحد · {r['nearClipSamples']} ≥99% |")
        L.append(f"| الصمت | بداية {r['leadSilenceSec']}s · نهاية {r['trailSilenceSec']}s · أطول فجوة {r['maxGapSec']}s |")
        L.append(f"| الضجيج / SNR | أرضية {r['noiseFloorDbfs']} dBFS · كلام {r['speechLevelDbfs']} dBFS · SNR {r['snrDb']} dB |")
        if r.get('f0MedianHz'):
            lo, hi = meta.get('f0', (0, 0))
            L.append(f"| الطبقة F0 | {r['f0MedianHz']} Hz · المتوقع {lo}–{hi} Hz · IQR {r['f0Iqr']} |")
        L.append(f"| الإيقاع التقديري | {r['syllablesPerSec']} مقطعية/ث |")
        L.append(f"| **النتيجة** | **{BADGE[r['verdict']]}** |")
        if r['problems']:
            L.append('')
            L.append('**أسباب الفشل:**')
            for p in r['problems']:
                L.append(f"- ❌ {p}")
        if r['warnings']:
            L.append('')
            L.append('**ملاحظات:**')
            for w in r['warnings']:
                L.append(f"- ⚠️ {w}")
        L.append('')
        L.append('> اللهجة المصرية وطبيعية الأداء **لا تُقاس آليًا** — تحتاج سماعًا بشريًا.')
        L.append('')
    return '\n'.join(L) + '\n'


def main():
    argv = sys.argv[1:]
    if hasattr(sys.stdout, 'reconfigure'):
        try: sys.stdout.reconfigure(encoding='utf-8')
        except Exception: pass
    def opt(name, default=None):
        return argv[argv.index(name) + 1] if name in argv and argv.index(name) + 1 < len(argv) else default
    quiet = '--quiet' in argv
    skip = {'--json', '--md', '--summary', '--tts-report'}
    paths = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a in skip:
            i += 2
            continue
        if not a.startswith('--'):
            paths.append(a)
        i += 1

    base = os.path.abspath(paths[0]) if paths else os.getcwd()
    files = collect(paths)
    if not files:
        msg = '❌ لا ملفات WAV في المسارات المحددة — لا شيء لفحصه.'
        if not quiet: print(msg)
        md = f"## 🎧 فحص صوتي آلي\n\n{msg}\n"
        if opt('--md'):
            p = opt('--md'); os.makedirs(os.path.dirname(os.path.abspath(p)) or '.', exist_ok=True)
            open(p, 'w', encoding='utf-8').write(md)
        if opt('--summary'):
            with open(opt('--summary'), 'a', encoding='utf-8') as fh: fh.write(md + '\n')
        if os.environ.get('GITHUB_ACTIONS') == 'true':
            print('::error title=voice-audit::لا ملفات WAV — التوليد لم ينتج شيئًا.')
        return 2

    reports = []
    for f in files:
        r = analyze(f)
        c = char_of(f)
        r['character'] = c
        if c and r.get('f0MedianHz'):
            lo, hi = EXPECT[c]['f0']
            if not (lo * 0.8 <= r['f0MedianHz'] <= hi * 1.2):
                r['warnings'].append(f"طبقة الصوت {r['f0MedianHz']}Hz خارج المدى المتوقع {lo}–{hi}Hz لجنس «{EXPECT[c]['gender']}»")
                if r['verdict'] == 'PASS':
                    r['verdict'] = 'WARN'
        reports.append(r)

    cross = cross_check(reports, opt('--tts-report'), base)
    summary = {
        'generatedAt': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(timespec='seconds'),
        'base': base, 'files': len(reports),
        'pass': sum(1 for r in reports if r['verdict'] == 'PASS'),
        'warn': sum(1 for r in reports if r['verdict'] == 'WARN'),
        'fail': sum(1 for r in reports if r['verdict'] == 'FAIL'),
        'crossCheck': cross, 'reports': reports,
    }
    md = md_report(summary, cross, base)

    if not quiet:
        for r in reports:
            c = r.get('character')
            print(f"\n=== {os.path.basename(r['path'])} [{c or '؟'}] → {r['verdict']}")
            if r.get('format'):
                print(f"    {r['format']['channels']}ch · {r['format']['sampleRate']}Hz · {r['format']['bits']}bit · "
                      f"{r['durationSec']}s · {r['bytes']} بايت")
                print(f"    peak {r['peakDbfs']} / rms {r['rmsDbfs']} dBFS · SNR {r['snrDb']} dB · "
                      f"صمت {r['leadSilenceSec']}/{r['trailSilenceSec']}s · قصّ {r['clippedSamples']}")
                print(f"    F0 {r['f0MedianHz']} Hz")
            for p in r['problems']: print('    ❌', p)
            for w in r['warnings']: print('    ⚠️', w)
        print(f"\n  الخلاصة: {summary['pass']} PASS · {summary['warn']} WARN · {summary['fail']} FAIL من {summary['files']}")

    if os.environ.get('GITHUB_ACTIONS') == 'true':
        for r in reports:
            if r['verdict'] == 'FAIL':
                print(f"::error title=فحص صوتي فاشل: {r.get('character') or os.path.basename(r['path'])}::"
                      + ' | '.join(r['problems'])[:900])

    if opt('--json'):
        p = opt('--json'); os.makedirs(os.path.dirname(os.path.abspath(p)) or '.', exist_ok=True)
        with open(p, 'w', encoding='utf-8') as fh: json.dump(summary, fh, ensure_ascii=False, indent=1)
        if not quiet: print(f'  📄 {p}')
    if opt('--md'):
        p = opt('--md'); os.makedirs(os.path.dirname(os.path.abspath(p)) or '.', exist_ok=True)
        open(p, 'w', encoding='utf-8').write(md)
        if not quiet: print(f'  📄 {p}')
    if opt('--summary'):
        with open(opt('--summary'), 'a', encoding='utf-8') as fh: fh.write(md + '\n')

    return 1 if summary['fail'] else 0


if __name__ == '__main__':
    sys.exit(main())
