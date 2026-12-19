# VyperPad · 定价预售与退款

发行一批 ERC-20 代币。卖完最后一份，参与者领币、发起人提款。若截止时还没卖完，参与者自行取回认购款。

[English guide](docs/guide.en.md) · [新手指南](docs/guide.md) · [普通话演示 00:57](docs/demo.mp4) · [独立配音](docs/demo.zh.m4a) · [English subtitles](docs/demo.en.srt) · [中文字幕](docs/demo.zh.srt) · [路演 PPT](docs/VyperPad.pptx)

界面默认英文。点击右上角「中文」进入中文版，点击「EN」切回英文，浏览器会记住选择。点击「Watch demo」或「中文演示」播放带普通话合成配音和中英字幕的实录。小屏幕上可使用播放图标。

![定价预售与退款的本地操作界面](docs/preview.png)

## 本地运行

先下载并完整解压项目，再从仓库根目录启动。只需要这个仓库。

| 平台 | 双击文件 | 在仓库目录中执行的等效命令 |
| --- | --- | --- |
| macOS（Apple 芯片或 Intel） | [start-mac.command](start-mac.command) | `bash ./start-mac.command` |
| Windows 10/11 x64 | [start-windows.bat](start-windows.bat) | `.\start-windows.bat` |

首次启动请保持联网。脚本优先使用已有的 Node.js 22+ 和 npm。缺少可用版本时，脚本会下载 [Node.js 官方便携包](https://nodejs.org/dist/v24.24.0/)，核对 SHA-256，再解压到项目的 `.runtime/`。项目依赖和适配本机的 Anvil 由 npm 安装，无需管理员权限或全局安装 Foundry。Vyper 合约已经编译好，运行时不需要 Python、钱包或真实资金。

启动完成后会自动打开 [本地应用](http://127.0.0.1:4311)。请保持终端窗口开启，按 **Ctrl+C** 停止。再次启动会复用依赖和本地链数据。如果应用已经启动，双击只会再次打开页面。

- 如果 Mac 解压后丢失执行权限，可在项目目录里执行 `bash ./start-mac.command`，或用 `chmod +x start-mac.command` 恢复双击。
- 如果 Windows 提示下载或解压失败，请检查目录写入权限和网络，也可以安装 [Node.js 22+ x64](https://nodejs.org/) 后重试。路径建议简短。
- 已有 Node.js 22+ 和 npm 时，两种系统也可以直接运行 `npm run demo`。手动安装和构建仍支持 `npm ci` 后执行 `npm start`。需要禁用自动打开页面时，设置环境变量 `DEMO_OPEN=0`。

### 首页和市场

首次使用时，下滑首页或点击底部的“预售试算”，可以看到一组标有“示例数据”的试算。拖动滑块或点击加减号，查看不同认购份数对应的领币和退款金额。试算不发送交易。发起预售后，首页优先展示最近创建且仍可认购的一轮，没有进行中的预售时展示最近一轮。

“浏览市场”可以按名称、代币符号或状态筛选预售，市场下方也保留了试算。切换窗口操作后，点刷新按钮获取最新进度。右上角的播放按钮可观看约 57 秒的普通话讲解。

点击飞行器下方的三个色块切换涂装，页面会记住选择。右下角可暂停动效。系统开启减少动态效果时，页面会自动关闭动效。三张飞行器插画由 AI 生成，图片和字体随项目分发，字体授权见 [web/assets](web/assets/)。

### 第一次体验

林舟按默认值发行 10 份。小满买 4 份，阿岚买 6 份。点击领取，检查阿岚的余额增加 600 SPRT。再开一轮只买 2 份，快进到截止，检查能否退回 0.02 测试 ETH。

**使用范围**　价格、份数和期限不能事后修改。仅做固定价格预售，无交易池或市场定价。快进影响本项目所有预售。

### 架构

- 前端位于 `web/`，由 React 和 esbuild 构建。右上角三个测试账户可以自由切换。详情页的刷新按钮可读取另一个窗口提交的最新结果。
- 后端位于 `server/`，只监听本机，使用 viem 调用独立 Anvil 实例。发起交易后等待回执，按顺序处理请求。链状态默认保存在 `.local/`，已排除出 Git。
- 合约源码位于 `contracts/`，编译产物随仓库一起提交。VyperPad.vy 复制 Token.vy 的运行时代码并在同一笔交易初始化。每份固定 0.01 测试 ETH，代币保留 18 位小数。未达标的代币保留在合约内，不再流通。

后端接受同源 JSON 请求。下面的只读请求返回账户、余额、合约地址和最新列表。较大的整数用字符串传输，避免 JavaScript 丢失精度。

```sh
curl http://127.0.0.1:4311/api -H 'Content-Type: application/json' \
  -d '{"actor":0,"action":"state","args":[]}'
```

业务动作包括 `launch / subscribe / claim / collect / skip`，参数顺序可查阅 [服务实现](server/project.mjs)。演示账户由本机服务代发交易，账户编号不代表身份验证。切换账户不会隔离浏览器存储。复制的页面链接仅在运行该项目的本机有效。

## 测试与重新编译

```sh
npm test
```

测试使用临时数据目录和新启动的本地链。若需修改合约，请在独立 Python 环境中安装编译器，或将环境变量 `VYPER` 指向已有的 0.4.3 可执行文件。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install vyper==0.4.3
npm run compile
node scripts/compile.mjs --check
npm test
```

修改合约后应使用新数据目录部署。可以用 `DATA_DIR=.local/session-2 PORT=4411 npm start` 启动独立演示，原数据不会被覆盖。端口改变后浏览器本地存储也会变化，需事先保留密钥或报价凭证。不要让两个服务共用一个数据目录。

本仓库是未审计的黑客松原型，只面向本机测试资产。请勿暴露服务端口、存入真实资金或写入敏感内容。合约演示不需要连接任何公共链。

[技术参考](https://docs.vyperlang.org/en/stable/built-in-functions.html) · [Vyper 文档](https://docs.vyperlang.org/en/stable/)
