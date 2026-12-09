(() => {
  const C = window.FT_CONFIG || {};
  const temSupabase = C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase;
  const db = temSupabase ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkSeguro = (u) => (/^https?:\/\//i.test(u || '') ? u : '#');
  const fotoSegura = (u) => (/^(https?:\/\/|\/img\/)/i.test(u || '') ? u : '');
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const NOVO_DIAS = 7;


  const luzes = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M8 34 Q60 74 112 34" fill="none" stroke="currentColor" stroke-width="2"/>' +
    [[20, 44], [40, 54], [60, 57], [80, 54], [100, 44]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y + 10}" rx="6" ry="9" fill="${['#F4A9BD', '#C72F52', '#FFF8ED'][i % 3]}"/>`).join('') +
    '<path d="M8 74 Q60 114 112 74" fill="none" stroke="currentColor" stroke-width="2"/>' +
    [[25, 86], [50, 96], [75, 96], [100, 86]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y + 10}" rx="6" ry="9" fill="${['#FFF8ED', '#C72F52'][i % 2]}"/>`).join('') + '</svg>';
  const iconeCopiar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>';

  let secoes = [], produtos = [], filtro = 'todos';

  async function carregar() {
    if (db) {
      const [s, p] = await Promise.all([
        db.from('secoes').select('*').eq('ativo', true).order('ordem'),
        db.from('produtos').select('*').eq('ativo', true).order('ordem')
      ]);
      if (!s.error && !p.error && p.data.length) { secoes = s.data; produtos = p.data; return; }
      if (s.error || p.error) console.warn('Supabase indisponível, usando a lista do site', s.error || p.error);
    }
    secoes = window.FT_EXEMPLO.secoes; produtos = window.FT_EXEMPLO.produtos;
  }

  const ehNovo = (p) => p.criado_em && (Date.now() - new Date(p.criado_em)) / 864e5 < NOVO_DIAS;
  const foto = (p, cls) => fotoSegura(p.foto_url)
    ? `<img class="${cls}" src="${esc(fotoSegura(p.foto_url))}" alt="${esc(p.nome)}" loading="lazy">`
    : `<div class="sem ${cls === 'foto' ? '' : cls}">${luzes}</div>`;

  function desenhar() {
    // destaque
    const d = produtos.find((p) => p.destaque);
    const dz = $('destaque');
    if (d) {
      dz.hidden = false; dz.href = linkSeguro(d.link); dz.target = '_blank'; dz.rel = 'noopener'; dz.dataset.id = d.id;
      dz.innerHTML = `${foto(d, '')}<div><small>achadinho do dia ♡</small><b>${esc(d.nome)}</b><span class="ir">quero ♡</span></div>`;
    } else dz.hidden = true;

    // chips
    $('chips').innerHTML = [{ id: 'todos', titulo: 'Todos' }, ...secoes]
      .map((s) => `<button class="chip" type="button" data-f="${esc(s.id)}" aria-pressed="${s.id === filtro}">${esc(s.titulo)}</button>`).join('');

    // seções
    const html = secoes.map((s) => {
      const itens = produtos.filter((p) => p.secao_id === s.id);
      if (!itens.length) return '';
      return `<section class="sec" data-sec="${esc(s.id)}"><h2>${esc(s.titulo)}</h2>${s.subtitulo ? `<p class="sub">${esc(s.subtitulo)}</p>` : ''}<div class="grade">${
        itens.map((p, i) => `<article class="pol" data-busca="${esc(norm(p.nome + ' ' + s.titulo))}">${ehNovo(p) ? '<span class="novo">novo</span>' : ''}${foto(p, 'foto')}<p class="n">nº ${i + 1}</p><p class="nome">${esc(p.nome)}</p><div class="acoes"><a class="quero" href="${esc(linkSeguro(p.link))}" target="_blank" rel="noopener" data-id="${esc(p.id)}">quero ♡</a><button class="cp" type="button" data-link="${esc(linkSeguro(p.link))}" aria-label="Copiar link de ${esc(p.nome)}">${iconeCopiar}</button></div></article>`).join('')
      }</div></section>`;
    }).join('');
    $('lista').innerHTML = html || '<p class="carregando">em breve, novos achadinhos ♡</p>';
    aplicarFiltro();
  }

  function aplicarFiltro() {
    const v = norm($('q').value.trim());
    let total = 0;
    document.querySelectorAll('.sec').forEach((sec) => {
      const naSecao = filtro === 'todos' || sec.dataset.sec === filtro;
      let n = 0;
      sec.querySelectorAll('.pol').forEach((p) => { const ok = naSecao && (!v || p.dataset.busca.includes(v)); p.style.display = ok ? '' : 'none'; if (ok) n++; });
      sec.style.display = n ? '' : 'none'; total += n;
    });
    $('vazio').style.display = total || !produtos.length ? 'none' : 'block';
    document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === filtro));
  }

  let tm;
  function avisar(txt) { const a = $('aviso'); a.textContent = txt; a.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => a.classList.remove('on'), 2200); }
  function contarClique(id) { if (db && id) db.rpc('registrar_clique', { produto: id }).then(() => {}, () => {}); }

  $('q').addEventListener('input', aplicarFiltro);
  $('chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; filtro = b.dataset.f; aplicarFiltro(); });
  document.addEventListener('click', async (e) => {
    const q = e.target.closest('.quero, #destaque'); if (q) contarClique(q.dataset.id);
    const b = e.target.closest('.cp'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.link); avisar('link copiado ♡'); } catch { avisar(b.dataset.link); }
  });

  carregar().then(desenhar).catch(() => {
    $('lista').innerHTML = '<p class="carregando">não consegui carregar os achadinhos agora. Tenta de novo em instantes ♡</p>';
  });
})();
