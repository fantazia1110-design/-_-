# مزامنة المباراة الأونلاين: التصميم

## الوضع الحالي
`src/game/engine.ts` (1985 سطر) بيستخدم `Math.random()` في كل حتة (النرد، الكروت، قرارات الـAI، المزاد) وتدفق async بتوقيتات. يعني **lockstep بنفس seed مش ممكن** من غير إعادة كتابة المحرك بـRNG مزروع. الغرفة بتحفظ `seed` بس المحرك ما بيستخدمهوش.

## القرار: مضيف موثوق (host-authoritative) على Firestore
- صاحب الغرفة بيشغّل `Engine` وحده. الباقي بيشوفوا لقطات الحالة بس.
- المضيف بيكتب `rooms/{code}/state/current` (لقطة `State` مُسلسلة، بدون دوال، فقط الحقول اللي الواجهة بتعرضها) بعد كل تغيير، بحد أقصى مرة كل ~250ms.
- اللاعب غير المضيف بيكتب `rooms/{code}/actions/{autoId}` = `{uid, seat, type: roll|buy|install|auction|build|jailPay|jailCard|jailRoll, tile?, ts}`.
- المضيف بيسمع للأكشنز، يتحقق إن الدور لصاحبها، ينفّذها على المحرك، يمسحها.
- لو المضيف خرج: أول لاعب بشري ياخد الاستضافة من آخر لقطة (غير مضمون في v1، بنعرض "المضيف خرج" وننهي).

## مطلوب من ملفات الواجهة والمحرك (ملك وكيل مصر)
1. `Engine.snapshot(): SerializableState` و`Engine.applyRemote(seat, action)`.
2. `Match.tsx` يقبل `remote?: { seat: number; push(action): void; state: State }`: يعرض الحالة المستلمة بدل محرك محلي ويرسل الأكشنز.
3. صوت وتوست وحركة الأحجار تتشغّل عند الضيوف من تغيّر اللقطة (diff) بدل أحداث المحرك المباشرة.

## ما جاهز بجانبي
`src/online/rooms.ts` (لوبي، جاهزية، بوتات، بدء). المطلوب إضافته بعد موافقة على الاتجاه: `rooms.pushState / watchState / sendAction / watchActions` + قواعد Firestore للمجموعتين (كتابة `state` للمضيف فقط، `actions` لأعضاء الغرفة).

## بدائل مرفوضة
- lockstep مع RNG مزروع: يكسر كل منطق الـAI والصوت المبني على Math.random، ومخاطرة لامتزامن صامت.
- خادم WebSocket: GitHub Pages ما يشغلوش، والمطلوب خدمة مدفوعة/إضافية.
