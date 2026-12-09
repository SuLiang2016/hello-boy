// 板块注册表 + 五期新机制的纯规则。
// 新增一个板块只改 BOARDS 一处；前端副本在 src/catalog.mjs，tests/registry.test.mjs 钉住两边一致（同 OUTFITS 的约定）。
const BOARDS = [
  { board: 'idiom', dir: 'idioms', groupsFile: 'groups.json', groupsKey: 'groups', itemsKey: 'idioms', unit: '个', title: '成语篇章' },
  { board: 'poem', dir: 'poems', groupsFile: 'poem-groups.json', groupsKey: 'poemGroups', itemsKey: 'poems', unit: '首', title: '古诗篇章' },
  { board: 'shizi', dir: 'shizi', groupsFile: 'shizi-groups.json', groupsKey: 'shiziGroups', itemsKey: 'shiziItems', unit: '张', title: '识字篇章' },
  { board: 'kk', dir: 'koujue', groupsFile: 'kk-groups.json', groupsKey: 'kkGroups', itemsKey: 'kkItems', unit: '句', title: '口诀篇章' },
];

// 每日新学上限：全平台合计最多 4 条，个别板块可以更严（识字 3）。
// 4 不是拍的：每条内容埋 5 次复习到期（第 1/3/7/14/30 天），复习上限 20 条/天，稳态 5 × 4 = 20 持平。
// 上限管的是复习队列的日增量，所以按队列预算算，不给每个板块各拍一个数。
const GLOBAL_DAILY_CAP = 4;
const DAILY_CAPS = { shizi: 3 };

// 每日复习上限：各板块共用一条队列，超出的顺延到第二天（到期最久的先做，天然就是顺延）
const REVIEW_DAILY_LIMIT = 20;

function boardOf(board) {
  return BOARDS.find((b) => b.board === board) || null;
}

// 解锁下一篇章：学会本篇的 80%（成语 8/10、古诗 12/15、识字 20/25）
function unlockThreshold(total) {
  return Math.ceil(total * 0.8);
}

function dailyCap(board) {
  const cap = DAILY_CAPS[board];
  return cap === undefined ? null : cap;
}

// 这个板块的实际日上限：全局封顶，板块可在其上更严
function effectiveCap(board) {
  const cap = dailyCap(board);
  return cap === null ? GLOBAL_DAILY_CAP : Math.min(cap, GLOBAL_DAILY_CAP);
}

// 今天还能不能再把一张新卡记为「学会」：全局 4 条封顶，板块可在其上再加严
function canLearnNew(board, learnedToday, learnedAllToday) {
  if (learnedAllToday >= GLOBAL_DAILY_CAP) return false;
  const cap = dailyCap(board);
  return cap === null || learnedToday < cap;
}

// 今日复习队列：到期最久的排前面，截到上限。
// 排序必须稳定（同到期日按 id），否则翻页或重进会看到队列抖动。
function pickDueToday(rows, today, limit = REVIEW_DAILY_LIMIT) {
  return rows
    .filter((r) => r.due && r.due <= today)
    .sort((a, b) => {
      if (a.due !== b.due) return a.due < b.due ? -1 : 1;
      if (a.id === b.id) return 0;
      return a.id < b.id ? -1 : 1;
    })
    .slice(0, limit);
}

// 当天的复习奖励星判定。
// 不能用「剩余到期 == 0」单独判：做完上限内的 20 条后，队列会自动补进第 21 条，剩余永远不为 0，
// 那颗星就再也拿不到。所以两条路并列——做满上限，或到期本来就不足上限时全部做完。
function earnedReviewStar({ remaining, reviewsToday, limit = REVIEW_DAILY_LIMIT }) {
  return remaining <= 0 || reviewsToday >= limit;
}

module.exports = {
  BOARDS, boardOf, unlockThreshold, dailyCap, effectiveCap, canLearnNew, GLOBAL_DAILY_CAP,
  pickDueToday, earnedReviewStar, REVIEW_DAILY_LIMIT,
};
