// 古诗卡的内容规则（三期）：诗句、讲解字数、三题（meaning → fill → next）、插图。
// 从 scripts/validate-content.js 抽出来的板块规则模块（ADR 0005 契约面：每板块一个规则模块）。
function validatePoems(ctx) {
  const { SRC, fs, path, POEM_GROUPS, idiomIds, fail, checkBanned, checkSvg, stripPunct, isHan } = ctx;

  const poemIds = new Set();

  for (const g of POEM_GROUPS) {
    const fp = path.join(SRC, 'poems', `${g}.json`);
    if (!fs.existsSync(fp)) { fail(`缺少文件 poems/${g}.json`); continue; }
    let arr;
    try { arr = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (e) { fail(`poems/${g}.json 不是合法 JSON: ${e.message}`); continue; }

    console.log(`\n[古诗·${g}] ${arr.length} 首`);
    if (arr.length !== 15) fail(`应有 15 首，实际 ${arr.length} 首`);

    for (const it of arr) {
      const tag = it.title || '(?)';
      if (poemIds.has(it.id)) fail(`${tag} id 在古诗篇章间重复`);
      poemIds.add(it.id);
      if (idiomIds.has(it.id)) fail(`${tag} id 与成语重复`);
      if (it.group !== g) fail(`${tag} group 应为 ${g}`);
      if (!/^[a-z-]+$/.test(it.id)) fail(`${tag} id 格式不对`);
      if (!it.title || it.title.length > 20) fail(`${tag} title 异常`);
      if (!it.dynasty || it.dynasty.length > 3) fail(`${tag} dynasty 异常`);
      if (!it.author || it.author.length > 12) fail(`${tag} author 异常`);

      // 诗句
      const lines = it.lines || [];
      if (!Array.isArray(lines) || lines.length < 3 || lines.length > 12) fail(`${tag} 行数异常（${lines.length}）`);
      for (const line of lines) {
        if (typeof line !== 'string' || line.length < 2 || line.length > 24) fail(`${tag} 诗句「${line}」长度异常`);
        if (!Array.from(line).some(isHan)) fail(`${tag} 诗句「${line}」没有汉字`);
      }
      // 多音字修正表
      if (it.fixes) {
        for (const [ch, py] of Object.entries(it.fixes)) {
          if (!isHan(ch)) fail(`${tag} fixes 键「${ch}」不是汉字`);
          if (!/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/.test(py)) fail(`${tag} fixes「${ch}: ${py}」不是带调拼音`);
        }
      }

      const expLen = (it.explanation || '').length;
      if (expLen < 40 || expLen > 220) fail(`${tag} 诗意讲解 ${expLen} 字，超出 40-220`);
      const storyLen = (it.poetStory || '').length;
      if (storyLen < 40 || storyLen > 240) fail(`${tag} 诗人小故事 ${storyLen} 字，超出 40-240`);
      checkBanned(tag, 'explanation', it.explanation);
      checkBanned(tag, 'poetStory', it.poetStory);

      // 测验：meaning → fill → next
      const q = it.quiz || [];
      if (q.length !== 3) { fail(`${tag} 测验应有 3 题`); continue; }
      if (q[0].type !== 'meaning' || q[1].type !== 'fill' || q[2].type !== 'next') fail(`${tag} 三题类型/顺序不对`);

      for (let i = 0; i < 3; i++) {
        const item = q[i];
        if (!item.question) fail(`${tag} 第${i + 1}题缺 question`);
        if (!item.options || item.options.length !== 4) fail(`${tag} 第${i + 1}题应 4 个选项`);
        else if (new Set(item.options).size !== 4) fail(`${tag} 第${i + 1}题选项重复`);
        if (!(item.answer >= 0 && item.answer <= 3)) fail(`${tag} 第${i + 1}题答案下标异常`);
        if (!item.explain) fail(`${tag} 第${i + 1}题缺 explain`);
        checkBanned(tag, `第${i + 1}题解释`, item.explain);
      }
      if (q[0] && q[0].question && !q[0].question.includes(it.title)) fail(`${tag} 第1题（选诗意）没有点出诗题`);

      // fill：正确项是诗中原字，题目 = 某句把该字换成（　）
      if (q[1] && q[1].options) {
        const ans = q[1].options[q[1].answer];
        if (!ans || ans.length !== 1) fail(`${tag} 第2题正确项应是单个字`);
        else {
          const ok = lines.some((L) => stripPunct(L).includes(ans) &&
            L.replace(ans, '（　）') === q[1].question);
          if (!ok) fail(`${tag} 第2题题目与原句对不上（正确字「${ans}」）`);
        }
      }

      // next：question 是第 i 句（无标点），answer 是第 i+1 句（无标点）
      if (q[2] && q[2].question && q[2].options) {
        const bare = lines.map(stripPunct);
        const i = bare.indexOf(stripPunct(q[2].question));
        if (i < 0) fail(`${tag} 第3题上句不在诗里`);
        else if (i >= bare.length - 1) fail(`${tag} 第3题上句是最后一句，没有下一句`);
        else if (stripPunct(q[2].options[q[2].answer]) !== bare[i + 1]) fail(`${tag} 第3题正确项不是下一句`);
        else if (q[2].options.some((o) => o !== q[2].options[q[2].answer] && bare.includes(stripPunct(o)) && bare.indexOf(stripPunct(o)) === i + 1)) {
          fail(`${tag} 第3题出现重复的下一句选项`);
        }
      }

      checkSvg(tag, it.illustration || '');
    }
  }

  return poemIds;
}

module.exports = { validatePoems };
