# Base de conhecimento — Dashboard do Projeto Integrador II (IFSC Garopaba)

Leia este arquivo antes de alterar qualquer coisa neste repositório. Ele vale para qualquer
assistente de IA (Claude, Antigravity/Gemini, Copilot, Cursor) e para pessoas. Ao concluir uma
mudança relevante, atualize as seções "Decisões" e "Pendências" no fim do arquivo.

## O que é

Dashboard público da unidade curricular Projeto Integrador II (Técnico em Informática, turma
INF-2024), usado pelos docentes para acompanhar os projetos dos grupos e pelos estudantes para
registrar avanços.

- Site: https://chameoandre.github.io/TEC-INF-UC-projeto-integrador-II/2026-2/
- Repositório: `chameoandre/TEC-INF-UC-projeto-integrador-II` (GitHub Pages, branch `main`)
- Docentes: André Moraes, Karyna Landra, Nauber Gavski
- O semestre ativo é `2026-2/`. As pastas `2020-2/`, `2021-1/` e `2026-1/` são acervo: não mexa.

## Arquitetura

```
Navegador (GitHub Pages, estático)
  │  leitura: GET  → Apps Script  → JSON {projetos, registros}
  │  escrita: POST → Apps Script, com o token de login Google do usuário
  ▼
Apps Script (roda com a conta dona da planilha)
  │  confere o token com o Google, identifica o e-mail, verifica a permissão, grava
  ├─ Planilha de projetos (pública, somente leitura pelo link) — aba "Visao-geral"
  └─ Planilha de controle (privada) — abas "membros", "registros", "alteracoes"
```

Não há servidor próprio nem banco de dados. Tudo o que está no repositório é público.
A segurança está inteira no Apps Script: o navegador nunca escreve na planilha.

### Três fontes de dados, em ordem de preferência

1. **API (Apps Script)**: usada quando `apiUrl` está preenchido em `pi2-config.js`.
2. **CSV público da planilha**: reserva quando a API falha. Só traz os projetos, sem registros.
3. **Cópia embutida** (`const projectsData` dentro do `index.html`): reserva final, regravada
   duas vezes por dia pela GitHub Action.

## Mapa de arquivos

| Arquivo | Papel |
| --- | --- |
| `index.html` (raiz) | Redireciona para `2026-2/`. |
| `2026-2/index.html` | Página única do dashboard: CSS, abas, aulas e os templates dos cards. Gerada originalmente no Antigravity. Contém a cópia embutida dos dados. |
| `2026-2/pi2-live.js` | Camada dinâmica: leitura ao vivo, login Google, modais, linha do tempo, painel docente, Raio-X calculado, contadores. |
| `2026-2/pi2-notas.js` | Painel de notas dos docentes e tela "Minhas notas" dos alunos. Depende de `PI2.interno`, exposto pelo `pi2-live.js`. |
| `2026-2/pi2-grade.js` | Grade modular de avaliações em 5 blocos ponderados (N1 Projeto, N2 Banca, N3 COTB/JEMS, N4 Pontualidade, N5 Pares), submissão de ID/comprovante JEMS pelos grupos e avaliação sigilosa entre integrantes. Depende de `PI2.interno`. |
| `2026-2/pi2-apresentacoes.js` | Quadro de inscrição das apresentações finais, no topo da aba Demandas (`#pi2-apresentacoes`). Depende de `PI2.interno` e de `PI2.apresentacoes`, que vem no `GET`. |
| `2026-2/pi2-paraninfo.js` | Questionário do paraninfo (formatura INF-2024): faixa no topo da aba Projetos (`#pi2-paraninfo`), formulário dos alunos e tela de respostas visível só ao prof. André. Depende de `PI2.interno`. |
| `formatura/index.html` | Página independente para servidores do IFSC (contas @ifsc.edu.br) deixarem um recado positivo sobre cada formando da INF-2024, usado nas cartas do paraninfo. Usa o login e o `pi2-config.js` do dashboard. Nenhum nome de estudante no arquivo: a lista vem do servidor depois do login. |
| `2026-2/pi2-live.css` | Estilos das duas camadas acima. Usa as variáveis de tema do `index.html`. |
| `2026-2/pi2-config.js` | URL da API e ID do cliente OAuth. São valores públicos. |
| `2026-2/privacidade.html` | Política de privacidade exigida pelo Google para o login. |
| `2026-2/dashboard-pi2-2026.html` | Só redireciona para `index.html` (endereço antigo). |
| `apps-script/Code.gs` | Backend. **Cópia de referência**: o que roda é o que está colado no editor do Apps Script. |
| `apps-script/README-IMPLANTACAO.md` | Passo a passo de implantação e republicação. |
| `scripts/sync_sheet.py` | Regrava a cópia embutida a partir do CSV da planilha. |
| `.github/workflows/sync-sheet.yml` | Roda o script às 06h e 18h (BRT) e faz commit em `2026-2/`. |

## Como o `pi2-live.js` se encaixa no `index.html`

O `index.html` define funções globais (`renderProjects`, `renderAuditTable`, `openModal`,
`switchTab`, `showToast`) e a constante `projectsData`. O `pi2-live.js` não reescreve esses
templates; ele:

- mantém `PI2.bruto` (dados sem escape) e regrava `projectsData` com tudo **escapado**;
- envolve `renderProjects` e `openModal` para acrescentar botões, selo de recência e linha do tempo;
- substitui `liveSyncFromSheet` por `PI2.sincronizar`;
- desenha o bloco `#pi2-raiox` no topo da aba Raio-X e recalcula contadores e KPIs.

Consequência: os templates do `index.html` podem inserir `${p.campo}` direto, porque os valores
já chegam escapados. Código novo que leia de `PI2.bruto` ou de `PI2.registros` **precisa** passar
por `esc()` e `urlSegura()`.

## Planilha de projetos (aba `Visao-geral`)

Cada projeto é uma linha cujo primeiro campo é o número do projeto. Colunas, a partir de A:

| Col. | Campo | Col. | Campo |
| --- | --- | --- | --- |
| A | ID | N–O | Exp 3: título, resultados |
| B | Projeto | P–Q | Exp 4: título, resultados |
| C | Integrantes | R | Paper 1 [SEPEI] |
| D | Objetivo | S | Paper 2 [SNCT] |
| E | Repositório GitHub | T | Paper 3 |
| F | Relatório (link de leitura do Overleaf) | U | Paper 4 [COTB] |
| G | Diagrama (Canva) | V | Avanços |
| H | Pitch em vídeo | W | Próximos passos |
| I | Trabalhos relacionados | X | Dificuldades |
| J–K | Exp 1: título, resultados | Y | Tecnologias |
| L–M | Exp 2: título, resultados | Z | Observações |

Mudar a ordem das colunas quebra a leitura. A conversão linha → projeto existe em **três
lugares que precisam ficar iguais**:

- `linhasParaProjetos()` em `2026-2/pi2-live.js`
- `linhasParaProjetos()` em `apps-script/Code.gs` (bloco idêntico, entre os marcadores `//<linhasParaProjetos>`)
- `parse_projects()` em `scripts/sync_sheet.py`

O projeto #11 (plano individual) não tem linha na planilha. Ele vive em `PROJETO_INDIVIDUAL`
no `sync_sheet.py` e é preservado no navegador por ter `isDomiciliar: true`.

## Backend (`apps-script/Code.gs`)

- `GET` → dados públicos: projetos e registros visíveis. Nunca devolve e-mail; o autor sai como
  primeiro nome + inicial do sobrenome.
- `POST` com `{acao, idToken, ...}`. O corpo vai como `text/plain` para evitar a pré-verificação
  CORS, que o Apps Script não responde. Não troque para `application/json`.

| Ação | Quem pode | O que faz |
| --- | --- | --- |
| `whoami` | qualquer login | Devolve papel, projetos e situação do usuário. |
| `solicitarAcesso` | conta de domínio permitido | Cria pedido pendente para um projeto. |
| `registrar` | integrante do projeto, docente | Grava um avanço e espelha na coluna V (e W/X se informados). |
| `atualizarFicha` | integrante do projeto, docente | Altera campos da ficha; guarda valor anterior em `alteracoes`. |
| `painel`, `decidirAcesso`, `salvarMembro` | docente | Gestão de acessos. |
| `devolutiva`, `ocultar` | docente | Comentário docente e ocultação de registro. |
| `salvarLink`, `removerLink`, `linksProjeto` | integrante do projeto, docente | Links extras do projeto (aba `links` da planilha de controle; até 12 por projeto). **Link de aluno nasce `pendente` e só entra no `GET` público depois de aprovado**; o de docente entra direto. Aluno não edita link existente: remove e inclui outro. Remover só marca como removido. |
| `decidirLink` | docente | Aprova ou recusa um link pendente. `whoami` e `painel` devolvem `usuario.pendencias` (acessos e links aguardando), usado no contador do botão "Painel docente". |
| `notasPainel`, `salvarPesos`, `salvarQuesito`, `lancarNota`, `salvarAlunos`, `importarAlunos`, `publicarNotas`, `abrirPares`, `salvarRegra` | docente | Painel de notas (ver seção "Notas"). Cada uma devolve o estado completo já recalculado. |
| `minhasNotas`, `avaliarParticipacao` | aluno ligado à lista da turma | Notas publicadas do próprio aluno; e a avaliação de participação dele e dos colegas nas atividades abertas. |
| `criarDemanda`, `concluirDemanda`, `removerDemanda`, `alterarPrazoDemanda`, `notificarDemanda` | docente (concluir também pelo aluno do grupo) | Gestão de demandas, checkpoints, prorrogação de prazos, reenvio de lembretes e disparo de comunicados por e-mail. |
| `salvarAvaliacao` | docente | Rubricas formativas e notas pedagógicas por projeto. |
| `inscreverApresentacao`, `cancelarApresentacao` | integrante do grupo (até o prazo), docente (a qualquer momento) | Vaga na apresentação final (aba `apresentacoes`: uma linha por grupo). Recusa vaga já ocupada, dentro de `comTrava_`. Trocar de vaga libera a anterior. O #11 não ocupa vaga. Datas, prazo e vagas ficam em `APRESENTACOES`, no topo do `Code.gs`. O `GET` devolve `apresentacoes` só com vaga e número do grupo. |

| `meuParaninfo`, `responderParaninfo` | qualquer login que não seja docente, até `PARANINFO.PRAZO` | Questionário do paraninfo (aba privada `paraninfo`, uma linha por e-mail; regravar substitui). `situacao` = `respondeu` ou `prefere_nao`. |
| `paraninfoRespostas` | só `PARANINFO.LEITORES` (prof. André) | Todas as respostas + alunos ativos da aba `membros` que ainda não responderam. Nunca vai no `GET`. |

| `servidoresInicio`, `salvarRelatoServidor` | contas `@ifsc.edu.br` (servidores) e `CONFIG.DOCENTES`, até `SERVIDORES.PRAZO` | Lista de formandos (aba privada `formandos`), os próprios recados e gravação/edição de um recado por formando (aba `servidores_relatos`; texto vazio remove). Contas `@aluno.ifsc.edu.br` são recusadas. |
| `relatosServidores` | só `PARANINFO.LEITORES` | Todos os recados, com autoria e vínculo. Nunca vai no `GET`. |

Papéis: `docente` (lista `CONFIG.DOCENTES` ou aba `membros`), `aluno` (aba `membros`, situação
`ativo`, com os números dos projetos). Alunos só alteram os campos de `CAMPOS_ALUNO`.

### Notificações por E-mail (GmailApp) & Diagnóstico

Disparo de e-mails em tempo real via `GmailApp.sendEmail` para avisos de novas demandas, lembretes de prazos e comunicados:
- **Conta Remetente**: Todos os e-mails são disparados pela conta Google proprietária da implantação do Apps Script (`chameoandre@gmail.com`) e ficam registrados exclusivamente na pasta **Enviados** dessa conta.
- **Autorização OAuth**: A funcionalidade requer permissão do escopo do Gmail (`https://www.googleapis.com/auth/gmail.send`). Se não autorizado, as chamadas falham silenciosamente no bloco `try/catch`. Para forçar a tela de consentimento de segurança do Google, execute manualmente a função `diagnosticoEnvioEmail()` no editor do Apps Script.
- **Destinatários Ativos**: O script consulta exclusivamente a aba `membros` da planilha privada de controle (`PI2-2026 — controle de acessos e registros (PRIVADO)`), filtrando por `status == 'ativo'` e pelo projeto da demanda (ou todos se `*`). Se a aba estiver vazia, nenhum e-mail é disparado.
- **Padrão Visual dos E-mails (Template HTML Responsivo - Padrão TCC / Marília)**:
  - Todo envio utiliza `GmailApp.sendEmail` com `htmlBody` renderizado pela função `montarHtmlEmailDemanda_`.
  - Design em card moderno (`max-width: 650px`, bordas arredondadas `12px`, sombras suaves e tipografia moderna).
  - Cabeçalhos temáticos coloridos com branding institucional do IFSC Garopaba:
    - *Verde IFSC (`#16a34a`)* para Novas Demandas;
    - *Âmbar (`#d97706`)* para Lembretes e Alertas de Prazos;
    - *Azul Oceano (`#0284c7`)* para Atualizações e Prorrogações de Prazos;
    - *Roxo (`#7c3aed`)* para Comunicados e Esclarecimentos da Equipe Docente.
  - Caixas dedicadas com bordas esquerdas reforçadas para **Metadados da Meta**, **Critérios de Aceite & Rubrica Formativa**, **Orientações Técnicas** e **Mensagens Exclusivas dos Orientadores**.
  - Botão de ação central com link direto e destacado para o dashboard público (`https://chameoandre.github.io/TEC-INF-UC-projeto-integrador-II/2026-2/`).
  - Rodapé institucional formal com assinatura dos três docentes da unidade curricular.
- **Rotinas Administrativas Úteis no Editor**:
  - `diagnosticoEnvioEmail`: Inspeciona a aba `membros`, lista a contagem de e-mails ativos, força a autorização do Gmail e envia e-mail de prova para o docente.
  - `importarTurmaSIGAA`: Cadastra/sincroniza em lote os 33 alunos da turma INF-2024 vinculados aos seus respectivos projetos (1 a 11).
  - `reenviarEmailUltimaDemanda`: Reenvia a notificação da última demanda cadastrada com o novo layout HTML para todos os membros ativos.

### Notas

Abas na planilha de controle: `quesitos` (avaliações, peso, prazo, grupo/individual, publicada),
`alunos` (lista da turma, e-mail do login, participação, frequência), `notas` (um lançamento por
avaliação e alvo; o alvo é `P<projeto>` ou `A<id do aluno>`), `config` (pesos e publicação da nota
final) e `notas_historico`. As abas são criadas sozinhas no primeiro uso.

Nota final do aluno = média ponderada de quatro componentes, com pesos que somam 100:

- **Entregas**: média ponderada das avaliações ativas. Em avaliação de grupo, a nota do aluno é a
  nota do grupo × fator de participação dele **naquela atividade**; em avaliação individual, é a nota do aluno.
- **Participação**: 0 a 10, por aluno: o valor fixado na aba Alunos ou, se vazio, a média das participações por atividade.
- **Frequência**: percentual de presença ÷ 10, por aluno.
- **Pontualidade**: 10 × (entregas marcadas "no prazo" ÷ entregas com situação marcada), pelo grupo.

Componente sem dado fica fora da conta (os pesos restantes são renormalizados) e a nota sai como
"parcial". "Não entregue" sem nota digitada vale zero. **Todo o cálculo é feito no servidor**
(`calcularAluno_`); o `pi2-notas.js` só exibe. Não duplique a fórmula no navegador.

Participação por atividade (abas `participacao` e `avaliacoes_pares`):

- O docente abre a avaliação de uma atividade; cada aluno dá 0 a 10 para si e para cada colega do
  grupo (`avaliarParticipacao`). O aluno só enxerga o que ele mesmo informou.
- **O que os alunos informam é só referência.** A nota muda apenas com a participação que o
  docente grava (coluna "Vale" do editor, enviada junto com `lancarNota`). Sem valor gravado, o fator é 1.
- A conversão participação → fator é configurável (`salvarRegra`): `faixas` (padrão: 8 a 10 mantém,
  5 a 7 vale 80%, abaixo de 5 vale 50%, zero zera), `proporcional` ou `amortecida`. Ver `fatorParticipacao_`.
- Publicar a avaliação fecha a coleta dos alunos.

Publicação: cada avaliação tem o seu "publicada", e a nota final (com participação, frequência e
pontualidade) tem um interruptor próprio. Antes disso `minhasNotas` não devolve nada.

**Depois de alterar o `Code.gs`**, o dono precisa colar o código no editor do Apps Script e
republicar: Implantar → Gerenciar implantações → lápis → Nova versão. A URL não muda. Um push
no GitHub **não** atualiza o backend.

## Regras que não podem ser quebradas

1. **Nenhum segredo no repositório.** Ele é público. O ID do cliente OAuth e a URL `/exec` são
   públicos por natureza; a "chave secreta do cliente" não é usada e nunca deve aparecer aqui.
2. **Nenhuma escrita direta do navegador na planilha.** Toda gravação passa pelo Apps Script,
   com token conferido no servidor. Não confie em nada que o navegador afirme sobre quem é o usuário.
3. **Todo texto externo é escapado** antes de entrar no HTML, e todo link passa por `urlSegura()`.
   Qualquer campo preenchido por aluno pode conter HTML, de propósito ou por acidente.
4. **E-mails de alunos só na planilha de controle.** Nunca em arquivos do repositório, nem na
   resposta do `GET`.
5. **Sem dados de saúde ou outros dados sensíveis** de estudantes em páginas, código ou commits.
   Há menores de idade na turma.
6. **Não edite `const projectsData` à mão.** A Action regrava o bloco inteiro. Para mudar um dado,
   mude na planilha (ou em `PROJETO_INDIVIDUAL`, no caso do #11).
7. **Não envie logotipo nem peça escopos extras** na configuração OAuth do Google Cloud: isso
   obrigaria o app a passar por verificação do Google.
8. **Não regenere o `2026-2/index.html` a partir de uma versão antiga.** As linhas no fim do
   arquivo, `<script src="pi2-config.js">`, `<script src="pi2-live.js">`, `<script src="pi2-notas.js">` e `<script src="pi2-apresentacoes.js">`, e o
   `<link rel="stylesheet" href="pi2-live.css">` no `<head>` precisam continuar lá; sem elas o
   login, os modais e a leitura ao vivo somem. Também não recrie no `index.html` as funções
   `liveSyncFromSheet` e `parseCsvAndUpdate` nem o link "Planilha Oficial" do cabeçalho: foram
   removidos de propósito. O elemento `<div id="pi2-auth">` do cabeçalho é onde o login aparece.
   Teste rápido após qualquer edição grande: o botão de login ainda aparece no cabeçalho?
9. **Notas nunca saem no `GET` público nem ficam em arquivos do repositório.** Só por `POST`
   autenticado: tudo para docentes, e para o aluno apenas as próprias notas já publicadas.
10. **Permanência e Intocabilidade do Painel Central de Notas & Avaliações:**
    - O **Painel Central de Notas & Avaliações** (aba `tab-notas`, botão de navegação `Notas & Avaliações` na `nav-tabs-bar`, atalho dentro do `Painel Docente` e avaliação detalhada por rubricas) é uma funcionalidade nuclear e **permanente**.
    - É terminantemente proibido remover, omitir ou desvincular o painel de notas em futuras refatorações de `2026-2/index.html`, `2026-2/pi2-live.js` ou scripts de automação.
    - As chamadas `renderNotasTab()`, `filtrarTabelaNotas()` e a exportação em `window.PI2` devem ser preservadas em todos os ciclos de renderização e sincronização.

## Como testar (Bateria Obrigatória por Profundidade da Mudança)

**Regra para qualquer pessoa ou assistente de IA:** nenhum commit ou `push` em `2026-2/`, `apps-script/Code.gs` ou `scripts/` deve ser feito sem rodar o nível mínimo correspondente no script zero-dependências `scripts/verify_dashboard.js` (compatível com Node 12+ local e Node 20+ no CI). Todos os níveis automatizados rodam **100% em segundo plano (headless)**, sem abrir janelas na tela.

| Profundidade da mudança | Nível mínimo obrigatório | Comando | O que valida |
| --- | :---: | --- | --- |
| Texto, datas, links, CSS ou pequenos ajustes em `index.html` | **N1** | `node scripts/verify_dashboard.js --nivel=1` | Sintaxe JS (`index.html` inline, 5 `pi2-*.js`, `Code.gs`), balanço de tags HTML e chaves CSS, sintaxe de todos os `onclick`/`onchange`, invariantes do `AGENTS.md` (`#pi2-auth`, `#tab-notas`, scripts, abas), assets locais no disco, paridade `//<linhasParaProjetos>` e ausência de e-mails de alunos/segredos. |
| Alterações em `pi2-*.js`, cálculos de notas, parsers ou `sync_sheet.py` | **N2** | `node scripts/verify_dashboard.js --nivel=2` | Tudo do **N1** + contrato de `projectsData` (11 projetos + `#11` domiciliar), testes unitários de `esc()`, `urlSegura()`, `parseCotb()`, `linhasParaProjetos()`, 5 critérios da banca e `py_compile` de `scripts/sync_sheet.py`. |
| Mudanças de layout, novas abas/modais, fluxos de UI ou refatorações amplas em `index.html`/`pi2-*.js` | **N3** | `node scripts/verify_dashboard.js --nivel=3` | Tudo do **N1+N2** + smoke test E2E em **Chrome headless** (`--headless=new` via CDP nativo): zero `pageerror`/`console.error`, renderização dos 11 cards em `#projectsContainer`, clique/abertura das abas principais, links clicáveis, `openModal(1)`/`closeModal()`, tema claro/escuro e viewport mobile (`390px`). Também roda automaticamente no GitHub Actions (`.github/workflows/verify-dashboard.yml`) em todo `push`/`PR`. |
| Alteração e republicação do `apps-script/Code.gs` | **N4** | `node scripts/verify_dashboard.js --nivel=4` | Tudo do **N1+N2** + consulta `GET` ao endpoint `/exec` validando HTTP 200, `{"ok":true}`, lista de projetos e **zero vazamento de e-mails** na resposta pública. Após republicar nova versão no Apps Script, validar manualmente 1 fluxo autenticado com login Google. |

### Testes manuais complementares
- Página local: `python3 -m http.server 8000` dentro de `2026-2/` e abrir `http://localhost:8000` (login OAuth só funciona em origens autorizadas).
- Sincronização: `python3 scripts/sync_sheet.py` na raiz; conferir `git diff` de `2026-2/index.html` e rodar `--nivel=2`.
- Em mudanças visuais relevantes, conferir também visualmente em largura de celular (~390 px), nos temas claro e escuro.

## Git

- A Action faz commits em `main` duas vezes por dia. **Sempre `git pull --rebase` antes do push.**
- A pasta fica dentro do Google Drive. Arquivos `Icon` e `.DS_Store` são lixo do macOS e estão no `.gitignore`.
- Mensagens de commit em português, no padrão `tipo(escopo): descrição` (`feat`, `fix`, `chore`, `docs`).

- **15/12/2026 (Recados dos servidores para as cartas aos formandos)** — Nova página `formatura/index.html` (fora de `2026-2/`, por decisão do docente: pasta à parte no mesmo repositório) e ações `servidoresInicio`, `salvarRelatoServidor` e `relatosServidores` no `apps-script/Code.gs` (bloco `SERVIDORES`).
  - Professores e técnicos administrativos entram com a conta `@ifsc.edu.br` e deixam um ponto positivo ou característica marcante de quantos formandos quiserem (até 600 caracteres cada), com um campo opcional de vínculo (disciplina ou setor). Podem editar até o prazo, 17/12/2026 às 12h (formatura em 18/12).
  - A lista dos 33 formandos fica na aba privada `formandos` da planilha de controle (criada em 15/12) e só é entregue a servidores logados: o repositório não tem nomes.
  - Na carta, o recado é anônimo; o prof. André vê a autoria (botão "Ver todos os recados", só para `PARANINFO.LEITORES`).
  - Testes: lógica do backend executada em Node com planilha simulada (14 verificações) e página em Chrome headless com API simulada (16 verificações, inclusive 390 px). **Exige colar o `Code.gs` no Apps Script e publicar nova versão.**

- **15/12/2026 (Questionário do paraninfo — formatura INF-2024)** — Pedido do prof. André para o discurso de paraninfo e para cartas individuais aos formandos. `apps-script/Code.gs` (`PARANINFO`, `meuParaninfo_`, `responderParaninfo_`, `paraninfoRespostas_`), novo `2026-2/pi2-paraninfo.js?v=1.0`, `pi2-live.css?v=4.3`, `index.html` (`<div id="pi2-paraninfo">` antes do `#pi2-mural-atalho` e nova tag de script) e `scripts/verify_dashboard.js` (novo JS na lista e no invariante).
  - 5 perguntas curtas e opcionais (sonho; o que diria à família ou a quem te criou e nunca teve coragem; maior medo; o que espera do futuro; pessoa mais importante e por quê), até 600 caracteres cada, e o botão "Não me sinto à vontade para responder". Redação da pergunta 2 trocada de "pai e mãe" para "família, ou a quem te criou" para não excluir quem perdeu um dos pais ou foi criado por outra pessoa.
  - **Respostas identificadas** (as cartas são individuais), mas **lidas só pelo prof. André** (`PARANINFO.LEITORES`): Karyna e Nauber não veem a faixa nem as respostas. O formulário promete que nada será lido no discurso com o nome do aluno.
  - Prazo: 16/12/2026 às 23h59 (no servidor, `PARANINFO.PRAZO`; o JS só usa para exibir). Até lá o aluno pode revisar as respostas.
  - Qualquer conta Google não docente pode responder, mesmo sem vínculo na aba `membros`, para ninguém ficar de fora por causa do e-mail do SIGAA; a tela do professor marca "conta não vinculada".
  - Tela do professor: contadores, filtro, cartões por aluno, lista de quem preferiu não responder e de quem ainda não respondeu, "Copiar tudo como texto" e "Baixar planilha (.csv)" (gerada no navegador). **Exige colar o `Code.gs` no Apps Script e publicar nova versão.**

- **14/12/2026 (Inclusão manual dos links Pitch e Overleaf do Projeto #11 — Joel)** — Inseridos em `2026-2/pi2-live.js?v=4.7` (`FALLBACK_LINKS_PROJETO`), `scripts/sync_sheet.py` (`FALLBACK_LINKS` e `PROJETO_INDIVIDUAL`), `2026-2/index.html` e `apps-script/Code.gs` (`garantirLinhaProjeto11_`):
  - **Pitch:** `https://youtu.be/xnT7ShkWkms`
  - **Overleaf:** `https://www.overleaf.com/project/6b17991f6d8719b5abd3f248` (aplicado como fallback enquanto a coluna F da planilha estiver vazia; quando preenchida na planilha, o valor da planilha prevalece automaticamente).

- **10/12/2026 (Suporte ao novo formato de compartilhamento Overleaf `/project/<id>/share#<token>`)** — Atualização em `apps-script/Code.gs`, `2026-2/pi2-live.js?v=4.7`, `scripts/sync_sheet.py` e `scripts/verify_dashboard.js`:
  - `url_()` em `Code.gs` agora aceita links compartilhados no novo padrão do Overleaf (`https://www.overleaf.com/project/<id>/share#<token>`) além de `…/read/…`, normaliza `http://` para `https://` e mantém bloqueado apenas o link interno privado sem compartilhamento (`…/project/<id>`). **Exige colar o `Code.gs` atualizado no Apps Script e publicar nova versão.**
  - `linhasParaProjetos()` (mantido idêntico em `pi2-live.js` e `Code.gs`), `statusOverleaf()` e `sync_sheet.py` passaram a classificar tanto `/read/` quanto `/project/<id>/share#...` como `overleafStatus = 'ok'`.
  - `aoEnviar()` em `pi2-live.js` agora rola automaticamente até `.pi2-erro` quando o servidor devolve erro de validação em formulários longos.

- **07/12/2026 (Correção do modal de Recados + `insertBefore` no cabeçalho)** — Correção em `2026-2/pi2-live.js?v=4.6` e `2026-2/pi2-notas.js?v=3.5`:
  - Removidas crases não escapadas (`` `/read/` ``) dentro da template literal em `abrirModalNovoRecado()`, que causavam `ReferenceError: read is not defined` e impediam a abertura do modal de recado tanto para docentes quanto para estudantes (em todos os pontos de entrada: cards, modal do projeto, aba Mural e barra superior). Substituído por `<code>/read/</code>`.
  - Corrigido `el.insertBefore(b, sair)` em `pi2-notas.js` para `sair.parentNode.insertBefore(b, sair)` (evitando `NotFoundError` ao renderizar botões no cabeçalho autenticado).
  - Teste E2E do clique em `[data-pi2-recado]` (docente e estudante) adicionado ao N3 de `scripts/verify_dashboard.js`.

- **07/12/2026 (Privacidade real das notas: docentes veem tudo, estudante vê apenas seu(s) projeto(s))** — Blindagem ponta a ponta em `apps-script/Code.gs`, `2026-2/pi2-live.js?v=4.6`, `2026-2/pi2-grade.js?v=1.8` e `scripts/verify_dashboard.js`:
  - **Backend (`Code.gs`)**: `dadosPublicos_()` (`GET /exec`) não retorna mais `avaliacoes` (`avaliacoes: []`); `lerAvaliacoesUsuario_(usuario)` substitui `lerAvaliacoesPublicas_()` e só entrega notas via `POST` autenticado (`whoami` e `listarAvaliacoes`), devolvendo todas as equipes para docentes ativos (André, Karyna, Nauber) e apenas o(s) projeto(s) vinculados ao aluno ativo. **Exige colar o `Code.gs` atualizado no Apps Script e publicar nova versão.**
  - **Frontend (`pi2-live.js`, `pi2-grade.js`)**: aba `4. Notas` exibe a tabela consolidada e os botões de controle exclusivamente para docentes; estudantes logados veem apenas o boletim completo do(s) próprio(s) projeto(s) (sem KPIs nem tabela das demais equipes); visitantes sem login veem apenas a fórmula, a legenda dos critérios e o cartão privado `#pi2-notas-privado` com botão de login Google. No logout (`sair()`), `PI2.avaliacoes` é zerado imediatamente.
  - **Testes automatizados (`verify_dashboard.js`)**: N1 verifica ausência de `lerAvaliacoesPublicas_`, N3 (Chrome headless) confirma ausência de `#pi2-tabela-notas` e presença de `#pi2-notas-privado` sem login, e N4 audita que `GET /exec` devolve zero avaliações públicas.

- **04/12/2026 (Banca N2 ampliada para 7 critérios com conversão proporcional para 0–10)** — Evolução em `2026-2/pi2-grade.js?v=1.7` e `scripts/verify_dashboard.js` (sem alteração no `Code.gs`):
  - Adicionados os critérios **6. Entrega da Apresentação (Slides) no Prazo** (`entrega_slides`: `0,0 Não entregou` · `1,0 Com atraso` · `1,5 Atraso leve` · `2,0 No prazo`) e **7. Educação & Respeito às Apresentações dos Colegas** (`respeito_colegas`: `0,0 Desrespeitoso` · `1,0 Parcial` · `1,5 Bom` · `2,0 Exemplar`), ambos na escala `0,0 a 2,0`.
  - A nota N2 passa a ser calculada proporcionalmente aos critérios preenchidos (`calcularNotaBancaProporcional`: `soma / (preenchidos × 2) × 10`), preservando integralmente as notas já lançadas em 03/12 (`#2, #6, #7, #8, #9`, que permanecem válidas com 5/7 critérios e recalculam automaticamente ao preencher os 2 novos itens).

- **04/12/2026 (Encerramento de demandas em texto livre + proteção de demandas gerais `*`)** — Melhoria em `2026-2/pi2-live.js?v=4.5` (sem alteração no `Code.gs`):
  - `concluirDemanda()` substituiu o `prompt()` por modal próprio com `<textarea>` de observação em texto livre (até 300 chars, opcional) e envia `evidencia: ''` + `texto: obs`, aproveitando o fallback `seguro_(body.texto, 300)` já existente no `Code.gs` sem exigir URL `https://`.
  - Cards de demandas concluídas (aba `5. Demandas` e modal do projeto) passam a exibir quem encerrou, a data e a observação registrada (como link clicável quando for URL segura, ou texto escapado).
  - Demandas gerais (`projeto: "*"`) agora só podem ser encerradas por docentes (tanto no botão `Concluir` quanto no seletor de demanda vinculada em `Registrar avanço`), evitando que um aluno encerre uma demanda para a turma inteira.

- **04/12/2026 (Bateria de testes automatizados em 4 níveis + CI headless)** — Após regressão no commit `90e722e` (remoção acidental de linhas em `openModal`, já corrigida em `6aeaaf0`), foi instituída uma bateria de verificação escalonada por profundidade da mudança:
  - `scripts/verify_dashboard.js` (zero dependências, Node 12+/20+): cobre **N1** (sintaxe JS/HTML/CSS, handlers inline, invariantes do `AGENTS.md`, assets locais, paridade `//<linhasParaProjetos>`, privacidade), **N2** (contrato `projectsData` e testes unitários de funções puras), **N3** (E2E real em Chrome `--headless=new` via CDP nativo, sem abrir janela) e **N4** (`GET /exec` + auditoria de privacidade).
  - `.github/workflows/verify-dashboard.yml`: executa automaticamente **N1 + N2 + N3 (Chrome headless)** no GitHub Actions a cada `push` ou `pull_request` em `main`.
  - Seção `## Como testar` no `AGENTS.md` atualizada como regra obrigatória pré-commit para pessoas e assistentes de IA.

- **03/12/2026 (Guia visual do JEMS + prazo oficial 12/12/2026 na aba COTB)** — Atualização da aba `9. COTB 2027` e das referências de prazo em `2026-2/index.html` com base na página oficial do evento no JEMS (`https://jems3.sbc.org.br/cotb2027`), adicionando a captura de tela clicável `2026-2/jems-cotb-2027-submissao.jpg` (sem dados pessoais):
  - **Prazo oficial atualizado**: `12/12/2026` (*Registration & Upload deadline* para `Artigo Completo` e `Resumo Estendido`), substituindo o antigo `15/11/2026` no cabeçalho, Central Pedagógica, Timeline, Eventos e aba COTB.
  - **Dados oficiais do JEMS**: descrição completa (desde 2010, ~300 participantes/ano, h-index 7, 13–17/04/2027 em Florianópolis-SC), TPC Chairs (Anita Fernandes, Douglas Melo, Juliano Gaspar, Wemerson Delcio Parreira), sub-evento `CTT - COTB 2027` e quadro visual destacando onde clicar em `Submit` nas trilhas principais.

- **03/12/2026 (Atalho direto JEMS para o COTB 2027)** — Inclusão do link direto oficial `https://jems3.sbc.org.br/cotb2027` com indicação explícita de que a submissão é realizada pelo **sistema de submissões JEMS da SBC** (`2026-2/index.html`, `2026-2/pi2-grade.js?v=1.6`, `2026-2/pi2-live.js?v=4.4`, sem alteração no `Code.gs`):
  - **Aba `9. COTB 2027`**: botão principal do Hero atualizado para `Submeter no COTB 2027 (Sistema JEMS)`, nova faixa de orientação em 2 passos (1º submeter em `jems3.sbc.org.br/cotb2027`, 2º assinalar ID/comprovante no dashboard) e Passo 5 do checklist com link e botões diretos.
  - **Card do estudante e fluxo de assinalamento**: card do aluno logado na aba `4. Notas` ganhou botão direto `Submeter no JEMS (COTB 2027)` + aviso do fluxo em 2 passos quando pendente; modal `abrirModalSubmissaoCotb` (aberto pelo card do projeto ou pela aba Notas) exibe banner azul de 1º passo com atalho direto para `jems3.sbc.org.br/cotb2027`; botões do card/modal de projeto (`pi2-live.js`), card COTB da Central Pedagógica, aba `7. Eventos` e aba `8. Atalhos` também apontam diretamente para `https://jems3.sbc.org.br/cotb2027`.

- **03/12/2026 (Avaliação da Banca por 5 critérios + Painel ao vivo)** — Evolução do bloco `N2 · Banca (30%)` em `2026-2/pi2-grade.js?v=1.5` e `2026-2/pi2-live.css?v=4.2` (sem necessidade de alterar o `Code.gs`, persistido em `criterios.apresentacao_criterios` via `salvarAvaliacao`):
  - **5 critérios (até 2,0 pts cada = 10,0)**: (1) Participação de todos do grupo *(ou Autonomia & Defesa Individual nos projetos #7 e #11)*, (2) Cordialidade & Postura, (3) Demonstração de Código e/ou Funcionalidades, (4) Domínio Técnico, Método & Resultados e (5) Gestão do Tempo & Organização Visual. Cada critério oferece botões rápidos (`0,0` / `1,0` / `1,5` / `2,0`), entrada decimal livre e campo individual de registro/observação, somando automaticamente na nota N2.
  - **Painel rápido "Avaliação da Banca" na aba `4. Notas`** (`PI2.alternarPainelBanca`): exclusivo para docentes, com fila clicável ordenada pela agenda (filtros `Todos`, `Dia 03/12`, `Dia 10/12`, `Vídeo/Outros`), cronômetro regressivo de 10 minutos (com alerta visual ≤ 2 min e contagem de tempo excedido), chips de integrantes, atalhos para Slides/GitHub/Artigo e botão `Salvar e Próximo` (preservando intactos os blocos N1, N3, N4 e N5).
  - **Transparência para estudantes**: boletim do aluno exibe o detalhamento dos 5 critérios (nota `X,X / 2,0` e observação registrada) acima do feedback geral da banca.

- **03/12/2026 (Mural de Recados + atalhos A+B na tela inicial)** — Correção completa do Mural de Recados e novos pontos de entrada para estudantes (`apps-script/Code.gs`, `2026-2/pi2-live.js?v=4.3`, `2026-2/pi2-live.css?v=4.1`, `2026-2/index.html`):
  - **Backend (`Code.gs`)**: `dadosPublicos_()` (`GET`) agora devolve recados gerais da turma sem expor e-mails (`recadosPublicos_()`); `lerRecados_(usuario)` usa `getDisplayValues()`, filtra por permissão e devolve `podeExcluir` booleano sem vazar `autorEmail`; `salvarRecado_()` e `excluirRecado_()` agora exigem usuário ativo, usam `comTrava_()`, `seguro_()`, `url_()`, bloqueiam categoria `aviso` para alunos e retornam a lista atualizada; `instalar()` garante a aba `recados`. **Exige colar o `Code.gs` atualizado no Apps Script e publicar nova versão.**
  - **Frontend (`pi2-live.js`, `index.html`, `pi2-live.css`)**: `carregarRecados()` só chama `api('listarRecados')` com `tokenValido()`, sincroniza após login (`_entrarComToken`), ao abrir a aba `3. Mural` (`switchTab`) e no botão Sincronizar; `salvarRecadoModal()` e `excluirRecado()` agora aguardam confirmação real do servidor (fim do falso positivo só no `localStorage`); ordenação cronológica correta (`timestampRecado`); fim do bug que ocultava recados de alunos com categoria padrão `aviso` no filtro "Gerais da Turma"; `formatarBotaoLinkMural()` valida links com `urlSegura()`.
  - **Atalhos A+B**: faixa compacta `#pi2-mural-atalho` no topo da aba `1. Projetos` (preview do último recado + botões `Ver mural` e `Deixar recado`), badge contador `#badge-mural-count` na aba `3. Mural`, botão `Novo Recado` no cabeçalho `#pi2-auth` para estudantes ativos e botão `Recado` nos cards/modal de projeto.

- **02/12/2026 (grade modular + COTB/JEMS + pares)** — Evolução da aba `Avaliações & Notas` para 5 blocos ponderados independentes (`2026-2/pi2-grade.js?v=1.0`, `pi2-live.js?v=4.0`, `pi2-live.css?v=3.8`, `apps-script/Code.gs`): N1 Projeto/Rubricas (20%), N2 Apresentação Final (30%), N3 Submissão COTB/JEMS (30%), N4 Pontualidade (10%) e N5 Participação & Pares (10%) — pesos editáveis pelo docente (`salvarPesosGrade`) com cálculo automático da Nota Final (Parcial/Final). Estudantes registram ID JEMS + texto de confirmação direto na coluna `paper4` (`registrarCotb`) e avaliam sigilosamente os integrantes do grupo (`salvarParesGrupo`, `meusParesGrupo`, `paresPainelDocente`, `alternarParesSemestre`). **Exige colar o `Code.gs` atualizado no Apps Script e publicar nova versão** para ativar `registrarCotb`, `salvarPesosGrade` e a aba `pares_semestre`.

- **02/12/2026 (tarde)** — Avaliação da Apresentação Final (03/12 e 10/12) integrada na aba `Avaliações & Notas` (`2026-2/pi2-live.js?v=3.9`, `2026-2/pi2-apresentacoes.js?v=1.1`): nova coluna `Apresentação` na tabela (exibe a vaga agendada ou a nota lançada), KPI de apresentações avaliadas, bloco dedicado no card do estudante logado, botão rápido `Banca` e Bloco 4 no modal de avaliação (`apresentacao_status`, `apresentacao_nota`, 4 checkboxes e `apresentacao_obs`, persistidos dentro de `criterios` no `salvarAvaliacao` sem exigir alteração no `Code.gs`).

- **02/12/2026** — Inscrição das apresentações finais pelo dashboard: 2 quintas-feiras (03/12 e 10/12), 5 vagas por dia, até 10 min por grupo, inscrições até 02/12 às 23h59. Os grupos #1 a #10 escolhem a vaga no quadro do topo da aba Demandas; o #11 (plano individual) apresenta por vídeo gravado até 10/12 e não ocupa vaga. Feito no próprio dashboard (e não só como demanda) porque a regra "uma vaga por grupo" precisa ser garantida no servidor. Arquivos: `apps-script/Code.gs` (`APRESENTACOES`, `inscreverApresentacao_`, `cancelarApresentacao_`, `quadroApresentacoes_`), `2026-2/pi2-apresentacoes.js` (novo), `pi2-live.js` (guarda `PI2.apresentacoes` e reserva o espaço no topo da aba Demandas; `abrirLogin` exposto em `PI2.interno`), `pi2-live.css` e `index.html` (nova tag de script; cache-busters `pi2-live.js?v=3.8`, `pi2-live.css?v=3.7`). **Exige colar o `Code.gs` no editor e publicar nova versão**; antes disso o quadro simplesmente não aparece.

- **03/11/2026** — Observações de correção por grupo (no formato usado no PI-1): script de console em `correcoes/observacoes-pi2-2026-11-03.js` que abre o modal "Avaliar" de cada projeto (`PI2.abrirModalAvaliarObjetivos`), preenche as observações D1–D4, artigo, GitHub, diagrama, pitch e o parecer, e salva pelo próprio formulário (`salvarAvaliacao`). Nota, situação e checkboxes são preservados. A pasta `correcoes/` entrou no `.gitignore`.

- **27/10/2026** — Alunos relatavam que informações inseridas "não apareciam" no dashboard:
  - **Diagnóstico**: a API e a planilha estavam iguais (o que foi salvo estava gravado). O problema era de exibição e de acesso:
    1. O card mostrava só o Objetivo Geral; os objetivos específicos D1–D4 eram descartados no card e só apareciam no modal.
    2. A tabela de Notas mostrava D1–D4 como "❌" e o Objetivo Geral como "Não avaliado" enquanto o docente não avaliasse, mesmo com o texto preenchido.
    3. "Avanços Recentes" (coluna V) era escondido sempre que existisse qualquer registro na linha do tempo.
    4. Nenhum registro novo (`registrar`) existia: a maioria dos alunos não consegue editar porque o e-mail do SIGAA (pessoal, às vezes de familiar) difere da conta Google usada no login; e o modal pedia "conta institucional", que também não está na aba `membros`. Com `DOMINIOS_PERMITIDOS` restrito, quem entrava com Gmail próprio nem conseguia pedir acesso.
    5. Links extras de aluno ficam `pendente` até aprovação docente (comportamento intencional, mas visto como "sumiu").
  - **Correções** (`pi2-live.js`, cache-buster `?v=3.2`): card exibe Objetivo Geral + D1–D4 + desdobramentos e selo "Objetivos D1–D4: n/4"; botão "Editar ficha" no card; tabela de Notas mostra "📝 Cadastrado" / "D1: 📝" para o que a equipe preencheu e ainda não foi avaliado; rubrica docente vem pré-marcada a partir do texto preenchido; `parseObjetivos` aceita D1–D4 sem cabeçalho e texto em várias linhas; normalização de `\r\n` na comparação da ficha; "Avanços Recentes" só some se for idêntico ao último registro; usuário sem cadastro passa a ver os botões e é levado ao pedido de acesso com o projeto já selecionado.
  - **Overleaf**: os três conversores passaram a preferir um link `/read/` em qualquer coluna (F, U, R) antes de aceitar um link de edição.
  - **Backend** (`Code.gs`, **exige colar no editor e publicar nova versão**): `DOMINIOS_PERMITIDOS: []`, para qualquer conta poder pedir acesso (a aprovação continua sendo do docente).

- **22/10/2026** — Correção e Habilitação de Edição do Projeto #11 (Joel - Plano Domiciliar):
  - **Problema**: O estudante Joel Jorge Teixeira Filho (`joelpdr475@gmail.com`), cadastrado com o projeto #11, recebia o erro *"Este projeto não tem linha na planilha; fale com um docente"* ao tentar salvar edições na ficha ou nos links do projeto. O motivo era que a planilha pública `Visao-geral` continha apenas as linhas dos projetos em grupo (#1 a #10) e a função `linhaDoProjeto_(11)` retornava `0`.
  - **Solução no Apps Script (`Code.gs`)**:
    - Implementada a função `garantirLinhaProjeto11_()`, que cria automaticamente a linha 15 do projeto 11 com todos os metadados pedagógicos na aba `Visao-geral` da planilha pública se ela não existir.
    - `linhaDoProjeto_(projeto)` e `atualizarFicha_()` agora invocam `garantirLinhaProjeto11_()` quando `projeto === 11`, eliminando o erro de linha ausente.
    - Criada a função utilitária administrativa `adicionarProjeto11NaPlanilha()`, permitindo execução manual com um clique no Apps Script.
    - Em `linhasParaProjetos()` (`Code.gs` e `pi2-live.js`), adicionado `if (id === 11) p.isDomiciliar = true;`, garantindo a preservação visual e o isolamento dos KPIs.
  - **Solução no Sync (`sync_sheet.py`)**:
    - Em `parse_projects()`, adicionado `if proj_id == 11: entry["isDomiciliar"] = True`, permitindo ler a linha 11 do CSV oficial sem perder a flag `isDomiciliar`.

- **21/10/2026** — Pasta `validacoes/` criada e incluída no `.gitignore`: guarda pareceres de validação de UC, que trazem nome de estudante e não podem ir para o repositório público. Primeiro caso: parecer favorável à validação de Projeto Integrador I da estudante transferida do IFFAR (pedido da coordenação, e-mails de 17/07 e 13/10/2026), em `validacoes/2026-laura-oberdorfer-pi1/` (`.tex` + PDF). O LaTeX do Mac não tem `babel-portuguese` nem `newtx`; o parecer usa `mathptmx` e foi compilado fora.

- **20/10/2026** — Template do COTB 2027 corrigido e publicado para abrir no Overleaf:
  - **Formato confirmado**: o template oficial da Trilha Principal é o ACM `sigconf` em duas colunas (classe `acmart`), o mesmo para Artigo Completo e Resumo Estendido. O dashboard dizia "Modelo SBC"; corrigido nas abas `tab-cotb-2027` e `tab-eventos`, no modal de Metodologia e em dois textos dos slides.
  - **Por que uma cópia nossa**: o `template_cotb2027.tex` publicado no site do evento não compila (acentos gravados como entidades HTML, ex.: `Introdu&ccedil;&atilde;o`) e usa uma `figura_exemplo.png` que não é distribuída. A versão em `templates/template-cotb-2027/` corrige só isso (e o comentário que falava em 8 páginas); classe, margens e formatação ficaram iguais. Compilada e conferida nas versões final e `anonymous`.
  - **Link para o Overleaf**: `templates/template-cotb-2027.zip` é servido pelo GitHub Pages e aberto com `https://www.overleaf.com/docs?snip_uri=<url do zip>`, que cria uma cópia na conta de quem clica. **Se mudar o `main.tex`, regere o `.zip`** (`cd templates/template-cotb-2027 && zip -X ../template-cotb-2027.zip main.tex figura_exemplo.png README.md`), senão o Overleaf continua entregando a versão antiga.

- **19/10/2026** — Inclusão do WebMedia 2026 como Congresso Alvo para Submissão:
  - **Novo Card Oficial (`WebMedia 2026`)**: Inserido na aba de eventos (`tab-eventos`) destacando o *32º Simpósio Brasileiro de Sistemas Multimídia e Web* da SBC (Lavras-MG, 27 a 30 de outubro de 2026).
  - **Trilhas e Sub-eventos Recomendados**: Destaque pedagógico para o WFA (*Workshop de Ferramentas e Aplicações*), CTIC (*Concurso de Trabalhos de Iniciação Científica*), W4E (*WebMedia for Everyone* / Acessibilidade e Inclusão), BrWeb3 e WTVDI.
  - **Links e Utilitários**: Link direto para a chamada no JEMS3 SBC (`https://jems3.sbc.org.br/webmedia2026`), portal oficial e novo botão integrado na Central de Ferramentas Úteis (`tab-utilitarios`).

- **19/10/2026** — Atualização do Link Oficial do JEMS para JEMS3 Events:
  - **Migração para JEMS3 SBC (`https://jems3.sbc.org.br/events`)**: Atualizadas todas as referências, botões de ação e guias práticos do dashboard (`tab-eventos`, `tab-utilitarios`, hero do `tab-cotb-2027` e slides multiaulas em `2026-2/slides-aulas/index.html`) substituindo o link antigo pelo portal oficial de eventos da SBC (JEMS3).

- **19/10/2026** — Aplicação de Slides Interativos Multiaulas & Botões "Slides" na Central Pedagógica:
  - **Aplicação Completa de Slides Interativos (`2026-2/slides-aulas/index.html`)**: Ambiente dinâmico e imersivo para apresentação e explanação fluida dos conteúdos pedagógicos em sala de aula ou projeção. Suporte a tela cheia (tecla `F`), navegação por teclado (`←`, `→`, `Espaço`, `Home`, `End`), barra de progresso em tempo real, dots de navegação direta e seletor rápido de aulas.
  - **Aulas e Tópicos Contemplados na Apresentação**:
    - *Aula 1 • Elaboração de Objetivos*: Fórmula dos 4 critérios (`[Verbo] + [Produto] + [Público] + [Propósito]`), Degraus D1 a D4 e exemplos comparativos práticos ("O que evitar vs O que a SBC espera").
    - *Aula 2 • Metodologia em Computação*: Design Science Research (DSR), diagrama draw.io, isolamento de variáveis (VI/VD/VC) e garantia de reprodutibilidade científica.
    - *Aula 3 • Trabalhos Relacionados*: Mineração em bases (Scholar, SOL SBC, Scielo), seleção do quarteto de artigos, Quadro Comparativo e conectivos de contraste.
    - *Aula 4 • Experimentos Científicos*: Diferença entre código funcional e validação científica, os 3 tipos de experimentos (Desempenho/Stress, Usabilidade SUS e Acurácia/Funcional), formulação de hipóteses e tabela de dados brutos.
    - *Aula 5 • Expressão de Resultados*: Matriz de decisão para escolha do tipo de gráfico, regras de tabelas SBC (*booktabs* sem linhas verticais) e redação crítica/discussão.
    - *COTB 2027*: Regras de submissão no JEMS, formatação (2 a 6 páginas), revisão duplo-cega (*double-blind*) e cronograma até a deadline de 15/11.
  - **Botões "Slides" Integrados em Cada Card (`.btn-card-slides`)**: Adicionado o botão estilizado com ícone de display e microinterações de hover nos cards da Central Pedagógica em `2026-2/index.html`, permitindo abrir a apresentação diretamente no slide inicial da aula selecionada via URL param (`?aula=1`, `?aula=2`, `?aula=3`, `?aula=4`, `?aula=5` ou `?aula=cotb`).
  - **Incremento de Cache-Buster**: Atualizado para `?v=3.1` em `2026-2/index.html`.

- **19/10/2026** — Atualização do Raio-X da Turma, Novo Card/Modal de Metodologia em Computação & Padronização para "Aulas":
  - **Atualização Completa do Raio-X da Turma (`tab-avancos-pendencias`)**: Sincronização dos blocos 1, 2 e 3 com o diagnóstico de 19/10/2026. Atualizado o sumário executivo com os avanços recentes de outubro das 10 equipes regulares (#01 a #10) e do plano domiciliar (#11). Destaque para Overleaf 100% ativo (8 links públicos de leitura `/read/` e 2 links diretos de edição), 8/10 pitch vídeos funcionais e matriz semafórica com orientações práticas para a condução dos atendimentos de bancada.
  - **Card da Aula 2: Metodologia Científica em Computação**: Inserido novo card na Central Pedagógica (`pedagogical-hub-grid`) com Clipart SVG vetorial ilustrando o pipeline metodológico completo (Setup de Hardware/SO, Arquitetura draw.io, Repositório GitHub e Validação Empírica/Reprodutibilidade).
  - **Modal Pedagógico da Aula de Metodologia (`metodologiaModal`)**: Modal interativo contendo os 4 eixos essenciais para escrita da Metodologia no template SBC (Natureza da Pesquisa Aplicada/DSR, Os 4 Degraus Metodológicos D1-D4, Isolamento de Variáveis VI/VD/VC com caracterização do ambiente, Comparativo Prático "O que NÃO fazer vs O que a SBC espera" e Snippet LaTeX pronto para cópia direta para o Overleaf).
  - **Padronização da Nomenclatura para "Aulas"**: Substituição sistemática de "Roteiros" por "Aulas" em todos os cards e botões da Central Pedagógica (`Aula 1 • Elaboração de Objetivos`, `Aula 2 • Metodologia em Computação`, `Aula 3 • Trabalhos Relacionados`, `Aula 4 • Experimentos Científicos`, `Aula 5 • Expressão de Resultados`), refletindo com fidelidade a abordagem temática de sala de aula.
  - **Incremento de Cache-Buster**: Atualizado para `?v=3.0` em `2026-2/index.html`.

- **19/10/2026** — Aumento de Dimensão e Realce de Destaque / Hover no Menu de Seções:
  - **Botões do Menu Encorpados (`.tab-btn`)**: Aumento da tipografia para `0.92rem` e padding para `0.55rem 1.1rem` com bordas arredondadas de `9px`, garantindo maior conforto visual e ergonomia no clique.
  - **Hover Altamente Evidente & Feedback Tátil**: Aplicação de gradiente iluminado verde/ciano (`rgba(34, 197, 94, 0.25)`), borda verde-clara acesa (`var(--ifsc-green-light)`), elevação tridimensional com sombra suave (`box-shadow: 0 6px 18px rgba(34, 197, 94, 0.32)`) e micro-animação de escala nos ícones (`scale(1.18)`).
  - **Barra com Maior Presença**: Padding expandido para `0.8rem 1.8rem`, espaçamento entre linhas de `0.6rem` e gradiente esmeralda reforçado. Incrementado cache-buster para `?v=2.9`.

- **19/10/2026** — Card da Aula de Elaboração de Objetivos na Central Pedagógica & Roteiro 1:
  - **Novo Card Didático (`Card 0 • Objetivos`)**: Adicionado à grade da Central Pedagógica com foco na metodologia completa de formulação: Objetivo Geral com fórmula de 4 critérios (`[Verbo] + [Produto Tangível] + [Público] + [Propósito]`) e os 4 Degraus Metodológicos da Engenharia de Software (`D1 Requisitos`, `D2 Modelagem`, `D3 Código`, `D4 Validação`).
  - **Clipart SVG Conceitual**: Desenho vetorial de alta definição ilustrando o alvo metodológico e a escada dos 4 degraus técnicos.
  - **Integração de Material Metodológico Focado**: Disponibilizado o Roteiro Prático completo em `2026-2/roteiro-1-objetivos/index.html` com botão de acesso direto no card ("Acessar Roteiro"), omitindo os slides diagnósticos de status que eram específicos da turma de PI-1.
  - **Alinhamento com os Cards de Projetos**: Os estudantes de PI-2 agora contam com o mesmo padrão e exemplos comparativos práticos para registrar corretamente o Objetivo Geral e os Degraus Metodológicos nas fichas e no artigo final.

- **19/10/2026** — Reorganização do Menu em Duas Linhas, Novas Abas de Eventos e Utilitários & Limpeza Visual:
  - **Menu de Navegação em Duas Linhas (`.nav-tabs-bar`)**: Reestruturação da barra de navegação com cor de destaque elegante e gradiente sutil, agrupando as abas em 2 linhas temáticas (`Gestão & Acompanhamento` e `Produção & Pesquisa`), eliminando a sobrecarga de largura lateral e o scroll horizontal excessivo.
  - **Aba de Eventos de Computação (`tab-eventos`)**: Seção nobre com cards elegantes para os principais eventos científicos da área (Computer on the Beach 2027, SEPEI IFSC, SNCT MCTI, Escolas Regionais SBC Sul e Sistema JEMS), detalhando prazos, formatos de artigo e botões de acesso.
  - **Aba de Atalhos & Utilitários (`tab-utilitarios`)**: Central de ferramentas organizada em 4 áreas com botões compactos ("app launcher") com ícones e descrições diretas (Overleaf, Tables Generator, Detexify, BibGuru, Google Acadêmico, SciELO, Connected Papers, Periódicos CAPES, draw.io, Canva, TinyPNG, Carbon, Google Colab, GitHub, JEMS e MDN Docs).
  - **Remoção de Redundância na Central Pedagógica**: Removido o banner duplicado do COTB (`cotb-announcement-banner`) da tela principal, pois o card temático do COTB na grade pedagógica já contempla o acesso e as instruções. Incrementado cache-buster para `?v=2.8`.

- **19/10/2026** — Gestão Avançada de Prazos, Contagem Regressiva e Alertas de Demandas:
  - **Contador Dinâmico de Prazos (Countdown)**: Implementada a função `calcularContadorPrazo` com badges visuais reativos em cada card de demanda (`pi2-countdown-badge`):
    - `⏳ Restam X dias e Y horas` (normal);
    - `⚡ Restam X horas e Y minutos` (urgente, pulso suave);
    - `🔥 Restam X minutos!` (crítico, < 1 hora);
    - `⚠️ Prazo encerrado (há X dias)` (vencido);
    - `✅ Concluída` (finalizada).
    - Exibido tanto na aba central de Demandas & Checkpoints quanto no modal de detalhes dos projetos.
  - **Alteração & Prorrogação de Prazo (`📅 Prazo`)**: Modal docente para ajustar a data limite de qualquer demanda, com opção de envio automático de e-mail aos estudantes informando o novo prazo e orientações/motivo.
  - **Reenvio de Alerta / Lembrete (`🔔 Alerta`)**: Botão docente para redisparar e-mail formal de lembrete com prazos e rubricas para os alunos do escopo da demanda com 1 clique.
  - **Comunicados e Esclarecimentos (`📢 Comunicado`)**: Modal docente para redigir mensagem complementar/esclarecimento vinculada à demanda e disparar diretamente para os e-mails dos alunos.
  - **Backend**: Implementados endpoints `alterarPrazoDemanda` e `notificarDemanda` em `Code.gs`. Cache-buster incrementado para `?v=2.7`.

- **19/10/2026** — Atualização da Implantação do Apps Script (Demandas & Rubricas):
  - **Nova URL de Produção**: Atualizada a `apiUrl` em `pi2-config.js` para `https://script.google.com/macros/s/AKfycbxm4uKLXT9_lg827-dVINCuEqplZLGvn47q6wWli8iOyuUD3ZuroquoCF7A7Lme3r4/exec`.
  - **Resolução do erro "Ação desconhecida"**: A versão anterior implantada na nuvem não possuía os endpoints `criarDemanda`, `concluirDemanda`, `removerDemanda` e `salvarAvaliacao`. Com a nova implantação e escopo público ("Qualquer pessoa"), o envio de demandas em broadcast geral e por projeto passa a operar normalmente. Incrementado cache-buster para `?v=2.6`.

- **16/10/2026** — Objetivos Gerais e Específicos em Caixas Separadas com 4 Degraus Metodológicos e Desdobramentos Dinâmicos:
  - **Separação Estruturada**: o campo `objective` da planilha e do dashboard foi dividido em caixas dedicadas: uma para o **Objetivo Geral** (com guia da fórmula do Roteiro 1: verbo + produto tangível + público + propósito) e outra seção para os **Objetivos Específicos**, iniciando por padrão com no mínimo os **4 Degraus Metodológicos** (D1 Diagnóstico/Requisitos, D2 Modelagem/Design, D3 Implementação/Código, D4 Validação/Testes).
  - **Desdobramentos sob Demanda**: inclusão do botão interativo `+ Adicionar objetivo específico` no formulário de edição da ficha (`PI2.abrirFicha`), permitindo que a equipe desdobre qualquer degrau em objetivos específicos adicionais, associando cada um a um degrau metodológico (`D1` a `D4`).
  - **Manutenção das Rubricas**: a rubrica formativa permanece idêntica e coerente. No modal de avaliação docente (`abrirModalAvaliarObjetivos`), cada degrau exibe a redação cadastrada pelos alunos para aquela etapa e quaisquer desdobramentos vinculados, permitindo inspeção precisa e consistente.
  - **Computação nas Notas Gerais**: adicionado botão e rotina de cálculo consolidado (`pi2-btn-computar-nota-sugerida`) que pondera Objetivo Geral (1,5 pts), os 4 Degraus Metodológicos (4,0 pts), as Entregas Técnicas de Artefatos (3,0 pts) e as Demandas Concluídas (1,5 pts), computando a nota final de 0 a 10 e refletindo diretamente na Grade Unificada.
  - **Compatibilidade com a Planilha**: serialização transparente e legível (`[OBJETIVO GERAL]\n...\n\n[OBJETIVOS ESPECÍFICOS]\n- [D1] ...`), preservando intacta a ordem de colunas da aba `Visao-geral`. Atualizados cache-busters para `?v=2.5`.

- **15/10/2026** — Grade Mestra Unificada de Notas & Rubricas Formativas: consolidação total do painel de notas (`#tab-notas`) em uma **única grade/tabela mestre** abrangendo todos os 11 projetos e todas as dimensões avaliativas do semestre (Objetivo Geral com fórmula de 4 critérios, 4 Degraus Metodológicos D1-D4, Entregas Técnicas de Artigo SBC Overleaf, Repositório GitHub, Diagrama Canva e Vídeo Pitch com links diretos clicáveis, Demandas ativas e Participação por Pares). O botão "Notas" do cabeçalho e do painel docente agora direcionam diretamente para a aba central unificada, eliminando modais descolados. No botão `[ 📝 Avaliar ]`, o docente abre um modal completo que permite validar rubricas de todas as frentes, inspecionar entregas e aplicar as médias de avaliação de pares com 1 clique ("Usar médias indicadas pelos colegas"). Atualizado cache-buster para `?v=2.3`.
- **15/10/2026** — Unificação Central de Notas, Rubricas, Demandas e Avaliação de Pares: o Painel Central de Notas & Avaliações (`#tab-notas`) foi unificado com uma navegação por sub-abas integradas (`🎯 Rubricas Pedagógicas`, `📋 Entregas & Demandas`, `📊 Fechamento & Médias`, `👥 Alunos & Frequência`, `⚙️ Pesos & Regras` e `🎓 Minhas Notas & Avaliação de Pares`). As demandas pedagógicas ativas são sincronizadas em tempo real na aba de entregas com critérios de aceite/rubricas formativas para correções. A avaliação de pares (onde os alunos atribuem sigilosamente notas de 0 a 10 entre si com justificativa) foi integrada nativamente na visão do aluno e na coluna docente com preenchimento em 1 clique ("Usar o que os colegas indicaram"). Adicionados cache-busters `?v=2.2` no `index.html` para evitar caching antigo no navegador.
- **15/10/2026** — Demandas & Checkpoints da Turma: implementado sistema de tarefas e checkpoints com direcionamento para toda a turma (`*` broadcast geral) ou individualmente para equipes específicas (`#1` a `#11`), replicando a estratégia de sucesso do Projeto Integrador 1. Inclui aba permanente (`tab-demandas`) na barra de navegação, modal docente para criação com prazos, pontos e rubricas/critérios de aceite, disparo de notificações por e-mail aos alunos do projeto via `GmailApp`, vinculação de demandas no formulário de avanço de projeto (conclusão silenciosa automática), visualização no modal individual de cada grupo e persistência no Apps Script (`criarDemanda`, `concluirDemanda`, `removerDemanda` e aba `demandas`).
- **15/10/2026** — Painel Central de Notas & Avaliações por Rubricas: restaurado e fixado como aba permanente (`tab-notas`), espelhando a estratégia consolidada no Projeto Integrador 1. Inclui acompanhamento dos 11 projetos com rubrica do Objetivo Geral (fórmula de 4 critérios: verbo, entregável, público e propósito) e dos 4 Degraus Metodológicos (D1 Exploração/Diagnóstico, D2 Modelagem/Design, D3 Implementação/Código, D4 Validação/Experimentos), visualização de pareceres, destaque para o aluno logado e persistência no Apps Script (`salvarAvaliacao` e aba `avaliacoes`).
- **13/10/2026** — Persistência de autenticação: migrado de `sessionStorage` para `localStorage`
  (preservando login entre abas e reinicializações do navegador); restauração imediata do estado
  logado antes das requisições remotas (eliminando atraso/flicker na barra de login); tratamento de
  falhas de rede no `whoami` sem deslogar indevidamente; e renovação antecipada e silenciosa do
  token via Google Identity Services (`auto_select` / One Tap) antes da expiração de 1 hora.
- **13/10/2026** — Painel de notas: corrigido bug no cabeçalho onde o botão "Notas" do docente era sobrescrito
  por "Minhas notas" assim que os dados eram carregados em segundo plano. O acesso a notas foi ampliado:
  botão "Notas da turma" adicionado dentro do Painel docente; e botão "Notas" incluído nos cards e no
  modal de cada projeto para que docentes possam lançar notas diretamente por equipe.
- **07/10/2026** — Links pelos cards: botão "Links" (para quem pode editar o projeto) abre um modal
  com os quatro links fixos da ficha e uma lista livre de links extras com nome. Os extras ficam na
  planilha de controle, e não na de projetos, porque esta tem colunas fixas. Por decisão do docente,
  link extra incluído por aluno exige aprovação antes de aparecer no site (mais carga para o docente,
  em troca de controle). Os quatro links fixos continuam valendo na hora, com histórico.
- **07/10/2026** — Overleaf: além de `/project/` (privado), link sem `/read/` passou a ser tratado como
  link de **edição** (`overleafStatus: 'edicao'`), sinalizado no card e na auditoria e recusado pelo
  servidor ao salvar a ficha. A regra está nos três conversores e em `statusOverleaf()` do `pi2-live.js`.
- **07/10/2026** — Botão "Canva" renomeado para "Diagrama"; "Drive CP" aparece só no projeto #11.
- **07/10/2026** — Participação por atividade com autoavaliação e avaliação dos colegas. Decidido
  que a avaliação dos alunos não entra direto na nota: o docente vê e define o valor que vale.
  A pasta `dados-alunos/` entrou no `.gitignore`; listas com nome e e-mail não vão para o repositório.
- **06/10/2026** — Painel de notas. Nota por grupo nas entregas, com participação e frequência por
  aluno para diferenciar integrantes; pontualidade calculada das entregas no prazo. Avaliações e
  pesos são configuráveis pelo painel. O aluno só vê o que o docente publicar.
- **06/10/2026** — Login Google + backend em Apps Script. Motivo: a planilha estava editável por
  qualquer pessoa com o link e não havia histórico de quem alterou o quê. Escolhido Apps Script
  por não exigir servidor nem credenciais, já que os dados vivem no Google Planilhas.
- **06/10/2026** — Registros viraram linhas com autor e data (aba `registros`), em vez de texto
  sobrescrito na coluna Avanços. A coluna V passou a ser um espelho dos 6 registros mais recentes.
- **06/10/2026** — E-mails e histórico em planilha de controle separada e privada; a planilha de
  projetos continua pública para leitura.
- **06/10/2026** — `pi2-live.js` e `pi2-live.css` separados do `index.html`, para a camada
  dinâmica evoluir sem tocar no arquivo de 7.600 linhas.
- **06/10/2026** — Raio-X: quadro calculado no topo. Os blocos 1 a 3 continuam sendo texto
  redigido à mão (em 23/09) e estão marcados como tal.

## Decisões — divulgação das apresentações

- **03/12/2026 (nomes sequenciais)** — As seis imagens em `2026-2/banners-apresentacoes/` foram renomeadas para `banner-apresentacoes-finais-v1.png` até `banner-apresentacoes-finais-v6.png`, em ordem de criação: convite inicial, três trabalhos, dez trabalhos ilustrados, padrão SNCT, título final com marca e versão simplificada. Os prompts mantêm seus nomes anteriores. A versão simplificada mais recente agora é a v6.

- **03/12/2026 (v4 e organização)** — Simplificação aplicada em `2026-2/banners-apresentacoes/banner-info24-apresentacoes-finais-v4-limpo.png`: título único, bloco consolidado de datas/horário, dez cartões ilustrados, convite e marca IFSC no rodapé. Removidos textos repetidos e ornamentos. A pedido do docente, todos os banners e prompts antes soltos em `2026-2/` foram movidos para `2026-2/banners-apresentacoes/`; os caminhos históricos abaixo devem ser lidos com esse novo diretório.

- **03/12/2026 (versão 3 escolhida)** — A partir do banner ilustrado preferido pelo docente, criado `2026-2/banner-info24-apresentacoes-finais-v3.png`: título “Projeto Integrador II — Apresentações finais”, convite mantido no rodapé e identificação INFO24/2026-2 com referência ao logotipo oficial horizontal do IFSC Garopaba do acervo SNCT. Datas, horário e dez trabalhos preservados. Prompt salvo em arquivo homônimo `-prompt.txt`. Versões anteriores mantidas.

- **03/12/2026 (versão 2, padrão SNCT)** — Nova alternativa em `2026-2/banner-info24-todos-projetos-v2-padrao-snct.png`, baseada na organização da primeira página dos cartazes de programação A3 da SNCT: cabeçalho, faixas de seção, tipografia e lista em duas colunas, adaptados ao verde IFSC. Dez títulos, duas sessões, horário conferido. Banner ilustrado anterior preservado para escolha; prompt em `2026-2/banner-info24-todos-projetos-v2-padrao-snct-prompt.txt`.

- **03/12/2026 (todos os títulos)** — A pedido do docente, novo convite reúne os dez títulos regulares sem associá-los a uma data: primeira sessão em 03/12 e segunda em 10/12, ambas das 13h30 às 15h20. Arte: `2026-2/banner-info24-todos-projetos-03-e-10-dezembro-2026.png`; prompt: `2026-2/banner-info24-todos-projetos-prompt.txt`. Versões anteriores preservadas.

- **03/12/2026 (banner com trabalhos)** — Consulta atual à API confirmou os grupos #02, #08 e #07 em 03/12; #01, #03, #04, #05 e #10 em 10/12; #06 e #09 sem vaga. Nova arte em `2026-2/banner-apresentacoes-info24-03-dezembro-projetos.png`, com os três títulos de hoje e lembrete de 10/12. Prompt em arquivo de mesmo nome com sufixo `-prompt.txt`. Corrigida apenas na arte a grafia “Ataptativo” para “Adaptativo”.

- **03/12/2026** — Banner de convite da INFO24 salvo em `2026-2/banner-apresentacoes-info24-03-e-10-dezembro-2026.png`, gerado com `image_gen`. Datas: 03 e 10/12/2026, quintas-feiras, das 13h30 às 15h20. Prompt preservado no arquivo `2026-2/banner-apresentacoes-info24-prompt.txt`.

## Pendências

- [ ] **Recados dos servidores (prazo 17/12 12h)**: republicar o `Code.gs` de 15/12 e divulgar o link `https://chameoandre.github.io/TEC-INF-UC-projeto-integrador-II/formatura/`. Depois da formatura, retirar a pasta `formatura/` e decidir o destino das abas `formandos` e `servidores_relatos`.
- [ ] **Privacidade (urgente)**: desde o commit `aa11e2a` (19/10/2026) a função `importarTurmaSIGAA` do `apps-script/Code.gs` traz nome completo e e-mail dos 33 estudantes (vários de familiares; há menores), num repositório público, contrariando a regra 4. Remover a lista do arquivo e avaliar limpar o histórico do git.

- [ ] **Paraninfo (urgente, prazo 16/12 23h59)**: colar o `Code.gs` de 15/12/2026 no Apps Script e publicar nova versão; avisar a turma (recado no mural ou demanda geral). Depois do prazo e das cartas, retirar a tag `pi2-paraninfo.js` do `index.html` e decidir o destino da aba `paraninfo` (apagar ou guardar fora do Drive compartilhado).

- Renomeação sequencial das seis imagens: concluída.

- Banner v4 simplificado e organização dos banners: concluídos; arquivos reunidos em `2026-2/banners-apresentacoes/`.

- Revisão do banner ilustrado v3: geração e salvamento concluídos.

- Escolha do docente entre os dois banners com todos os títulos: ilustrado original e versão 2 no padrão de organização da SNCT; ambos salvos.

- Banner com todos os títulos e duas sessões: concluído e salvo em 03/12/2026.

- Banner INFO24 de 03 e 10/12: arte concluída e salva; nenhuma pendência de geração.
- Banner com os trabalhos confirmados de 03/12: concluído após consulta à API; nenhuma pendência de geração.

- [ ] Apresentações finais: republicar o `Code.gs` de 02/12/2026 (nova versão) e publicar a demanda geral avisando a turma. Depois de 10/12, retirar o quadro (apagar a tag `pi2-apresentacoes.js` do `index.html`) ou trocar as datas em `APRESENTACOES`.
- [ ] **Privacidade das avaliações**: o `GET` público (`lerAvaliacoesPublicas_`) devolve nota, rubricas e parecer de todos os grupos, sem login, o que contraria a regra 9. Avaliar devolver só no `POST` autenticado (docente: todas; aluno: as do próprio projeto).
- [ ] Republicar o `Code.gs` de 27/10/2026 no editor do Apps Script (nova versão) e aprovar no Painel docente os pedidos de acesso dos alunos que entrarem com conta diferente da do SIGAA.
- [ ] Validação PI-1 (Laura/IFFAR): assinar o parecer, anexar ao rascunho de resposta à coordenação no Gmail e enviar.
- [ ] COTB 2027: avisar a organização (computeronthebeachsc@gmail.com) que o `.tex` publicado não compila, e confirmar o limite do Resumo Estendido (a página da trilha diz 2 páginas; as instruções gerais e o template dizem 3).
- [ ] Trocar o compartilhamento da planilha de projetos de "Editor" para "Leitor" depois do
      teste com um aluno. Até lá a edição livre continua possível.
- [ ] Cadastrar ou aprovar os integrantes de cada projeto no Painel docente.
- [ ] Notas: decidir qual e-mail liga cada aluno ao login (os do SIGAA incluem endereços de
      familiares; a conta institucional `usuario@aluno.ifsc.edu.br` é a alternativa a confirmar).
- [ ] Notas: a participação por atividade e o componente "Participação" da nota final descontam o
      mesmo comportamento duas vezes; avaliar zerar o peso do componente.
- [ ] Notas: importar a lista da turma (aba Alunos do painel), ligar o e-mail de login de cada
      aluno e revisar os pesos e as avaliações sugeridas, que são ponto de partida e não o combinado
      com a turma.
- [ ] Blocos 1 a 3 do Raio-X: reescrever ou gerar a partir dos registros.
- [ ] Comunicação por e-mail com os grupos (avaliada, não implementada). Os e-mails já ficam
      na aba `membros`, então o próprio Apps Script pode enviar pelo Gmail do dono.
- [ ] Ficha do projeto #11 pelo dashboard (hoje só aceita registros; a ficha fica no `sync_sheet.py`).
- [ ] `2026-2/index.html` ainda concentra CSS, aulas e templates; separar aos poucos.
- [ ] Login de verdade para leitura, caso o dashboard deixe de ser público.
