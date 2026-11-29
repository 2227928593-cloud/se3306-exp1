import { renderArticles } from '../articles.js';
document.querySelector('#app').innerHTML = renderArticles('CSR', new Date().toISOString());
