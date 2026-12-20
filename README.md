# لعبة أسماء الحيوانات

لعبة تعليمية عربية للأطفال: يجمع اللاعب حروف اسم الحيوان من أوراق شجر
متساقطة، باستخدام يده أمام الكاميرا فقط. لا يوجد نقر ولا لمس ولا لوحة
مفاتيح داخل اللعبة.

## العب الآن

افتح الرابط في Edge أو Chrome:

<https://words-game-ara.netlify.app/>

1. اسمح للمتصفح باستخدام الكاميرا.
2. ضع يدك المفتوحة أمام الكاميرا.
3. حرّك يدك لتوجيه القفاز.
4. اقبض يدك لالتقاط الحرف الصحيح.

لا يحتاج تثبيت ولا حساب. يفضّل استخدام الكمبيوتر، أو الهاتف في الوضع
الأفقي. على Windows وEdge يعمل الصوت بدون أي نقر.

## النسخة بدون إنترنت

نزّل الحزمة المناسبة لجهازك من صفحة الإصدارات:

<https://github.com/sora-org-2027/words_game_ara/releases/latest>

### Windows

1. نزّل `words-game-windows-x64.zip`.
2. فكّ ضغط الملف في مجلد جديد.
3. انقر نقراً مزدوجاً على `Start Game.exe`.
4. اسمح للمتصفح باستخدام الكاميرا.

- إذا ظهر تحذير من Windows عند أول تشغيل، اختر:
  `More info` ثم `Run anyway`.
- إذا أوقف مكافح الفيروسات `Start Game.exe`، أضف مجلد اللعبة إلى
  الاستثناءات. الملف خادم محلي صغير للعبة، وليس برنامجاً خارجياً.

### Linux

1. نزّل `words-game-linux-x64.zip`.
2. فكّ ضغط الملف.
3. انقر نقراً مزدوجاً على `Start Game.desktop`. إن طلب النظام السماح،
   اختر `Allow Launching`.
   أو نفّذ `./start-game.sh` من الطرفية.
4. اسمح للمتصفح باستخدام الكاميرا.

### macOS

1. نزّل `words-game-macos-arm64.zip` لأجهزة Apple Silicon، أو
   `words-game-macos-x64.zip` لأجهزة Intel.
2. فكّ ضغط الملف.
3. انقر نقراً مزدوجاً على `Start Game.command`.
   إن منع macOS التشغيل، انقر بالزر الأيمن ثم اختر `Open`.
4. اسمح للمتصفح باستخدام الكاميرا.

الحزمة تعمل بدون إنترنت. كل الملفات موجودة داخلها، والصوت يبدأ تلقائياً.

## مهم

- **لا تفتح `index.html` مباشرة.** سيعرض شاشة زرقاء لأن المتصفح يمنع
  تشغيل ملفات اللعبة بهذه الطريقة. استخدم الرابط أو ملف التشغيل.
- **الصوت:** يبدأ تلقائياً في الحزمة المحلية. في رابط الموقع، إذا لم يعمل
  الصوت، المس الشاشة مرة واحدة.
- **الكاميرا:** لا تفتح اللعبة إذا رفضت إذن الكاميرا؛ اسمح به من إعدادات
  المتصفح ثم أعد تحميل الصفحة.

## مستويات اللعبة

| المستوى | الكلمة | الحروف |
| ------- | ------ | ------ |
| 1       | غزال   | 4      |
| 2       | قرد    | 3      |
| 3       | كلب    | 3      |

- لكل مستوى ثلاث قلوب.
- المستوى الأول مفتوح، ويفتح المستوى التالي بعد إكمال الذي قبله.
- الحرف من المحاولة الأولى: 5 نقاط. بعد خطأ: نقطة واحدة.
- الخطأ يكلّف قلباً واحداً.
- النتيجة العظمى: 50 نقطة.

## للمطوّرين

التفاصيل التقنية، بنية المشروع، الاختبارات، بناء الحزم، والنشر:

[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)

## الحقوق

- التصميم والرسومات: تصميم العميل، ملك العميل.
- مؤشر اليد: رسومات اليد المرفقة من المشروع (gemini_assets).
- موسيقى اللعب: "Children's March Theme" لـ Cleyton Kauffman و"Banana Track" لـ skrjablin (CC0)، وتتبدل بين المستويات.
- موسيقى الاحتفال: "Happy Loop" لـ wipics (CC0) مع تصفيق عند إنهاء المستوى والنهاية.
- موسيقى نهاية اللعبة: "wah wah sad trombone" لـ kirbydx (CC0)، وصوت إجابة خاطئة (Buzzer) لـ -Andreas (CC0).
- التصفيق: تسجيلات "Clap 1" و"Small applause" (CC0)، والمؤثرات مولدة؛ التفاصيل في `CREDITS.md`.
- الخط: Cairo (OFL)، والتتبع: MediaPipe (Apache 2.0).

التفاصيل الكاملة في [CREDITS.md](CREDITS.md).

---

## English

An Arabic educational game. The player collects the letters of an animal
name from falling leaves using hand gestures in front of the camera only.

### Play now

Open <https://words-game-ara.netlify.app/> in Edge or Chrome, allow the
camera, show an open hand, and close it to catch a letter. No install and
no account. Desktop is best; on a phone use landscape. On Windows and Edge,
sound works without a click.

### Offline version

Download the package for your system from the
[latest release](https://github.com/sora-org-2027/words_game_ara/releases/latest).

#### Windows

1. Download `words-game-windows-x64.zip`.
2. Unzip it into a new folder.
3. Double-click `Start Game.exe`.
4. Allow the camera.

If Windows SmartScreen warns, choose **More info → Run anyway**. If
antivirus software blocks `Start Game.exe`, add the game folder to its
exceptions; it is the local game server, not an external program.

#### Linux

1. Download `words-game-linux-x64.zip`.
2. Unzip it.
3. Double-click `Start Game.desktop`; choose **Allow Launching** if asked.
   Or run `./start-game.sh` in a terminal.
4. Allow the camera.

#### macOS

1. Download `words-game-macos-arm64.zip` for Apple Silicon, or
   `words-game-macos-x64.zip` for Intel.
2. Unzip it.
3. Double-click `Start Game.command`. If macOS blocks it, right-click and
   choose **Open**.
4. Allow the camera.

The package works offline and starts with sound. Do not open `index.html`
directly: browsers block the game files that way and show a blue screen.
