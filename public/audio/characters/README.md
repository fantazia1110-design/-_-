# أصوات الشخصيات

كل شخصية لها مجلد بمعرّفها الحقيقي من `src/game/data.ts`:

```
public/audio/characters/
  youssef/  layla/  karim/  mona/
    turn-start.wav
    dice-roll.wav
    good-luck.wav
    bad-luck.wav
    buy.wav
    refuse.wav
    pay-rent.wav
    collect-rent.wav
    auction-enter.wav
    auction-win.wav
    auction-lose.wav
    jail-in.wav
    jail-out.wav
    bankruptcy.wav
    victory.wav
```

- الصيغة: **WAV** · مونو · 24kHz أو 44.1kHz · 16-bit.
- مدة كل جملة: 1.5 – 4 ثواني (بدون موسيقى أو مؤثرات).
- بعد وضع الملفات: `node scripts/voice-status.mjs` لتحديث `voice-index.json`.
- اللعبة تشتغل بدون هذه الملفات تمامًا — بتسكت فقط.
