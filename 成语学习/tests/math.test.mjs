import test from 'node:test';
import assert from 'node:assert/strict';

import {
  QUESTION_COUNT, PASS_COUNT, PROMOTE_STREAK, MAX_STAGE,
  STAGES, genRound, isQualified, computeMathState,
} from '../src/math-logic.mjs';

// 确定性随机，方便断言分布
const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('每个段位一局 20 题、同局去重、答案正确', () => {
  for (const s of STAGES) {
    for (let round = 0; round < 20; round++) {
      const qs = genRound(s.id, mulberry32(s.id * 1000 + round));
      assert.equal(qs.length, QUESTION_COUNT, `段位 ${s.id} 题数不对`);
      const keys = qs.map((q) => `${q.a}${q.op}${q.b}`);
      assert.equal(new Set(keys).size, QUESTION_COUNT, `段位 ${s.id} 同局出现重复题`);
      for (const q of qs) {
        const expect = q.op === '+' ? q.a + q.b : q.op === '-' ? q.a - q.b : q.op === '×' ? q.a * q.b : q.a / q.b;
        assert.equal(q.answer, expect, `段位 ${s.id} 答案错：${q.text}`);
      }
    }
  }
});

test('段位 1/2：结果不超上限、不出负数、操作数不取 0', () => {
  for (const stage of [1, 2]) {
    const cap = stage === 1 ? 20 : 100;
    const hi = stage === 1 ? 19 : 99;
    for (let round = 0; round < 30; round++) {
      for (const q of genRound(stage, mulberry32(stage * 77 + round))) {
        assert.ok(q.a >= 1 && q.b >= 1, '操作数取了 0 或负数');
        assert.ok(q.a <= hi && q.b <= hi, `段位 ${stage} 操作数越界：${q.text}`);
        assert.ok(q.answer >= 0 && q.answer <= cap, `段位 ${stage} 结果越界：${q.text}`);
      }
    }
  }
});

test('段位 3/4：口诀与表内除法都落在 2-9，除法整除', () => {
  for (let round = 0; round < 30; round++) {
    for (const q of genRound(3, mulberry32(300 + round))) {
      assert.ok(q.a >= 2 && q.a <= 9 && q.b >= 2 && q.b <= 9, `口诀越界：${q.text}`);
    }
    for (const q of genRound(4, mulberry32(400 + round))) {
      assert.ok(q.b >= 2 && q.b <= 9 && q.answer >= 2 && q.answer <= 9, `表内除法越界：${q.text}`);
      assert.equal(q.a, q.b * q.answer, `不是整除：${q.text}`);
    }
  }
});

test('段位 5：乘数 2-9、被乘数两位数、除法整除且被除数两位数', () => {
  for (let round = 0; round < 30; round++) {
    for (const q of genRound(5, mulberry32(500 + round))) {
      if (q.op === '×') {
        assert.ok(q.a >= 12 && q.a <= 99 && q.b >= 2 && q.b <= 9, `乘法范围不对：${q.text}`);
      } else {
        assert.ok(q.a >= 12 && q.a <= 99, `被除数不是两位数：${q.text}`);
        assert.ok(q.b >= 2 && q.b <= 9 && q.answer >= 2, `除数或商不对：${q.text}`);
        assert.equal(q.a % q.b, 0, `不是整除：${q.text}`);
      }
    }
  }
});

test('有区分度的题占比达标（段1/2 进退位 ≥37%、段3 双 6-9 ≥46%、段5 积≥100 或商两位 ≥38%）', () => {
  // 去重会吃掉一小块比例，阈值按「规格 40%/50% 减去去重损耗」收
  const hardOf = {
    1: [(q) => (q.op === '+' ? (q.a % 10) + (q.b % 10) >= 10 : q.a % 10 < q.b % 10), 0.37],
    2: [(q) => (q.op === '+' ? (q.a % 10) + (q.b % 10) >= 10 : q.a % 10 < q.b % 10), 0.37],
    3: [(q) => q.a >= 6 && q.b >= 6, 0.46],
    5: [(q) => (q.op === '×' ? q.a * q.b >= 100 : q.answer >= 10), 0.38],
  };
  for (const [stage, [isHard, floor]] of Object.entries(hardOf)) {
    let hard = 0;
    let total = 0;
    for (let round = 0; round < 60; round++) {
      for (const q of genRound(Number(stage), mulberry32(stage * 991 + round))) {
        total++;
        if (isHard(q)) hard++;
      }
    }
    const ratio = hard / total;
    assert.ok(ratio >= floor, `段位 ${stage} 难题占比 ${ratio.toFixed(2)} 低于 ${floor}，正确率会虚高`);
  }
});

test('合格局判定：18 题及以上算合格', () => {
  assert.equal(isQualified(18), true);
  assert.equal(isQualified(17), false);
  assert.equal(isQualified(20), true);
  assert.equal(isQualified(0), false);
});

test('升段推算：最高段连赢 3 局解锁下一段，低段热身局不打断，非合格清零，半途局不计', () => {
  const play = (stage, correct, completed = 1) => ({ stage, correct, completed });
  // 基本升段
  assert.deepEqual(
    computeMathState([play(1, 19), play(1, 18), play(1, 20)]),
    { maxStage: 2, streak: 0 },
  );
  // 差一局不升
  assert.equal(computeMathState([play(1, 19), play(1, 18)]).maxStage, 1);
  // 非合格清零重新数
  assert.equal(computeMathState([play(1, 19), play(1, 5), play(1, 19), play(1, 19)]).maxStage, 1);
  // 低段热身不打断最高段的连续计数（升段瞬间连击清零重数）
  assert.deepEqual(
    computeMathState([play(1, 19), play(1, 18), play(1, 18), play(2, 19), play(1, 20), play(2, 18), play(2, 20)]),
    { maxStage: 3, streak: 0 },
  );
  // 半途退出的局完全不计（不清零也不计数）：前后三局合格仍然升段
  assert.deepEqual(
    computeMathState([play(1, 19), play(1, 18), play(1, 7, 0), play(1, 19)]),
    { maxStage: 2, streak: 0 },
  );
  // 升到顶不再涨
  const climb = [];
  for (let s = 1; s <= MAX_STAGE; s++) for (let i = 0; i < PROMOTE_STREAK; i++) climb.push(play(s, 20));
  assert.equal(computeMathState(climb).maxStage, MAX_STAGE);
  assert.equal(computeMathState([...climb, ...Array(PROMOTE_STREAK).fill(play(MAX_STAGE, 20))]).maxStage, MAX_STAGE);
});
