# 实验一 三种渲染模式对比

## 运行与构建

| 目录 | 安装和运行 | 本地地址 |
| --- | --- | --- |
| lab1-csr | `npm ci` 后执行 `npm run dev`。生产构建用 `npm run build`，再用 `npm run preview` | http://localhost:5173 或 http://localhost:4173 |
| lab1-ssr | `npm ci` 后执行 `npm start` | http://localhost:3000 |
| lab1-ssg | `npm run build` 后执行 `python -m http.server 8080 -d dist` | http://localhost:8080 |

也可在完成构建后从实验根目录执行 `node run-measure.mjs`，使用本机 Chrome 和 Python 复测。Chrome 路径可用 `CHROME_PATH` 指定。

## 实测结果

Windows 上使用 Chrome 158 Headless、1100 × 940 视口、禁用 HTTP 缓存，各导航 5 次。HTML 大小为 UTF-8 HTTP 响应体字节数，FCP/LCP 为浏览器 Performance API 记录的中位数。测试走本机回环，未加网络或 CPU 限速。

| 模式 | HTML | FCP | LCP | 原始 HTML 有正文 | 典型场景 |
| --- | ---: | ---: | ---: | --- | --- |
| CSR | 363 B | 32 ms | 32 ms | 否 | 登录后的仪表盘，交互频繁且页面本来就不公开索引 |
| SSR | 1277 B | 28 ms | 28 ms | 是 | 库存和价格随请求变化的商品页，正文需要随首屏返回 |
| SSG | 1277 B | 28 ms | 28 ms | 是 | 文档站，内容更新可随发版一起构建 |

三页均有 10 篇文章。CSR 加载生产构建后的 JS 模块，再插入内容。SSR 连续两次请求的时间戳不同。SSG 连续访问的 HTML 完全相同，查看 dist 也能直接找到正文。CSR 第一次导航为 244 ms，小样本和浏览器启动开销会影响结果，不能用本地 4 ms 的差距推断线上速度。

[CSR 截图](evidence/csr.png) · [SSR 截图](evidence/ssr.png) · [SSG 截图](evidence/ssg.png) · [原始数据](evidence/metrics.json)

## 思考题

1. SPA 首次响应通常是空容器，抓取器需要另行下载、运行 JS 并等待数据，有的抓取器不会执行完整流程，正文和元信息就可能缺失。
2. SSR 响应每次请求时生成，SSG 则在构建时生成，访问时读取静态文件。更新事件分别由请求和构建触发。
3. 早期网站在服务端拼装页面，导航通常意味着整页刷新。SPA 把路由、状态和交互交给浏览器，操作连续，但首屏必须等脚本和数据。现代 SSR 让服务器先返回 HTML，浏览器再水合交互组件。SSG 将不随请求变化的内容提前计算，缓存友好，但发布节奏决定新鲜度。ISR 让服务端按策略重生成可缓存页面。实际可把相对稳定的正文先交付，再把个性化或实时部件交给客户端，不同页面采用各自的更新策略。
4. CSR 开发使用 Vite 开发服务器，实测由 Vite Preview 提供构建后的资源。SSR 使用 Express 调用渲染函数。SSG 由 Node 构建、Python HTTP 服务读取静态成品。
5. 实时股票报价优先用客户端订阅 WebSocket 或 SSE。SSR 可给出初始快照。纯 SSG 与按秒或分钟再生成的 ISR 都会落后于行情，并且无法主动推送。
6. 组件型 SSR 的 HTML 可以先展示。水合会恢复组件状态并绑定事件。没有水合，原生链接和表单仍能工作，依赖框架事件处理的按钮不会响应。本实验的 SSR 页只展示内容，未引入框架水合。
7. 内容公开、相对稳定、不依赖访问者且可接受发版更新时，SSG 合适。更新频繁可按内容变更触发构建，或在支持服务器再生成的环境用 ISR。

## 部署

CSR 与 SSG 的 `dist/` 可直接静态托管。SSR 需要 Node 服务，以 `npm ci` 安装后用 `npm start` 启动，并接受平台的 `PORT`。

- [CSR 线上演示](https://2227928593-cloud.github.io/se3306-exp1/csr/)
- [SSG 线上演示](https://2227928593-cloud.github.io/se3306-exp1/ssg/)
