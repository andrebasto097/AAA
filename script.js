const API_KEY = "7c5fbe5e51164636a6f76b22124fc78d"; // Cadastre-se no newsapi.org e coloque sua chave
const BASE_URL = "https://newsapi.org/v2/everything?q=";

const newsContainer = document.getElementById("news-container");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const topicsContainer = document.getElementById("topics");

// Substitua a função fetchNews / fetchAndRenderAllTopics por esta versão de debug
async function apiFetch(query) {
  const url = `${BASE_URL}${encodeURIComponent(query)}&language=pt&apiKey=${API_KEY}`;
  try {
    const resp = await fetch(url);
    // expõe info para debug
    if (!resp.ok) {
      const text = await resp.text().catch(()=>'');
      throw new Error(`HTTP ${resp.status} - ${resp.statusText} - ${text}`);
    }
    const data = await resp.json();
    return data;
  } catch (err) {
    // mostra erro detalhado na UI e no console
    newsContainer.innerHTML = `
      <div style="padding:18px;background:#fff1f0;border-radius:8px;border:1px solid #f5c2c7;">
        <strong>Erro ao buscar notícias:</strong>
        <div style="margin-top:8px;color:#70121a;white-space:pre-wrap;">${String(err.message)}</div>
        <div style="margin-top:8px;color:#6b6b6b;font-size:0.9rem;">Abra DevTools → Network para ver mais detalhes.</div>
      </div>
    `;
    console.error('API fetch error:', err, url);
    throw err;
  }
}

async function fetchNews(query = "tecnologia") {
  newsContainer.innerHTML = "<p>Carregando notícias...</p>";
  const data = await apiFetch(query);
  const articles = data.articles || [];
  if (articles.length === 0) {
    newsContainer.innerHTML = "<p>Nenhuma notícia encontrada.</p>";
    return;
  }
  newsContainer.innerHTML = articles.map(article => `
    <div class="news-card">
      <img src="${article.urlToImage || 'https://via.placeholder.com/400x200'}" alt="Imagem da notícia">
      <div class="news-content">
        <h2>${article.title}</h2>
        <p>${article.description || "Sem descrição disponível."}</p>
        <a href="${article.url}" target="_blank">Ler mais →</a>
      </div>
    </div>
  `).join("");
}

// Buscar padrão ao carregar
fetchNews();

// Evento de busca
searchBtn.addEventListener("click", () => {
  const query = searchInput.value.trim();
  if (query) fetchNews(query);
});

// Enter no input ativa a busca
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    const query = searchInput.value.trim();
    if (query) fetchNews(query);
  }
});

// Substitua o trecho que adicionava listeners a cada botão por este (delegação)
topicsContainer.addEventListener("click", (e) => {
  const btn = e.target.closest(".topic-btn");
  if (!btn) return;
  if (btn.id === "allTopicsBtn") {
    setActiveTopic(null);
    fetchAndRenderAllTopics();
    return;
  }
  const topic = btn.dataset.topic;
  setActiveTopic(topic);
  fetchAndRenderSingle(topic);
});

// Atualiza setActiveTopic para buscar botões dinamicamente
function setActiveTopic(topic) {
  const buttons = topicsContainer.querySelectorAll(".topic-btn");
  buttons.forEach(b => {
    if (b.dataset.topic === topic) b.classList.add("active");
    else b.classList.remove("active");
  });
  if (!topic) buttons.forEach(b => b.classList.remove("active"));
}

// Função para buscar e renderizar todos os tópicos
async function fetchAndRenderAllTopics() {
  newsContainer.innerHTML = "<p>Carregando notícias por tópico...</p>";
  try {
    // exemplo: busca 'tecnologia' como fallback; você pode mapear TOPICS se quiser
    const data = await apiFetch('tecnologia');
    const articles = data.articles || [];
    newsContainer.innerHTML = renderCardsHTML(articles);
  } catch (e) { /* mensagem já tratada em apiFetch */ }
}

// Função para buscar e renderizar um único tópico
async function fetchAndRenderSingle(topic) {
  newsContainer.innerHTML = `<p>Carregando: ${topic}...</p>`;
  try {
    const data = await apiFetch(topic);
    const articles = data.articles || [];
    newsContainer.innerHTML = renderCardsHTML(articles);
  } catch (e) { /* mensagem já tratada em apiFetch */ }
}

function updateDate() {
  const el = document.getElementById('current-date');
  if (!el) return;
  const now = new Date();
  const formatted = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  el.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  el.setAttribute('datetime', now.toISOString().slice(0,10));
}
updateDate();

// Render de cards (retorna HTML) — agora com botões de joinha/negativo e estado salvo
function storageKey(url){ return 'news_reaction_' + encodeURIComponent(url); }
function getStored(url){ 
  try { return JSON.parse(localStorage.getItem(storageKey(url))) || {likes:0,dislikes:0,choice:null}; }
  catch(e){ return {likes:0,dislikes:0,choice:null}; }
}
function saveStored(url,obj){ localStorage.setItem(storageKey(url), JSON.stringify(obj)); }

function renderCardsHTML(articles) {
  if (!articles || articles.length === 0) {
    return `<p>Nenhuma notícia encontrada.</p>`;
  }
  return articles.map(article => {
    const key = article.url || ('u_' + Math.random().toString(36).slice(2));
    const s = getStored(key);
    return `
      <div class="news-card" data-url="${key}">
        <img src="${article.urlToImage || 'https://via.placeholder.com/400x200'}" alt="Imagem da notícia">
        <div class="news-content">
          <h2>${article.title}</h2>
          <p>${article.description || "Sem descrição disponível."}</p>

          <div class="news-actions">
            <button class="reaction-btn like-btn ${s.choice==='like' ? 'active' : ''}" data-url="${key}" aria-pressed="${s.choice==='like'}">👍 <span class="reaction-count like-count">${s.likes}</span></button>

            <button class="reaction-btn dislike-btn ${s.choice==='dislike' ? 'active' : ''}" data-url="${key}" aria-pressed="${s.choice==='dislike'}">👎 <span class="reaction-count dislike-count">${s.dislikes}</span></button>

            <a href="${article.url}" target="_blank" class="read-link">Ler mais →</a>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// Delegação: tratar clique em joinha/negativo
newsContainer.addEventListener('click', (e) => {
  const btn = e.target.closest('.reaction-btn');
  if (!btn) return;
  const key = btn.dataset.url;
  const card = btn.closest('.news-card');
  const likeBtn = card.querySelector('.like-btn');
  const dislikeBtn = card.querySelector('.dislike-btn');
  const data = getStored(key);

  if (btn.classList.contains('like-btn')) {
    if (data.choice === 'like') {
      data.likes = Math.max(0, data.likes - 1);
      data.choice = null;
    } else {
      data.likes++;
      if (data.choice === 'dislike') data.dislikes = Math.max(0, data.dislikes - 1);
      data.choice = 'like';
    }
  } else {
    if (data.choice === 'dislike') {
      data.dislikes = Math.max(0, data.dislikes - 1);
      data.choice = null;
    } else {
      data.dislikes++;
      if (data.choice === 'like') data.likes = Math.max(0, data.likes - 1);
      data.choice = 'dislike';
    }
  }

  saveStored(key, data);

  likeBtn.classList.toggle('active', data.choice === 'like');
  dislikeBtn.classList.toggle('active', data.choice === 'dislike');
  likeBtn.setAttribute('aria-pressed', data.choice === 'like');
  dislikeBtn.setAttribute('aria-pressed', data.choice === 'dislike');

  card.querySelector('.like-count').textContent = data.likes;
  card.querySelector('.dislike-count').textContent = data.dislikes;
});

