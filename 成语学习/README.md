# 成语学习乐园

给 7-10 岁孩子的家用学习平台（平板浏览器访问）。四个**板块**——成语、古诗、识字、乘法口诀，都走完整的「读内容 → 答三题 → 复习 → 牢记」；两个**练习场**——成语接龙、口算闪卡，只记局数发徽章，不进学习进度、不给星星。攒星星、收徽章、连续打卡。

完整设计见 [../docs/DESIGN.md](../docs/DESIGN.md)，术语表见 [../CONTEXT.md](../CONTEXT.md)。

## 怎么用

### 家里日常使用（家长做一次）

1. 电脑上双击 `启动.bat`（第一次会自动安装依赖并构建，需要几分钟）。
2. 窗口里会打印 `平板访问: http://192.168.x.x:4173` 这样的地址。
3. 平板连同一个 WiFi，浏览器打开该地址，可「添加到主屏幕」当 App 用。
4. **电脑关机平板就打不开**——这是家用本机服务，正常现象。

### 首次打开

- 出现「家长设置」向导：设家长口令 → 建孩子档案（名字、头像、4 位口令）。
- 孩子以后点自己头像、输 4 位口令进入；登录状态长期有效。
- 家长入口在登录页底部：看每个孩子的进度、加孩子、改口令、备份恢复。

### 学习规则

- 成语：6 个篇章 × 10 个，一篇学会 8 个解锁下一篇。
- 古诗：5 个篇章 × 15 首，一篇学会 12 首解锁下一篇。
- 识字：4 个篇章 × 25 张（形近字 / 多音字 / 同音字 / 易错字），一张卡辨析一组字或一个字的多个读音，一篇学会 20 张解锁下一篇。
- 乘法口诀：9 个篇章按乘数分（×1 → ×9），篇内 1..9 句递增、共 45 句，学会本篇八成解锁下一篇（`ceil(篇内句数 × 0.8)`）。
- 学 = 读完内容，3 题测验对 2 题；全对得 2 星，通过得 1 星，可无限重试。四个板块同规则，不为谁单独定价。
- **每日新学上限**：全平台合计最多算学会 4 条，识字板块内更严（3 张）。超上限当天仍能读、仍能测，但不算学会、不给星、不计今日目标，第二天继续。4 是按复习预算算出来的（每条内容埋 5 次到期 × 4 条 = 20），不是每个板块各拍一个数。
- **每日复习上限 20 条**：四个板块共用一条队列，学会后第 1/3/7/14/30 天各到期一次，按「到期最久优先」取题，超出的顺延到第二天（答错不惩罚）。到期内容在首页混排提醒；五轮全过戴皇冠「牢记」。
- 当天学会 1 个新内容即打卡；35 枚徽章：连续打卡 3/7/14/30 天、各板块里程碑（成语 10/30/60、古诗 10/30/75、识字 10/30/100、口诀 10/30/45）、学完篇章的大师章、接龙与口算局数章。
- 成语接龙（练习场）：学会第一个成语后解锁，每天一条每日链 + 随机自由练习；不计星星、打卡和学习进度，完成 10 局得「接龙高手」。
- 口算闪卡（练习场）：5 个段位（20 以内加减 → 100 以内加减 → 乘法口诀 → 表内除法 → 两位数乘除），一局 20 题数字键盘作答、一屏一题，只记总用时不设倒计时；答对 ≥18 算**合格局**，最高段**连续 3 局合格**升段、不降段；每段最佳用时只认合格局。不给星星、不算打卡、不进复习。
- 星星进钱包，可在装扮间买帽子、眼镜、围巾、头饰和首页场景（目录 21 件、总价 486★）。

## 开发

```bash
npm install
npm run validate:content   # 校验 ../content 下的内容质量（含 id 全局唯一/前缀/只增不删）
npm run baseline:ids       # 内容 id 有新增后更新 content/id-baseline.json（有错误时拒绝写）
npm test                   # 接龙/识字/口算/口诀规则 + 前后端注册表与目录一致性（5 个测试文件）
npm run audit:glyphs       # 识字卡部首·笔画·拼音机器核对，需先装内容生产用的临时依赖：
                           #   npm i --no-save cnchar cnchar-radical hanzi-writer-data
npm run build:content      # 合并内容 -> src/assets/content.json
npm run build              # 构建前端 -> dist
npm start                  # 启动服务（默认 4173，改端口：server/config.json {"port": 5000}）
npm run dev                # 前端开发模式（5173，代理 API 到 4173）
npm run smoke              # API 冒烟测试（需要一个运行中的服务）
npm run backup:db          # 给数据库打快照（VACUUM INTO，服务运行中也安全），部署前先跑
npm run check:db           # 打当前库各表的行数，与快照那组数字对账，部署后跑一次
```

## 云端部署（腾讯云）

线上地址：<http://123.206.218.112/hello-boy/>（根路径 `/` 会 302 跳到该地址）
> 2026-12-08 迁机：旧实例 139.199.231.204 试用到期下线，数据从本机 `.workbuddy/backups/pre-deploy-20261027-2204.db` 恢复（10-27 之后的进度随旧实例丢失）。

| 项 | 位置 |
|----|------|
| 服务器 | `123.206.218.112`，Ubuntu 24.04，3.7G 内存（ubuntu 用户，sudo 免密，密钥登录） |
| 代码 | `/opt/hello-boy`（dist + server + src/ + node_modules，运行用户 ubuntu） |
| 数据 | `/opt/hello-boy/data/app.db`（SQLite，WAL；改数据只动这个目录） |
| 进程 | systemd `hello-boy.service`，监听 `127.0.0.1:4173`（`server/config.json` 限定），开机自启 |
| 入口 | nginx `sites-available/hello-boy`，`location /hello-boy/` 剥前缀转发到 4173；**多应用共存：一个应用一个路径前缀**，新应用照抄一个 location 块。原来的 Caddy 只挂着默认占位页，已停用 |
| 运行环境 | 系统 node v22（`/usr/bin/node`） |
| 日志 | `journalctl -u hello-boy -f`；`/var/log/nginx/` |

部署在子路径，构建时必须带前缀（`vite.config.js` 读 `APP_BASE`，路由与 API 走 `import.meta.env.BASE_URL`）：

```bash
APP_BASE=/hello-boy/ npm run build      # Git Bash 里需加 MSYS_NO_PATHCONV=1，否则路径被转换
```

日常更新流程（**`src/assets/content.json`、`src/math-logic.mjs`、`src/catalog.mjs` 必须一起传**，前者是服务端运行时读的内容，后者是六期起服务端 require 的共享规则模块，漏了会 MODULE_NOT_FOUND）：

```bash
# 本机构建后打包上传
tar czf /tmp/hello-boy-app.tar.gz -C 成语学习 dist server src/assets/content.json src/math-logic.mjs src/catalog.mjs scripts/backup-db.js package.json package-lock.json
scp /tmp/hello-boy-app.tar.gz ubuntu@123.206.218.112:/tmp/
# 服务器上替换并重启（data/ 不受影响）
ssh ubuntu@123.206.218.112 'sudo tar xzf /tmp/hello-boy-app.tar.gz -C /opt/hello-boy && sudo systemctl restart hello-boy'
```

### 部署前先备份数据、部署后对一把

`data/app.db` 是孩子全部进度（账号、星星、复习排期、接龙局数），丢了不可重建。部署包**不含 `data/`**，解压本身不会覆盖它；但改表结构或改写入逻辑的版本，仍要留快照再上线：

```bash
# 在服务器上跑（服务运行中也安全：VACUUM INTO 读的是逻辑内容，WAL 里已提交的也一起落盘）
# 必须带 CYLY_DATA_DIR：脚本按自身位置推 ../data，放到 /tmp 就会去找 /data/app.db 报「找不到数据库」
scp 成语学习/scripts/backup-db.js ubuntu@123.206.218.112:/tmp/
ssh ubuntu@123.206.218.112 'CYLY_DATA_DIR=/opt/hello-boy/data node --experimental-sqlite /tmp/backup-db.js 20261210-2206'
```

快照写到 `data/backup/pre-deploy-<tag>.db`，同时打印各表（含 math_plays）的行数。**部署完再用 `--check` 打一次当前库的行数，和快照那组数字一致才算过**——基准是本次快照打出来的数字，不是写死的常量：

```bash
ssh ubuntu@123.206.218.112 'node --experimental-sqlite /tmp/backup-db.js --check'
```

别直接 `cp app.db`——WAL 常态几百 KB，拷出来会少数据。回滚：`sudo systemctl stop hello-boy`，把快照拷回 `data/app.db` 并删掉同目录的 `-wal`/`-shm`，再启动。

旧机（139.199.231.204，已下线）原有 `delivery-assistant`（Java，8321，nginx `/govern-copilot/`）已按要求停用并取消开机自启，文件仍在 `/opt/delivery-assistant` 与 `/etc/systemd/system/delivery-assistant.service`；如需恢复：`sudo systemctl enable --now delivery-assistant` 并把 `sites-enabled` 里的旧站恢复（两者都用 `listen 80 default_server`，不能同时启用）。

## 目录

```
成语学习/
├── server/        Express + node:sqlite（账号、进度、徽章、复习、家长 API）
├── src/           Vue 3 前端
├── content/       ↑在上级目录 ../content：成语/古诗内容源文件 + 风格指南
├── scripts/       内容构建、校验与冒烟测试脚本
├── data/app.db    所有账号与进度数据（备份这个文件就行）
└── 启动.bat       家长日常双击用
```

内容源文件：`content/groups.json` + `content/idioms/<篇章>.json`；`content/poem-groups.json` + `content/poems/<篇章>.json`；`content/chain/words.json` + `content/chain/chains.json`（首尾多音字审核记录在同目录 `stable-edges.json`）。

## 内容与版权

- 成语故事/总结/测验/插图与古诗的讲解/诗人小故事/测验/插图全部自写；古诗原文与典故属公有领域。
- 成语拼音与出处参考 [chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)（MIT）；古诗原文参考 [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT），篇目以部编教材通行版为准。
- 界面图标、头像、插图均为本项目自绘 SVG，调色板统一，不依赖外部资源、不联网。
