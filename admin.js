(() => {
  const C = window.FT_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || !window.supabase) { $('semConfig').hidden = false; return; }
  const db = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  let secoes = [], produtos = [];

  async function sessao() {
    const { data } = await db.auth.getSession();
    $('entrar').hidden = !!data.session; $('app').hidden = !data.session;
    if (data.session) recarregar();
  }

  $('fLogin').addEventListener('submit', async (e) => {
    e.preventDefault(); $('msgLogin').textContent = 'entrando…';
    const { error } = await db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('senha').value });
    $('msgLogin').textContent = error ? 'E-mail ou senha não conferem.' : '';
    if (!error) sessao();
  });
  $('sair').addEventListener('click', async () => { await db.auth.signOut(); sessao(); });

  async function recarregar() {
    const [s, p] = await Promise.all([db.from('secoes').select('*').order('ordem'), db.from('produtos').select('*').order('ordem')]);
    secoes = s.data || []; produtos = p.data || [];
    $('psec').innerHTML = secoes.map((x) => `<option value="${esc(x.id)}">${esc(x.titulo)}</option>`).join('');
    $('listaAdmin').innerHTML = secoes.map((x) => `
      <h3 style="margin:14px 0 4px;font:700 18px Quicksand">${esc(x.titulo)} ${x.ativo ? '' : '<span class="tag">oculta</span>'}
        <button class="btn leve" style="min-height:34px;padding:0 12px;margin-left:6px" data-edsec="${esc(x.id)}">editar</button>
        <button class="btn leve" style="min-height:34px;padding:0 12px" data-ocsec="${esc(x.id)}">${x.ativo ? 'ocultar' : 'mostrar'}</button></h3>
      ${produtos.filter((p) => p.secao_id === x.id).map((p) => `
        <div class="item">${p.foto_url ? `<img src="${esc(p.foto_url)}" alt="">` : '<div class="ph"></div>'}
          <div><b>${esc(p.nome)}${p.destaque ? '<span class="tag">destaque</span>' : ''}${p.ativo ? '' : '<span class="tag">oculto</span>'}</b><small>${p.cliques} cliques · ordem ${p.ordem}</small></div>
          <div class="acts"><button class="btn leve" style="min-height:36px;padding:0 12px" data-ed="${esc(p.id)}">editar</button><button class="btn leve" style="min-height:36px;padding:0 12px" data-del="${esc(p.id)}">apagar</button></div>
        </div>`).join('') || '<p style="color:var(--suave)">nenhum produto ainda</p>'}`).join('') || '<p>Crie a primeira coleção acima.</p>';
  }

  function limpar() { $('fProd').reset(); $('pid').value = ''; $('pativo').checked = true; $('tituloForm').textContent = 'Novo produto'; }
  $('limpar').addEventListener('click', limpar);
  $('limparSec').addEventListener('click', () => { $('fSec').reset(); $('sid').value = ''; });

  async function enviarFoto(arq) {
    const ext = (arq.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const nome = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from('fotos').upload(nome, arq, { cacheControl: '31536000', contentType: arq.type });
    if (error) throw error;
    return db.storage.from('fotos').getPublicUrl(nome).data.publicUrl;
  }

  $('fProd').addEventListener('submit', async (e) => {
    e.preventDefault(); $('msgProd').textContent = 'salvando…';
    try {
      const reg = { nome: $('pnome').value.trim(), link: $('plink').value.trim(), secao_id: $('psec').value || null,
        ordem: +$('pordem').value || 0, destaque: $('pdest').checked, ativo: $('pativo').checked };
      if (!/^https?:\/\//i.test(reg.link)) throw new Error('O link precisa começar com https://');
      if ($('pfoto').files[0]) reg.foto_url = await enviarFoto($('pfoto').files[0]);
      if (reg.destaque) await db.from('produtos').update({ destaque: false }).eq('destaque', true);
      const id = $('pid').value;
      const { error } = id ? await db.from('produtos').update(reg).eq('id', id) : await db.from('produtos').insert(reg);
      if (error) throw error;
      $('msgProd').textContent = 'salvo ♡'; limpar(); recarregar();
    } catch (err) { $('msgProd').textContent = 'não deu certo: ' + (err.message || err); }
  });

  $('fSec').addEventListener('submit', async (e) => {
    e.preventDefault();
    const reg = { titulo: $('stit').value.trim(), subtitulo: $('ssub').value.trim() || null, ordem: +$('sordem').value || 0 };
    const id = $('sid').value;
    const { error } = id ? await db.from('secoes').update(reg).eq('id', id) : await db.from('secoes').insert(reg);
    $('msgSec').textContent = error ? 'não deu certo: ' + error.message : 'salvo ♡';
    if (!error) { $('fSec').reset(); $('sid').value = ''; recarregar(); }
  });

  $('listaAdmin').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ed) {
      const p = produtos.find((x) => x.id === b.dataset.ed);
      $('pid').value = p.id; $('pnome').value = p.nome; $('plink').value = p.link; $('psec').value = p.secao_id || '';
      $('pordem').value = p.ordem; $('pdest').checked = p.destaque; $('pativo').checked = p.ativo;
      $('tituloForm').textContent = 'Editando: ' + p.nome; window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (b.dataset.del) {
      const p = produtos.find((x) => x.id === b.dataset.del);
      if (!confirm(`Apagar "${p.nome}" do site? Isso não dá pra desfazer.`)) return;
      await db.from('produtos').delete().eq('id', p.id); recarregar();
    }
    if (b.dataset.edsec) {
      const s = secoes.find((x) => x.id === b.dataset.edsec);
      $('sid').value = s.id; $('stit').value = s.titulo; $('ssub').value = s.subtitulo || ''; $('sordem').value = s.ordem;
      $('fSec').scrollIntoView({ behavior: 'smooth' });
    }
    if (b.dataset.ocsec) {
      const s = secoes.find((x) => x.id === b.dataset.ocsec);
      await db.from('secoes').update({ ativo: !s.ativo }).eq('id', s.id); recarregar();
    }
  });

  db.auth.onAuthStateChange(() => {});
  sessao();
})();
