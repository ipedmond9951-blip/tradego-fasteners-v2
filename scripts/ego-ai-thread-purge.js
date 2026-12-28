// ego-ai-thread-purge.js —— 批量删掉 Gemini / ChatGPT 侧边栏里指定标题的会话
// 用途：AI 路由跑测试留下的「确认收到 / 收到 / OK」这类会话，别再堆在列表里。
// 由 scripts/ego-ai-thread-purge.sh 注入 __CFG__ 后执行（ego 不继承 shell 环境变量）。
// CFG = { ai: 'gemini'|'chatgpt', titleRe: '<正则字符串>', dry: true|false }
const CFG = __CFG__;
let space = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RE = new RegExp(CFG.titleRe);
const DRY = !!CFG.dry;

async function geminiList(page) {
  return await page.evaluate(() =>
    [...document.querySelectorAll('button[aria-label$="的更多选项"]')].map((b) =>
      b.getAttribute('aria-label').replace('的更多选项', '').replace(/[“”]/g, '').trim()
    )
  );
}

async function geminiDelete(page, idx) {
  await page.evaluate((i) => {
    const b = [...document.querySelectorAll('button[aria-label$="的更多选项"]')][i];
    if (!b) throw new Error('no menu button');
    b.scrollIntoView({ block: 'center' });
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  }, idx);
  await sleep(900);
  const opened = await page.evaluate(() => {
    const hit = [...document.querySelectorAll('.gem-menu-item-label')].find((s) => (s.innerText || '').trim() === '删除');
    if (!hit) return false;
    (hit.closest('button') || hit.parentElement).dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
    );
    return true;
  });
  if (!opened) throw new Error('菜单里没有「删除」');
  await sleep(1200);
  await page.evaluate(() => {
    const dlg = document.querySelector('[role="dialog"]');
    if (!dlg) return;
    const btns = [...dlg.querySelectorAll('button')].filter((b) => (b.innerText || '').trim() === '删除');
    const t = btns[btns.length - 1];
    if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  });
  await sleep(2200);
}

async function chatgptRows(page) {
  return await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/c/"]')].map((a) => ({
      href: a.getAttribute('href'),
      t: ((a.innerText || '').split('\n')[0] || '').trim(),
    }))
  );
}

async function chatgptDelete(page, href) {
  const id = href.replace('/c/', '');
  await page.evaluate((i) => {
    const row = document.querySelector('[data-sidebar-archive-chatgpt-id="' + i + '"]');
    if (!row) throw new Error('no row');
    row.querySelector('[aria-haspopup="menu"]').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
    );
  }, id);
  await sleep(1100);
  const opened = await page.evaluate(() => {
    const d = [...document.querySelectorAll('[role="menuitem"]')].find((e) => /^Delete/.test((e.innerText || '').trim()));
    if (!d) return false;
    d.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    return true;
  });
  if (!opened) throw new Error('菜单里没有 Delete');
  await sleep(1400);
  await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"],[role="alertdialog"]');
    if (!d) return;
    const t = [...d.querySelectorAll('button')].find((b) => (b.innerText || '').trim() === 'Delete chat');
    if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  });
  await sleep(2600);
}

try {
  space = await taskSpace('purge-' + (Date.now() % 99999));
  const page = space.page('p1');
  let deleted = 0;
  if (CFG.ai === 'gemini') {
    await page.goto('https://gemini.google.com/app', { timeout: 45000 });
    await page.waitForTimeout(4500);
    for (let round = 0; round < 30; round++) {
      const items = await geminiList(page);
      const idx = items.findIndex((t) => RE.test(t));
      if (idx < 0) break;
      const title = items[idx];
      if (DRY) { console.error('[purge] 命中「' + title + '」（dry，不删）'); break; }
      const before = items.filter((t) => RE.test(t)).length;
      await geminiDelete(page, idx);
      const after = (await geminiList(page)).filter((t) => RE.test(t)).length;
      if (after >= before) { console.error('[purge] 「' + title + '」没删掉，停止'); break; }
      deleted++;
      console.error('[purge] 已删「' + title + '」，同类剩 ' + after);
    }
    const tail = await geminiList(page);
    console.log('deleted=' + deleted + ' 同类剩余=' + tail.filter((t) => RE.test(t)).length + ' 列表条数=' + tail.length);
  } else if (CFG.ai === 'chatgpt') {
    await page.goto('https://chatgpt.com/', { timeout: 45000 });
    // 侧边栏会话是异步加载的，等到真的出现会话链接再开始（否则会误判"没有可删的"）
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(1000);
      if ((await chatgptRows(page)).length > 0) break;
    }
    for (let round = 0; round < 30; round++) {
      const rows = await chatgptRows(page);
      const hit = rows.find((r) => RE.test(r.t));
      if (!hit) break;
      if (DRY) { console.error('[purge] 命中「' + hit.t + '」（dry，不删）' + hit.href); break; }
      await chatgptDelete(page, hit.href);
      const after = (await chatgptRows(page)).filter((r) => RE.test(r.t)).length;
      if (after >= rows.filter((r) => RE.test(r.t)).length) { console.error('[purge] 「' + hit.t + '」没删掉，停止'); break; }
      deleted++;
      console.error('[purge] 已删「' + hit.t + '」，同类剩 ' + after);
    }
    const tail = await chatgptRows(page);
    console.log('deleted=' + deleted + ' 同类剩余=' + tail.filter((r) => RE.test(r.t)).length + ' 列表条数=' + tail.length);
  } else {
    console.log('AI 只能是 gemini 或 chatgpt');
  }
  await space.finish({ keep: [] });
} catch (e) {
  console.log('ERR ' + String((e && e.message) || e));
  try { if (space) await space.finish({ keep: [] }); } catch (_) {}
}
