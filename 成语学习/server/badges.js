// 徽章颁发判定。注册表本体在 src/catalog.mjs（前后端共用，ADR 0005 的契约面之一，
// tests/registry.test.mjs 盯住），这里只按 kind 判定，新徽章一律加在那边。
const db = require('./db');
const { BADGES } = require('../src/catalog.mjs');

// 计算连续打卡天数：从今天（或昨天）往前数连续有学习动作（新学或复习）的天数
function calcStreak(kidId) {
  const rows = db.prepare(
    'SELECT date FROM daily WHERE kid_id = ? AND (new_learned > 0 OR reviews > 0) ORDER BY date DESC'
  ).all(kidId);
  if (rows.length === 0) return 0;
  const today = localDate();
  const yesterday = localDate(-1);
  if (rows[0].date !== today && rows[0].date !== yesterday) return 0;
  let streak = 0;
  let cursor = rows[0].date === today ? 0 : -1; // 用日期差值逐日核对
  for (let i = 0; i < rows.length; i++) {
    const expect = localDate(cursor - i);
    if (rows[i].date === expect) streak++;
    else break;
  }
  return streak;
}

function localDate(dayOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 学会/升级之后调用：把新够格的徽章写入库，返回新拿到的徽章数组
function grantNewBadges(kidId, stats) {
  const now = new Date().toISOString();
  const earned = new Set(
    db.prepare('SELECT badge_id FROM badges WHERE kid_id = ?').all(kidId).map((r) => r.badge_id)
  );
  const fresh = [];
  for (const b of BADGES) {
    if (earned.has(b.id)) continue;
    const ok =
      (b.kind === 'learn' && (stats.boardCounts?.[b.board] || 0) >= b.threshold) ||
      (b.kind === 'streak' && stats.streak >= b.threshold) ||
      (b.kind === 'chain' && (stats.chainPlayCount || 0) >= b.threshold) ||
      (b.kind === 'math' && (stats.mathPlayCount || 0) >= b.threshold) ||
      // 篇章徽章：篇章必须有内容（总数>0）且全部学会，防止空篇章 0>=0 误发
      (b.kind === 'group' && (stats.groupTotals[b.group] || 0) > 0 &&
        (stats.groupCounts[b.group] || 0) >= stats.groupTotals[b.group]);
    if (ok) {
      db.prepare('INSERT INTO badges (kid_id, badge_id, earned_at) VALUES (?, ?, ?)').run(kidId, b.id, now);
      fresh.push(b);
    }
  }
  return fresh;
}

module.exports = { BADGES, calcStreak, grantNewBadges, localDate };
