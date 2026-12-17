// בדיקת קצה לקצה מול vite preview: node tests/e2e.cjs [http://localhost:4173/]
// הרכיבים המשותפים (ai-menu.js, cover.js) מנותבים לעותק מקומי כשהסביבה לא מגיעה ל-vercel.app:
//   AOA_DIR=/path/to/copies node tests/e2e.cjs
// WRITE=1 בודק גם שמירה בענן ממכשיר אחד וקריאה ממכשיר שני, ומסיר את רשומת הבדיקה.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.argv[2] || 'http://localhost:4173/';
const shots = process.env.SHOTS;
const aoa = process.env.AOA_DIR;

(async () => {
  const browser = await chromium.launch();
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails.push(m); };

  async function open(viewport) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    if (aoa) for (const f of ['ai-menu.js', 'cover.js'])
      await page.route(`**/${f}`, (r) => r.fulfill({ path: path.join(aoa, f), contentType: 'application/javascript' }));
    return { ctx, page, errors };
  }
  const go = async (page, hash) => { await page.goto(base + '#' + hash, { waitUntil: 'networkidle' }); await page.waitForTimeout(700); };
  const snap = async (page, name) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, name + '.png') }); } };

  for (const vp of [{ width: 1366, height: 768, tag: 'desk' }, { width: 390, height: 844, tag: 'mob' }]) {
    const { ctx, page, errors } = await open({ width: vp.width, height: vp.height });

    await go(page, '/');
    const cover = page.locator('app-cover');
    ok(await cover.locator('[data-cover]').count() === 1, `${vp.tag}: יש כריכה`);
    ok(await cover.locator('[data-haiku] span').count() === 3, `${vp.tag}: הייקו בשלוש שורות`);
    ok(await cover.locator('[data-vision]').count() === 1 && await cover.locator('[data-goal]').count() === 1, `${vp.tag}: חזון ומטרה`);
    ok(await cover.locator('[data-share]').count() === 1, `${vp.tag}: שיתוף`);
    if (vp.width > 860) ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 2), `${vp.tag}: הכריכה במסך אחד`);
    ok(await page.locator('app-cover svg[role="img"] circle').count() > 3, `${vp.tag}: האמנות נבנתה מהנתונים`);
    await page.waitForTimeout(3800);
    await snap(page, `${vp.tag}-cover`);
    await cover.locator('[data-open]').click();
    await page.waitForTimeout(500);
    ok(page.url().endsWith('#/open'), `${vp.tag}: "פתיחה" מוביל לדף הפתיחה`);

    ok(await page.locator('ai-menu').count() === 1, `${vp.tag}: כפתור הלוגו בסרגל`);
    ok(!(await page.locator('header >> text=הגדרות').count()), `${vp.tag}: אין כפתורי מערכת בסרגל`);
    ok(await page.locator('h1 mark').count() === 1, `${vp.tag}: כותרת מחושבת בדף הפתיחה`);
    await snap(page, `${vp.tag}-open`);

    for (const [hash, name] of [['/experts', 'experts'], ['/confrontation', 'debate'], ['/works', 'works'], ['/persona/new', 'persona']]) {
      await go(page, hash);
      ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${vp.tag}: ${name} בלי גלילה אופקית`);
      await snap(page, `${vp.tag}-${name}`);
    }
    ok(await page.locator('.voice-btn').count() > 0, `${vp.tag}: כפתור הקלטה ליד שדה כתיבה`);

    await go(page, '/experts');
    const first = page.locator('a[href^="#/chat/"]').first();
    if (await first.count()) {
      await first.click();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(800);
      ok(await page.locator('.voice-btn').count() > 0, `${vp.tag}: הקלטה בשיחה`);
      await snap(page, `${vp.tag}-chat`);
    }
    const html = await page.content();
    ok(!/claude\.ai\/new/.test(html), `${vp.tag}: אין קישור ל-claude.ai/new`);
    ok(!/[\u{1F300}-\u{1FAFF}]/u.test(await page.evaluate(() => document.body.innerText)), `${vp.tag}: בלי אמוג'י`);
    ok(errors.length === 0, `${vp.tag}: בלי שגיאות בדף${errors.length ? ': ' + errors[0] : ''}`);
    await ctx.close();
  }

  {
    // the colour of an expert is its place between the physical and the spiritual
    const c = await open({ width: 1366, height: 768 });
    await go(c.page, '/experts');
    const colors = await c.page.locator('[data-persona-color]').evaluateAll((els) => els.map((e) => e.dataset.personaColor));
    ok(await c.page.locator('[data-spectrum-scale]').count() >= 1, 'סקלת הצבע מוצגת בדף המומחים');
    ok(colors.length < 2 || new Set(colors).size === colors.length, 'לכל מומחה צבע משלו על הסקלה');
    await go(c.page, '/confrontation');
    ok(await c.page.locator('[data-spectrum-scale]').count() >= 1, 'סקלת הצבע מוצגת בבחירת המשתתפים בעימות');
    await go(c.page, '/works');
    const verdict = c.page.locator('button.pick', { hasText: 'כתבה' });
    const n = await verdict.count();
    let rulings = 0;
    for (let i = 0; i < n && !rulings; i++) { await verdict.nth(i).click(); await c.page.waitForTimeout(200); rulings = await c.page.locator('[data-ruling]').count(); }
    if (rulings) {
      ok(rulings >= 2, 'כתבה מכריעה מציגה בלוקי הכרעה');
      const pdf = await c.page.pdf({ format: 'A4' });
      ok((pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1, 'כתבה מכריעה נכנסת בעמוד A4 אחד');
    }
    // הורדת כל התוצרים: דף A4 לכל תוצר, כל תוצר עם פרומפט המחשה, ואף תוצר לא נחתך
    const dl = c.page.locator('[data-print-all]').first();
    if (await dl.isEnabled()) {
      const total = Number((await dl.textContent()).match(/\((\d+)\)/)[1]);
      await c.page.evaluate(() => { window.print = () => { window.__sheets = document.querySelectorAll('.print-all .a4').length; window.__sheetsOn = document.body.classList.contains('printing-all'); }; });
      await dl.click(); await c.page.waitForTimeout(500);
      const got = await c.page.evaluate(() => ({ n: window.__sheets, on: window.__sheetsOn }));
      ok(got.on && got.n === total, `הורדת כל התוצרים: ${total} דפי A4 בלחיצה אחת`);
      ok(await c.page.locator('.print-all [data-illus-copy]').count() === total, 'לכל תוצר בהורדה יש פרומפט המחשה');
      ok(await c.page.locator('.print-all [data-image-frame]').count() === total, 'לכל תוצר בהורדה יש מסגרת לתמונה, והיא מודפסת');
      const prompts = await c.page.locator('.print-all [data-illus-copy]').allTextContents();
      const badPrompts = prompts.filter((t) => (t.match(/[A-Za-z]{3,}/g) || []).length < 10 || /[\u0590-\u05FF]/.test(t));
      ok(prompts.length === total && badPrompts.length === 0, 'הפרומפט בכפתור ההעתקה הוא באנגלית בלבד');
      ok(await c.page.locator('.print-all .illus-row [data-image-frame]').count() === total && await c.page.locator('.print-all .illus-row [data-illus-sentence]').count() === total, 'לכל תוצר: מסגרת ומשפט עברי זה לצד זה');
      await c.page.emulateMedia({ media: 'print' });
      const visible = await c.page.evaluate(() => [...document.querySelectorAll('.print-all .a4')].every((e) => getComputedStyle(e).opacity === '1' && e.innerText.trim().length > 50));
      ok(visible, 'כל תוצר מוצג בהדפסה מיד, עם תוכן (בלי אנימציית כניסה)');
      const fit = await c.page.evaluate(() => [...document.querySelectorAll('.print-all .a4')].every((e) => e.scrollHeight <= e.clientHeight + 2));
      await c.page.emulateMedia({ media: 'screen' });
      ok(fit, 'כל תוצר נכנס בגובה דף A4 אחד בלי לחתוך תוכן');
      await c.page.evaluate(() => document.body.classList.remove('printing-all'));
    }
    // ה-PDF נבנה בהקשר נקי (בלי בחירת כתבה), כי הדפסה מפעילה afterprint והתוצרים נסגרים
    const fresh = await open({ width: 1366, height: 768 });
    await go(fresh.page, '/works');
    const dl2 = fresh.page.locator('[data-print-all]').first();
    if (await dl2.isEnabled()) {
      const total = Number((await dl2.textContent()).match(/\((\d+)\)/)[1]);
      await fresh.page.evaluate(() => { window.print = () => {}; });
      await dl2.click(); await fresh.page.waitForTimeout(400);
      await fresh.page.emulateMedia({ media: 'print' });
      const pdf = await fresh.page.pdf({ format: 'A4' });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      ok(pages === total, `ה-PDF של כל התוצרים הוא עמוד לכל תוצר (${pages} עמודים ל-${total} תוצרים)`);
    }
    await fresh.ctx.close();
    await c.ctx.close();
  }

  if (process.env.WRITE) {
    const a = await open({ width: 1366, height: 768 });
    await go(a.page, '/persona/new');
    const name = 'בדיקת ענן ' + Date.now();
    const inputs = a.page.locator('main input, main textarea');
    await inputs.nth(0).fill(name);
    await inputs.nth(1).fill('בדיקה אוטומטית');
    await a.page.getByPlaceholder(/טון|מילים/).first().fill('ענייני, קצר, ישיר').catch(async () => { await inputs.nth(3).fill('ענייני, קצר, ישיר'); });
    await a.page.getByRole('button', { name: /צור מומחה/ }).click();
    await a.page.waitForURL(/#\/persona\/(?!new)/, { timeout: 15000 }).catch(() => {});
    ok(/#\/persona\/(?!new)/.test(a.page.url()), 'מכשיר ראשון: המומחה נשמר בענן');
    const id = a.page.url().split('/persona/')[1];
    const b = await open({ width: 390, height: 844 });
    await go(b.page, '/experts');
    ok(await b.page.getByText(name).count() === 1, 'מכשיר שני ונקי רואה את מה שנשמר');
    a.page.once('dialog', (d) => d.accept());
    await a.page.getByText('הסרת המומחה מהחדר').click();
    await a.page.waitForURL(/#\/experts/, { timeout: 15000 }).catch(() => {});
    await b.page.reload({ waitUntil: 'networkidle' });
    await b.page.waitForTimeout(700);
    ok(await b.page.getByText(name).count() === 0, `רשומת הבדיקה הוסרה (${id})`);
    await a.ctx.close(); await b.ctx.close();
  }

  await browser.close();
  console.log(fails.length ? `\n${fails.length} נכשלו` : '\nהכול עבר');
  process.exit(fails.length ? 1 : 0);
})();
