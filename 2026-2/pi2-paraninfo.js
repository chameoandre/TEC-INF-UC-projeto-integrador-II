/* PI-II — Questionário do paraninfo (formatura INF-2024, dezembro/2026).
 * Faixa no topo da aba Projetos convidando cada estudante a responder 5 perguntas curtas,
 * todas opcionais, com a saída "Não me sinto à vontade para responder".
 * As respostas vão só para a aba privada "paraninfo" (Apps Script: responderParaninfo /
 * meuParaninfo) e só o prof. André as lê (paraninfoRespostas). Nada disso sai no GET público.
 * Depende de PI2.interno, exposto pelo pi2-live.js. */
(function () {
  'use strict';
  var PI2 = window.PI2 || (window.PI2 = {});
  var PRAZO = '2026-12-16T23:59:59-03:00';           // o servidor confere o prazo de verdade
  var LEITORES = ['andre.moraes@ifsc.edu.br', 'chameoandre@gmail.com'];
  var MAX = 600;
  var PERGUNTAS = [
    { id: 'sonho',   texto: 'Qual é o seu maior sonho?' },
    { id: 'familia', texto: 'O que você gostaria de dizer à sua família, ou a quem te criou, e nunca teve coragem de dizer?' },
    { id: 'medo',    texto: 'Qual é o seu maior medo?' },
    { id: 'futuro',  texto: 'O que você espera do futuro?' },
    { id: 'pessoa',  texto: 'Quem é a pessoa mais importante para você, e por quê?' }
  ];

  function I() { return PI2.interno || {}; }
  function esc(v) { return I().esc ? I().esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aberto() { return Date.now() <= new Date(PRAZO).getTime(); }
  function usuario() { return PI2.usuario || null; }
  function logado() { return !!usuario(); }
  function ehLeitor() { var u = usuario(); return !!(u && LEITORES.indexOf(String(u.email || '').toLowerCase()) >= 0); }
  function ehDocente() { return !!(I().ehDocente && I().ehDocente()); }
  function dataHora(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' às ' + p(d.getHours()) + 'h' + p(d.getMinutes());
  }

  // Estado da resposta do estudante logado (carregado uma vez por login).
  var meu = { email: null, carregando: false, resposta: null, carregado: false };

  function carregarMinha() {
    var u = usuario();
    if (!u || ehDocente() || !I().api) return;
    if (meu.email === u.email && (meu.carregado || meu.carregando)) return;
    meu = { email: u.email, carregando: true, resposta: null, carregado: false };
    I().api('meuParaninfo', {}).then(function (d) {
      if (meu.email !== u.email) return;
      meu.resposta = d.paraninfo && d.paraninfo.resposta; meu.carregado = true; meu.carregando = false;
      desenhar();
    }).catch(function () { meu.carregando = false; });
  }

  // ------------------------------------------------------------------ faixa
  function desenhar() {
    var alvo = document.getElementById('pi2-paraninfo');
    if (!alvo) return;
    var u = usuario();
    var html = '';
    if (ehLeitor()) {
      html = faixa('fa-envelope-open-text', 'Questionário do paraninfo (visível só para você)',
        aberto() ? 'Aberto até ' + esc(dataHora(PRAZO)) + '. Os demais docentes não veem esta faixa nem as respostas.' : 'Encerrado em ' + esc(dataHora(PRAZO)) + '.',
        '<button type="button" class="pi2-btn primario" data-paraninfo="respostas"><i class="fa-solid fa-book-open"></i> Ver respostas</button>' +
        '<button type="button" class="pi2-btn" data-paraninfo="previa"><i class="fa-regular fa-eye"></i> Ver como o estudante vê</button>');
    } else if (u && ehDocente()) {
      html = '';
    } else if (!aberto()) {
      html = '';
    } else if (!u) {
      html = faixa('fa-heart', 'Um pedido especial do prof. André para a INF 2024',
        'Cinco perguntas curtas para o discurso de formatura. Todas são opcionais, e só o prof. André lê as respostas. Prazo: ' + esc(dataHora(PRAZO)) + '.',
        '<button type="button" class="pi2-btn primario" data-paraninfo="login"><i class="fa-solid fa-right-to-bracket"></i> Entrar para responder</button>');
    } else if (!meu.carregado) {
      html = faixa('fa-heart', 'Um pedido especial do prof. André para a INF 2024', 'Carregando…', '');
      carregarMinha();
    } else if (meu.resposta && meu.resposta.situacao === 'respondeu') {
      html = faixa('fa-circle-check', 'Obrigado por responder!',
        'Recebido em ' + esc(dataHora(meu.resposta.atualizadoEm)) + '. Você pode revisar as suas respostas até ' + esc(dataHora(PRAZO)) + '.',
        '<button type="button" class="pi2-btn" data-paraninfo="form"><i class="fa-solid fa-pen"></i> Revisar respostas</button>', 'ok');
    } else if (meu.resposta && meu.resposta.situacao === 'prefere_nao') {
      html = faixa('fa-hand-holding-heart', 'Tudo bem, de verdade.',
        'Obrigado por ter aberto o questionário. Se mudar de ideia, ele fica aberto até ' + esc(dataHora(PRAZO)) + '.',
        '<button type="button" class="pi2-btn" data-paraninfo="form"><i class="fa-solid fa-pen"></i> Responder mesmo assim</button>', 'ok');
    } else {
      html = faixa('fa-heart', 'Um pedido especial do prof. André para a INF 2024',
        'Cinco perguntas curtas para o discurso de formatura. Todas são opcionais, e só o prof. André lê as respostas. Prazo: ' + esc(dataHora(PRAZO)) + '.',
        '<button type="button" class="pi2-btn primario" data-paraninfo="form"><i class="fa-solid fa-feather-pointed"></i> Responder agora</button>');
    }
    alvo.innerHTML = html;
  }

  function faixa(icone, titulo, texto, botoes, tipo) {
    var selo = tipo === 'ok'
      ? '<span class="pi2-paraninfo-selo ok"><i class="fa-solid fa-check"></i> Formatura INF 2024 · Respondido</span>'
      : '<span class="pi2-paraninfo-selo"><i class="fa-solid fa-graduation-cap"></i> Formatura INF 2024 · Paraninfo</span>';
    return '<section class="pi2-paraninfo' + (tipo ? ' ' + tipo : '') + '" aria-label="Questionário do paraninfo">' +
      '<div class="pi2-paraninfo-icone"><i class="fa-solid ' + icone + '"></i></div>' +
      '<div class="pi2-paraninfo-texto">' + selo + '<strong>' + titulo + '</strong><span>' + texto + '</span></div>' +
      '<div class="pi2-paraninfo-acoes">' + botoes + '</div></section>';
  }

  // ------------------------------------------------------------------ formulário
  function abrirFormulario(previa) {
    var i = I();
    if (!previa && !logado()) { if (i.abrirLogin) i.abrirLogin(function () { abrirFormulario(false); }); return; }
    if (!previa && !aberto()) { if (i.aviso) i.aviso('O questionário foi encerrado.', 'warning'); return; }
    var r = (!previa && meu.resposta && meu.resposta.situacao === 'respondeu') ? meu.resposta : {};
    var nome = previa ? 'estudante' : (usuario().nome || '').split(' ')[0];
    var campos = PERGUNTAS.map(function (p, n) {
      var v = r[p.id] || '';
      return '<div class="pi2-field pi2-paraninfo-perg">' +
        '<label for="pi2-par-' + p.id + '"><span class="pi2-paraninfo-num">' + (n + 1) + '</span> ' + esc(p.texto) + '</label>' +
        '<textarea id="pi2-par-' + p.id + '" name="' + p.id + '" class="pi2-curto" maxlength="' + MAX + '" rows="2" placeholder="Uma ou duas frases bastam (opcional)">' + esc(v) + '</textarea>' +
        '<span class="pi2-hint pi2-paraninfo-cont" data-cont="' + p.id + '">' + v.length + ' / ' + MAX + '</span>' +
      '</div>';
    }).join('');
    var corpo = i.abrirModal(
      i.cabecalho((previa ? '[Prévia] ' : '') + 'Olá, ' + esc(nome) + '! Um pedido especial', 'Formatura da INF 2024 · prazo: ' + esc(dataHora(PRAZO))) +
      '<div class="pi2-paraninfo-intro">' +
        '<p>Estou preparando o meu discurso de paraninfo e quero que ele tenha um pouco da voz de vocês. Por isso, peço que você responda às perguntas abaixo <b>de forma curta</b>, do jeito que vier.</p>' +
        '<ul>' +
          '<li><i class="fa-solid fa-lock"></i> <b>Só eu leio as respostas.</b> Nenhum outro professor ou colega tem acesso a elas.</li>' +
          '<li><i class="fa-solid fa-user-secret"></i> No discurso, nada será lido com o seu nome.</li>' +
          '<li><i class="fa-solid fa-hand-holding-heart"></i> Todas as perguntas são opcionais. Se não se sentir à vontade, deixe em branco e clique em <b>"Não me sinto à vontade para responder"</b>. Está tudo bem.</li>' +
        '</ul>' +
        '<p class="pi2-paraninfo-assina">Com carinho, prof. André</p>' +
      '</div>' +
      '<form id="pi2-par-form" class="pi2-form">' + campos +
        '<div class="pi2-erro" role="alert"></div>' +
        '<div class="pi2-actions pi2-paraninfo-botoes">' +
          '<button type="button" class="pi2-btn" id="pi2-par-nao"><i class="fa-solid fa-hand-holding-heart"></i> Não me sinto à vontade para responder</button>' +
          '<button type="submit" class="pi2-btn primario"' + (previa ? ' disabled title="Prévia: o envio fica desativado para docentes"' : '') + '><i class="fa-solid fa-paper-plane"></i> Enviar respostas</button>' +
        '</div>' +
      '</form>', false);

    var form = i.$('#pi2-par-form', corpo);
    form.addEventListener('input', function (ev) {
      var t = ev.target; if (!t || !t.name) return;
      var c = i.$('[data-cont="' + t.name + '"]', form); if (c) c.textContent = t.value.length + ' / ' + MAX;
    });
    if (previa) {
      i.$('#pi2-par-nao', corpo).onclick = function () { if (i.aviso) i.aviso('Prévia: nada foi enviado.'); };
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      return;
    }
    i.aoEnviar(form, function (fd) {
      var respostas = {};
      PERGUNTAS.forEach(function (p) { respostas[p.id] = String(fd.get(p.id) || '').trim(); });
      if (!PERGUNTAS.some(function (p) { return respostas[p.id]; })) {
        throw new Error('Escreva ao menos uma resposta, ou clique em "Não me sinto à vontade para responder".');
      }
      return i.api('responderParaninfo', { situacao: 'respondeu', respostas: respostas }).then(function (d) {
        meu.resposta = d.paraninfo && d.paraninfo.resposta; meu.carregado = true;
        i.fecharModal(); desenhar();
        if (i.aviso) i.aviso('Respostas enviadas. Muito obrigado!');
      });
    });
    i.$('#pi2-par-nao', corpo).onclick = function () {
      var b = this; b.disabled = true;
      var erro = i.$('.pi2-erro', form); if (erro) erro.textContent = '';
      i.api('responderParaninfo', { situacao: 'prefere_nao' }).then(function (d) {
        meu.resposta = d.paraninfo && d.paraninfo.resposta; meu.carregado = true;
        i.fecharModal(); desenhar();
        if (i.aviso) i.aviso('Tudo bem. Obrigado por ter vindo até aqui.');
      }).catch(function (e) { b.disabled = false; if (erro) erro.textContent = e.message || String(e); });
    };
  }

  // ------------------------------------------------------------------ respostas (só prof. André)
  var cacheRespostas = null;

  function abrirRespostas() {
    var i = I();
    if (!ehLeitor()) return;
    var corpo = i.abrirModal(i.cabecalho('Questionário do paraninfo · respostas', 'Carregando…'), true);
    i.api('paraninfoRespostas', {}).then(function (d) {
      cacheRespostas = d.paraninfo || { respostas: [], pendentes: [] };
      desenharRespostas(corpo, '');
    }).catch(function (e) {
      corpo.innerHTML = i.cabecalho('Questionário do paraninfo', '') + '<div class="pi2-erro">' + esc(e.message || e) + '</div>';
    });
  }

  function desenharRespostas(corpo, filtro) {
    var i = I(); var q = cacheRespostas;
    var todas = (q.respostas || []).slice().sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR'); });
    var resp = todas.filter(function (r) { return r.situacao === 'respondeu'; });
    var nao = todas.filter(function (r) { return r.situacao === 'prefere_nao'; });
    var f = String(filtro || '').toLowerCase();
    var visiveis = resp.filter(function (r) {
      if (!f) return true;
      return [r.nome, r.nomeGoogle].concat(PERGUNTAS.map(function (p) { return r[p.id]; })).join(' ').toLowerCase().indexOf(f) >= 0;
    });
    var cartoes = visiveis.map(function (r) {
      return '<article class="pi2-paraninfo-resp">' +
        '<div class="pi2-paraninfo-resp-cab"><strong>' + esc(r.nome) + '</strong>' +
          (r.nomeGoogle && r.nomeGoogle !== r.nome ? ' <span class="pi2-hint">(conta: ' + esc(r.nomeGoogle) + ')</span>' : '') +
          (r.projetos ? ' <span class="pi2-paraninfo-tag">#' + esc(String(r.projetos).split(',').join(', #')) + '</span>' : '') +
          (r.statusConta && r.statusConta !== 'ativo' ? ' <span class="pi2-paraninfo-tag alerta" title="Conta Google ainda não vinculada a um projeto">conta não vinculada</span>' : '') +
          '<span class="pi2-hint">' + esc(dataHora(r.atualizadoEm)) + '</span></div>' +
        '<dl>' + PERGUNTAS.map(function (p) {
          return '<dt>' + esc(p.texto) + '</dt><dd>' + (r[p.id] ? esc(r[p.id]) : '<span class="pi2-hint">(em branco)</span>') + '</dd>';
        }).join('') + '</dl></article>';
    }).join('') || '<p class="pi2-hint">' + (f ? 'Nada encontrado com esse filtro.' : 'Nenhuma resposta ainda.') + '</p>';

    corpo.innerHTML = i.cabecalho('Questionário do paraninfo · respostas',
      (q.aberto ? 'Aberto até ' : 'Encerrado em ') + esc(dataHora(q.prazo)) + ' · visível só para você') +
      '<div class="pi2-paraninfo-kpis">' +
        '<div><b>' + resp.length + '</b><span>responderam</span></div>' +
        '<div><b>' + nao.length + '</b><span>preferiram não responder</span></div>' +
        '<div><b>' + (q.pendentes || []).length + '</b><span>ainda não responderam</span></div>' +
      '</div>' +
      '<div class="pi2-paraninfo-ferramentas">' +
        '<input type="search" id="pi2-par-filtro" placeholder="Filtrar por nome ou palavra…" value="' + esc(filtro || '') + '">' +
        '<button type="button" class="pi2-btn" id="pi2-par-copiar"><i class="fa-regular fa-copy"></i> Copiar tudo como texto</button>' +
        '<button type="button" class="pi2-btn" id="pi2-par-csv"><i class="fa-solid fa-file-csv"></i> Baixar planilha (.csv)</button>' +
        '<button type="button" class="pi2-btn" id="pi2-par-atualizar"><i class="fa-solid fa-rotate"></i> Atualizar</button>' +
      '</div>' +
      '<div class="pi2-paraninfo-lista">' + cartoes + '</div>' +
      (nao.length ? '<p class="pi2-paraninfo-rodape"><b>Preferiram não responder:</b> ' + nao.map(function (r) { return esc(r.nome); }).join(', ') + '</p>' : '') +
      ((q.pendentes || []).length ? '<p class="pi2-paraninfo-rodape"><b>Ainda não responderam</b> (contas vinculadas na aba membros; quem entrou com outra conta Google pode aparecer acima com o nome da conta): ' +
        q.pendentes.map(function (p) { return esc(p.nome) + (p.projetos ? ' <span class="pi2-hint">#' + esc(p.projetos) + '</span>' : ''); }).join(', ') + '</p>' : '');

    var campo = i.$('#pi2-par-filtro', corpo);
    campo.oninput = function () {
      var v = campo.value, pos = campo.selectionStart;
      desenharRespostas(corpo, v);
      var novo = i.$('#pi2-par-filtro', corpo); novo.focus(); try { novo.setSelectionRange(pos, pos); } catch (e) {}
    };
    i.$('#pi2-par-copiar', corpo).onclick = function () { copiarTexto(resp); };
    i.$('#pi2-par-csv', corpo).onclick = function () { baixarCsv(todas); };
    i.$('#pi2-par-atualizar', corpo).onclick = abrirRespostas;
  }

  function copiarTexto(lista) {
    var txt = lista.map(function (r) {
      return '■ ' + r.nome + (r.projetos ? ' (#' + r.projetos + ')' : '') + '\n' +
        PERGUNTAS.map(function (p) { return '  ' + p.texto + '\n  → ' + (r[p.id] || '(em branco)'); }).join('\n');
    }).join('\n\n');
    var ok = function () { if (I().aviso) I().aviso('Respostas copiadas.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { window.prompt('Copie o texto:', txt); });
    else window.prompt('Copie o texto:', txt);
  }

  function baixarCsv(lista) {
    var cel = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var cab = ['nome', 'conta_google', 'projetos', 'situacao', 'atualizado_em'].concat(PERGUNTAS.map(function (p) { return p.texto; }));
    var linhas = [cab.map(cel).join(';')].concat(lista.map(function (r) {
      return [r.nome, r.nomeGoogle, r.projetos, r.situacao === 'prefere_nao' ? 'preferiu não responder' : 'respondeu', dataHora(r.atualizadoEm)]
        .concat(PERGUNTAS.map(function (p) { return r[p.id]; })).map(cel).join(';');
    }));
    var blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'paraninfo-inf2024-respostas.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // ------------------------------------------------------------------ ligações
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-paraninfo]');
    if (!b) return;
    var acao = b.getAttribute('data-paraninfo');
    if (acao === 'form') abrirFormulario(false);
    else if (acao === 'previa') abrirFormulario(true);
    else if (acao === 'respostas') abrirRespostas();
    else if (acao === 'login' && I().abrirLogin) I().abrirLogin(function () { desenhar(); });
  });

  function garantirContainer() {
    if (document.getElementById('pi2-paraninfo')) return;
    var ref = document.getElementById('pi2-mural-atalho');
    if (!ref || !ref.parentNode) return;
    var div = document.createElement('div'); div.id = 'pi2-paraninfo';
    ref.parentNode.insertBefore(div, ref);
  }

  function iniciar() {
    garantirContainer();
    desenhar();
    // Redesenha quando a área de login muda (entrar, sair, sessão restaurada).
    var auth = document.getElementById('pi2-auth');
    if (auth && window.MutationObserver) {
      var ultimo = null;
      new MutationObserver(function () {
        var u = usuario(); var chave = u ? u.email + '|' + u.status : '';
        if (chave === ultimo) return; ultimo = chave;
        if (!u) meu = { email: null, carregando: false, resposta: null, carregado: false };
        desenhar();
      }).observe(auth, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  PI2.desenharParaninfo = desenhar;
  PI2.abrirParaninfo = function () { abrirFormulario(false); };
})();
