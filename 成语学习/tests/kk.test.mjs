import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// kk-rules 是纯函数，不碰数据库，可以直接 require
const require = createRequire(import.meta.url);
const { validateCard, sentenceOf, allPairs } = require('../server/kk-rules.js');

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'content', 'koujue');

function loadAll() {
  const items = [];
  for (const f of readdirSync(CONTENT_DIR).filter((x) => x.endsWith('.json'))) {
    items.push(...JSON.parse(readFileSync(join(CONTENT_DIR, f), 'utf8')));
  }
  return items;
}

test('口诀全集：45 句不重不漏，覆盖全部 a≤b 组合，按乘数分篇（1..9 句递增）', () => {
  const items = loadAll();
  assert.equal(items.length, 45);
  const pairs = new Set(items.map((it) => `${it.a}-${it.b}`));
  assert.equal(pairs.size, 45);
  for (const [a, b] of allPairs()) assert.ok(pairs.has(`${a}-${b}`), `缺 ${a}×${b}`);
  const perGroup = {};
  for (const it of items) perGroup[it.group] = (perGroup[it.group] || 0) + 1;
  for (let m = 1; m <= 9; m++) assert.equal(perGroup[`kk${m}`], m, `乘数 ${m} 篇应 ${m} 句`);
});

test('口诀读法抽查：二五一十、三四十二、九九八十一', () => {
  assert.equal(sentenceOf(2, 5), '二五一十');
  assert.equal(sentenceOf(3, 4), '三四十二');
  assert.equal(sentenceOf(1, 1), '一一得一');
  assert.equal(sentenceOf(4, 9), '四九三十六');
  assert.equal(sentenceOf(9, 9), '九九八十一');
});

test('全部 45 张卡通过整卡校验（积、读法、三题结构、干扰项表内）', () => {
  for (const it of loadAll()) {
    const errors = validateCard(it);
    assert.deepEqual(errors, [], `${it.id} 校验失败：${errors.join('；')}`);
  }
});

test('第三题方向按 a+b 奇偶分配（25 句口诀选算式、20 句算式选口诀）', () => {
  const items = loadAll();
  const formula = items.filter((it) => it.quiz.some((q) => q.type === 'formula')).length;
  const sentence = items.filter((it) => it.quiz.some((q) => q.type === 'sentence')).length;
  assert.equal(formula, 25);
  assert.equal(sentence, 20);
});

test('整卡校验能抓出改错的积、错读法和撞答案的干扰项', () => {
  const it = loadAll().find((x) => x.id === 'kk-3-7');
  assert.ok(validateCard({ ...it, ji: 20 }).some((e) => e.includes('积算错')));
  assert.ok(validateCard({ ...it, sentence: '三七二一' }).some((e) => e.includes('口诀读法不对')));
  const broken = JSON.parse(JSON.stringify(it));
  broken.quiz[0].options[broken.quiz[0].answer] = 14; // 答案位被换成错的
  assert.ok(validateCard(broken).some((e) => e.includes('答案下标不对')));
});
