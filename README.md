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

1. A app é uma página só: `fonte/compras-hoje.html` (CSS, HTML e JS juntos). Edita-se diretamente.
   Até 28 nov era montada a partir de `compras-hoje.v7.html` e de 6 scripts `splice_*.py`, que trocavam pedaços de texto;
   ficaram em `fonte/antigo/` só para consulta. Não voltar a correr essa cadeia: apagava as mudanças feitas depois.
2. `fonte/pwa/montar_pwa.py` junta a página, `ligacao.js` (entrada, base de dados e leitura), `ecra.js` (ecrã do iPhone), `supabase.js`, `sw.js` e o manifesto numa pasta `site/`.
3. Publicar o conteúdo de `site/` no ramo `gh-pages`.

`ligacao.js` faz o papel do `window.claude` da versão que corria no Claude (`use("db")` e `use("sample")`), por isso o resto da app é igual nas duas. Também:

- **Sem rede:** cada mudança aparece logo no ecrã; se a rede falhar, fica numa fila no telemóvel (`compras.fila`) e segue pela ordem quando a rede voltar. Se o Supabase a recusar, é largada e a app lê outra vez o que lá está. A app recebe o evento `cs-fila` e avisa.
- **Quem mudou:** cada escrita leva `_por` (email da conta) e `_em` (hora); as folhas mostram «Mudado por … às …».
- **Erros:** o que falhar no iPhone fica em `config/_erros` (os últimos 40), com a versão e o separador.

`ecra.js` contorna um erro do iPhone (iOS 26 e 27): depois de o teclado fechar, o que está fixo no ecrã (a barra de baixo, a faixa de cima, as folhas) pode ficar desalinhado, com a barra a meio do ecrã. Esconde a barra enquanto o teclado está aberto, pede ao iPhone para medir o ecrã outra vez e, se não chegar, compensa com o `visualViewport`. Guarda um registo pequeno em `config/_ecra` (os documentos começados por `_` ficam fora da app). Teste: `fonte/teste/ecra-teste.js`.

## Testes

Em `fonte/teste/` (Playwright, com `supabase-mock.js` no lugar do Supabase): `pwa-teste.js` (entrada, lista, stock, faturas, sem rede), `ecra-teste.js` e `topo-teste.js` (ecrã do iPhone), `ficha-teste.js` (ficha de prova e resultados), `ny-teste.js` (receita de Nova Iorque), `cal-teste.js` (avisos no calendário), `lista-teste.js` (carrinho recolhido, nome, partilhar, arquivo), `fila-teste.js` (gravar sem rede), `stock-teste.js` (nomes curtos, mínimo, prazo, preço nas fotos), `extras-teste.js` (quem mudou, exportar, registo de erros), `ensaio-teste.js` (lotes marcados como ensaio, que recomeçam do zero e ficam em `config/ensaios`; «Ao abrir» na ficha) e `naofeita-teste.js` (prova marcada como «Não feita», em `provas[d].naoFeita`: sai da agenda, dos avisos e das contas de provadas; desfazer; resultados e exportar). O `cal-teste.js` corre com o relógio parado a 28 nov às 20:00, para as provas dos dados reais ainda estarem por fazer; o `naofeita-teste.js` a 11 dez às 18:05 (opção `relogio` do `apoio.js`). Todos menos `pwa-teste.js`, `ecra-teste.js` e `topo-teste.js` usam uma cópia dos dados reais, `dados-reais.json`, que fica fora do repositório (o repositório é público); `apoio.js` tem o arranque comum.
