/* Questions for watching together (coview.html). While a video plays on the
   TV, the parent's phone shows a few short, open questions to ask the child:
   one near the start, one in the middle, one at the end. Questions are open
   (no "wrong" answer): who, where, why, what next, and "have you ever…".
   In a trial, 3-year-olds whose parents asked questions like this while
   watching understood the story and its words better (Strouse et al. 2013,
   sources/cards/strouse-2013.md). The wording below is ours, not the study's.

   Each show has its own lines; anything missing comes from GENERIC.
   Spoken Persian, as a parent would say it to a three-year-old. */
window.COVIEW_Q = (function () {
  const GENERIC = {
    start: [
      "این کیه؟ اسمش چیه؟",
      "اینجا کجاست؟",
      "فکر می‌کنی الان چی می‌شه؟",
      "چه رنگ‌هایی می‌بینی؟",
      "این چیه؟ با انگشت نشونم بده.",
    ],
    mid: [
      "الان چی شد؟",
      "چرا این کارو کرد؟",
      "الان خوشحاله یا ناراحت؟ از کجا فهمیدی؟",
      "فکر می‌کنی بعدش چی می‌شه؟",
      "تو بودی چی کار می‌کردی؟",
    ],
    end: [
      "آخرش چی شد؟",
      "کدوم قسمتشو بیشتر دوست داشتی؟",
      "تو هم تا حالا این کارو کردی؟",
      "بیا با هم تعریفش کنیم: اول چی شد؟",
      "اگه تو اونجا بودی چی کار می‌کردی؟",
    ],
  };
  const SHOWS = {
    bluey: {
      start: ["بلوئی و بینگو امروز چی بازی می‌کنن؟", "بابای بلوئی اسمش چیه؟"],
      mid: ["بابای بلوئی الان چه حسی داره؟", "این بازی قانونش چیه؟"],
      end: ["ما هم می‌تونیم این بازیو بکنیم؟ بعداً امتحان کنیم؟", "تو بودی با کی این بازیو می‌کردی؟"],
    },
    peppa: {
      start: ["پپا امروز کجا رفته؟", "اینا کی‌ان؟ مامان پپا، بابا پپا، جرج…"],
      mid: ["جرج الان چه حسی داره؟", "چرا همه می‌خندن؟"],
      end: ["تو هم تو گل بپر بپر کردی؟", "اگه تو با پپا بودی چی بازی می‌کردی؟"],
    },
    paw: {
      start: ["این دفعه کی کمک لازم داره؟", "رایدر کدوم سگ‌ها رو صدا می‌کنه؟"],
      mid: ["چرا این سگو فرستادن؟ چی بلده؟", "فکر می‌کنی چطوری نجاتش می‌دن؟"],
      end: ["تو چطوری به یکی کمک می‌کنی؟", "تو بودی کدوم سگ می‌شدی؟ چرا؟"],
    },
    blaze: {
      start: ["بلیز امروز کجا می‌ره؟", "این ماشین چه رنگیه؟"],
      mid: ["الان بلیز چی لازم داره؟", "چرا ماشین تند رفت؟"],
      end: ["اگه ماشین بودی چه رنگی بودی؟", "بیا با ماشینت یه مسابقهٔ آروم بدیم؟"],
    },
    bing: {
      start: ["بینگ امروز چی کار می‌کنه؟", "فلاپ کجاست؟"],
      mid: ["بینگ الان چه حسی داره؟", "فلاپ چطوری کمکش می‌کنه؟"],
      end: ["وقتی یه چیزی خراب می‌شه، چی کار می‌کنیم؟", "تو هم تا حالا این‌جوری شدی؟"],
    },
    sesame: {
      start: ["این کیه؟ المو یا کوکی؟", "امروز دربارهٔ چیه؟"],
      mid: ["چند تا می‌بینی؟ بیا با هم بشمریم.", "این حرفو یادت می‌مونه؟"],
      end: ["بیا تو خونه سه تا چیز مثل این پیدا کنیم.", "کدوم عروسکو بیشتر دوست داشتی؟"],
    },
    numberblocks: {
      start: ["این عدد چنده؟ با انگشتات نشون بده.", "چند تا مکعب داره؟"],
      mid: ["اگه یکی دیگه بیاد، چند می‌شه؟", "کدوم بزرگ‌تره؟"],
      end: ["بیا تو اتاق همین قدر چیز پیدا کنیم و بشمریم.", "عدد مورد علاقه‌ت چنده؟"],
    },
    blippi: {
      start: ["بلیپی امروز کجا رفته؟", "اون چیه؟ چی کار می‌کنه؟"],
      mid: ["این ماشین چه کاری می‌کنه؟", "بلیپی الان چی یاد گرفت؟"],
      end: ["دوست داری ما هم بریم اونجا؟", "یادت می‌آد اسم اون ماشین چی بود؟"],
    },
    lego: {
      start: ["فکر می‌کنی داره چی می‌سازه؟", "چه رنگ‌هایی برداشته؟"],
      mid: ["این تیکه رو کجا می‌ذاره؟", "حالا شبیه چی شده؟"],
      end: ["بیا ما هم با لگوهات یه چیزی بسازیم.", "تو بودی چی می‌ساختی؟"],
    },
    songs: {
      start: ["بیا با هم دست بزنیم!", "این آهنگ دربارهٔ چیه؟"],
      mid: ["بیا حرکتشو با هم انجام بدیم.", "این حیوون صداش چطوریه؟"],
      end: ["کدوم قسمتشو دوباره با هم بخونیم؟", "بیا یه بار بدون تلویزیون بخونیمش."],
    },
    babyeinstein: {
      start: ["این چه حیوونیه؟ صداش چطوریه؟", "چه رنگی می‌بینی؟"],
      mid: ["این چیه؟ اسمشو بگو.", "این تند می‌ره یا آروم؟"],
      end: ["کدومشو دوست داشتی؟", "بیا تو خونه یه چیز همین رنگی پیدا کنیم."],
    },
    sarahduck: {
      start: ["سارا و اردک امروز چی کار می‌کنن؟", "اردک کجاست؟"],
      mid: ["اردک الان چی می‌خواد؟", "سارا چطوری کمکش می‌کنه؟"],
      end: ["تو هم دوستی داری که مثل اردک باشه؟", "کدوم قسمتش خنده‌دار بود؟"],
    },
    danieltiger: {
      start: ["دنیل امروز چه حسی داره؟", "دنیل کجا می‌ره؟"],
      mid: ["وقتی دنیل ناراحت می‌شه چی کار می‌کنه؟", "مامان دنیل چی بهش گفت؟"],
      end: ["تو وقتی عصبانی می‌شی چی کار می‌کنی؟", "بیا آهنگ دنیلو با هم بخونیم."],
    },
    puffin: {
      start: ["پافین‌ها کجان؟", "این حیوون اسمش چیه؟"],
      mid: ["الان چی پیدا کردن؟", "دریا چه رنگیه؟"],
      end: ["دوست داری بری کنار دریا؟", "کدوم حیوونو بیشتر دوست داشتی؟"],
    },
    postman: {
      start: ["پت امروز نامه رو برای کی می‌بره؟", "گربه‌ش کجاست؟"],
      mid: ["چی شد؟ بسته کجا رفت؟", "پت الان چی کار باید بکنه؟"],
      end: ["ما هم یه نامه برای کسی بفرستیم؟", "تو بودی بسته رو چطوری می‌بردی؟"],
    },
  };
  // A small, stable number from the video id, so the same video gets the same questions.
  const seed = (id) => { let h = 7; for (const ch of String(id || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  function pool(show, part) { const s = SHOWS[show] || {}; return [...(s[part] || []), ...GENERIC[part]]; }
  // The questions for one video: start, mid, end (a short video skips the middle).
  function forVideo(id, show, seconds) {
    const h = seed(id), parts = seconds && seconds < 150 ? ["start", "end"] : ["start", "mid", "end"];
    return parts.map((part, i) => {
      const list = pool(show, part), own = (SHOWS[show] || {})[part] || [];
      // Prefer the show's own lines; fall back to the general ones.
      const first = own.length ? own[(h >>> i) % own.length] : list[(h >>> i) % list.length];
      return { part, text: first, list };
    });
  }
  return { forVideo, GENERIC, SHOWS };
})();
