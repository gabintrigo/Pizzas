# Compras · Fogo & Sabor

App do iPhone para a lista de compras, o stock e os testes de massa do Fogo & Sabor.

- **Abrir:** https://gabintrigo.github.io/Pizzas/ no Safari → Partilhar → «Adicionar ao ecrã principal».
- **Entrar:** com a conta da app fogo-e-sabor (papéis admin, stock_manager ou socio).
- **Dados:** Supabase do Fogo & Sabor, tabela `cs_docs` (um documento por linha: itens, stock, passos, feitas, config).
- **Ler faturas e fotos:** função `compras-ler` no mesmo Supabase (Claude API, chave `ANTHROPIC_API_KEY` dos segredos).

## Ramos

- `gh-pages`: a app publicada (gerada, não editar à mão).
- `main`: este texto e a pasta `fonte/`.

## Como mudar e publicar

1. A página vem da versão base `fonte/compras-hoje.v7.html` e dos `splice_*.py`, por esta ordem:
   `cp compras-hoje.v7.html compras-hoje.html && python3 splice_cartoes.py && python3 splice_hoje.py && python3 splice_widgets.py && python3 splice_bento.py && python3 splice_skin.py && python3 splice_ux.py`
2. `fonte/pwa/montar_pwa.py` junta a página, `ligacao.js` (entrada, base de dados e leitura), `ecra.js` (ecrã do iPhone), `supabase.js`, `sw.js` e o manifesto numa pasta `site/`.
3. Publicar o conteúdo de `site/` no ramo `gh-pages`.

`ligacao.js` faz o papel do `window.claude` da versão que corria no Claude (`use("db")` e `use("sample")`), por isso o resto da app é igual nas duas.

`ecra.js` contorna um erro do iPhone (iOS 26 e 27): depois de o teclado fechar, o que está fixo no ecrã (a barra de baixo, a faixa de cima, as folhas) pode ficar desalinhado, com a barra a meio do ecrã. Esconde a barra enquanto o teclado está aberto, pede ao iPhone para medir o ecrã outra vez e, se não chegar, compensa com o `visualViewport`. Guarda um registo pequeno em `config/_ecra` (os documentos começados por `_` ficam fora da app). Teste: `fonte/teste/ecra-teste.js`.
