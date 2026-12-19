# VyperPad · 定价预售与退款

发行一批 ERC-20 代币。卖完最后一份，参与者领币、发起人提款。若截止时还没卖完，参与者自行取回认购款。

[新手指南](docs/guide.md) · [中文演示视频](docs/demo.mp4) · [讲解字幕](docs/demo.zh.srt) · [路演 PPT](docs/VyperPad.pptx)

![定价预售与退款的本地操作界面](docs/preview.png)

## 本地运行

准备 [Node.js](https://nodejs.org/) 22 以上版本与 [Foundry 的 Anvil](https://getfoundry.sh/anvil/overview/)，确保终端里能执行 `anvil --version`。本项目在 Node 24 和 Anvil 1.3.5 上验证过。进入本仓库后运行

```sh
npm ci
npm start
```

打开 [本地应用](http://127.0.0.1:4311)。服务自动构建页面并启动独立的本地 EVM，首次启动会部署合约，无需配置 RPC、钱包插件、私钥或其他仓库。按 Ctrl+C 停止。首次安装依赖需要网络。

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
