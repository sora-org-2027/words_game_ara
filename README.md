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

- Windows: `words-game-windows-x64.zip`
- Linux: `words-game-linux-x64.zip`
- Mac (Apple Silicon): `words-game-macos-arm64.zip`
- Mac (Intel): `words-game-macos-x64.zip`

ثم:

1. فكّ ضغط الملف في أي مجلد.
2. افتح المجلد وانقر نقراً مزدوجاً على ملف التشغيل:
   - Windows: `Start Game.exe`
   - Linux: `Start Game.desktop` (إن طلب النظام السماح، اختر
     `Allow Launching`)، أو نفّذ `./start-game.sh` من الطرفية
   - Mac: `Start Game.command`
3. اسمح للمتصفح باستخدام الكاميرا.

الحزمة تعمل بدون إنترنت. كل الملفات موجودة داخلها، والصوت يبدأ تلقائياً.

## مهم

- **لا تفتح `index.html` مباشرة.** سيعرض شاشة زرقاء لأن المتصفح يمنع
  تشغيل ملفات اللعبة بهذه الطريقة. استخدم الرابط أو ملف التشغيل.
- إذا ظهر تحذير من Windows عند أول تشغيل للحزمة، اختر:
  `More info` ثم `Run anyway`.
- إذا أوقف مكافح الفيروسات `Start Game.exe`، أضف مجلد اللعبة إلى
  الاستثناءات. الملف خادم محلي صغير للعبة، وليس برنامجاً خارجياً.
- إذا لم يعمل الصوت في الرابط، المس الشاشة مرة واحدة. في الحزمة
  المحلية يبدأ الصوت تلقائياً.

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

### Play now

Open <https://words-game-ara.netlify.app/> in Edge or Chrome, allow the
camera, show an open hand, and close it to catch a letter. No install and
no account. Desktop is best; on a phone use landscape. On Windows and Edge,
sound works without a click.

### Offline version

Download the package for your system from the
[latest release](https://github.com/sora-org-2027/words_game_ara/releases/latest),
unzip it, and double-click `Start Game.exe` (Windows), `Start Game.desktop`
or `start-game.sh` (Linux), or `Start Game.command` (Mac).

The package works offline and starts with sound. Do not open `index.html`
directly: browsers block the game files that way and show a blue screen.
If antivirus software blocks `Start Game.exe`, add the game folder to its
exceptions; it is the local game server, not an external program.
