# Favoritei Tudo · links na bio

Site de links da Favoritei Tudo: cada coleção (um vídeo ou tema) com seus produtos da Shopee, busca, filtro por coleção, "achadinho do dia" em destaque e contador de cliques. Os dados ficam no Supabase, e você edita tudo pelo painel em `/admin`.

## Arquivos

| arquivo | o que é |
| --- | --- |
| `index.html`, `app.js`, `style.css` | o site público |
| `admin.html`, `admin.js` | o painel (login, produtos, coleções, fotos) |
| `config.js` | onde entram a URL e a chave pública do Supabase |
| `dados-exemplo.js` | produtos mostrados enquanto o Supabase não está configurado |
| `supabase/schema.sql` | tabelas, regras de segurança, bucket de fotos e conteúdo inicial |
| `img/` | ícone, estampa, sticker e fotos iniciais |

## Como colocar no ar (uma vez só)

1. **Supabase:** crie um projeto em supabase.com. Abra o **SQL Editor**, cole todo o `supabase/schema.sql` e clique em **Run**.
2. **Seu login do painel:** em **Authentication → Users → Add user**, crie o seu usuário (e-mail e senha). Depois, em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**, para ninguém mais conseguir criar conta.
3. **Chaves:** em **Project Settings → API**, copie a **Project URL** e a chave **anon public** para o `config.js`. A anon key pode ficar no site: quem protege os dados são as regras do schema (visitante só lê e conta clique).
4. **Vercel:** em vercel.com, **Add New → Project**, importe este repositório do GitHub e clique em **Deploy**. Não precisa de configuração de build: é um site estático.
5. Pronto: o link da Vercel vai na bio. Para editar, abra `seu-site.vercel.app/admin`.

## No dia a dia

- Vídeo novo → no painel, crie uma **coleção** com o nome do vídeo, depois adicione os produtos com link e foto.
- Marque um produto como **achadinho do dia** para ele aparecer em destaque no topo.
- **Ordem** menor aparece primeiro. Produtos com menos de 7 dias ganham a etiqueta "novo".
- O painel mostra quantos cliques cada produto teve.
