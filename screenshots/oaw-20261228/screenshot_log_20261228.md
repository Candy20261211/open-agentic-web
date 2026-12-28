# OAW 提交截图 3 张（2026-12-28 16:36 CST）

怎么来的：无头 Chromium（pubcheck/tools/chromium-1254）打公网真页 https://candy20261211.github.io/open-agentic-web/ ，
走页上 BYOK 表单贴真 OpenRouter key（key 只进浏览器，不落盘不进 URL），发 manifest 里的 sample query；
1440×900 视口、deviceScaleFactor 2 → 2880×1800 PNG。脚本 `截图.mjs`（拷在 pubcheck/screens.mjs，su muse 跑，
TMPDIR=pubcheck/tmp）。没改站点、没改页面源码。

| 文件 | 内容 | 字节 | md5 |
|---|---|---|---|
| `截图/01_landing.png` | 首页首屏：Alder Street Tool Library 抬头＋hero＋货架（未贴 key） | 363402 | 1874d5898c39deb241a6032c4c9dc530 |
| `截图/02_search_drill.png` | 助手面板，问「What do you have for drilling?」→ 真模型答 18V Cordless Drill $4.00/天、押 $40、3 of 3、A1 架 | 270647 | d27fa685b2bc1eb1243acad6aadfbc54 |
| `截图/03_quote_ladder.png` | 再问「How much would a ladder cost for four days?」→ 6 ft Step Ladder $3×4=$12＋押 $20＝$32、2 of 3、B1 架 | 339755 | c4ec11205ccd3516959b2ee7c41c049e |

实跑日志（16:35:24→16:36:06）：step1 6.2s 表单现、Save and start 1.5s、send 可用 0.5s；
q1 13.5s 回合结束、q2 14.9s 回合结束；verdict=PASS。

看图复核（gpt-6.3-astra 读三张）：三张渲染正常非空白，聊天面板文字清晰可读，02 有钻头表格、03 有 $12/$20/$32。

用法：表单「≥1 张截图」直接传这三张（要一张就传 02 或 03）；她录屏若另有角度，可换掉其中任何一张。
