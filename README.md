# لعبة أسماء الحيوانات

لعبة تعليمية عربية للأطفال: يجمع اللاعب حروف اسم الحيوان من أوراق شجر
متساقطة، باستخدام يده أمام الكاميرا فقط. لا يوجد نقر ولا لمس ولا لوحة
مفاتيح داخل اللعبة.

## كيف تشغّل اللعبة

1. نزّل ملف اللعبة المناسب لجهازك من صفحة الإصدارات:
   <https://github.com/sora-org-2027/words_game_ara/releases/latest>
   - Windows: `words-game-windows-x64.zip`
   - Linux: `words-game-linux-x64.zip`
   - Mac (Apple Silicon): `words-game-macos-arm64.zip`
   - Mac (Intel): `words-game-macos-x64.zip`
2. فكّ ضغط الملف في أي مجلد.
3. افتح المجلد وانقر نقراً مزدوجاً على ملف التشغيل:
   - Windows: `Start Game.exe`
   - Linux: `Start Game.desktop` (إن طلب النظام السماح، اختر
     `Allow Launching`)، أو نفّذ `./start-game.sh` من الطرفية
   - Mac: `Start Game.command`
4. اسمح للمتصفح باستخدام الكاميرا.
5. ضع يدك المفتوحة أمام الكاميرا، وحرّكها لتوجيه القفاز.
6. اقبض يدك لالتقاط الحرف الصحيح.

## مهم

- **لا تفتح `index.html` مباشرة.** سيعرض شاشة زرقاء لأن المتصفح يمنع
  تشغيل ملفات اللعبة بهذه الطريقة. استخدم ملف التشغيل أعلاه.
- **اللعبة تعمل بدون إنترنت** بعد تنزيل الحزمة. كل الملفات موجودة داخلها.
- **الصوت يبدأ تلقائياً** عند التشغيل من ملف التشغيل.
- إذا ظهر تحذير من Windows عند أول تشغيل، اختر:
  `More info` ثم `Run anyway`.
- إذا أوقف مكافح الفيروسات `Start Game.exe`، أضف مجلد اللعبة إلى
  الاستثناءات. الملف خادم محلي صغير للعبة، وليس برنامجاً خارجياً.
- إذا لم يعمل الصوت، تأكد أنك تستخدم ملف التشغيل وليس فتح الرابط في
  متصفح عادي.

## اللعب على الهاتف

يمكن تجربة اللعبة على الهاتف من الرابط:

<https://words-game-ara.netlify.app/>

- اسمح للمتصفح باستخدام الكاميرا.
- يفضّل تدوير الهاتف أفقياً؛ الشاشة الطولية صغيرة جداً للعب.
- قد يحتاج الصوت إلى لمسة واحدة على الهاتف.

## مستويات اللعبة

| المستوى | الكلمة | الحروف |
| ------- | ------ | ------ |
| 1       | غزال   | 4      |
| 2       | قرد    | 3      |
| 3       | كلب    | 3      |

- لكل مستوى خمس قلوب.
- الحرف من المحاولة الأولى: 5 نقاط. بعد خطأ: نقطة واحدة.
- الخطأ يكلّف قلباً واحداً.
- النتيجة العظمى: 50 نقطة.

## للمطوّرين

التفاصيل التقنية، بنية المشروع، الاختبارات، بناء الحزم، والنشر:

[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)

---

## English

An Arabic educational game. The player collects the letters of an animal
name from falling leaves using hand gestures in front of the camera only.

1. Download the package for your system from the
   [latest release](https://github.com/sora-org-2027/words_game_ara/releases/latest).
2. Unzip it.
3. Double-click `Start Game.exe` (Windows), `Start Game.desktop` or
   `start-game.sh` (Linux) or `Start Game.command` (Mac).
4. Allow the camera and play with an open hand; close the hand to catch.

The game works offline. Do not open `index.html` directly: browsers block
the game files that way and show a blue screen. Sound starts automatically
when the game is started through the launcher. If antivirus software
blocks `Start Game.exe`, add the game folder to its exceptions; it is the
local game server, not an external program.

Phone preview: <https://words-game-ara.netlify.app/>. Use landscape; sound
may need one tap.
