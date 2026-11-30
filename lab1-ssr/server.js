import express from 'express';
import { fileURLToPath } from 'node:url';
import { renderArticles } from './articles.js';

const app = express();
app.get('/', (_request, response) => {
  response.set('Cache-Control', 'no-store');
  response.send(`<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SSR 文章列表</title><link rel="stylesheet" href="./style.css"></head>
<body>${renderArticles('SSR', new Date().toISOString())}</body>
</html>
`);
});
app.get('/style.css', (_request, response) => {
  response.sendFile(fileURLToPath(new URL('./public/style.css', import.meta.url)));
});
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`SSR listening on http://localhost:${port}`));
