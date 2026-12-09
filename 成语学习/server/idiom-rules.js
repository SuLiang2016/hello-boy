// 成语卡的内容规则（一期）：结构、字数、三题、插图。
// 从 scripts/validate-content.js 抽出来的板块规则模块（ADR 0005 契约面：每板块一个规则模块）。
// 依赖的通用工具（fail / checkBanned / checkSvg / 文件读写）由调用方通过 ctx 传入。
function validateIdioms(ctx) {
  const { SRC, fs, path, GROUPS, fail, checkBanned, checkSvg } = ctx;

  const idiomIds = new Set();
  const idiomByWord = new Map();
  const idiomWordsSeen = new Set();

  for (const g of GROUPS) {
    const fp = path.join(SRC, 'idioms', `${g}.json`);
    if (!fs.existsSync(fp)) { fail(`缺少文件 ${g}.json`); continue; }
    let arr;
    try { arr = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (e) { fail(`${g}.json 不是合法 JSON: ${e.message}`); continue; }

    console.log(`\n[成语·${g}] ${arr.length} 条`);
    if (arr.length !== 10) fail(`应有 10 条，实际 ${arr.length} 条`);

    const seen = new Set();
    let usageRight = 0;

    for (const it of arr) {
      const tag = it.word || '(?)';
      if (seen.has(it.id)) fail(`${tag} id 重复`);
      seen.add(it.id);
      if (idiomIds.has(it.id)) fail(`${tag} id 与其他篇章重复`);
      idiomIds.add(it.id);
      if (idiomWordsSeen.has(it.word)) fail(`${tag} 成语文字与其他条目重复`);
      idiomWordsSeen.add(it.word);
      idiomByWord.set(it.word, it);
      if (it.group !== g) fail(`${tag} group 应为 ${g}`);
      if (!/^[a-z-]+$/.test(it.id)) fail(`${tag} id 格式不对`);
      if (!it.word || it.word.length < 4 || it.word.length > 6) fail(`${tag} word 长度异常`);
      if (!it.pinyin || !/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(it.pinyin)) fail(`${tag} pinyin 缺声调`);
      if (!it.origin || it.origin.length > 12) fail(`${tag} origin 异常`);

      const storyLen = (it.story || '').length;
      if (storyLen < 60 || storyLen > 260) fail(`${tag} 故事 ${storyLen} 字，超出 60-260`);
      if ((it.summary || '').length > 90) fail(`${tag} 总结超过 90 字`);
      checkBanned(tag, 'story', it.story);
      checkBanned(tag, 'summary', it.summary);

      // 测验
      const q = it.quiz || [];
      if (q.length !== 3) { fail(`${tag} 测验应有 3 题`); continue; }
      if (q[0].type !== 'meaning' || q[1].type !== 'fill' || q[2].type !== 'usage') fail(`${tag} 三题类型/顺序不对`);
      if (!q[0].options || q[0].options.length !== 4) fail(`${tag} 第1题应 4 个选项`);
      else if (new Set(q[0].options).size !== 4) fail(`${tag} 第1题选项重复`);
      if (!(q[0].answer >= 0 && q[0].answer <= 3)) fail(`${tag} 第1题答案下标异常`);
      if (!q[1].question || !q[1].question.includes('（　）')) fail(`${tag} 第2题缺「（　）」`);
      if (!q[1].options || q[1].options.length !== 4) fail(`${tag} 第2题应 4 个选项`);
      else {
        const ans = q[1].options[q[1].answer];
        if (!ans || ans.length !== 1 || !it.word.includes(ans)) fail(`${tag} 第2题正确项「${ans}」不是成语原字`);
        if (new Set(q[1].options).size !== 4) fail(`${tag} 第2题选项重复`);
      }
      if (!q[2].question || !q[2].question.includes(it.word)) fail(`${tag} 第3题情境句里没有这个成语`);
      if (JSON.stringify(q[2].options) !== JSON.stringify(['用对了', '用错了'])) fail(`${tag} 第3题选项应固定`);
      if (q[2].answer === 0) usageRight++;
      for (const item of q) checkBanned(tag, '测验解释', item.explain);

      // 插图
      checkSvg(tag, it.illustration || '');
    }
    if (usageRight < 3 || usageRight > 7) fail(`${g} 「用对了」${usageRight} 条，占比失衡（应 3-7）`);
  }

  // idiomByWord 给接龙链库做锚点，idiomIds 给别的板块查跨板块 id 撞车
  return { idiomIds, idiomByWord };
}

module.exports = { validateIdioms };
