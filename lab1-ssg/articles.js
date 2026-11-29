export function renderArticles(mode, time) {
  const articles = Array.from({ length: 10 }, (_, index) => {
    const id = index + 1;
    return `<article><h2>文章标题 ${id}</h2><p>这是第 ${id} 篇文章的正文内容。</p></article>`;
  }).join('');
  return `<main><header><p>${mode} · 渲染时间 <time>${time}</time></p><h1>文章列表</h1></header><section aria-label="全部文章">${articles}</section></main>`;
}
