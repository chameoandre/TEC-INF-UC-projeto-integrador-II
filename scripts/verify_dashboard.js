#!/usr/bin/env node
/* ============================================================================
 * Bateria de Testes do Dashboard PI-II (IFSC Garopaba)
 * Zero dependências externas — compatível com Node 12+ (local) e Node 20+ (CI).
 *
 * Uso:
 *   node scripts/verify_dashboard.js               # Nível 2 (N1 + N2, padrão)
 *   node scripts/verify_dashboard.js --nivel=1     # N1: Sintaxe, HTML/CSS e invariantes
 *   node scripts/verify_dashboard.js --nivel=2     # N1 + N2: Contrato de dados e funções puras
 *   node scripts/verify_dashboard.js --nivel=3     # N1 + N2 + N3: E2E em Chrome headless
 *   node scripts/verify_dashboard.js --nivel=4     # N1 + N2 + N4: Endpoint público /exec (GET)
 *   node scripts/verify_dashboard.js --apenas=n3   # Roda somente o N3 (Chrome headless)
 *   node scripts/verify_dashboard.js --apenas=n4   # Roda somente o N4 (GET /exec)
 * ============================================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const http = require('http');
const https = require('https');
const net = require('net');
const crypto = require('crypto');
const os = require('os');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIR_2026 = path.join(ROOT, '2026-2');
const INDEX_HTML = path.join(DIR_2026, 'index.html');
const LIVE_CSS = path.join(DIR_2026, 'pi2-live.css');
const CODE_GS = path.join(ROOT, 'apps-script', 'Code.gs');
const SYNC_PY = path.join(ROOT, 'scripts', 'sync_sheet.py');

const JS_EXTERNOS = [
  '2026-2/pi2-config.js',
  '2026-2/pi2-live.js',
  '2026-2/pi2-notas.js',
  '2026-2/pi2-grade.js',
  '2026-2/pi2-apresentacoes.js',
  '2026-2/pi2-paraninfo.js'
];

// E-mails públicos autorizados (equipe docente no pi2-config.js / footer)
const EMAILS_PUBLICOS_PERMITIDOS = new Set([
  'andre.moraes@ifsc.edu.br',
  'karyna.landra@ifsc.edu.br',
  'nauber.gavski@ifsc.edu.br',
  'chameoandre@gmail.com',
  'cotb@univali.br',
  'garopaba@ifsc.edu.br'
]);

const results = { passed: 0, failed: 0, warnings: 0, failures: [] };

function ok(msg) {
  results.passed++;
  console.log('  [OK]   ' + msg);
}

function warn(msg) {
  results.warnings++;
  console.log('  [WARN] ' + msg);
}

function fail(msg) {
  results.failed++;
  results.failures.push(msg);
  console.error('  [FAIL] ' + msg);
}

function assert(cond, okMsg, failMsg) {
  if (cond) ok(okMsg);
  else fail(failMsg || okMsg);
}

function readUtf8(relOrAbs) {
  const full = path.isAbsolute(relOrAbs) ? relOrAbs : path.join(ROOT, relOrAbs);
  return fs.readFileSync(full, 'utf8');
}

function parseArgs(argv) {
  let nivel = 2;
  let apenas = null;
  argv.slice(2).forEach(function (arg) {
    const mN = arg.match(/^--nivel=(\d)$/);
    if (mN) nivel = Number(mN[1]);
    const mA = arg.match(/^--apenas=(n[1-4])$/i);
    if (mA) apenas = mA[1].toLowerCase();
  });
  return { nivel: nivel, apenas: apenas };
}

function extrairBloco(texto, inicio, fim) {
  const i = texto.indexOf(inicio);
  const f = texto.indexOf(fim);
  if (i < 0 || f < 0 || f <= i) return null;
  return texto.slice(i + inicio.length, f).replace(/\r\n/g, '\n').trim();
}

// ============================================================================
// NÍVEL 1 — SANIDADE ESTÁTICA, HTML/CSS E INVARIANTES DO AGENTS.MD
// ============================================================================
function rodarNivel1() {
  console.log('\n=== NÍVEL 1: Sanidade Estática, HTML/CSS & Invariantes ===');

  const html = readUtf8(INDEX_HTML);
  const cssLive = readUtf8(LIVE_CSS);

  // 1.1 Sintaxe de todos os JS externos
  JS_EXTERNOS.forEach(function (rel) {
    try {
      const code = readUtf8(rel);
      new vm.Script(code, { filename: rel });
      ok('Sintaxe JS válida: ' + rel);
    } catch (e) {
      fail('Erro de sintaxe em ' + rel + ': ' + e.message);
    }
  });

  // 1.2 Sintaxe de apps-script/Code.gs
  try {
    const gs = readUtf8(CODE_GS);
    new vm.Script(gs, { filename: 'apps-script/Code.gs' });
    ok('Sintaxe JS válida: apps-script/Code.gs');
  } catch (e) {
    fail('Erro de sintaxe em apps-script/Code.gs: ' + e.message);
  }

  // 1.3 Sintaxe de todos os <script> inline de 2026-2/index.html
  const inlineScripts = [];
  const reScript = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let sm;
  while ((sm = reScript.exec(html)) !== null) {
    const before = html.slice(0, sm.index + sm[0].indexOf('>') + 1);
    const lineOffset = before.split('\n').length - 1;
    inlineScripts.push({ code: sm[1], lineOffset: lineOffset });
  }
  assert(
    inlineScripts.length > 0,
    'Scripts inline encontrados em 2026-2/index.html: ' + inlineScripts.length,
    'Nenhum <script> inline encontrado em 2026-2/index.html'
  );
  inlineScripts.forEach(function (s, idx) {
    try {
      new vm.Script(s.code, { filename: '2026-2/index.html', lineOffset: s.lineOffset });
      ok('Sintaxe do <script> inline #' + idx + ' válida (' + s.code.length + ' chars)');
    } catch (e) {
      fail('Erro de sintaxe no <script> inline #' + idx + ' de 2026-2/index.html: ' + e.message);
    }
  });

  // 1.4 Balanço de tags HTML no <body> (excluindo <script> e <style>)
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  assert(!!bodyMatch, 'Tag <body> localizada em 2026-2/index.html', 'Tag <body> ausente ou malformada');
  const bodyNoScripts = bodyMatch
    ? bodyMatch[1].replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    : '';

  ['div', 'a', 'button', 'section', 'table'].forEach(function (tag) {
    const opens = (bodyNoScripts.match(new RegExp('<' + tag + '(?:\\s|>)', 'gi')) || []).length;
    const closes = (bodyNoScripts.match(new RegExp('</' + tag + '>', 'gi')) || []).length;
    assert(
      opens === closes,
      'Tags <' + tag + '> balanceadas (' + opens + ')',
      'Desbalanceamento em <' + tag + '>: abertas=' + opens + ', fechadas=' + closes
    );
  });

  // 1.5 Sintaxe de handlers inline (onclick / onchange)
  const reHandler = /\b(onclick|onchange)="([^"]*)"/gi;
  let hm;
  let totalHandlers = 0;
  let errosHandlers = 0;
  while ((hm = reHandler.exec(bodyNoScripts)) !== null) {
    totalHandlers++;
    const expr = hm[2]
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    try {
      new Function(expr);
    } catch (e) {
      errosHandlers++;
      fail('Handler ' + hm[1] + ' inválido ("' + hm[2].slice(0, 60) + '"): ' + e.message);
    }
  }
  assert(
    errosHandlers === 0 && totalHandlers > 0,
    'Handlers inline válidos (' + totalHandlers + ' verificados)',
    errosHandlers + ' handlers inline com erro de sintaxe'
  );

  // 1.6 Balanço de chaves CSS em <style> inline e pi2-live.css
  const reStyle = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let stm;
  let styleIdx = 0;
  while ((stm = reStyle.exec(html)) !== null) {
    const clean = stm[1].replace(/\/\*[\s\S]*?\*\//g, '');
    const o = (clean.match(/\{/g) || []).length;
    const c = (clean.match(/\}/g) || []).length;
    assert(o === c, 'CSS inline #' + styleIdx + ' balanceado (' + o + ' blocos)', 'CSS inline #' + styleIdx + ' desbalanceado: {=' + o + ', }=' + c);
    styleIdx++;
  }
  const cleanLiveCss = cssLive.replace(/\/\*[\s\S]*?\*\//g, '');
  const oCss = (cleanLiveCss.match(/\{/g) || []).length;
  const cCss = (cleanLiveCss.match(/\}/g) || []).length;
  assert(oCss === cCss, 'CSS de 2026-2/pi2-live.css balanceado (' + oCss + ' blocos)', 'pi2-live.css desbalanceado: {=' + oCss + ', }=' + cCss);

  // 1.7 Regras de ouro do AGENTS.md (invariantes estruturais)
  const obrigatorios = [
    { rx: /<div\s+id="pi2-auth"/, nome: 'Container de login #pi2-auth no cabeçalho' },
    { rx: /<section\s+id="tab-notas"/, nome: 'Aba permanente #tab-notas (Painel de Notas)' },
    { rx: /switchTab\(['"]notas['"]\)/, nome: 'Botão de navegação para aba Notas & Avaliações' },
    { rx: /<link\s+[^>]*href="pi2-live\.css/, nome: 'Folha de estilos pi2-live.css' },
    { rx: /<script\s+src="pi2-config\.js/, nome: 'Script pi2-config.js' },
    { rx: /<script\s+src="pi2-live\.js/, nome: 'Script pi2-live.js' },
    { rx: /<script\s+src="pi2-notas\.js/, nome: 'Script pi2-notas.js' },
    { rx: /<script\s+src="pi2-grade\.js/, nome: 'Script pi2-grade.js' },
    { rx: /<script\s+src="pi2-apresentacoes\.js/, nome: 'Script pi2-apresentacoes.js' },
    { rx: /<script\s+src="pi2-paraninfo\.js/, nome: 'Script pi2-paraninfo.js' },
    { rx: /function\s+renderProjects\s*\(/, nome: 'Função global renderProjects()' },
    { rx: /function\s+openModal\s*\(/, nome: 'Função global openModal()' },
    { rx: /function\s+switchTab\s*\(/, nome: 'Função global switchTab()' },
    { rx: /function\s+renderAuditTable\s*\(/, nome: 'Função global renderAuditTable()' },
    { rx: /id="projectsContainer"/, nome: 'Container #projectsContainer para os cards de projetos' }
  ];
  obrigatorios.forEach(function (item) {
    assert(item.rx.test(html), 'Invariante presente: ' + item.nome, 'Invariante AUSENTE em 2026-2/index.html: ' + item.nome);
  });

  // Funções que foram removidas de propósito e não podem voltar ao index.html
  assert(
    !/function\s+liveSyncFromSheet\s*\(/.test(html) && !/function\s+parseCsvAndUpdate\s*\(/.test(html),
    'Funções legadas removidas (liveSyncFromSheet/parseCsvAndUpdate) ausentes do index.html',
    'Funções legadas liveSyncFromSheet/parseCsvAndUpdate reapareceram em 2026-2/index.html'
  );

  // 1.8 Todos os alvos de switchTab('xyz') possuem <section id="tab-xyz">
  const reSwitch = /switchTab\(\s*['"]([a-z0-9-]+)['"]\s*\)/gi;
  const tabAlvos = new Set();
  let sw;
  while ((sw = reSwitch.exec(bodyNoScripts)) !== null) {
    tabAlvos.add(sw[1]);
  }
  const tabsFaltando = [];
  tabAlvos.forEach(function (tab) {
    if (!new RegExp('id="tab-' + tab + '"').test(html)) tabsFaltando.push(tab);
  });
  assert(
    tabsFaltando.length === 0,
    'Todos os ' + tabAlvos.size + ' alvos de switchTab() têm <section id="tab-..."> correspondente',
    'Abas referenciadas por switchTab() sem <section>: ' + tabsFaltando.join(', ')
  );

  // 1.9 Assets locais (src / href relativos) existem no disco
  const reRef = /(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/gi;
  const vistos = new Set();
  const faltando = [];
  let rm;
  while ((rm = reRef.exec(bodyNoScripts)) !== null) {
    const ref = rm[1];
    if (/^(https?:|mailto:|tel:|data:|javascript:|\$\{)/i.test(ref)) continue;
    if (vistos.has(ref)) continue;
    vistos.add(ref);
    const full = path.resolve(DIR_2026, ref);
    if (!fs.existsSync(full)) faltando.push(ref);
  }
  assert(
    faltando.length === 0,
    'Todos os ' + vistos.size + ' links/assets locais de 2026-2/index.html existem no disco',
    'Assets locais quebrados em 2026-2/index.html: ' + faltando.join(', ')
  );

  // 1.10 Paridade do bloco //<linhasParaProjetos> entre pi2-live.js e apps-script/Code.gs
  const liveJs = readUtf8('2026-2/pi2-live.js');
  const codeGs = readUtf8(CODE_GS);
  const blocoLive = extrairBloco(liveJs, '//<linhasParaProjetos>', '//</linhasParaProjetos>');
  const blocoGs = extrairBloco(codeGs, '//<linhasParaProjetos>', '//</linhasParaProjetos>');
  assert(
    !!blocoLive && !!blocoGs && blocoLive === blocoGs,
    'Bloco //<linhasParaProjetos> idêntico entre pi2-live.js e apps-script/Code.gs',
    'DIVERGÊNCIA no bloco //<linhasParaProjetos> entre 2026-2/pi2-live.js e apps-script/Code.gs!'
  );
  assert(
    !/lerAvaliacoesPublicas_/.test(codeGs) && /lerAvaliacoesUsuario_/.test(codeGs),
    'Backend Code.gs não expõe avaliações no GET público (usa lerAvaliacoesUsuario_ via POST)',
    'Code.gs ainda contém lerAvaliacoesPublicas_ ou não usa lerAvaliacoesUsuario_!'
  );

  // 1.11 Privacidade & segurança: zero e-mails de alunos ou segredos em arquivos públicos
  const arquivosPublicos = ['2026-2/index.html'].concat(JS_EXTERNOS);
  const vazamentos = [];
  arquivosPublicos.forEach(function (rel) {
    const txt = readUtf8(rel);
    // E-mails de alunos (@aluno.ifsc.edu.br) nunca podem existir no repo público (exceto placeholders fictícios)
    const placeholders = new Set(['ana.s@aluno.ifsc.edu.br', 'exemplo@aluno.ifsc.edu.br']);
    const alunos = (txt.match(/[a-zA-Z0-9._%+-]+@aluno\.ifsc\.edu\.br/gi) || [])
      .filter(function (em) { return !placeholders.has(em.toLowerCase()); });
    if (alunos.length > 0) {
      vazamentos.push(rel + ' contém e-mail de estudante (@aluno.ifsc.edu.br)');
    }
    // Segredo OAuth client_secret nunca pode existir
    if (/GOCSPX-[A-Za-z0-9_-]{10,}/.test(txt)) {
      vazamentos.push(rel + ' contém possível client_secret OAuth (GOCSPX-...)');
    }
  });
  assert(
    vazamentos.length === 0,
    'Privacidade verificada: zero e-mails de alunos ou segredos OAuth nos arquivos públicos',
    'Possível vazamento de dados/segredos: ' + vazamentos.join('; ')
  );
}

// ============================================================================
// NÍVEL 2 — CONTRATO DE DADOS & TESTES UNITÁRIOS DAS FUNÇÕES PURAS
// ============================================================================
function rodarNivel2() {
  console.log('\n=== NÍVEL 2: Contrato de Dados & Testes Unitários ===');

  const html = readUtf8(INDEX_HTML);
  const liveJs = readUtf8('2026-2/pi2-live.js');
  const gradeJs = readUtf8('2026-2/pi2-grade.js');

  // 2.1 Validar projectsData embutido
  const mProj = html.match(/const\s+projectsData\s*=\s*(\[[\s\S]*?\n\s*\]);/);
  assert(!!mProj, 'Bloco const projectsData localizado em 2026-2/index.html', 'Bloco const projectsData não localizado');
  if (mProj) {
    try {
      const projetos = vm.runInNewContext('(' + mProj[1] + ')');
      assert(Array.isArray(projetos) && projetos.length >= 11, 'projectsData contém ' + projetos.length + ' projetos (>= 11)', 'projectsData com contagem inesperada: ' + (projetos && projetos.length));
      const p11 = projetos.find(function (p) { return p.id === 11; });
      assert(!!(p11 && p11.isDomiciliar === true), 'Projeto #11 preservado com isDomiciliar: true', 'Projeto #11 ausente ou sem isDomiciliar: true');
      const semTitulo = projetos.filter(function (p) { return !p.title || !p.id; });
      assert(semTitulo.length === 0, 'Todos os projetos embutidos têm id e title válidos', 'Projetos sem id/title encontrados');
    } catch (e) {
      fail('Falha ao avaliar projectsData: ' + e.message);
    }
  }

  // 2.2 Testar funções puras extraídas de pi2-live.js (linhasParaProjetos, esc, urlSegura, parseCotb)
  const blocoLinhas = extrairBloco(liveJs, '//<linhasParaProjetos>', '//</linhasParaProjetos>');
  const mEsc = liveJs.match(/function esc\(v\)[\s\S]*?\n  \}/);
  const mUrl = liveJs.match(/function urlSegura\(v\)[\s\S]*?\n  \}/);
  const mParseCotb = liveJs.match(/function parseCotb\(raw\)[\s\S]*?\n  \}/);

  assert(!!(blocoLinhas && mEsc && mUrl && mParseCotb), 'Funções puras (linhasParaProjetos, esc, urlSegura, parseCotb) extraídas', 'Falha ao localizar funções puras em pi2-live.js');

  if (blocoLinhas && mEsc && mUrl && mParseCotb) {
    const ctx = vm.createContext({});
    vm.runInContext(blocoLinhas + '\n' + mEsc[0] + '\n' + mUrl[0] + '\n' + mParseCotb[0], ctx);

    // XSS escape
    const escaped = ctx.esc('<img src=x onerror="alert(1)">\'`');
    assert(
      escaped.indexOf('<') === -1 && escaped.indexOf('"') === -1 && escaped.indexOf("'") === -1,
      'esc() neutraliza caracteres HTML/XSS (< > " \' `)',
      'esc() não escapou corretamente: ' + escaped
    );

    // urlSegura
    assert(
      ctx.urlSegura('https://jems3.sbc.org.br/cotb2027') === 'https://jems3.sbc.org.br/cotb2027' &&
      ctx.urlSegura('javascript:alert(1)') === '' &&
      ctx.urlSegura('data:text/html,<script>alert(1)</script>') === '' &&
      ctx.urlSegura('tutoriais/guia.pdf') === 'tutoriais/guia.pdf',
      'urlSegura() aceita https/PDF local e bloqueia javascript:/data:',
      'urlSegura() falhou na validação de segurança de URL'
    );

    // parseCotb
    const c1 = ctx.parseCotb('ID_JEMS: 245123\nMODALIDADE: Artigo Completo\nCONFIRMACAO:\nPaper submitted successfully');
    const c2 = ctx.parseCotb('https://www.overleaf.com/read/abcdef#123456');
    const c3 = ctx.parseCotb('PENDENTE');
    assert(
      c1.enviado === true && c1.idJems === '245123' && c2.enviado === false && c3.enviado === false,
      'parseCotb() reconhece submissão JEMS válida e ignora link Overleaf/PENDENTE',
      'parseCotb() falhou nos casos de teste'
    );

    // linhasParaProjetos
    const linhaFake = new Array(26).fill('');
    linhaFake[0] = '1';
    linhaFake[1] = 'Projeto Teste';
    linhaFake[2] = 'Ana, Bruno';
    linhaFake[5] = 'https://www.overleaf.com/read/abc123xyz';
    linhaFake[20] = 'ID_JEMS: 999';
    linhaFake[24] = 'Python, ESP32';
    const linhaInd = new Array(26).fill('');
    linhaInd[0] = '11';
    linhaInd[1] = 'Plano Individual';
    linhaInd[5] = 'https://www.overleaf.com/project/6b18a61542ee9720c4de4a59/share#9cab7ed36507270f';
    const linhaPriv = new Array(26).fill('');
    linhaPriv[0] = '2';
    linhaPriv[1] = 'Projeto Privado';
    linhaPriv[5] = 'https://www.overleaf.com/project/6b18a61542ee9720c4de4a59';
    const out = ctx.linhasParaProjetos([['ID', 'Projeto'], linhaFake, linhaInd, linhaPriv]);
    assert(
      out.length === 3 &&
      out[0].overleafStatus === 'ok' &&
      out[0].techs.length === 2 &&
      out[1].isDomiciliar === true &&
      out[1].overleafStatus === 'ok' &&
      out[2].overleafStatus === 'privado',
      'linhasParaProjetos() aceita Overleaf /read/ e /project/.../share#, marca /project/<id> privado e #11 domiciliar',
      'linhasParaProjetos() produziu saída inesperada: ' + JSON.stringify(out.map(function (x) { return [x.id, x.overleafStatus]; }))
    );
  }

  // 2.2b Testar validação url_() do Code.gs para links Overleaf (/read/, /project/.../share# e bloqueio de /project/<id>)
  const codeGsTxt = readUtf8(CODE_GS);
  const mTexto = codeGsTxt.match(/function texto_\([\s\S]*?\n\}/);
  const mUrlGs = codeGsTxt.match(/function url_\([\s\S]*?\n\}/);
  assert(!!(mTexto && mUrlGs), 'Funções texto_() e url_() localizadas em apps-script/Code.gs', 'texto_() ou url_() ausente em Code.gs');
  if (mTexto && mUrlGs) {
    const ctxGs = vm.createContext({});
    vm.runInContext(mTexto[0] + '\n' + mUrlGs[0], ctxGs);
    const shareOk = ctxGs.url_('https://www.overleaf.com/project/6b18a61542ee9720c4de4a59/share#9cab7ed36507270f', 'relatorio', true);
    const readOk = ctxGs.url_('https://pt.overleaf.com/read/abc123xyz', 'relatorio', true);
    let privBloqueado = false;
    try {
      ctxGs.url_('https://www.overleaf.com/project/6b18a61542ee9720c4de4a59', 'relatorio', true);
    } catch (_) {
      privBloqueado = true;
    }
    assert(
      shareOk.indexOf('/share#') > 0 && readOk.indexOf('/read/') > 0 && privBloqueado,
      'Code.gs url_() aceita Overleaf /read/ e /project/.../share# e bloqueia /project/<id> privado',
      'Code.gs url_() falhou na validação de links Overleaf'
    );
  }

  // 2.3 Validar critérios da Banca (7 critérios × 2,0 pts convertidos proporcionalmente para 0–10,0) em pi2-grade.js
  const mCrit = gradeJs.match(/var CRITERIOS_BANCA\s*=\s*(\[[\s\S]*?\n  \]);/);
  assert(!!mCrit, 'Constante CRITERIOS_BANCA localizada em pi2-grade.js', 'CRITERIOS_BANCA ausente em pi2-grade.js');
  if (mCrit) {
    const crits = vm.runInNewContext('(' + mCrit[1] + ')');
    const keys = crits.map(function (c) { return c.k; });
    assert(
      crits.length === 7 &&
      keys.indexOf('equipe') >= 0 &&
      keys.indexOf('cordialidade') >= 0 &&
      keys.indexOf('demo') >= 0 &&
      keys.indexOf('dominio') >= 0 &&
      keys.indexOf('tempo') >= 0 &&
      keys.indexOf('entrega_slides') >= 0 &&
      keys.indexOf('respeito_colegas') >= 0,
      'CRITERIOS_BANCA contém os 7 critérios oficiais (incluindo entrega no prazo e respeito aos colegas)',
      'CRITERIOS_BANCA fora do padrão esperado: ' + keys.join(', ')
    );
  }
  const mProp = gradeJs.match(/function calcularNotaBancaProporcional\([^)]*\)[\s\S]*?\n  \}/);
  assert(!!mProp, 'Função calcularNotaBancaProporcional() localizada em pi2-grade.js', 'calcularNotaBancaProporcional() ausente em pi2-grade.js');
  if (mProp) {
    const ctxB = vm.createContext({});
    vm.runInContext(mProp[0], ctxB);
    const n5 = ctxB.calcularNotaBancaProporcional(9.0, 5);
    const n7Max = ctxB.calcularNotaBancaProporcional(14.0, 7);
    const n7Parcial = ctxB.calcularNotaBancaProporcional(13.0, 7);
    assert(
      n5 === 9.0 && n7Max === 10.0 && n7Parcial === 9.3,
      'Conversão proporcional da banca OK (9/10→9,0; 14/14→10,0; 13/14→9,3)',
      'Conversão proporcional da banca inesperada: n5=' + n5 + ', n7Max=' + n7Max + ', n7Parcial=' + n7Parcial
    );
  }

  // 2.4 Validar sintaxe Python do scripts/sync_sheet.py (se python3 existir)
  if (fs.existsSync(SYNC_PY)) {
    const pyCheck = cp.spawnSync('python3', ['-m', 'py_compile', SYNC_PY], { encoding: 'utf8' });
    if (pyCheck.error) {
      warn('python3 indisponível para checar scripts/sync_sheet.py');
    } else {
      assert(
        pyCheck.status === 0,
        'Sintaxe Python válida: scripts/sync_sheet.py',
        'Erro de sintaxe em scripts/sync_sheet.py: ' + (pyCheck.stderr || pyCheck.stdout)
      );
    }
  }
}

// ============================================================================
// NÍVEL 3 — E2E REAL EM CHROME HEADLESS (CDP NATIVO, ZERO DEPENDÊNCIAS)
// ============================================================================
function localizarChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidatos = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  for (let i = 0; i < candidatos.length; i++) {
    if (fs.existsSync(candidatos[i])) return candidatos[i];
  }
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.zip': 'application/zip',
  '.pdf': 'application/pdf'
};

function iniciarServidorEstatico() {
  return new Promise(function (resolve, reject) {
    const server = http.createServer(function (req, res) {
      const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
      const full = path.resolve(DIR_2026, rel);
      // Permite também ../templates/
      const permitido = full.indexOf(ROOT) === 0;
      if (!permitido || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', function () {
      resolve({ server: server, port: server.address().port });
    });
  });
}

function httpGetJson(url) {
  return new Promise(function (resolve, reject) {
    http.get(url, function (res) {
      let data = '';
      res.on('data', function (chunk) { data += chunk; });
      res.on('end', function () {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

// Cliente WebSocket RFC 6455 mínimo para falar CDP com o Chrome headless
function conectarCdp(wsUrl) {
  return new Promise(function (resolve, reject) {
    const m = wsUrl.match(/^ws:\/\/([^/:]+):(\d+)(\/.*)$/);
    if (!m) return reject(new Error('WS URL inválida: ' + wsUrl));
    const host = m[1], port = Number(m[2]), wsPath = m[3];
    const key = crypto.randomBytes(16).toString('base64');
    const socket = net.createConnection({ host: host, port: port }, function () {
      socket.write(
        'GET ' + wsPath + ' HTTP/1.1\r\n' +
        'Host: ' + host + ':' + port + '\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        'Sec-WebSocket-Key: ' + key + '\r\n' +
        'Sec-WebSocket-Version: 13\r\n\r\n'
      );
    });

    let handshakeDone = false;
    let buf = Buffer.alloc(0);
    let msgId = 0;
    const pendentes = new Map();
    const listeners = [];

    function enviarTexto(str) {
      const payload = Buffer.from(str, 'utf8');
      const mask = crypto.randomBytes(4);
      let header;
      if (payload.length < 126) {
        header = Buffer.alloc(6);
        header[0] = 0x81;
        header[1] = 0x80 | payload.length;
        mask.copy(header, 2);
      } else if (payload.length < 65536) {
        header = Buffer.alloc(8);
        header[0] = 0x81;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(payload.length, 2);
        mask.copy(header, 4);
      } else {
        header = Buffer.alloc(14);
        header[0] = 0x81;
        header[1] = 0x80 | 127;
        header.writeUInt32BE(0, 2);
        header.writeUInt32BE(payload.length, 6);
        mask.copy(header, 10);
      }
      const masked = Buffer.alloc(payload.length);
      for (let i = 0; i < payload.length; i++) {
        masked[i] = payload[i] ^ mask[i % 4];
      }
      socket.write(Buffer.concat([header, masked]));
    }

    function processarFrames() {
      while (buf.length >= 2) {
        const opcode = buf[0] & 0x0f;
        let len = buf[1] & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = buf.readUInt32BE(6);
          offset = 10;
        }
        if (buf.length < offset + len) return;
        const payload = buf.slice(offset, offset + len);
        buf = buf.slice(offset + len);
        if (opcode === 1) {
          try {
            const msg = JSON.parse(payload.toString('utf8'));
            if (msg.id && pendentes.has(msg.id)) {
              const p = pendentes.get(msg.id);
              pendentes.delete(msg.id);
              if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
              else p.resolve(msg.result);
            } else if (msg.method) {
              listeners.forEach(function (fn) { fn(msg); });
            }
          } catch (_) {}
        } else if (opcode === 8) {
          socket.end();
        }
      }
    }

    socket.on('data', function (chunk) {
      buf = Buffer.concat([buf, chunk]);
      if (!handshakeDone) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        const head = buf.slice(0, idx).toString('utf8');
        buf = buf.slice(idx + 4);
        if (head.indexOf('101') === -1) {
          reject(new Error('Falha no handshake WebSocket CDP: ' + head.split('\r\n')[0]));
          return;
        }
        handshakeDone = true;
        resolve({
          send: function (method, params) {
            return new Promise(function (res, rej) {
              const id = ++msgId;
              pendentes.set(id, { resolve: res, reject: rej });
              enviarTexto(JSON.stringify({ id: id, method: method, params: params || {} }));
            });
          },
          onEvent: function (fn) { listeners.push(fn); },
          close: function () { socket.destroy(); }
        });
      }
      processarFrames();
    });

    socket.on('error', reject);
  });
}

function esperar(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

async function rodarNivel3() {
  console.log('\n=== NÍVEL 3: Smoke Test E2E em Chrome Headless ===');

  const chromeBin = localizarChrome();
  if (!chromeBin) {
    fail('Chrome/Chromium não encontrado para o Nível 3 (defina CHROME_PATH se necessário)');
    return;
  }
  ok('Chrome headless localizado: ' + chromeBin);

  let srv = null;
  let chrome = null;
  let cdp = null;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pi2-e2e-'));

  try {
    srv = await iniciarServidorEstatico();
    const debugPort = await new Promise(function (resolve, reject) {
      const s = net.createServer();
      s.listen(0, '127.0.0.1', function () {
        const p = s.address().port;
        s.close(function () { resolve(p); });
      });
      s.on('error', reject);
    });

    chrome = cp.spawn(chromeBin, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=' + debugPort,
      '--user-data-dir=' + userDataDir,
      'about:blank'
    ], { stdio: 'ignore' });

    // Aguarda porta CDP subir
    let targetWs = null;
    for (let t = 0; t < 40; t++) {
      await esperar(250);
      try {
        const targets = await httpGetJson('http://127.0.0.1:' + debugPort + '/json/list');
        const page = targets.find(function (x) { return x.type === 'page' && x.webSocketDebuggerUrl; });
        if (page) { targetWs = page.webSocketDebuggerUrl; break; }
      } catch (_) {}
    }
    if (!targetWs) {
      throw new Error('Timeout ao conectar na porta CDP do Chrome headless');
    }

    cdp = await conectarCdp(targetWs);
    const pageErrors = [];
    const consoleErrors = [];

    cdp.onEvent(function (ev) {
      if (ev.method === 'Runtime.exceptionThrown') {
        const d = ev.params && ev.params.exceptionDetails;
        const txt = (d && d.exception && d.exception.description) || (d && d.text) || 'Exceção JS desconhecida';
        pageErrors.push(txt);
      } else if (ev.method === 'Runtime.consoleAPICalled' && ev.params && ev.params.type === 'error') {
        const args = (ev.params.args || []).map(function (a) { return a.value || a.description || ''; }).join(' ');
        // Ignora falhas de rede externas (ex.: Google Fonts / CDN offline ou API externa em CI sem rede)
        if (!/Failed to load resource|ERR_INTERNET_DISCONNECTED|accounts\.google\.com/i.test(args)) {
          consoleErrors.push(args);
        }
      }
    });

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

    const loadDone = new Promise(function (resolve) {
      cdp.onEvent(function (ev) {
        if (ev.method === 'Page.loadEventFired') resolve();
      });
    });

    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + srv.port + '/index.html' });
    await Promise.race([loadDone, esperar(8000)]);
    await esperar(1200);

    async function evalJs(expr) {
      const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
      if (r && r.exceptionDetails) {
        throw new Error(r.exceptionDetails.text || 'Erro em Runtime.evaluate');
      }
      return r && r.result ? r.result.value : undefined;
    }

    // 3.1 Zero exceções JS no carregamento
    assert(
      pageErrors.length === 0,
      'Zero exceções JavaScript (pageerror) no carregamento inicial',
      'Exceções JS detectadas no navegador: ' + pageErrors.join(' | ')
    );
    assert(
      consoleErrors.length === 0,
      'Zero erros críticos no console do navegador',
      'console.error detectado: ' + consoleErrors.join(' | ')
    );

    // 3.2 Cards de projetos renderizados + #pi2-auth presente
    const inicial = await evalJs(`(function(){
      var cards = document.querySelectorAll('#projectsContainer [id^="project-card-"]').length;
      var auth = !!document.getElementById('pi2-auth');
      var hasSwitch = typeof window.switchTab === 'function';
      var hasOpenModal = typeof window.openModal === 'function';
      var hasPI2 = !!window.PI2;
      return { cards: cards, auth: auth, hasSwitch: hasSwitch, hasOpenModal: hasOpenModal, hasPI2: hasPI2 };
    })()`);

    assert(inicial.cards >= 11, 'Projetos renderizados em #projectsContainer: ' + inicial.cards + ' cards', 'Projetos NÃO renderizados (cards=' + inicial.cards + ')');
    assert(inicial.auth && inicial.hasSwitch && inicial.hasOpenModal && inicial.hasPI2, 'API global pronta (#pi2-auth, switchTab, openModal, window.PI2)', 'Funções globais ausentes: ' + JSON.stringify(inicial));

    // 3.3 Navegação entre abas principais + verificação de cliques não bloqueados
    const abasTeste = ['projetos', 'demandas', 'mural', 'notas', 'timeline', 'eventos', 'utilitarios', 'cotb-2027'];
    const falhasAbas = [];
    for (let i = 0; i < abasTeste.length; i++) {
      const aba = abasTeste[i];
      const okAba = await evalJs(`(function(){
        switchTab('${aba}');
        var el = document.getElementById('tab-${aba}');
        return !!(el && el.classList.contains('active') && getComputedStyle(el).display !== 'none');
      })()`);
      if (!okAba) falhasAbas.push(aba);
    }
    assert(
      falhasAbas.length === 0,
      'Todas as ' + abasTeste.length + ' abas principais alternam e ficam visíveis via switchTab()',
      'Falha ao abrir abas: ' + falhasAbas.join(', ')
    );

    // 3.3b Verificar privacidade da aba 4. Notas sem login (sem tabela da turma; exibe bloqueio privado)
    const notasPriv = await evalJs(`(function(){
      switchTab('notas');
      var temBloqueio = !!document.getElementById('pi2-notas-privado');
      var temTabela = !!document.getElementById('pi2-tabela-notas');
      return { temBloqueio: temBloqueio, temTabela: temTabela };
    })()`);
    assert(
      notasPriv.temBloqueio && !notasPriv.temTabela,
      'Privacidade da aba Notas OK: sem login exibe bloqueio privado e oculta tabela da turma',
      'FALHA DE PRIVACIDADE na aba Notas sem login: ' + JSON.stringify(notasPriv)
    );

    // 3.4 Verificar links clicáveis na aba COTB 2027 e imagem do JEMS carregada
    const cotbCheck = await evalJs(`(function(){
      switchTab('cotb-2027');
      var sec = document.getElementById('tab-cotb-2027');
      var linkJems = sec.querySelector('a[href="https://jems3.sbc.org.br/cotb2027"]');
      var img = sec.querySelector('img[src="jems-cotb-2027-submissao.jpg"]');
      var cs = linkJems ? getComputedStyle(linkJems) : null;
      return {
        temLinkJems: !!linkJems,
        clicavel: !!(cs && cs.pointerEvents !== 'none' && cs.visibility !== 'hidden'),
        imgCarregada: !!(img && img.complete && img.naturalWidth > 100)
      };
    })()`);
    assert(
      cotbCheck.temLinkJems && cotbCheck.clicavel,
      'Link oficial JEMS (COTB 2027) presente e clicável (pointer-events ativo)',
      'Link JEMS ausente ou bloqueado na aba COTB: ' + JSON.stringify(cotbCheck)
    );
    assert(
      cotbCheck.imgCarregada,
      'Imagem jems-cotb-2027-submissao.jpg carregada com sucesso no navegador',
      'Imagem jems-cotb-2027-submissao.jpg não carregou na aba COTB'
    );

    // 3.5 Abrir e fechar modal de projeto (openModal(1) / closeModal())
    const modalCheck = await evalJs(`(function(){
      switchTab('projetos');
      openModal(1);
      var m = document.getElementById('projectModal');
      var c = document.getElementById('modalContent');
      var aberto = !!(m && m.classList.contains('open'));
      var temConteudo = !!(c && c.textContent.indexOf('PROJETO #1') >= 0 && c.textContent.indexOf('Objetivo Geral') >= 0);
      closeModal();
      var fechado = !(m && m.classList.contains('open'));
      return { aberto: aberto, temConteudo: temConteudo, fechado: fechado };
    })()`);
    assert(
      modalCheck.aberto && modalCheck.temConteudo && modalCheck.fechado,
      'Modal de projeto openModal(1) abre com conteúdo completo e fecha corretamente',
      'Falha no fluxo de modal: ' + JSON.stringify(modalCheck)
    );

    // 3.5b Verificar abertura do modal de Recado (docente e estudante) clicando no botão Recado do card
    const recadoCheck = await evalJs(`(function(){
      var prevUser = PI2.usuario;
      PI2.usuario = { email: 'chameoandre@gmail.com', nome: 'Docente Teste', papel: 'docente', status: 'ativo', projetos: ['*'] };
      renderProjects();
      var btnDoc = document.querySelector('#project-card-1 [data-pi2-recado]');
      if (btnDoc) btnDoc.click();
      var docOk = !!(document.getElementById('pi2Modal') && document.getElementById('pi2Modal').classList.contains('open') && document.getElementById('form-pi2-recado') && document.getElementById('recado-projeto-alvo').value === '1');
      PI2.fecharModal();

      PI2.usuario = { email: 'teste@aluno.ifsc.edu.br', nome: 'Aluno Teste', papel: 'aluno', status: 'ativo', projetos: [1] };
      renderProjects();
      var btnAlu = document.querySelector('#project-card-1 [data-pi2-recado]');
      if (btnAlu) btnAlu.click();
      var aluOk = !!(document.getElementById('pi2Modal') && document.getElementById('pi2Modal').classList.contains('open') && document.getElementById('form-pi2-recado'));
      PI2.fecharModal();

      PI2.usuario = prevUser;
      renderProjects();
      return { docOk: docOk, aluOk: aluOk };
    })()`);
    assert(
      recadoCheck.docOk && recadoCheck.aluOk,
      'Botão Recado nos cards abre modal #form-pi2-recado corretamente (docente com grupo pré-selecionado e estudante)',
      'Falha ao abrir modal de Recado: ' + JSON.stringify(recadoCheck)
    );

    // 3.6 Verificar mobile (390px) e alternância de tema claro/escuro sem erros
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await esperar(250);
    const mobileCheck = await evalJs(`(function(){
      var root = document.documentElement;
      if (typeof window.toggleTheme === 'function') {
        window.toggleTheme();
        window.toggleTheme();
      }
      var overflow = document.documentElement.scrollWidth - window.innerWidth;
      return { overflow: overflow, tema: root.getAttribute('data-theme') || 'dark' };
    })()`);
    assert(
      mobileCheck.overflow <= 16,
      'Layout mobile (390px) sem estouro horizontal (overflow=' + mobileCheck.overflow + 'px)',
      'Estouro horizontal em 390px: ' + mobileCheck.overflow + 'px'
    );

    // 3.7 Reconfirma zero exceções após todas as interações
    assert(
      pageErrors.length === 0,
      'Zero exceções JS após navegação por abas, modal e mobile',
      'Exceções JS durante interações: ' + pageErrors.join(' | ')
    );
  } catch (e) {
    fail('Erro ao executar Nível 3 (Chrome headless): ' + e.message);
  } finally {
    if (cdp) try { cdp.close(); } catch (_) {}
    if (chrome) try { chrome.kill('SIGKILL'); } catch (_) {}
    if (srv && srv.server) try { srv.server.close(); } catch (_) {}
    try { fs.rmSync ? fs.rmSync(userDataDir, { recursive: true, force: true }) : cp.spawnSync('rm', ['-rf', userDataDir]); } catch (_) {}
  }
}

// ============================================================================
// NÍVEL 4 — BACKEND APPS SCRIPT (GET /exec + PRIVACIDADE)
// ============================================================================
function httpsGetFollow(url, hops) {
  return new Promise(function (resolve, reject) {
    if (hops > 5) return reject(new Error('Muitos redirecionamentos'));
    https.get(url, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(httpsGetFollow(res.headers.location, hops + 1));
      }
      let data = '';
      res.on('data', function (chunk) { data += chunk; });
      res.on('end', function () { resolve({ status: res.statusCode, body: data }); });
    }).on('error', reject);
  });
}

async function rodarNivel4() {
  console.log('\n=== NÍVEL 4: Integração Backend Apps Script (GET /exec) ===');
  const cfgTxt = readUtf8('2026-2/pi2-config.js');
  const mApi = cfgTxt.match(/apiUrl:\s*['"](https:\/\/[^'"]+\/exec)['"]/);
  if (!mApi) {
    fail('apiUrl não encontrada em 2026-2/pi2-config.js');
    return;
  }
  try {
    const resp = await httpsGetFollow(mApi[1], 0);
    assert(resp.status === 200, 'HTTP 200 em GET /exec', 'Status HTTP inesperado em /exec: ' + resp.status);
    const json = JSON.parse(resp.body);
    assert(json && json.ok === true, 'Payload JSON com {"ok":true}', 'Payload inesperado: ' + resp.body.slice(0, 120));
    assert(Array.isArray(json.projetos) && json.projetos.length >= 10, 'GET /exec retornou ' + (json.projetos ? json.projetos.length : 0) + ' projetos', 'GET /exec sem lista de projetos válida');
    assert(
      !Array.isArray(json.avaliacoes) || json.avaliacoes.length === 0,
      'Privacidade GET /exec OK: nenhuma nota/avaliação exposta no endpoint público',
      'VAZAMENTO no GET público /exec: ' + (json.avaliacoes && json.avaliacoes.length) + ' avaliações expostas (republique apps-script/Code.gs!)'
    );

    // Privacidade: nenhum e-mail na resposta pública do GET
    const emailsEncontrados = (resp.body.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
      .filter(function (em) { return !EMAILS_PUBLICOS_PERMITIDOS.has(em.toLowerCase()); });
    assert(
      emailsEncontrados.length === 0,
      'Privacidade GET /exec OK: nenhum e-mail de aluno ou privado exposto',
      'VAZAMENTO no GET público /exec — e-mails encontrados: ' + emailsEncontrados.slice(0, 5).join(', ')
    );
  } catch (e) {
    fail('Falha ao consultar GET /exec: ' + e.message);
  }
}

// ============================================================================
// EXECUÇÃO PRINCIPAL
// ============================================================================
(async function main() {
  const opts = parseArgs(process.argv);
  const t0 = Date.now();

  if (opts.apenas === 'n1') {
    rodarNivel1();
  } else if (opts.apenas === 'n2') {
    rodarNivel2();
  } else if (opts.apenas === 'n3') {
    await rodarNivel3();
  } else if (opts.apenas === 'n4') {
    await rodarNivel4();
  } else {
    rodarNivel1();
    if (opts.nivel >= 2) rodarNivel2();
    if (opts.nivel >= 3) await rodarNivel3();
    if (opts.nivel >= 4) await rodarNivel4();
  }

  const dur = ((Date.now() - t0) / 1000).toFixed(2);
  console.log('\n------------------------------------------------------------');
  console.log('Resumo: ' + results.passed + ' passaram | ' + results.failed + ' falharam | ' + results.warnings + ' avisos (' + dur + 's)');
  console.log('------------------------------------------------------------');

  if (results.failed > 0) {
    process.exit(1);
  }
})();
