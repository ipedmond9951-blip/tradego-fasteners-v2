// ego-ai-router.js —— 用 ego lite 浏览器驱动 Gemini / Grok / ChatGPT 网页版（2026-11-24）
// 由 scripts/ego-ai-router-call.sh 生成并交给 `ego-browser nodejs` 执行。
// 脚本里的 __CFG__ 会被替换成实际配置 JSON；prompt 直接内嵌（ego 不继承 shell 环境变量）。
//
// 输出协议：[[EGO_REPLY]]<回复文本>[[/EGO_REPLY]]，失败时 [[EGO_ERROR]]<原因>[[/EGO_ERROR]]
// 会话复用（2026-12-28）：CFG.threadUrl 有值时直接在同一个会话里继续问，问完把当前 URL 用
// [[EGO_THREAD]]<url>[[/EGO_THREAD]] 报给调用脚本落盘，下次继续用 —— 不再每问一次就新建一条会话。
// 不传 threadUrl（首次 / 轮换 / AI_ROUTER_THREAD=off）则开新会话，行为与旧版一致。

const CFG = __CFG__;
const BASE_SPACE = 'seo-llm-' + CFG.ai + '-' + (Date.now() % 100000);  // 不复用固定名字：旧空间被用户接管后会让 taskSpace() 直接抛错

async function openSpace() {
  const candidates = [BASE_SPACE];
  for (let i = 0; i < 2; i++) candidates.push(BASE_SPACE + '-' + (Date.now() % 100000 + i));
  let firstErr = null;
  for (const name of candidates) {
    try {
      return { task: await taskSpace(name), name };
    } catch (e) {
      if (!firstErr) firstErr = e;
      // 空间被用户接管/被占用时换一个名字；登录态在浏览器 profile 里，不会丢
    }
  }
  throw firstErr;
}

function pickLast(nodes) {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const t = (nodes[i].innerText || '').trim();
    if (t) return t;
  }
  return '';
}

// 兜底抽取：DOM 改版后选择器可能全失效（ChatGPT 2026-11 就把 data-message-author-role 去掉了），
// 退化为"正文里提问之后的文本"，再切掉尾部 UI 噪音。返回空表示没找到新回复。
async function diffReply(page, prompt) {
  return await page.evaluate((p) => {
    const text = document.body.innerText || '';
    // 【2026-12-28】原来只用提问前 30 字做锚点，会把"提问原文"当成回复（Gemini 尤甚），
    // 现在优先按整段提问定位，取提问之后的文本；找不到整段再退回首 30 字锚点。
    const full = (p || '').replace(/\s+/g, ' ').trim();
    const norm = text.replace(/\s+/g, ' ');
    let rest = '';
    if (full && norm.includes(full)) {
      rest = norm.slice(norm.lastIndexOf(full) + full.length);
    } else {
      const key = p.slice(0, 30).trim();
      const i = text.lastIndexOf(key);
      if (i < 0) return '';
      rest = text.slice(i + key.length);
    }
    const tails = ['ChatGPT can make mistakes', 'ChatGPT 可能会犯错', 'Latest response',
                   'Response complete', 'Think\n', 'Gemini can make mistakes', 'Gemini 可能会出错',
                   'Google 可能会出错', 'Gemini 是一款 AI 工具', 'Gemini 是一项 AI 工具',
                   '查看结果', 'Copy code', 'Copy\n',
                   // 2026-12-28：ChatGPT 回复底部粘的满意度提示，不是正文
                   'Is this conversation helpful so far', '这段对话有帮助吗', '这对话有帮助吗'];
    let cut = rest.length;
    for (const t of tails) {
      const j = rest.indexOf(t);
      if (j >= 0 && j < cut) cut = j;
    }
    rest = rest.slice(0, cut);
    rest = rest.replace(/^\s*(ChatGPT said:|Gemini said:|Grok said:|You said:|你说[：:]|ChatGPT 说\s*[：:]?|Gemini 说\s*[：:]?|Grok 说\s*[：:]?)\s*/, '');
    // Gemini 的模型/模式徽标（"自动"）会粘在回复末尾，单独出现时剪掉
    rest = rest.replace(/(?:\s*自动\s*)+$/, '');
    return rest.trim();
  }, prompt);
}

// 判定"发出去了"：输入框空了，或助手消息条数增加（ChatGPT 会保留空 <p>，所以两条并看）
async function didSend(page, sel, baseMsgs) {
  const st = await page.evaluate((s) => {
    const el = document.querySelector(s);
    const txt = el ? (el.innerText || '').trim() : '';
    return { empty: txt.length === 0, msgs: document.querySelectorAll("[data-message-author-role='assistant']").length };
  }, sel);
  return st.empty || st.msgs > baseMsgs;
}

async function baseAssistant(page) {
  return await page.evaluate(() => document.querySelectorAll("[data-message-author-role='assistant']").length);
}

// 输入框里还有没有字
async function composerHasText(page, sel) {
  return await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    const raw = el.value !== undefined ? el.value : (el.innerText || el.textContent || '');
    return String(raw).trim().length > 0;
  }, sel);
}

// ChatGPT 2026-11 起 ProseMirror 只认真实按键序列，ego 的 keyboard.press('Enter') 打进去不触发提交，
// 所以改成"点真按钮 → 合成 keydown → press"三级，且每级后校验输入框已清空。
async function sendWithFallback(page, sel) {
  const baseMsgs = await baseAssistant(page);
  const btns = [CFG.sendButton, '#composer-submit-button',
                'button[data-testid="send-button"]',
                'button[aria-label="Send"]', 'button[aria-label="发送"]',
                'button[type="submit"]'].filter(Boolean);
  for (let round = 0; round < 3; round++) {
    for (const b of btns) {
      try {
        await page.waitForSelector(b, { timeout: 1200 });
        await page.click('css:' + b);
        await page.waitForTimeout(1200);
        if (await didSend(page, sel, baseMsgs)) return 'button:' + b;
      } catch (e) { /* 试下一个候选 */ }
    }
    try {
      await page.evaluate((s) => {
        const el = document.querySelector(s);
        if (!el) return;
        el.focus();
        for (const type of ['keydown', 'keypress', 'keyup']) {
          el.dispatchEvent(new KeyboardEvent(type, {
            key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
            bubbles: true, cancelable: true, composed: true,
          }));
        }
      }, sel);
      await page.waitForTimeout(1200);
      if (await didSend(page, sel, baseMsgs)) return 'keydown';
    } catch (e) { /* 继续 */ }
    try {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1200);
      if (await didSend(page, sel, baseMsgs)) return 'press';
    } catch (e) { /* 继续 */ }
  }
  return null;
}

const t0 = Date.now();
let space = null;
try {
  const opened = await openSpace();
  space = opened.task;
  const page = space.page('p1');

  if (!(await page.url()).includes(CFG.host)) {
    await page.goto(CFG.threadUrl || CFG.url, { timeout: 45000 });
  } else if (CFG.threadUrl && !(await page.url()).includes(CFG.threadUrl.split('/').pop())) {
    // 复用的会话页被上一个任务留在别的会话上时，先切回既定会话
    await page.goto(CFG.threadUrl, { timeout: 45000 });
  }
  await page.waitForTimeout(1200);
  if (CFG.threadUrl) console.error('[router] 复用会话 ' + CFG.threadUrl);

  // 既定会话被删掉时，站点会落到首页/新会话（地址里不再有那串 id）：判定失效，本轮另开
  if (CFG.threadUrl) {
    const wantId = CFG.threadUrl.split('/').pop();
    const nowUrl = await page.url();
    if (!nowUrl.includes(wantId)) {
      console.error('[[EGO_THREAD_INVALID]]' + CFG.threadUrl + '[[/EGO_THREAD_INVALID]]');
      await page.goto(CFG.url, { timeout: 45000 });
      await page.waitForTimeout(1500);
    }
  }

  // 输入框：按候选选择器逐个试，找到可见可编辑的那个
  let composer = null;
  for (const sel of CFG.composer) {
    try {
      const loc = await page.waitForSelector(sel, { timeout: 8000 });
      if (loc) { composer = sel; break; }
    } catch (e) { /* 试下一个 */ }
  }
  if (!composer && CFG.threadUrl) {
    // 既定会话已被删除 / 失效（页面没有输入框）：报给脚本清掉记录，本轮退回新会话
    console.error('[[EGO_THREAD_INVALID]]' + CFG.threadUrl + '[[/EGO_THREAD_INVALID]]');
    await page.goto(CFG.url, { timeout: 45000 });
    await page.waitForTimeout(1500);
    for (const sel of CFG.composer) {
      try {
        const loc = await page.waitForSelector(sel, { timeout: 8000 });
        if (loc) { composer = sel; break; }
      } catch (e) { /* 试下一个 */ }
    }
  }
  if (!composer) throw new Error('找不到输入框: ' + CFG.composer.join(' | '));

  // 清空草稿：ChatGPT 会把未发送的草稿持久化到会话，不清空就会一次次追加，最后超出上限发不出去
  // 【2026-12-28 修 Gemini 通道】不能用 innerHTML：Gemini 页面有 Trusted Types CSP，
  // 赋值 innerHTML 直接抛 "This document requires 'TrustedHTML' assignment"，整轮调用 exit 3。
  // 改成 textContent / replaceChildren（两者都不受 TrustedHTML 约束），textarea 走 value。
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'INPUT') {
      el.value = '';
    } else if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') {
      try {
        el.focus();
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('delete', false, null);
      } catch (e) {
        el.replaceChildren ? el.replaceChildren() : (el.textContent = '');
      }
    } else {
      el.replaceChildren ? el.replaceChildren() : (el.textContent = '');
    }
    el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  }, composer);
  await page.waitForTimeout(300);

  await page.click('css:' + composer);
  await page.keyboard.insertText(CFG.prompt);
  await page.waitForTimeout(400);

  // 发送前先量一遍：字数和发送按钮的 aria-disabled，超限就明确报错，不要盲发
  const probe = await page.evaluate((s) => {
    const el = document.querySelector(s);
    const btn = document.querySelector('#composer-submit-button, button[aria-label="Send"], button[aria-label="发送"]');
    const ariaDis = btn ? (btn.getAttribute('aria-disabled') === 'true' || btn.disabled === true) : null;
    return { len: el ? (el.innerText || '').length : -1, ariaDis };
  }, composer);
  if (probe.ariaDis) {
    // 【2026-12-28】首页 ProseMirror 输入框（会话失效后落到 chatgpt.com/ 时）aria-disabled 常常是旧状态，
    // Enter 仍能提交；所以只告警不中止，是否真发出交给下面"输入框被清空"的判定。
    console.error('[router] 警告：发送按钮 aria-disabled=true（' + probe.len + ' 字符），继续尝试 Enter 提交');
  }
  if (probe.len > 3000) {
    throw new Error('输入过长：输入框 ' + probe.len + ' 字符，需按 ≤3000 字符切片');
  }

  // 发送前先记下当前最后一条回复的文本，用来判断"是否有新回复"
  const before = await page.evaluate((sels) => {
    const nodes = sels.flatMap((s) => [...document.querySelectorAll(s)]);
    const last = nodes[nodes.length - 1];
    return last ? (last.innerText || '').trim() : '';
  }, CFG.answer);

  // 发送：按钮优先 → 真 keydown → keyboard.press，每次都以"输入框被清空"为准验证是否真发出
  const how = await sendWithFallback(page, composer);
  if (!how) throw new Error('发送失败：按钮/合成按键/press Enter 三种方式都没提交（输入框仍有文本）');
  console.error('[router] sent via ' + how + ', prompt=' + probe.len + ' chars');

  // 轮询抓回复：文本变化后等它连续两次稳定；回复过短（占位/标记/草稿）不算完成
  const MIN_REPLY = 80;
  let reply = '';
  let prev = '';
  let stable = 0;
  await page.waitForTimeout(2000);
  const deadline = Date.now() + CFG.timeoutMs;
  let seenUrl = '';
  const specific = (u) => {
    const seg = String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/\/+$/, '');
    return !!seg && seg !== '/' && seg !== '/app' && seg !== '/c';
  };
  while (Date.now() < deadline) {
    await page.waitForTimeout(2500);
    try {
      const u = await page.url();
      if (!seenUrl && specific(u)) seenUrl = u;
    } catch (e) { /* 忽略 */ }
    const cur = await page.evaluate((sels, pHead) => {
      const nodes = sels.flatMap((s) => [...document.querySelectorAll(s)]);
      for (let i = nodes.length - 1; i >= 0; i--) {
        const t = (nodes[i].innerText || '').trim();
        if (!t) continue;
        // 跳过"用户提问回显/草稿"节点：ChatGPT 与 Gemini 都会把提问渲染成带 .markdown 的气泡
        if (pHead && t.slice(0, 40) === pHead) continue;
        if (pHead && t.indexOf(pHead) >= 0 && t.indexOf(pHead) < 80) continue;
        return t;
      }
      return '';
    }, CFG.answer, (CFG.prompt || '').slice(0, 40));
    let cand = cur;
    if (!cand || cand.length < MIN_REPLY) cand = await diffReply(page, CFG.prompt);
    // Gemini 会把提问原文回显在回复容器里（提示词越长越容易抓成"回复就是提问"），先剥掉开头那段
    const pHead = (CFG.prompt || '').slice(0, 40);
    if (cand && pHead) {
      const i = cand.indexOf(pHead);
      if (i === 0) cand = cand.slice(pHead.length).trim();
      else if (i > 0 && i < 80) cand = cand.slice(i + pHead.length).trim();
    }
    if (cand && cand !== before) {
      if (cand === prev) { stable++; if (stable >= 2 && reply.length > MIN_REPLY) break; }
      else { reply = cand; prev = cand; stable = 0; }
    } else if (cand && cand.length >= MIN_REPLY) {
      reply = cand;
    }
  }
  if (!reply) reply = await diffReply(page, CFG.prompt);
  if (!reply) throw new Error('等待超时（' + Math.round((Date.now() - t0) / 1000) + 's）未拿到新回复，可能是未登录或被验证码拦截');
  console.log('[[EGO_REPLY]]' + reply + '[[/EGO_REPLY]]');
  // 把当前会话地址交回给调用脚本：下一轮继续用同一条，不再新建。
  // Gemini 的会话 id 有时比回复晚一两秒才写进地址栏，所以要轮询几次；只拿到站点根地址就不落盘，
  // 否则下一轮"复用"会跳到新建页，等于没复用。
  try {
    let cur = seenUrl || (await page.url());
    for (let i = 0; i < 8; i++) {
      const seg = cur.replace(/^https?:\/\/[^/]+/, '').replace(/\/+$/, '');
      if (seg && seg !== '/' && seg !== '/app' && seg !== '/c') break;
      await page.waitForTimeout(800);
      cur = await page.url();
    }
    const seg = cur.replace(/^https?:\/\/[^/]+/, '').replace(/\/+$/, '');
    if (cur && cur.includes(CFG.host) && seg && seg !== '/' && seg !== '/app' && seg !== '/c') {
      console.error('[[EGO_THREAD]]' + cur + '[[/EGO_THREAD]]');
    } else {
      console.error('[router] 未拿到会话地址（' + cur + '），本轮不记录，下轮另开');
    }
  } catch (e) { /* 取不到 URL 不影响本次回复 */ }
  await space.finish({ keep: [] });
} catch (e) {
  console.log('[[EGO_ERROR]]' + String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 200) + '[[/EGO_ERROR]]');
  try { if (space) await space.finish({ keep: [] }); } catch (e2) {}
  process.exitCode = 1;
}
