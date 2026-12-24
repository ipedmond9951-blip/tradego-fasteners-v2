// TradeWind AI harvester — 直接调用站内 Next.js Server Actions 取数（无需点击 UI）
// 用法: ego-browser nodejs < harvest_ego.js
const log = (...a) => console.error("[tradewind]", ...a);

const ACTION_TASK_LIST = "2a8f636138cde71e8cab13cb8076ac518266f961";
const ACTION_TASK_DETAILS = "b2f809945aba39fe1bf1b0670e17f52f0f715eb9";
const PAGE_URL = "https://app.tradewindsdr.com/en/dashboard/taskManager";

// 解析 Next.js RSC flight 文本，取出业务 JSON
function parseFlight(text) {
  // 业务 JSON 总是最后一段，形如 `1:{"data":...}`（可能紧跟在 T 文本块后面，同一行）
  const start = text.lastIndexOf('1:{"');
  if (start < 0) return null;
  const raw = text.slice(start + 2).trim();

  // 解析 `2:T72e,<长文本>` 形式的字符串块（用于还原 "$72e" 引用）
  const blobs = {};
  const marks = [...text.slice(0, start).matchAll(/([0-9a-f]+):T([0-9a-f]+),/g)];
  marks.forEach((m, i) => {
    const from = m.index + m[0].length;
    const to = i + 1 < marks.length ? marks[i + 1].index : start;
    blobs[m[2]] = text.slice(from, to);
  });

  const inlined = raw.replace(/"\$([0-9a-f]+)"/g, (_, id) => JSON.stringify(blobs[id] || ""));
  try {
    return JSON.parse(inlined);
  } catch (e) {
    log("parse error", e.message, raw.slice(0, 300));
    return null;
  }
}

(async () => {
  const out = { ok: false, scrapedAt: new Date().toISOString(), tasks: [], details: {}, errors: [] };
  let task;
  try {
    task = await taskSpace("tradewind-harvest-" + Date.now());
  } catch (e) {
    out.errors.push("taskSpace: " + e.message);
    console.log(JSON.stringify(out));
    return;
  }

  try {
    const page = task.page("p1");
    await page.goto(PAGE_URL, { timeout: 90000 });
    await page.waitForTimeout(6000);

    const callAction = async (actionId, args) =>
      await page.evaluate(
        async ({ actionId, args }) => {
          const r = await fetch(location.pathname, {
            method: "POST",
            headers: {
              "Next-Action": actionId,
              "Content-Type": "text/plain;charset=UTF-8",
              Accept: "text/x-component",
            },
            body: JSON.stringify(args),
          });
          return await r.text();
        },
        { actionId, args },
      );

    // 1) 任务列表
    const listRaw = await callAction(ACTION_TASK_LIST, [{ offSet: 0, limit: 20, state: 4, keyWord: "", country: "" }]);
    const list = parseFlight(listRaw);
    if (!list || !Array.isArray(list.data)) {
      out.errors.push("task list failed: " + listRaw.slice(0, 200));
    } else {
      out.tasks = list.data.map((t) => ({
        id: t.id,
        taskId: t.taskId,
        keyword: t.keyWord,
        country: t.country,
        created: t.createDate,
        peopleCount: t.peopleCount,
        accountPeople: t.accountPeople,
        stage: t.taskState,
        status: t.taskStatus,
        nextSearch: t.nextSearchDate,
        type: t.type,
      }));
    }

    // 2) 逐任务取明细（公司+联系人）
    for (const t of out.tasks) {
      const rows = [];
      const limit = 50;
      for (let pageNo = 1; pageNo <= 20; pageNo++) {
        const args = {
          offSet: pageNo,
          limit,
          taskId: t.taskId,
          company: "",
          people: "",
          searchEmail: "",
          isOpen: "0",
          reason: "",
        };
        const raw = await callAction(ACTION_TASK_DETAILS, [args]);
        const obj = parseFlight(raw);
        if (!obj || !obj.data) {
          out.errors.push("detail failed task=" + t.taskId + " p" + pageNo + ": " + raw.slice(0, 160));
          break;
        }
        const list2 = obj.data.emailVOList || [];
        rows.push(...list2);
        const type = obj.data.type;
        out.detailsMeta = out.detailsMeta || {};
        out.detailsMeta[t.taskId] = { type, count: obj.count };
        if (list2.length < limit) break;
      }
      out.details[t.taskId] = rows;
    }

    out.ok = out.errors.length === 0;
  } catch (e) {
    out.errors.push(e.message);
  } finally {
    try {
      await task.finish({ keep: [] });
    } catch (e) {
      out.errors.push("finish: " + e.message);
    }
  }
  console.log("===HARVEST_JSON===");
  console.log(JSON.stringify(out));
})();
