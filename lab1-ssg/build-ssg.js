import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { renderArticles } from './articles.js';

const output = new URL('./dist/', import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL('index.html', output), `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SSG 文章列表</title><link rel="stylesheet" href="./style.css"></head>
<body>${renderArticles('SSG', new Date().toISOString())}</body>
</html>
`);
await copyFile(new URL('./style.css', import.meta.url), new URL('style.css', output));
console.log('已生成 dist/index.html');
