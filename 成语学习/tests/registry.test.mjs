import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { rmSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// stars.js 会连带打开 sqlite；把数据目录指到临时目录，测试绝不碰 成语学习/data/
const sandbox = join(tmpdir(), `cyly-registry-test-${process.pid}`);
process.env.CYLY_DATA_DIR = sandbox;

const require = createRequire(import.meta.url);
const { BOARDS: SERVER_BOARDS } = require('../server/board-rules.js');
const { OUTFITS: SERVER_OUTFITS } = require('../server/stars.js');
const { BADGES: SERVER_BADGES } = require('../server/badges.js');

// 前端那份是纯数据模块，不碰 pinia / content.json，所以能在 node 里直接 import
const { BOARDS: CLIENT_BOARDS, OUTFITS: CLIENT_OUTFITS, BADGES: CLIENT_BADGES } = await import('../src/catalog.mjs');

// 两个字段集合：必须逐字相同的（服务端按它记账、前端按它找内容），和各自独有的
const SHARED = ['board', 'groupsKey', 'itemsKey', 'unit', 'title'];
const SERVER_ONLY = ['dir', 'groupsFile'];
const CLIENT_ONLY = ['name', 'again', 'routes', 'icon', 'color', 'bg', 'desc'];

test('板块注册表前后端两份的 board 顺序一致、无重复', () => {
  assert.deepEqual(CLIENT_BOARDS.map((b) => b.board), SERVER_BOARDS.map((b) => b.board));
  const ids = SERVER_BOARDS.map((b) => b.board);
  assert.equal(new Set(ids).size, ids.length, '板块 id 重复');
});

test('徽章注册表前后端同源（catalog 单一来源）且自身合法', () => {
  // 服务端 require 的就是前端 import 的同一个数组——这里断言的是「只有一份」，
  // 所以另外再核注册表本身合法，否则「前后端一致」只是自己和自己比。
  assert.equal(SERVER_BADGES, CLIENT_BADGES);
  const ids = SERVER_BADGES.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, '徽章 id 有重复');
  const KINDS = ['learn', 'streak', 'group', 'chain', 'math'];
  const boards = new Set(SERVER_BOARDS.map((b) => b.board));
  for (const b of SERVER_BADGES) {
    assert.ok(KINDS.includes(b.kind), `徽章 ${b.id} 的 kind 非法：${b.kind}`);
    if (b.kind === 'learn') assert.ok(boards.has(b.board), `徽章 ${b.id} 指向不存在的板块 ${b.board}`);
  }
});

test('板块注册表前后端共有字段逐项相同（groupsKey/itemsKey/unit/title）', () => {
  for (const s of SERVER_BOARDS) {
    const c = CLIENT_BOARDS.find((b) => b.board === s.board);
    assert.ok(c, `前端缺板块 ${s.board}`);
    for (const f of SHARED) {
      if (f === 'board') continue;
      assert.deepEqual(c[f], s[f], `${s.board}.${f} 前后端不一致：前端「${JSON.stringify(c[f])}」/ 服务端「${JSON.stringify(s[f])}」`);
    }
  }
});

test('板块注册表各自独有的字段没被顺手删掉', () => {
  for (const s of SERVER_BOARDS) for (const f of SERVER_ONLY) assert.notEqual(s[f], undefined, `服务端 ${s.board} 缺 ${f}`);
  for (const c of CLIENT_BOARDS) {
    for (const f of CLIENT_ONLY) assert.notEqual(c[f], undefined, `前端 ${c.board} 缺 ${f}`);
    for (const r of ['groups', 'group', 'learn', 'quiz']) assert.ok(c.routes[r], `前端 ${c.board} 缺路由段 ${r}`);
  }
});

test('装扮目录前后端两份完全一致（id/槽位/名称/价格）', () => {
  assert.deepEqual(CLIENT_OUTFITS, SERVER_OUTFITS);
});

test('装扮目录 id 不重复、槽位与价格是合法值', () => {
  for (const [where, list] of [['前端', CLIENT_OUTFITS], ['服务端', SERVER_OUTFITS]]) {
    const ids = list.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, `${where}装扮 id 有重复`);
    for (const o of list) {
      assert.ok(o.slot && o.name, `${where}装扮 ${o.id} 缺槽位或名称`);
      assert.ok(Number.isInteger(o.price) && o.price > 0, `${where}装扮 ${o.id} 价格异常：${o.price}`);
    }
  }
});

// ADR 0007：星星是存量——每条内容最多一次性给 2★，目录总价要吃掉这笔供给。
// 2026-12-07 立规则时目录 396★、产星上限 470★，已知缺口 74★。
// 棘轮：缺口必须正好是 KNOWN_GAP——变大要红；补货把缺口补小了也要红，逼你同步调小这个数。
const KNOWN_GAP = 74;
const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'content');

test('装扮目录总价跟得上内容的一次性产星供给', () => {
  let items = 0;
  for (const b of SERVER_BOARDS) {
    const dir = join(CONTENT_DIR, b.dir);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      items += JSON.parse(readFileSync(join(dir, f), 'utf8')).length;
    }
  }
  const supply = 2 * items;
  const catalog = SERVER_OUTFITS.reduce((n, o) => n + o.price, 0);
  const gap = supply - catalog;
  assert.equal(Math.max(0, gap), KNOWN_GAP,
    `产星供给 ${supply}★（${items} 条 × 2★）− 目录 ${catalog}★ = 缺口 ${Math.max(0, gap)}★，应为 ${KNOWN_GAP}★。`
    + '加内容没加货就红了；补了货要把 KNOWN_GAP 调小');
});
