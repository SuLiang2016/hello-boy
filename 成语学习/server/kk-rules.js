// 口诀卡的内容规则（七期）：经典小九九的读法与三题结构。
// 纯函数，scripts/validate-content.js 和 tests/kk.test.mjs 共用；
// 口诀的「事实类内容」就是积本身，程序可算，所以读法和对错都能机器核对（ADR 0006）。
const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

// 口诀读法：二五一十（10 特读「一十」），十几读「十四」，整十读「二十」，其余按位拼（二十一）
function productCn(p) {
  if (p === 10) return '一十';
  if (p < 10) return CN[p];
  if (p < 20) return '十' + CN[p - 10];
  const t = Math.floor(p / 10);
  const o = p % 10;
  return CN[t] + '十' + (o ? CN[o] : '');
}

const sentenceOf = (a, b) => `${CN[a]}${CN[b]}${a * b < 10 ? '得' : ''}${productCn(a * b)}`;
const formulaOf = (a, b) => `${a} × ${b} = ${a * b}`;
const tailOf = (a, b) => sentenceOf(a, b).replace(`${CN[a]}${CN[b]}`, '');

// 小九九全集：a ≤ b，45 句
function allPairs() {
  const pairs = [];
  for (let b = 1; b <= 9; b++) for (let a = 1; a <= b; a++) pairs.push([a, b]);
  return pairs;
}
const inTable = (p) => {
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a * b === p) return true;
  return false;
};

// 一张卡的完整校验，返回错误列表（空数组 = 合格）
function validateCard(item) {
  const errors = [];
  const { id, a, b, ji, sentence, formula, quiz } = item;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < 1 || a > b || b > 9) errors.push(`${id} 因数越界或不是 a≤b：${a}×${b}`);
  else {
    if (ji !== a * b) errors.push(`${id} 积算错：${a}×${b} 应为 ${a * b}，写了 ${ji}`);
    if (sentence !== sentenceOf(a, b)) errors.push(`${id} 口诀读法不对：应为「${sentenceOf(a, b)}」，写了「${sentence}」`);
    if (formula !== formulaOf(a, b)) errors.push(`${id} 算式不对：应为「${formulaOf(a, b)}」，写了「${formula}」`);
  }
  if (!Array.isArray(quiz) || quiz.length !== 3) {
    errors.push(`${id} 测验必须三题`);
    return errors;
  }
  const types = quiz.map((q) => q.type);
  if (!(types.includes('product') && types.includes('fill') && (types.includes('formula') || types.includes('sentence')))) {
    errors.push(`${id} 三题类型不全：${types.join(',')}`);
  }
  // 第三题方向按 a+b 奇偶定死：偶数给口诀选算式，奇数给算式选口诀（45 句里 25 / 20）
  const q3 = quiz.find((q) => q.type === 'formula' || q.type === 'sentence');
  if (q3 && (q3.type === 'formula') !== ((a + b) % 2 === 0)) {
    errors.push(`${id} 第三题方向不对：a+b=${a + b} 应为${(a + b) % 2 === 0 ? '口诀选算式' : '算式选口诀'}`);
  }
  for (const q of quiz) if (!q.question) errors.push(`${id} ${q.type} 题缺题干`);
  const checkOptions = (q, correctOf) => {
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      errors.push(`${id} ${q.type} 题选项必须 4 个`);
      return;
    }
    const vals = q.options.map(String);
    if (new Set(vals).size !== 4) errors.push(`${id} ${q.type} 题选项重复`);
    if (q.answer < 0 || q.answer > 3 || String(q.options[q.answer]) !== String(correctOf)) {
      errors.push(`${id} ${q.type} 题答案下标不对`);
    }
  };
  for (const q of quiz) {
    if (q.type === 'product') {
      checkOptions(q, ji);
      for (const o of q.options) {
        if (!Number.isInteger(o) || !inTable(o) || (o === ji && q.options.indexOf(o) !== q.answer)) {
          errors.push(`${id} 积题干扰项不在表内或与答案相撞：${o}`);
        }
      }
    } else if (q.type === 'fill') {
      checkOptions(q, tailOf(a, b));
      for (const o of q.options) {
        if (!allPairs().some(([x, y]) => tailOf(x, y) === o)) errors.push(`${id} 口诀题选项不是任何一句的下半句：${o}`);
      }
    } else if (q.type === 'formula' || q.type === 'sentence') {
      const correctOf = q.type === 'formula' ? formulaOf(a, b) : sentenceOf(a, b);
      checkOptions(q, correctOf);
      for (const o of q.options) {
        const ok = allPairs().some(([x, y]) => (q.type === 'formula' ? formulaOf(x, y) : sentenceOf(x, y)) === o);
        if (!ok) errors.push(`${id} 互选题选项不在表内：${o}`);
      }
    }
  }
  return errors;
}

module.exports = { CN, productCn, sentenceOf, formulaOf, tailOf, allPairs, inTable, validateCard };
