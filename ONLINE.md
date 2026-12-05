# طبقة الأونلاين (Firebase، خطة Spark المجانية)
- المشروع: `bank-elhaz-a19e7` (حساب fantazia1110@gmail.com). الدخول بجوجل مفعّل. الدومين المسموح: fantazia1110-design.github.io.
- فيسبوك: الكود جاهز (`PROVIDERS.facebook` في `src/online/config.ts`)، لكنه مغلق لحد ما يتعمل تطبيق Meta ويتفعّل في Firebase Authentication.
- القواعد المنشورة: `firestore.rules` (منشورة في لوحة Firestore).
- الواجهة: `src/screens/OnlineHub.tsx` (حسابي، غرف، أصحاب، قريبين). التركيب في App.tsx: `<OnlineHub onBack=... onStart={startOnline} />`.
- الحدود: بدون Cloud Functions العملات تتحسب من العميل بحدود في القواعد (حد أقصى لكل كتابة ومهلة 5 ثواني). مناسب للعبة اجتماعية، مش عملة بقيمة حقيقية.
- المباراة نفسها لسه محلية على كل جهاز بنفس seed الغرفة؛ مزامنة الحركات الفعلية محتاجة خادم أو لوجيك lockstep (المرحلة الجاية).
