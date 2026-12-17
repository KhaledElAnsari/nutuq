# التوثيق

يحوّل نطق النص العربي إلى كلام داخل المتصفح، على جهاز المستخدم. لا حاجة إلى خادم: يُنزَّل النموذج مرة واحدة من
منصة Hugging Face، ويحفظه المتصفح، ثم يعمل بمكتبة `onnxruntime-web` عبر واجهة رسوميات الويب (WebGPU) أو تقنية ويب أسمبلي (WebAssembly).

```bash
npm install nutuq
```

```js
import { createVoice } from "nutuq";

const voice = await createVoice("kareem", {
  onProgress: (p) => console.log(p.stage, p.file, p.loaded, p.totalBytes),
});

// The whole text at once
const { audio, sampleRate, words } = await voice.synthesize("السَّلَامُ عَلَيْكُمْ. كَيْفَ حَالُكَ؟");
// audio: Float32Array (mono), words: [{ text, start, end }] in seconds

// Or sentence by sentence, each as soon as it is ready
for await (const part of voice.stream(longText)) {
  play(part.audio, part.sampleRate);   // part.words: times from the start of this part
}
```

شغّل الناتج بواجهة الصوت في الويب (Web Audio API):

```js
const ctx = new AudioContext();
const buffer = ctx.createBuffer(1, audio.length, sampleRate);
buffer.copyToChannel(audio, 0);
const src = ctx.createBufferSource();
src.buffer = buffer;
src.connect(ctx.destination);
src.start();
```

## الأصوات

| النموذج | التفاصيل | حجم التنزيل (fp16 / fp32) | ملاحظات |
|---|---|---|---|
| `kareem` | Piper `ar_JO-kareem-medium` (VITS) | 37 / 66 ميغابايت | يُشكِّل النص تلقائيًا |
| `nipponjo` | Mixer-TTS-128 + Vocos، بأربعة متحدثين | 39 / 73 ميغابايت | الأفضل مع النص المشكول؛ **لغير الأغراض التجارية فقط** |
| `nabra` | Nabra-82M (Kokoro، العربية الفصحى) | 156 / 310 ميغابايت | يحتاج إلى نص مشكول |
| `bayan` | Bayan v1.0 (MagpieTTS) | 708 ميغابايت / 1.3 غيغابايت | الأفضل مع النص المشكول؛ بطيء دون واجهة رسوميات الويب |

يسرد الثابت `VOICES` (المُصدَّر من الحزمة) لكل صوت مستودعه وترخيصه ومعدل عيّناته ودقته الافتراضية.

## الخيارات

الدالة `createVoice(voice, options)`:

| الخيار | القيمة الافتراضية | |
|---|---|---|
| `device` | `"webgpu"` إن دعمها المتصفح، وإلا `"wasm"`؛ والقيمة `"wasm"` لصوت nipponjo | |
| `precision` | `"fp16"` (والقيمة `"fp32"` لصوت Bayan على المعالج المركزي) | لكل صوت الدقتان `"fp16"` و`"fp32"`؛ الدقة fp32 مطابقة للأصل لكن تنزيلها نحو الضعف |
| `revision` | `"main"` | الفرع أو الوسم أو الإيداع (commit) في Hugging Face الذي يُحمَّل منه النموذج |
| `baseUrl` | مجلد `onnx/` في مستودع الصوت على Hugging Face | لتقديم ملفات النموذج من خادمك |
| `ortUrl` | مكتبة onnxruntime-web 1.31.1 على شبكة jsDelivr | رابط الملف `ort.webgpu.min.mjs` |
| `threads` | أربعة حين تكون الصفحة معزولة عن المصادر الأخرى (cross-origin isolated) وتكون مكتبة onnxruntime-web على المصدر نفسه، وإلا واحد | خيوط المعالجة في ويب أسمبلي |
| `onProgress` | | `{ stage: "download" \| "session" \| "ready", file, loaded, totalBytes }` |

خيارات كل استدعاء (`synthesize(text, options)` و`stream(text, options)`):

- لكل الأصوات: `sentenceGap` (0.2): مدة الصمت بين الجمل بالثواني، والقيمة 0 تلغيه. في `stream()` تبدأ كل جملة
  بعد الأولى بهذا الصمت (وتشمله أوقات الكلمات)، فتحافظ عليه الأجزاء حين تُشغَّل متتالية.
- الصوت `kareem`: `speed` (1)، `noiseScale`، `noiseW`، `tashkeel` (true)
- الصوت `nabra`: `speed` (0.9)
- الصوت `nipponjo`: `speed` (1)، `speaker` (0–3)
- الصوت `bayan`: `seed`، `temperature`، `topk`

يحتاج تشغيل ويب أسمبلي بعدة خيوط إلى أن تكون الصفحة معزولة عن المصادر الأخرى (`Cross-Origin-Opener-Policy: same-origin`،
`Cross-Origin-Embedder-Policy: require-corp` أو `credentialless`). ودون ذلك يعمل ويب أسمبلي بخيط واحد، ولا تتأثر واجهة
رسوميات الويب.

### دون عامل خلفي (Worker)

تشغّل الدالة `loadEngine(voice, { ort, device, precision, baseUrl })` الصوت على الخيط الحالي بوحدة onnxruntime-web
تمرّرها إليها (وتعمل أيضًا في Node.js مع واجهة ويب أسمبلي الخلفية في onnxruntime-web). وتعيد
`{ engine, stream, synthesize }` بالنتائج نفسها.

## الترخيص

شيفرة نطق مرخّصة بترخيص Apache-2.0. ووحدات ويب أسمبلي الخاصة بمكتبة espeak-ng وملفات تحويل الحروف إلى أصوات (G2P) في
الصوتين `kareem` و`nabra` مرخّصة بترخيص GPL-3.0-or-later؛ أما الواجهة النصية لصوت `nipponjo` ونموذجه فمرخّصان بترخيص
CC BY-NC 4.0 (لغير الأغراض التجارية). ويحتفظ كل نموذج بترخيصه الأصلي. انظر [NOTICE.md](NOTICE.md).

الشيفرة المصدرية، وسكربتات التصدير، وطريقة التحقق من كل نموذج منقول: [github.com/KhaledElAnsari/nutuq](https://github.com/KhaledElAnsari/nutuq).
