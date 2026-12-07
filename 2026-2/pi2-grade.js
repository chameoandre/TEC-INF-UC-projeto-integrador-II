/* PI-II — Grade Modular de Notas, Submissão COTB (JEMS) e Avaliação de Pares.
 *
 * Separa a avaliação do semestre em 5 blocos independentes com pesos configuráveis:
 *   N1 Projeto & Rubricas (D1–D4 + Artefatos)  — padrão 20% (preserva notas já lançadas)
 *   N2 Apresentação Final (03/12 e 10/12)      — padrão 30%
 *   N3 Artigo COTB / JEMS (ID + confirmação)   — padrão 30%
 *   N4 Pontualidade nas Entregas               — padrão 10%
 *   N5 Participação & Avaliação de Pares       — padrão 10%
 *   = Nota Final Ponderada (exibe "Parcial" enquanto algum bloco estiver em aberto).
 *
 * Depende de PI2.interno, exposto pelo pi2-live.js.
 */
(function () {
  'use strict';

  var PI2 = window.PI2 || (window.PI2 = {});
  function I() { return PI2.interno || {}; }
  function esc(v) { return I().esc ? I().esc(v) : String(v == null ? '' : v); }
  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }
  function dd(n) { return (n < 10 ? '0' : '') + n; }

  function parseNota(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).trim().replace(',', '.');
    if (!s) return null;
    var n = parseFloat(s);
    return isNaN(n) ? null : Math.max(0, Math.min(10, n));
  }
  function fmtNota(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    return (Math.round((Number(n) + 1e-9) * 10) / 10).toFixed(1).replace('.', ',');
  }
  function campoNota(v) {
    var n = parseNota(v);
    return n === null ? '' : fmtNota(n);
  }
  function parseNotaCrit(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).trim().replace(',', '.');
    if (!s) return null;
    var n = parseFloat(s);
    return isNaN(n) ? null : Math.max(0, Math.min(2, n));
  }

  // 7 critérios oficiais da Banca de Apresentação Final (até 2,0 pts cada, convertidos proporcionalmente para 0–10,0)
  var CRITERIOS_BANCA = [
    {
      k: 'equipe',
      rotulo: 'Participação de todos do grupo',
      rotuloIndiv: 'Autonomia & Defesa Individual',
      desc: 'Equilíbrio de fala, divisão de papéis e engajamento de cada integrante.',
      descIndiv: 'Segurança, organização e domínio na condução individual da apresentação.',
      legadoBool: 'apresentacao_equipe',
      icone: 'fa-users'
    },
    {
      k: 'cordialidade',
      rotulo: 'Cordialidade & Postura',
      desc: 'Respeito, comunicação clara, postura profissional diante da turma e escuta ativa.',
      legadoBool: null,
      icone: 'fa-handshake'
    },
    {
      k: 'demo',
      rotulo: 'Demonstração de Código e/ou Funcionalidades',
      desc: 'Execução prática do protótipo/sistema ao vivo ou exibição real do código-fonte.',
      legadoBool: 'apresentacao_demo',
      icone: 'fa-laptop-code'
    },
    {
      k: 'dominio',
      rotulo: 'Domínio Técnico, Método & Resultados',
      desc: 'Clareza sobre o problema, metodologia, experimentos/dados reais e respostas à arguição.',
      legadoBool: 'apresentacao_dominio',
      icone: 'fa-brain'
    },
    {
      k: 'tempo',
      rotulo: 'Gestão do Tempo & Organização Visual',
      desc: 'Respeito ao limite de até 10 min, encadeamento lógico da fala e clareza dos slides.',
      legadoBool: 'apresentacao_tempo',
      icone: 'fa-stopwatch'
    },
    {
      k: 'entrega_slides',
      rotulo: 'Entrega da Apresentação (Slides) no Prazo',
      rotuloIndiv: 'Entrega da Apresentação (Vídeo/Slides) no Prazo',
      desc: 'Envio prévio dos slides/apresentação do trabalho dentro do prazo (pontuação reduzida em caso de atraso).',
      descIndiv: 'Envio do vídeo gravado / slides da apresentação individual dentro do prazo (pontuação reduzida em caso de atraso).',
      legadoBool: null,
      icone: 'fa-file-arrow-up',
      niveis: [
        { val: '0,0', num: 0, rotulo: 'Não entregou', cls: 'n0' },
        { val: '1,0', num: 1, rotulo: 'Com atraso', cls: 'n1' },
        { val: '1,5', num: 1.5, rotulo: 'Atraso leve', cls: 'n2' },
        { val: '2,0', num: 2, rotulo: 'No prazo', cls: 'n3' }
      ]
    },
    {
      k: 'respeito_colegas',
      rotulo: 'Educação & Respeito às Apresentações dos Colegas',
      desc: 'Postura educada, atenção, silêncio e respeito durante as apresentações dos demais grupos da turma.',
      descIndiv: 'Postura cordial, educação e respeito na interação com colegas e docentes durante a etapa de apresentações.',
      legadoBool: null,
      icone: 'fa-ear-listen',
      niveis: [
        { val: '0,0', num: 0, rotulo: 'Desrespeitoso', cls: 'n0' },
        { val: '1,0', num: 1, rotulo: 'Parcial', cls: 'n1' },
        { val: '1,5', num: 1.5, rotulo: 'Bom', cls: 'n2' },
        { val: '2,0', num: 2, rotulo: 'Exemplar', cls: 'n3' }
      ]
    }
  ];

  var NIVEIS_BANCA = [
    { val: '0,0', num: 0, rotulo: 'Não atendeu', cls: 'n0' },
    { val: '1,0', num: 1, rotulo: 'Parcial', cls: 'n1' },
    { val: '1,5', num: 1.5, rotulo: 'Bom', cls: 'n2' },
    { val: '2,0', num: 2, rotulo: 'Excelente', cls: 'n3' }
  ];

  function calcularNotaBancaProporcional(soma, preenchidos) {
    if (!preenchidos || preenchidos <= 0) return null;
    var maxPreenchido = preenchidos * 2;
    return Math.min(10, Math.round((((soma / maxPreenchido) * 10) + 1e-9) * 10) / 10);
  }

  function textoBadgeBanca(soma, preenchidos) {
    var totalCrit = CRITERIOS_BANCA.length;
    if (!preenchidos || preenchidos <= 0) return '0/' + totalCrit + ' critérios preenchidos';
    var maxPreenchido = preenchidos * 2;
    var nota10 = calcularNotaBancaProporcional(soma, preenchidos);
    return fmtNota(nota10) + ' / 10,0 (' + fmtNota(soma) + '/' + fmtNota(maxPreenchido) + ' pts · ' + preenchidos + '/' + totalCrit + ' critérios)';
  }

  function lerCriteriosBanca(crit) {
    var mapa = (crit && crit.apresentacao_criterios && typeof crit.apresentacao_criterios === 'object')
      ? crit.apresentacao_criterios
      : {};
    var out = {};
    CRITERIOS_BANCA.forEach(function (c) {
      var item = mapa[c.k] && typeof mapa[c.k] === 'object' ? mapa[c.k] : {};
      var n = parseNotaCrit(item.nota);
      out[c.k] = {
        nota: n === null ? '' : fmtNota(n),
        num: n,
        obs: String(item.obs || '').trim()
      };
    });
    return out;
  }

  function resumoCriteriosBanca(crit) {
    var dados = lerCriteriosBanca(crit);
    var preenchidos = 0, comObs = 0, soma = 0;
    CRITERIOS_BANCA.forEach(function (c) {
      if (dados[c.k].num !== null) {
        preenchidos++;
        soma += dados[c.k].num;
      }
      if (dados[c.k].obs) comObs++;
    });
    var somaArr = Math.round((soma + 1e-9) * 10) / 10;
    var maxPreenchido = preenchidos * 2;
    var nota10 = calcularNotaBancaProporcional(soma, preenchidos);
    return {
      dados: dados,
      preenchidos: preenchidos,
      total: CRITERIOS_BANCA.length,
      comObs: comObs,
      soma: somaArr,
      maxPreenchido: maxPreenchido,
      nota10: nota10 === null ? 0 : nota10
    };
  }

  function renderCriteriosBancaHtml(proj, crit, prefixo) {
    var indiv = ehIndividualProj(proj);
    var dados = lerCriteriosBanca(crit);
    return '<div class="pi2-banca-crit-list">' + CRITERIOS_BANCA.map(function (c, idx) {
      var item = dados[c.k];
      var titulo = (indiv && c.rotuloIndiv) ? c.rotuloIndiv : c.rotulo;
      var desc = (indiv && c.descIndiv) ? c.descIndiv : c.desc;
      var niveis = c.niveis || NIVEIS_BANCA;
      var botoes = niveis.map(function (nv) {
        var ativo = item.num !== null && Math.abs(item.num - nv.num) < 0.01;
        return '<button type="button" class="pi2-nivel-btn ' + nv.cls + (ativo ? ' active' : '') + '" data-banca-pref="' + prefixo + '" data-banca-k="' + c.k + '" data-banca-val="' + nv.val + '" title="' + nv.rotulo + ' (' + nv.val + ' pts)">' +
          '<strong>' + nv.val + '</strong><span>' + nv.rotulo + '</span>' +
        '</button>';
      }).join('');
      return '<div class="pi2-banca-crit-card" data-banca-card="' + prefixo + '-' + c.k + '">' +
        '<div class="pi2-banca-crit-top">' +
          '<div class="pi2-banca-crit-info">' +
            '<div class="pi2-banca-crit-title">' +
              '<span class="pi2-banca-num">' + (idx + 1) + '</span>' +
              '<i class="fa-solid ' + c.icone + '" style="color:var(--accent-purple,#a855f7);"></i> ' +
              '<strong>' + esc(titulo) + '</strong>' +
              '<span class="pi2-banca-max">até 2,0 pts</span>' +
            '</div>' +
            '<div class="pi2-banca-crit-desc">' + esc(desc) + '</div>' +
          '</div>' +
          '<div class="pi2-banca-crit-score">' +
            '<div class="pi2-nivel-group">' + botoes + '</div>' +
            '<input type="text" inputmode="decimal" class="pi2-banca-nota-inp" id="' + prefixo + '-banca-nota-' + c.k + '" data-banca-pref="' + prefixo + '" data-banca-k="' + c.k + '" value="' + esc(item.nota) + '" placeholder="0–2" title="Nota de 0,0 a 2,0 para ' + esc(titulo) + '" />' +
          '</div>' +
        '</div>' +
        '<input type="text" class="pi2-banca-obs-inp" id="' + prefixo + '-banca-obs-' + c.k + '" maxlength="400" value="' + esc(item.obs) + '" placeholder="Registro / observação deste critério (opcional)..." />' +
      '</div>';
    }).join('') + '</div>';
  }

  function ligarCriteriosBanca(raiz, prefixo, selNotaTotal, selStatus, onChange) {
    function sincronizarBotoes(k, valStr) {
      var n = parseNotaCrit(valStr);
      $$('[data-banca-pref="' + prefixo + '"][data-banca-k="' + k + '"].pi2-nivel-btn', raiz).forEach(function (b) {
        var bn = parseNotaCrit(b.getAttribute('data-banca-val'));
        b.classList.toggle('active', n !== null && bn !== null && Math.abs(n - bn) < 0.01);
      });
    }
    function recalcularSoma() {
      var soma = 0, preenchidos = 0;
      CRITERIOS_BANCA.forEach(function (c) {
        var inp = $('#' + prefixo + '-banca-nota-' + c.k, raiz);
        var n = inp ? parseNotaCrit(inp.value) : null;
        if (n !== null) { soma += n; preenchidos++; }
      });
      var badgeSoma = $('#' + prefixo + '-banca-soma-badge', raiz);
      if (badgeSoma) {
        badgeSoma.textContent = textoBadgeBanca(soma, preenchidos);
      }
      if (preenchidos > 0) {
        var nota10 = calcularNotaBancaProporcional(soma, preenchidos);
        var nf = fmtNota(nota10);
        var inpTotal = $(selNotaTotal, raiz);
        if (inpTotal) inpTotal.value = nf;
        var selSt = $(selStatus, raiz);
        if (selSt && selSt.value !== 'ausente') {
          selSt.value = nota10 >= 7 ? 'realizada' : 'ajustar';
        }
      }
      if (typeof onChange === 'function') onChange();
    }

    $$('.pi2-nivel-btn[data-banca-pref="' + prefixo + '"]', raiz).forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute('data-banca-k');
        var v = btn.getAttribute('data-banca-val');
        var inp = $('#' + prefixo + '-banca-nota-' + k, raiz);
        if (inp) inp.value = v;
        sincronizarBotoes(k, v);
        recalcularSoma();
      };
    });

    CRITERIOS_BANCA.forEach(function (c) {
      var inp = $('#' + prefixo + '-banca-nota-' + c.k, raiz);
      if (!inp) return;
      inp.addEventListener('input', function () {
        sincronizarBotoes(c.k, inp.value);
        recalcularSoma();
      });
      inp.addEventListener('blur', function () {
        var n = parseNotaCrit(inp.value);
        if (n !== null) inp.value = fmtNota(n);
        sincronizarBotoes(c.k, inp.value);
      });
    });

    var btnTodos = $('#' + prefixo + '-banca-todos-max', raiz);
    if (btnTodos) {
      btnTodos.onclick = function () {
        CRITERIOS_BANCA.forEach(function (c) {
          var inp = $('#' + prefixo + '-banca-nota-' + c.k, raiz);
          if (inp) inp.value = '2,0';
          sincronizarBotoes(c.k, '2,0');
        });
        recalcularSoma();
      };
    }

    var badgeInit = $('#' + prefixo + '-banca-soma-badge', raiz);
    if (badgeInit) {
      var s0 = 0, p0 = 0;
      CRITERIOS_BANCA.forEach(function (c) {
        var inp = $('#' + prefixo + '-banca-nota-' + c.k, raiz);
        var n = inp ? parseNotaCrit(inp.value) : null;
        if (n !== null) { s0 += n; p0++; }
      });
      badgeInit.textContent = textoBadgeBanca(s0, p0);
    }
  }

  function coletarCriteriosBanca(raiz, prefixo) {
    var mapa = {};
    var legados = { apresentacao_tempo: false, apresentacao_dominio: false, apresentacao_demo: false, apresentacao_equipe: false };
    CRITERIOS_BANCA.forEach(function (c) {
      var inpN = $('#' + prefixo + '-banca-nota-' + c.k, raiz);
      var inpO = $('#' + prefixo + '-banca-obs-' + c.k, raiz);
      var n = inpN ? parseNotaCrit(inpN.value) : null;
      var obs = inpO ? inpO.value.trim() : '';
      mapa[c.k] = { nota: n === null ? '' : fmtNota(n), obs: obs };
      if (c.legadoBool) legados[c.legadoBool] = n !== null && n >= 1.5;
    });
    return { mapa: mapa, legados: legados };
  }

  // Cronômetro de 10 minutos para uso ao vivo no Painel Rápido da Banca
  var BANCA_STATE = {
    ativo: false,
    filtroDia: 'todos',
    projetoId: null,
    segRestantes: 600,
    rodando: false,
    intervalId: null
  };

  function formatarCronometro(seg) {
    var neg = seg < 0;
    var abs = Math.abs(seg);
    var m = Math.floor(abs / 60);
    var s = abs % 60;
    return (neg ? '+' : '') + dd(m) + ':' + dd(s);
  }

  function atualizarDisplayCronometro() {
    var disp = $('#pi2-banca-timer-display');
    if (!disp) return;
    disp.textContent = formatarCronometro(BANCA_STATE.segRestantes);
    disp.classList.remove('alerta', 'estourado');
    if (BANCA_STATE.segRestantes < 0) disp.classList.add('estourado');
    else if (BANCA_STATE.segRestantes <= 120) disp.classList.add('alerta');
    var btnPlay = $('#pi2-banca-timer-toggle');
    if (btnPlay) {
      btnPlay.innerHTML = BANCA_STATE.rodando
        ? '<i class="fa-solid fa-pause"></i> Pausar'
        : '<i class="fa-solid fa-play"></i> Iniciar';
    }
  }

  function alternarCronometroBanca() {
    if (BANCA_STATE.rodando) {
      BANCA_STATE.rodando = false;
      if (BANCA_STATE.intervalId) { clearInterval(BANCA_STATE.intervalId); BANCA_STATE.intervalId = null; }
    } else {
      BANCA_STATE.rodando = true;
      BANCA_STATE.intervalId = setInterval(function () {
        BANCA_STATE.segRestantes--;
        atualizarDisplayCronometro();
      }, 1000);
    }
    atualizarDisplayCronometro();
  }

  function zerarCronometroBanca() {
    BANCA_STATE.rodando = false;
    if (BANCA_STATE.intervalId) { clearInterval(BANCA_STATE.intervalId); BANCA_STATE.intervalId = null; }
    BANCA_STATE.segRestantes = 600;
    atualizarDisplayCronometro();
  }

  function pesosAtuais() {
    var p = PI2.pesosGrade || {};
    var out = {
      cotb: Number(p.cotb),
      apresentacao: Number(p.apresentacao),
      projeto: Number(p.projeto),
      pontualidade: Number(p.pontualidade),
      participacao: Number(p.participacao)
    };
    var soma = (out.cotb || 0) + (out.apresentacao || 0) + (out.projeto || 0) + (out.pontualidade || 0) + (out.participacao || 0);
    if (!soma || isNaN(soma)) {
      return { cotb: 30, apresentacao: 30, projeto: 20, pontualidade: 10, participacao: 10 };
    }
    return out;
  }

  function calcularFinal(aval, pesos) {
    var w = pesos || pesosAtuais();
    var crit = (aval && aval.criterios) ? aval.criterios : {};
    var notas = {
      projeto: parseNota(aval && aval.nota),
      apresentacao: parseNota(crit.apresentacao_nota),
      cotb: parseNota(crit.cotb_nota),
      pontualidade: parseNota(crit.pontualidade_nota),
      participacao: parseNota(crit.participacao_nota)
    };
    var chaves = ['projeto', 'apresentacao', 'cotb', 'pontualidade', 'participacao'];
    var soma = 0, pesoUsado = 0, pesoTotal = 0, preenchidos = 0, ativos = 0;
    chaves.forEach(function (k) {
      var pk = Number(w[k]) || 0;
      if (pk > 0) {
        ativos++;
        pesoTotal += pk;
      }
      if (pk > 0 && notas[k] !== null) {
        soma += notas[k] * pk;
        pesoUsado += pk;
        preenchidos++;
      }
    });
    // Nota ponderada real acumulada sobre 100% (ex.: N1=10 com peso 20% = 2,0 de 10,0 possíveis).
    var acumulada = (pesoTotal > 0 && preenchidos > 0) ? Math.round(((soma / pesoTotal) + 1e-9) * 10) / 10 : null;
    // Projeção proporcional caso o grupo mantenha o mesmo aproveitamento nos demais blocos.
    var projecao = pesoUsado > 0 ? Math.round(((soma / pesoUsado) + 1e-9) * 10) / 10 : null;
    var maxAvaliado = pesoTotal > 0 ? Math.round(((pesoUsado / pesoTotal) * 10 + 1e-9) * 10) / 10 : 0;
    return {
      notas: notas,
      final: acumulada,
      projecao: projecao,
      maxAvaliado: maxAvaliado,
      parcial: preenchidos > 0 && preenchidos < ativos,
      preenchidos: preenchidos,
      ativos: ativos,
      pesoUsado: pesoUsado,
      pesoTotal: pesoTotal
    };
  }

  function integrantes(proj) {
    var raw = String((proj && proj.team) || '').trim();
    if (!raw) return [];
    return raw.split(/[,;\n]+|\s+e\s+/i).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 1; });
  }

  function ehIndividualProj(proj) {
    return !!(proj && (proj.isDomiciliar || Number(proj.id) === 11 || integrantes(proj).length === 1));
  }

  function cotbDoProjeto(proj) {
    var raw = proj ? ((proj.papers && proj.papers.paper4) || proj.cotbStatus || '') : '';
    return I().parseCotb ? I().parseCotb(raw) : { enviado: false, idJems: '', modalidade: '', data: '', autor: '', confirmacao: '', bruto: '' };
  }

  function paresAberto() {
    return !PI2.paresSemestre || PI2.paresSemestre.aberto !== false;
  }

  function qtdParesRespondidos(projId) {
    var mapa = (PI2.paresSemestre && PI2.paresSemestre.porProjeto) || {};
    return Number(mapa[String(projId)] || 0);
  }

  // URL oficial de submissão direta do COTB 2027 no sistema JEMS da SBC
  var JEMS_COTB_URL = 'https://jems3.sbc.org.br/cotb2027';

  // =========================================================================
  // 1. MODAL DE SUBMISSÃO COTB / JEMS (ALUNOS E CONFERÊNCIA DOCENTE)
  // =========================================================================
  function abrirModalSubmissaoCotb(projId) {
    var i = I();
    var proj = i.projetoBruto ? i.projetoBruto(projId) : null;
    if (!proj) return i.aviso && i.aviso('Projeto #' + projId + ' não encontrado.', 'warning');

    var cotb = cotbDoProjeto(proj);
    var pode = i.podeEditar && i.podeEditar(projId);
    var docente = i.ehDocente && i.ehDocente();

    if (!pode && !cotb.enviado) {
      if (!PI2.usuario && i.abrirLogin) {
        i.abrirLogin(function () { abrirModalSubmissaoCotb(projId); });
        return;
      }
      var corpoAviso = i.abrirModal(
        i.cabecalho('Submissão COTB 2027 (JEMS) — #' + dd(projId), esc(proj.title)) +
        '<div class="pi2-cotb-recibo" style="text-align:center;padding:1.25rem;">' +
          '<i class="fa-solid fa-paper-plane" style="font-size:1.8rem;color:var(--text-dim);margin-bottom:0.5rem;"></i>' +
          '<p style="margin:0;color:var(--text-muted);">Este grupo ainda não registrou o código de identificação (ID) e o texto de confirmação da submissão na plataforma JEMS.</p>' +
        '</div>'
      );
      return corpoAviso;
    }

    if (!pode && cotb.enviado) {
      i.abrirModal(
        i.cabecalho('Comprovante COTB 2027 (JEMS) — #' + dd(projId), esc(proj.title)) +
        '<div class="pi2-cotb-recibo">' +
          '<div class="pi2-cotb-meta">' +
            '<span><strong>ID JEMS:</strong> <code>' + esc(cotb.idJems || '—') + '</code></span>' +
            (cotb.modalidade ? '<span><strong>Modalidade:</strong> ' + esc(cotb.modalidade) + '</span>' : '') +
            (cotb.data ? '<span><strong>Registrado em:</strong> ' + esc(cotb.data) + '</span>' : '') +
            (cotb.autor ? '<span><strong>Enviado por:</strong> ' + esc(cotb.autor) + '</span>' : '') +
          '</div>' +
          '<div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);margin:0.65rem 0 0.3rem;">Texto de confirmação (JEMS):</div>' +
          '<pre class="pi2-cotb-pre">' + esc(cotb.confirmacao || cotb.bruto) + '</pre>' +
        '</div>'
      );
      return;
    }

    var modAtual = cotb.modalidade || 'Artigo Completo (6–8 págs)';
    var html =
      i.cabecalho('Submissão do Artigo no COTB 2027 (Sistema JEMS)', '#' + dd(projId) + ' — ' + esc(proj.title)) +
      '<div style="background:linear-gradient(135deg, rgba(37,99,235,0.16) 0%, rgba(14,165,233,0.08) 100%);border:1px solid rgba(59,130,246,0.45);border-left:4px solid #3b82f6;border-radius:9px;padding:0.8rem 0.95rem;margin-bottom:0.85rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">' +
        '<div style="flex:1 1 260px;min-width:0;font-size:0.82rem;color:var(--text-main);line-height:1.45;">' +
          '<div style="font-weight:700;color:#60a5fa;margin-bottom:0.2rem;"><i class="fa-solid fa-cloud-arrow-up"></i> 1º Passo — Submeter diretamente pelo sistema JEMS (SBC)</div>' +
          'A submissão oficial do artigo ao <strong>COTB 2027</strong> (edição do próximo ano) é feita no sistema JEMS em <a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" style="color:#60a5fa;font-weight:700;text-decoration:underline;">jems3.sbc.org.br/cotb2027</a>.' +
        '</div>' +
        '<a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" class="btn btn-primary" style="background:#2563eb;border-color:#3b82f6;color:#fff;font-size:0.8rem;font-weight:700;padding:0.5rem 0.9rem;text-decoration:none;white-space:nowrap;">' +
          '<i class="fa-solid fa-paper-plane"></i> Abrir JEMS · COTB 2027 <i class="fa-solid fa-arrow-up-right-from-square"></i>' +
        '</a>' +
      '</div>' +
      '<p style="font-size:0.83rem;color:var(--text-muted);margin:0 0 0.9rem;line-height:1.45;">' +
        '<strong>2º Passo — Assinalar a submissão no dashboard:</strong> após enviar o PDF no <strong>JEMS</strong>, informe abaixo o <strong>código de identificação (ID)</strong> do trabalho e cole o <strong>texto de confirmação</strong> exibido na tela ou enviado por e-mail pelo sistema JEMS.' +
      '</p>' +
      '<form id="pi2-form-cotb" class="pi2-form">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;">' +
          '<div class="pi2-field">' +
            '<label for="pi2-cotb-id">Código / ID da Submissão no JEMS *</label>' +
            '<input type="text" id="pi2-cotb-id" required placeholder="Ex: 245123" value="' + esc(cotb.idJems) + '" />' +
          '</div>' +
          '<div class="pi2-field">' +
            '<label for="pi2-cotb-mod">Modalidade Submetida *</label>' +
            '<select id="pi2-cotb-mod">' +
              '<option value="Artigo Completo (6–8 págs)"' + (modAtual.indexOf('Completo') >= 0 ? ' selected' : '') + '>Artigo Completo (6–8 págs)</option>' +
              '<option value="Resumo Estendido (3–4 págs)"' + (modAtual.indexOf('Resumo') >= 0 ? ' selected' : '') + '>Resumo Estendido (3–4 págs)</option>' +
              '<option value="Relato / Trabalho Técnico"' + (modAtual.indexOf('Relato') >= 0 ? ' selected' : '') + '>Relato / Trabalho Técnico</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="pi2-field">' +
          '<label for="pi2-cotb-conf">Texto de Confirmação da Plataforma JEMS *</label>' +
          '<textarea id="pi2-cotb-conf" rows="6" required placeholder="Cole aqui a mensagem/recibo de confirmação de submissão do JEMS (título, autores, data/hora e protocolo)...">' + esc(cotb.confirmacao) + '</textarea>' +
          '<span class="pi2-hint">O comprovante fica salvo na planilha oficial (coluna COTB) e visível para a conferência da banca docente.</span>' +
        '</div>' +
        '<div class="pi2-erro" role="alert"></div>' +
        '<div class="pi2-actions" style="justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">' +
          (docente ? '<button type="button" class="pi2-btn" id="pi2-cotb-ir-avaliar"><i class="fa-solid fa-clipboard-check"></i> Avaliar nota COTB (N3)</button>' : '<span></span>') +
          '<div style="display:flex;gap:0.5rem;">' +
            '<button type="button" class="pi2-btn" onclick="PI2.fecharModal()">Cancelar</button>' +
            '<button type="submit" class="pi2-btn primario"><i class="fa-solid fa-paper-plane"></i> Salvar Comprovante JEMS</button>' +
          '</div>' +
        '</div>' +
      '</form>';

    var corpo = i.abrirModal(html, true);
    var btnIr = $('#pi2-cotb-ir-avaliar', corpo);
    if (btnIr) btnIr.onclick = function () { PI2.abrirModalAvaliarObjetivos(projId, 'cotb'); };

    i.aoEnviar($('#pi2-form-cotb', corpo), function () {
      var idJems = ($('#pi2-cotb-id', corpo).value || '').trim();
      var modalidade = ($('#pi2-cotb-mod', corpo).value || '').trim();
      var confirmacao = ($('#pi2-cotb-conf', corpo).value || '').trim();
      return i.api('registrarCotb', {
        projeto: projId,
        idJems: idJems,
        modalidade: modalidade,
        confirmacao: confirmacao
      }).then(function (res) {
        if (proj) {
          proj.cotbStatus = res.cotbStatus || '';
          if (!proj.papers) proj.papers = {};
          proj.papers.paper4 = res.cotbStatus || '';
          if (i.reescapar) i.reescapar();
        }
        i.fecharModal();
        if (i.redesenhar) i.redesenhar();
        i.aviso('Submissão COTB (JEMS #' + idJems + ') registrada com sucesso!');
      });
    });
  }

  // =========================================================================
  // 2. MODAL DE AVALIAÇÃO DE PARES PELOS ESTUDANTES
  // =========================================================================
  function abrirModalAvaliarPares(projId) {
    var i = I();
    var proj = i.projetoBruto ? i.projetoBruto(projId) : null;
    if (!proj) return i.aviso && i.aviso('Projeto #' + projId + ' não encontrado.', 'warning');

    if (!PI2.usuario || PI2.usuario.status !== 'ativo') {
      if (i.abrirLogin) i.abrirLogin(function () { abrirModalAvaliarPares(projId); });
      return;
    }
    var docente = i.ehDocente && i.ehDocente();
    if (!docente && !paresAberto()) {
      return i.aviso('A avaliação de participação entre colegas está fechada no momento.', 'warning');
    }

    var membros = integrantes(proj);
    if (!membros.length) {
      return i.aviso('Integrantes da equipe não listados na ficha.', 'warning');
    }

    i.abrirModal(
      i.cabecalho('Avaliação dos Integrantes do Grupo', '#' + dd(projId) + ' — ' + esc(proj.title)) +
      '<div style="padding:2rem;text-align:center;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem;color:var(--accent-blue);"></i><div style="margin-top:0.5rem;">Carregando formulário sigiloso...</div></div>'
    );

    i.api('meusParesGrupo', { projeto: projId }).then(function (res) {
      if (!docente && res.aberto === false) {
        i.fecharModal();
        return i.aviso('A avaliação de participação foi encerrada pelo docente.', 'warning');
      }
      var dadas = (res && res.dadas) || {};
      var comentario = (res && res.comentario) || '';
      var indiv = ehIndividualProj(proj);

      var linhas = membros.map(function (nome, idx) {
        var val = (dadas[nome] !== undefined && dadas[nome] !== null) ? String(dadas[nome]).replace('.', ',') : '';
        return '<tr>' +
          '<td><strong>' + esc(nome) + '</strong></td>' +
          '<td style="width:130px;text-align:center;">' +
            '<input type="number" step="0.5" min="0" max="10" required class="pi2-par-nota-inp" data-nome="' + esc(nome) + '" value="' + esc(val.replace(',', '.')) + '" placeholder="0 a 10" style="width:92px;text-align:center;font-weight:700;padding:0.35rem 0.5rem;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-main);color:var(--text-main);" />' +
          '</td>' +
        '</tr>';
      }).join('');

      var html =
        i.cabecalho((indiv ? 'Autoavaliação de Participação — Projeto #' : 'Avaliação de Participação — Grupo #') + dd(projId), esc(proj.title)) +
        '<div style="background:rgba(14,165,233,0.1);border:1px solid rgba(14,165,233,0.3);border-radius:8px;padding:0.7rem 0.9rem;margin-bottom:0.9rem;font-size:0.82rem;color:var(--text-main);line-height:1.45;">' +
          '<i class="fa-solid fa-shield-halved" style="color:var(--accent-cyan);"></i> ' +
          (indiv
            ? '<strong>Projeto individual:</strong> atribua uma nota de <strong>0 a 10</strong> para a sua dedicação, autonomia e constância nas entregas ao longo do semestre. Apenas os professores orientadores visualizam esta resposta.'
            : '<strong>Sigilo garantido:</strong> atribua uma nota de <strong>0 a 10</strong> para a sua própria participação e para cada colega do grupo ao longo do semestre. Apenas os professores orientadores têm acesso às respostas individuais.') +
        '</div>' +
        (res && res.respondido ? '<div style="font-size:0.8rem;color:var(--ifsc-green-light);margin-bottom:0.75rem;"><i class="fa-solid fa-circle-check"></i> Você já enviou sua ' + (indiv ? 'autoavaliação' : 'avaliação') + ' — pode atualizar abaixo se necessário enquanto estiver aberta.</div>' : '') +
        '<form id="pi2-form-pares" class="pi2-form">' +
          '<div class="pi2-table-wrap" style="margin-bottom:0.85rem;">' +
            '<table class="pi2-table" style="font-size:0.88rem;">' +
              '<thead><tr><th>' + (indiv ? 'Estudante' : 'Integrante do Grupo') + '</th><th style="text-align:center;">' + (indiv ? 'Autoavaliação (0 a 10)' : 'Participação (0 a 10)') + '</th></tr></thead>' +
              '<tbody>' + linhas + '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="pi2-field">' +
            '<label for="pi2-pares-coment">' + (indiv ? 'Relato sobre seu processo e autonomia (opcional, visível aos docentes)' : 'Comentário sobre a divisão de tarefas (opcional, sigiloso para os docentes)') + '</label>' +
            '<textarea id="pi2-pares-coment" rows="3" placeholder="' + (indiv ? 'Ex.: conte brevemente os principais marcos concluídos, desafios superados e sua dedicação ao projeto...' : 'Ex.: descreva brevemente o que você desenvolveu e como foi a colaboração da equipe...') + '">' + esc(comentario) + '</textarea>' +
          '</div>' +
          '<div class="pi2-erro" role="alert"></div>' +
          '<div class="pi2-actions">' +
            '<button type="button" class="pi2-btn" onclick="PI2.fecharModal()">Cancelar</button>' +
            '<button type="submit" class="pi2-btn primario"><i class="fa-solid fa-floppy-disk"></i> ' + (indiv ? 'Enviar Autoavaliação' : 'Enviar Avaliação Sigilosa') + '</button>' +
          '</div>' +
        '</form>';

      var corpo = i.abrirModal(html, true);
      i.aoEnviar($('#pi2-form-pares', corpo), function () {
        var notas = $$('.pi2-par-nota-inp', corpo).map(function (inp) {
          return { nome: inp.getAttribute('data-nome'), nota: inp.value };
        });
        var coment = ($('#pi2-pares-coment', corpo).value || '').trim();
        return i.api('salvarParesGrupo', { projeto: projId, notas: notas, comentario: coment }).then(function (r) {
          if (r && r.paresSemestre) PI2.paresSemestre = r.paresSemestre;
          i.fecharModal();
          PI2.renderNotasTab();
          i.aviso('Avaliação de participação enviada com sigilo! Obrigado.');
        });
      });
    }).catch(function (err) {
      i.fecharModal();
      i.aviso('Erro ao carregar avaliação de pares: ' + (err.message || err), 'warning');
    });
  }

  // =========================================================================
  // 3. CONTROLES DOCENTES: PESOS DA FÓRMULA & PAINEL DE PARES DA TURMA
  // =========================================================================
  function abrirModalPesosGrade() {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;
    var w = pesosAtuais();

    var html =
      i.cabecalho('Pesos da Nota Final do Semestre', 'A soma dos 5 blocos deve fechar exatamente 100%.') +
      '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.9rem;">' +
        '<button type="button" class="pi2-btn mini" data-preset="30,30,20,10,10">Padrão (30/30/20/10/10)</button>' +
        '<button type="button" class="pi2-btn mini" data-preset="35,30,15,10,10">Foco COTB (35/30/15/10/10)</button>' +
        '<button type="button" class="pi2-btn mini" data-preset="25,25,20,15,15">Equilibrado (25/25/20/15/15)</button>' +
      '</div>' +
      '<form id="pi2-form-pesos-grade" class="pi2-form">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;">' +
          '<div class="pi2-field"><label>N3 · Artigo COTB / JEMS (%)</label><input type="number" min="0" max="100" id="pw-cotb" value="' + w.cotb + '" required /></div>' +
          '<div class="pi2-field"><label>N2 · Apresentação Final (%)</label><input type="number" min="0" max="100" id="pw-apr" value="' + w.apresentacao + '" required /></div>' +
          '<div class="pi2-field"><label>N1 · Projeto &amp; Rubricas (%)</label><input type="number" min="0" max="100" id="pw-proj" value="' + w.projeto + '" required /></div>' +
          '<div class="pi2-field"><label>N4 · Pontualidade (%)</label><input type="number" min="0" max="100" id="pw-pont" value="' + w.pontualidade + '" required /></div>' +
          '<div class="pi2-field"><label>N5 · Participação &amp; Pares (%)</label><input type="number" min="0" max="100" id="pw-part" value="' + w.participacao + '" required /></div>' +
          '<div class="pi2-field" style="display:flex;align-items:flex-end;">' +
            '<div id="pw-soma-box" style="width:100%;padding:0.55rem 0.75rem;border-radius:8px;border:1px solid var(--border-color);font-weight:700;text-align:center;">Total: 100%</div>' +
          '</div>' +
        '</div>' +
        '<div class="pi2-erro" role="alert"></div>' +
        '<div class="pi2-actions">' +
          '<button type="button" class="pi2-btn" onclick="PI2.fecharModal()">Cancelar</button>' +
          '<button type="submit" class="pi2-btn primario"><i class="fa-solid fa-floppy-disk"></i> Salvar Pesos</button>' +
        '</div>' +
      '</form>';

    var corpo = i.abrirModal(html);
    function atualizarSoma() {
      var s = ['pw-cotb', 'pw-apr', 'pw-proj', 'pw-pont', 'pw-part'].reduce(function (t, id) {
        return t + (Number($('#' + id, corpo).value) || 0);
      }, 0);
      var box = $('#pw-soma-box', corpo);
      if (box) {
        box.textContent = 'Total: ' + s + '%' + (s === 100 ? ' ✓' : ' (precisa ser 100%)');
        box.style.color = s === 100 ? 'var(--ifsc-green-light)' : 'var(--accent-amber)';
        box.style.borderColor = s === 100 ? 'rgba(34,197,94,0.45)' : 'rgba(245,158,11,0.55)';
      }
    }
    ['pw-cotb', 'pw-apr', 'pw-proj', 'pw-pont', 'pw-part'].forEach(function (id) {
      $('#' + id, corpo).addEventListener('input', atualizarSoma);
    });
    $$('[data-preset]', corpo).forEach(function (btn) {
      btn.onclick = function () {
        var arr = btn.getAttribute('data-preset').split(',');
        $('#pw-cotb', corpo).value = arr[0];
        $('#pw-apr', corpo).value = arr[1];
        $('#pw-proj', corpo).value = arr[2];
        $('#pw-pont', corpo).value = arr[3];
        $('#pw-part', corpo).value = arr[4];
        atualizarSoma();
      };
    });
    atualizarSoma();

    i.aoEnviar($('#pi2-form-pesos-grade', corpo), function () {
      var pesos = {
        cotb: Number($('#pw-cotb', corpo).value) || 0,
        apresentacao: Number($('#pw-apr', corpo).value) || 0,
        projeto: Number($('#pw-proj', corpo).value) || 0,
        pontualidade: Number($('#pw-pont', corpo).value) || 0,
        participacao: Number($('#pw-part', corpo).value) || 0
      };
      return i.api('salvarPesosGrade', { pesos: pesos }).then(function (r) {
        if (r && r.pesosGrade) PI2.pesosGrade = r.pesosGrade;
        i.fecharModal();
        PI2.renderNotasTab();
        i.aviso('Pesos da fórmula atualizados! Todas as médias foram recalculadas.');
      });
    });
  }

  function alternarParesSemestreUI() {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;
    var novoEstado = !paresAberto();
    i.api('alternarParesSemestre', { aberto: novoEstado }).then(function (r) {
      if (r && r.paresSemestre) PI2.paresSemestre = r.paresSemestre;
      PI2.renderNotasTab();
      i.aviso(novoEstado ? 'Avaliação de pares ABERTA para os grupos.' : 'Avaliação de pares FECHADA para os estudantes.');
    }).catch(function (err) {
      i.aviso('Erro ao alternar avaliação de pares: ' + (err.message || err), 'warning');
    });
  }

  function abrirModalParesDocente() {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;

    i.abrirModal(
      i.cabecalho('Avaliações de Pares da Turma (Visão Docente)', 'Consolidado sigiloso das notas atribuídas entre integrantes de cada grupo.') +
      '<div style="padding:2rem;text-align:center;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin" style="font-size:1.5rem;color:var(--accent-blue);"></i><div style="margin-top:0.5rem;">Carregando respostas da turma...</div></div>',
      true
    );

    i.api('paresPainelDocente').then(function (res) {
      PI2.paresDocente = res;
      var porProj = (res && res.porProjeto) || {};
      var projetos = (PI2.bruto || []).slice().sort(function (a, b) { return a.id - b.id; });

      var blocos = projetos.map(function (p) {
        var g = porProj[String(p.id)];
        if (!g) {
          return '<div style="padding:0.75rem 1rem;border:1px solid var(--border-color);border-radius:8px;margin-bottom:0.6rem;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;opacity:0.75;">' +
            '<div><strong>#' + dd(p.id) + ' ' + esc(p.title) + '</strong> <span style="font-size:0.78rem;color:var(--text-muted);">(' + esc(p.team) + ')</span></div>' +
            '<span style="font-size:0.78rem;color:var(--text-dim);">Nenhuma resposta enviada</span>' +
          '</div>';
        }
        var rows = (g.integrantes || []).map(function (m) {
          var det = (m.detalhes || []).map(function (d) { return esc(d.de) + ': ' + fmtNota(d.nota); }).join(' · ');
          return '<tr>' +
            '<td><strong>' + esc(m.nome) + '</strong></td>' +
            '<td style="text-align:center;"><span class="pi2-nota-val ' + (m.media >= 7 ? 'excelente' : 'ajuste') + '" style="font-size:0.9rem;">' + fmtNota(m.media) + '</span></td>' +
            '<td style="font-size:0.75rem;color:var(--text-muted);">' + det + '</td>' +
          '</tr>';
        }).join('');
        var coms = (g.comentarios || []).map(function (c) {
          return '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.35rem;padding:0.4rem 0.6rem;background:var(--chip-bg);border-radius:6px;"><strong>' + esc(c.autor) + ':</strong> ' + esc(c.texto) + '</div>';
        }).join('');

        return '<div style="padding:0.9rem 1rem;border:1px solid var(--border-color);border-radius:10px;margin-bottom:0.75rem;background:var(--bg-card);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.55rem;">' +
            '<div><strong>#' + dd(p.id) + ' ' + esc(p.title) + '</strong>' +
              '<div style="font-size:0.75rem;color:var(--text-muted);">Responderam (' + g.respondentes.length + '): ' + esc(g.respondentes.join(', ')) + ' · Média do grupo: <strong>' + fmtNota(g.mediaGrupo) + '</strong></div>' +
            '</div>' +
            '<button type="button" class="pi2-btn mini primario" onclick="PI2.abrirModalAvaliarObjetivos(' + p.id + ', \'fechamento\')"><i class="fa-solid fa-sliders"></i> Lançar N5</button>' +
          '</div>' +
          '<div class="pi2-table-wrap"><table class="pi2-table" style="font-size:0.8rem;"><thead><tr><th>Integrante</th><th style="text-align:center;width:90px;">Média</th><th>Avaliações recebidas</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          coms +
        '</div>';
      }).join('');

      i.abrirModal(
        i.cabecalho('Avaliações de Pares da Turma (Sigiloso)', 'Status atual: ' + (res.aberto ? '🟢 Aberta aos estudantes' : '🔒 Fechada')) +
        '<div>' + blocos + '</div>',
        true
      );
    }).catch(function (err) {
      i.fecharModal();
      i.aviso('Erro ao carregar avaliações de pares: ' + (err.message || err), 'warning');
    });
  }

  // =========================================================================
  // 3B. PAINEL RÁPIDO "AVALIAÇÃO DA BANCA" (DOCENTE) & DETALHE DO ESTUDANTE
  // =========================================================================
  function renderCriteriosBancaEstudante(projBruto, crit) {
    var res = resumoCriteriosBanca(crit);
    if (res.preenchidos === 0 && res.comObs === 0) return '';
    var indiv = ehIndividualProj(projBruto);
    var linhas = CRITERIOS_BANCA.map(function (c, idx) {
      var item = res.dados[c.k];
      if (item.num === null && !item.obs) return '';
      var titulo = (indiv && c.rotuloIndiv) ? c.rotuloIndiv : c.rotulo;
      var cls = item.num === null ? '' : (item.num >= 1.5 ? 'ok' : (item.num >= 1.0 ? 'warn' : 'low'));
      return '<div class="pi2-banca-res-item">' +
        '<div class="pi2-banca-res-top">' +
          '<span><strong>' + (idx + 1) + '. ' + esc(titulo) + '</strong></span>' +
          (item.num !== null ? '<span class="pi2-banca-res-pts ' + cls + '">' + fmtNota(item.num) + ' / 2,0</span>' : '') +
        '</div>' +
        (item.obs ? '<div class="pi2-banca-res-obs">' + esc(item.obs) + '</div>' : '') +
      '</div>';
    }).filter(Boolean).join('');
    if (!linhas) return '';
    var resumoPts = res.preenchidos > 0
      ? (' · ' + fmtNota(res.soma) + '/' + fmtNota(res.maxPreenchido) + ' pts → ' + fmtNota(res.nota10) + '/10,0')
      : '';
    return '<div class="pi2-banca-res-box">' +
      '<div class="pi2-banca-res-head"><i class="fa-solid fa-list-check" style="color:var(--accent-purple,#a855f7);"></i> <strong>Critérios da Banca de Apresentação (' + res.preenchidos + '/' + CRITERIOS_BANCA.length + esc(resumoPts) + ')</strong></div>' +
      '<div class="pi2-banca-res-grid">' + linhas + '</div>' +
    '</div>';
  }

  function ordenarParaBanca(projsComAval) {
    return projsComAval.slice().sort(function (a, b) {
      function peso(it) {
        var v = it.vagaApr;
        if (!v || v.tipo === 'sem_vaga') return 900 + Number(it.projeto.id);
        if (v.tipo === 'video') return 800 + Number(it.projeto.id);
        var diaOrd = v.diaId === 'D1' ? 100 : (v.diaId === 'D2' ? 200 : 300);
        return diaOrd + (Number(v.ordem) || 50);
      }
      return peso(a) - peso(b);
    });
  }

  function filtrarFilaBanca(ordenados, filtroDia) {
    if (filtroDia === 'D1') return ordenados.filter(function (it) { return it.vagaApr && it.vagaApr.diaId === 'D1'; });
    if (filtroDia === 'D2') return ordenados.filter(function (it) { return it.vagaApr && it.vagaApr.diaId === 'D2'; });
    if (filtroDia === 'outros') return ordenados.filter(function (it) { return !it.vagaApr || it.vagaApr.tipo === 'video' || it.vagaApr.tipo === 'sem_vaga'; });
    return ordenados;
  }

  function salvarAvaliacaoBancaRapida(projId, raiz, avancarParaId) {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;
    var aval = (PI2.avaliacoes || []).find(function (a) {
      return Number(a.projeto) === Number(projId) && (a.tipo === 'objetivos' || !a.tipo);
    });
    var critExist = (aval && aval.criterios && typeof aval.criterios === 'object') ? aval.criterios : {};
    var coletado = coletarCriteriosBanca(raiz, 'painel');
    var notaN2 = ($('#painel-apresentacao-nota', raiz).value || '').trim().replace('.', ',');
    var statusN2 = $('#painel-apresentacao-status', raiz).value || 'pendente';
    var obsN2 = $('#painel-apresentacao-obs', raiz).value.trim();

    var criteriosObj = Object.assign({}, critExist, {
      apresentacao_status: statusN2,
      apresentacao_nota: notaN2,
      apresentacao_tempo: coletado.legados.apresentacao_tempo,
      apresentacao_dominio: coletado.legados.apresentacao_dominio,
      apresentacao_demo: coletado.legados.apresentacao_demo,
      apresentacao_equipe: coletado.legados.apresentacao_equipe,
      apresentacao_criterios: coletado.mapa,
      apresentacao_obs: obsN2
    });

    var payload = {
      projeto: projId,
      tipo: 'objetivos',
      nota: (aval && aval.nota != null) ? String(aval.nota).replace('.', ',') : '',
      status: (aval && aval.status) ? aval.status : 'pendente',
      criterios: criteriosObj,
      parecer: (aval && aval.parecer) ? aval.parecer : ''
    };

    var btnSalvar = $('#pi2-banca-btn-salvar', raiz);
    var btnProx = $('#pi2-banca-btn-salvar-prox', raiz);
    if (btnSalvar) { btnSalvar.disabled = true; btnSalvar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando…'; }
    if (btnProx) btnProx.disabled = true;

    i.api('salvarAvaliacao', payload).then(function (res) {
      var idx = (PI2.avaliacoes || []).findIndex(function (a) { return Number(a.projeto) === Number(projId) && (a.tipo === 'objetivos' || !a.tipo); });
      var itemSalvo = {
        id: res.id || ('AV-' + projId + '-OBJETIVOS'),
        projeto: projId,
        tipo: 'objetivos',
        nota: payload.nota,
        status: payload.status,
        criterios: criteriosObj,
        parecer: payload.parecer,
        avaliador: (PI2.usuario && (PI2.usuario.nome || PI2.usuario.email)) || 'Docente'
      };
      if (idx >= 0) PI2.avaliacoes[idx] = Object.assign(PI2.avaliacoes[idx], itemSalvo);
      else PI2.avaliacoes.push(itemSalvo);

      i.aviso('Banca do Projeto #' + dd(projId) + ' salva' + (notaN2 ? ' (N2: ' + notaN2 + ')' : '') + '!');
      if (avancarParaId != null) {
        BANCA_STATE.projetoId = Number(avancarParaId);
        zerarCronometroBanca();
      }
      PI2.renderNotasTab();
      if (i.redesenhar) i.redesenhar();
    }).catch(function (err) {
      if (btnSalvar) { btnSalvar.disabled = false; btnSalvar.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Avaliação da Banca'; }
      if (btnProx) btnProx.disabled = false;
      i.aviso('Erro ao salvar avaliação da banca: ' + (err.message || err), 'warning');
    });
  }

  function renderizarPainelBanca(projsComAval) {
    var box = $('#pi2-painel-banca');
    if (!box) return;
    if (!BANCA_STATE.ativo) { box.innerHTML = ''; return; }

    var i = I();
    var w = pesosAtuais();
    var ordenados = ordenarParaBanca(projsComAval);
    var fila = filtrarFilaBanca(ordenados, BANCA_STATE.filtroDia);
    if (!fila.length) fila = ordenados;

    var atual = fila.find(function (it) { return Number(it.projeto.id) === Number(BANCA_STATE.projetoId); });
    if (!atual) {
      atual = fila.find(function (it) { return it.calc.notas.apresentacao === null; }) || fila[0];
      if (atual) BANCA_STATE.projetoId = Number(atual.projeto.id);
    }
    if (!atual) return;

    var idxAtual = fila.indexOf(atual);
    var proximo = idxAtual >= 0 && idxAtual + 1 < fila.length ? fila[idxAtual + 1] : null;
    var p = atual.projeto;
    var pBruto = atual.bruto;
    var crit = atual.crit || {};
    var vagaApr = atual.vagaApr;
    var membrosLista = integrantes(pBruto);
    var diasQ = (PI2.apresentacoes && PI2.apresentacoes.dias) || [];
    var rotD1 = diasQ[0] ? ('Dia ' + String(diasQ[0].data || '').split('-').reverse().slice(0, 2).join('/')) : 'Dia 03/12';
    var rotD2 = diasQ[1] ? ('Dia ' + String(diasQ[1].data || '').split('-').reverse().slice(0, 2).join('/')) : 'Dia 10/12';

    var countD1 = filtrarFilaBanca(ordenados, 'D1').length;
    var countD2 = filtrarFilaBanca(ordenados, 'D2').length;
    var countOut = filtrarFilaBanca(ordenados, 'outros').length;
    var avaliadosFila = fila.filter(function (it) { return it.calc.notas.apresentacao !== null; }).length;

    var pillsHtml = fila.map(function (it) {
      var id = Number(it.projeto.id);
      var ativo = id === Number(p.id);
      var nApr = it.calc.notas.apresentacao;
      var subTag = it.vagaApr && it.vagaApr.tipo === 'vaga' ? (it.vagaApr.ordem + 'ª') : (it.vagaApr && it.vagaApr.tipo === 'video' ? 'Vídeo' : '');
      return '<button type="button" class="pi2-banca-group-pill' + (ativo ? ' active' : '') + (nApr !== null ? ' done' : '') + '" data-banca-select="' + id + '" title="#' + dd(id) + ' ' + esc(it.projeto.title) + '">' +
        '<span>#' + dd(id) + (subTag ? ' · ' + subTag : '') + '</span>' +
        '<span class="pi2-banca-pill-st">' + (nApr !== null ? ('✓ ' + fmtNota(nApr)) : '⏳') + '</span>' +
      '</button>';
    }).join('');

    box.innerHTML =
      '<div class="pi2-banca-panel">' +
        '<div class="pi2-banca-topbar">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">' +
              '<span class="proj-id-badge" style="background:rgba(168,85,247,0.18);color:var(--accent-purple,#a855f7);font-weight:700;"><i class="fa-solid fa-person-chalkboard"></i> PAINEL AO VIVO · AVALIAÇÃO DA BANCA (N2 · ' + w.apresentacao + '%)</span>' +
              '<span style="font-size:0.75rem;color:var(--text-muted);">' + avaliadosFila + '/' + fila.length + ' avaliados neste filtro</span>' +
            '</div>' +
            '<div class="pi2-banca-day-filters">' +
              '<button type="button" class="pi2-banca-day-btn' + (BANCA_STATE.filtroDia === 'todos' ? ' active' : '') + '" data-banca-dia="todos">Todos (' + ordenados.length + ')</button>' +
              (countD1 ? '<button type="button" class="pi2-banca-day-btn' + (BANCA_STATE.filtroDia === 'D1' ? ' active' : '') + '" data-banca-dia="D1">' + esc(rotD1) + ' (' + countD1 + ')</button>' : '') +
              (countD2 ? '<button type="button" class="pi2-banca-day-btn' + (BANCA_STATE.filtroDia === 'D2' ? ' active' : '') + '" data-banca-dia="D2">' + esc(rotD2) + ' (' + countD2 + ')</button>' : '') +
              (countOut ? '<button type="button" class="pi2-banca-day-btn' + (BANCA_STATE.filtroDia === 'outros' ? ' active' : '') + '" data-banca-dia="outros">Vídeo / Outros (' + countOut + ')</button>' : '') +
            '</div>' +
          '</div>' +

          // CRONÔMETRO 10 MIN
          '<div class="pi2-banca-timer-box">' +
            '<div class="pi2-banca-timer-label"><i class="fa-solid fa-stopwatch"></i> Cronômetro (10 min)</div>' +
            '<div class="pi2-banca-timer-controls">' +
              '<span id="pi2-banca-timer-display" class="pi2-banca-timer-disp' + (BANCA_STATE.segRestantes < 0 ? ' estourado' : (BANCA_STATE.segRestantes <= 120 ? ' alerta' : '')) + '">' + formatarCronometro(BANCA_STATE.segRestantes) + '</span>' +
              '<button type="button" class="btn btn-outline" id="pi2-banca-timer-toggle" style="font-size:0.74rem;padding:0.3rem 0.6rem;">' + (BANCA_STATE.rodando ? '<i class="fa-solid fa-pause"></i> Pausar' : '<i class="fa-solid fa-play"></i> Iniciar') + '</button>' +
              '<button type="button" class="btn btn-outline" id="pi2-banca-timer-reset" style="font-size:0.74rem;padding:0.3rem 0.55rem;" title="Zerar cronômetro para 10:00"><i class="fa-solid fa-rotate-left"></i></button>' +
              '<button type="button" class="btn btn-outline" id="pi2-banca-fechar" style="font-size:0.74rem;padding:0.3rem 0.6rem;" title="Fechar painel rápido da banca"><i class="fa-solid fa-xmark"></i> Fechar</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // FILA CLICÁVEL DE GRUPOS
        '<div class="pi2-banca-queue">' + pillsHtml + '</div>' +

        // CABEÇALHO DO GRUPO SELECIONADO
        '<div class="pi2-banca-proj-head">' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.25rem;">' +
              '<span class="proj-id-badge">#' + dd(p.id) + '</span>' +
              '<h3 style="margin:0;font-size:1.12rem;color:var(--text-main);">' + esc(p.title) + '</h3>' +
              (vagaApr && vagaApr.tipo !== 'sem_vaga' ? '<span class="status-tag" style="font-size:0.72rem;padding:0.18rem 0.5rem;background:rgba(168,85,247,0.14);color:var(--accent-purple,#a855f7);border:1px solid rgba(168,85,247,0.35);">' + esc(vagaApr.rotulo) + '</span>' : '') +
            '</div>' +
            '<div class="pi2-banca-membros">' +
              '<i class="fa-solid ' + (ehIndividualProj(pBruto) ? 'fa-user' : 'fa-users') + '" style="color:var(--accent-cyan);"></i> ' +
              (membrosLista.length ? membrosLista.map(function (m) { return '<span class="pi2-banca-membro-chip">' + esc(m) + '</span>'; }).join('') : '<span>' + esc(p.team || 'Integrantes não informados') + '</span>') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center;">' +
            (vagaApr && vagaApr.slides
              ? '<a href="' + esc(vagaApr.slides) + '" target="_blank" rel="noopener" class="pi2-apr-slides"><i class="fa-solid fa-play"></i> Abrir Slides</a>'
              : '<button type="button" class="pi2-btn mini" onclick="PI2.abrirModalSlidesApresentacao && PI2.abrirModalSlidesApresentacao(' + p.id + ')"><i class="fa-solid fa-display"></i> Cadastrar slides</button>') +
            (pBruto.github ? '<a href="' + esc(i.urlSegura ? i.urlSegura(pBruto.github) : pBruto.github) + '" target="_blank" rel="noopener" class="pi2-btn mini"><i class="fa-brands fa-github"></i> GitHub</a>' : '') +
            (pBruto.overleaf ? '<a href="' + esc(i.urlSegura ? i.urlSegura(pBruto.overleaf) : pBruto.overleaf) + '" target="_blank" rel="noopener" class="pi2-btn mini"><i class="fa-solid fa-file-lines"></i> Artigo</a>' : '') +
            '<button type="button" class="pi2-btn mini" onclick="openModal(' + p.id + ')"><i class="fa-solid fa-eye"></i> Ficha</button>' +
          '</div>' +
        '</div>' +

        // RESUMO DE SOMA + ATALHO TODOS 2,0
        '<div class="pi2-banca-subbar">' +
          '<span id="painel-banca-soma-badge" class="pi2-banca-soma-pill">0/' + CRITERIOS_BANCA.length + ' critérios preenchidos</span>' +
          '<button type="button" class="pi2-btn mini" id="painel-banca-todos-max" title="Preencher todos os ' + CRITERIOS_BANCA.length + ' critérios com 2,0 (nota 10,0)"><i class="fa-solid fa-wand-magic-sparkles"></i> Marcar tudo 2,0</button>' +
        '</div>' +

        // OS 7 CRITÉRIOS INTERATIVOS
        renderCriteriosBancaHtml(pBruto, crit, 'painel') +

        // FECHAMENTO DA BANCA
        '<div class="pi2-banca-footer-grid">' +
          '<div class="pi2-form-group" style="margin:0;">' +
            '<label for="painel-apresentacao-status">Situação da Apresentação</label>' +
            '<select id="painel-apresentacao-status" style="font-weight:700;">' +
              '<option value="pendente"' + (!crit.apresentacao_status || crit.apresentacao_status === 'pendente' ? ' selected' : '') + '>⏳ Aguardando Apresentação</option>' +
              '<option value="realizada"' + (crit.apresentacao_status === 'realizada' ? ' selected' : '') + '>✔️ Apresentada / Aprovada</option>' +
              '<option value="ajustar"' + (crit.apresentacao_status === 'ajustar' ? ' selected' : '') + '>⚠️ Apresentada com Ressalvas</option>' +
              '<option value="ausente"' + (crit.apresentacao_status === 'ausente' ? ' selected' : '') + '>❌ Não Apresentou</option>' +
            '</select>' +
          '</div>' +
          '<div class="pi2-form-group" style="margin:0;">' +
            '<label for="painel-apresentacao-nota">Nota N2 (0 a 10)</label>' +
            '<input type="text" id="painel-apresentacao-nota" inputmode="decimal" placeholder="Ex: 9,5" value="' + esc(campoNota(crit.apresentacao_nota)) + '" style="font-size:1.15rem;font-weight:800;text-align:center;" />' +
          '</div>' +
          '<div class="pi2-form-group" style="margin:0;grid-column:1 / -1;">' +
            '<label for="painel-apresentacao-obs">Feedback Geral da Banca (visível aos estudantes no boletim)</label>' +
            '<textarea id="painel-apresentacao-obs" rows="2" placeholder="Síntese dos pontos fortes da defesa, demonstração e eventuais recomendações...">' + esc(crit.apresentacao_obs || '') + '</textarea>' +
          '</div>' +
        '</div>' +

        '<div class="pi2-banca-actions">' +
          '<button type="button" class="btn btn-primary" id="pi2-banca-btn-salvar" style="background:var(--ifsc-green);color:#fff;font-weight:700;"><i class="fa-solid fa-floppy-disk"></i> Salvar Avaliação da Banca</button>' +
          (proximo ? '<button type="button" class="btn btn-primary" id="pi2-banca-btn-salvar-prox" style="background:var(--accent-purple,#7c3aed);color:#fff;font-weight:700;"><i class="fa-solid fa-forward-step"></i> Salvar e Próximo (#' + dd(proximo.projeto.id) + ')</button>' : '') +
        '</div>' +
      '</div>';

    ligarCriteriosBanca(box, 'painel', '#painel-apresentacao-nota', '#painel-apresentacao-status');

    $('#pi2-banca-timer-toggle', box).onclick = alternarCronometroBanca;
    $('#pi2-banca-timer-reset', box).onclick = zerarCronometroBanca;
    $('#pi2-banca-fechar', box).onclick = function () { alternarPainelBanca(false); };

    $$('[data-banca-dia]', box).forEach(function (b) {
      b.onclick = function () {
        BANCA_STATE.filtroDia = b.getAttribute('data-banca-dia');
        renderizarPainelBanca(projsComAval);
      };
    });
    $$('[data-banca-select]', box).forEach(function (b) {
      b.onclick = function () {
        BANCA_STATE.projetoId = Number(b.getAttribute('data-banca-select'));
        zerarCronometroBanca();
        renderizarPainelBanca(projsComAval);
      };
    });

    $('#pi2-banca-btn-salvar', box).onclick = function () {
      salvarAvaliacaoBancaRapida(p.id, box, null);
    };
    if (proximo && $('#pi2-banca-btn-salvar-prox', box)) {
      $('#pi2-banca-btn-salvar-prox', box).onclick = function () {
        salvarAvaliacaoBancaRapida(p.id, box, proximo.projeto.id);
      };
    }
  }

  function alternarPainelBanca(forcar) {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;
    BANCA_STATE.ativo = typeof forcar === 'boolean' ? forcar : !BANCA_STATE.ativo;
    if (!BANCA_STATE.ativo && BANCA_STATE.rodando) alternarCronometroBanca();
    renderNotasTab();
  }

  function abrirPainelBancaProjeto(projId) {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) return;
    BANCA_STATE.ativo = true;
    BANCA_STATE.projetoId = Number(projId);
    BANCA_STATE.filtroDia = 'todos';
    zerarCronometroBanca();
    if (typeof window.switchTab === 'function') window.switchTab('notas');
    else renderNotasTab();
  }

  // =========================================================================
  // 4. GRADE MODULAR DE NOTAS (#tab-notas)
  // =========================================================================
  function renderNotasTab() {
    var i = I();
    var container = $('#tab-notas');
    if (!container) return;
    PI2._notasRenderizado = true;

    var projetos = (typeof window.projectsData !== 'undefined' && Array.isArray(window.projectsData) && window.projectsData.length > 0)
      ? window.projectsData
      : ((typeof projectsData !== 'undefined' && Array.isArray(projectsData)) ? projectsData : []);

    var avaliacoes = PI2.avaliacoes || [];
    var isDocente = i.ehDocente && i.ehDocente();
    var usuarioAtivo = !!(PI2.usuario && PI2.usuario.status === 'ativo');
    var meusProjetosIds = (usuarioAtivo && Array.isArray(PI2.usuario.projetos))
      ? PI2.usuario.projetos.filter(function (x) { return x !== '*' && !isNaN(Number(x)); }).map(Number)
      : [];
    var w = pesosAtuais();

    var totalProjetos = projetos.length;
    var aprovadosCount = 0;
    var ajustarCount = 0;
    var pendentesCount = 0;
    var aprAvaliadasCount = 0;
    var cotbSubmetidosCount = 0;
    var paresGruposCount = 0;
    var somaFinais = 0;
    var countFinais = 0;

    var projsComAval = projetos.map(function (p) {
      var pBruto = (i.projetoBruto && i.projetoBruto(p.id)) || p;
      var aval = avaliacoes.find(function (a) {
        return Number(a.projeto) === Number(p.id) && (a.tipo === 'objetivos' || !a.tipo);
      });
      var status = aval ? aval.status : 'pendente';
      if (status === 'aprovado') aprovadosCount++;
      else if (status === 'ajustar') ajustarCount++;
      else pendentesCount++;

      var calc = calcularFinal(aval, w);
      var cotb = cotbDoProjeto(pBruto);
      var vagaApr = i.vagaApresentacaoProjeto ? i.vagaApresentacaoProjeto(p.id) : null;
      var respPares = qtdParesRespondidos(p.id);

      if (calc.notas.apresentacao !== null) aprAvaliadasCount++;
      if (cotb.enviado) cotbSubmetidosCount++;
      if (respPares > 0) paresGruposCount++;
      if (calc.final !== null) {
        somaFinais += calc.final;
        countFinais++;
      }

      return {
        projeto: p,
        bruto: pBruto,
        avaliacao: aval,
        status: status,
        calc: calc,
        cotb: cotb,
        vagaApr: vagaApr,
        respPares: respPares,
        crit: (aval && aval.criterios) ? aval.criterios : {}
      };
    });

    var mediaTurma = countFinais > 0 ? fmtNota(somaFinais / countFinais) : '—';
    var meusItens = (!isDocente && meusProjetosIds.length)
      ? projsComAval.filter(function (item) { return meusProjetosIds.indexOf(Number(item.projeto.id)) >= 0; })
      : [];

    function badgeNotaMini(n, sub) {
      if (n === null) return '<div style="font-size:0.75rem;color:var(--text-dim);">' + (sub || '—') + '</div>';
      return '<span class="pi2-nota-val ' + (n >= 7.0 ? 'excelente' : 'ajuste') + '" style="font-size:0.95rem;">' + fmtNota(n) + '</span>' +
        (sub ? '<div style="font-size:0.68rem;color:var(--text-dim);margin-top:0.12rem;white-space:nowrap;">' + sub + '</div>' : '');
    }

    container.innerHTML =
      '<div class="pi2-notas-container">' +

        // CABEÇALHO
        '<div class="pi2-notas-header">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.35rem;flex-wrap:wrap;">' +
              '<span class="proj-id-badge" style="background:rgba(245,158,11,0.15);color:var(--accent-amber);font-weight:700;">' +
                '<i class="fa-solid fa-clipboard-list"></i> GRADE MODULAR DE AVALIAÇÕES' +
              '</span>' +
              '<span style="font-size:0.75rem;color:var(--text-dim);">Turma INF-2024 • Semestre 2026-2</span>' +
            '</div>' +
            '<h2 style="font-size:1.35rem;font-weight:700;color:var(--text-main);margin:0;">Notas por Bloco, Submissão COTB (JEMS) &amp; Fechamento</h2>' +
            '<p style="font-size:0.84rem;color:var(--text-muted);margin:0.25rem 0 0 0;">Cada etapa tem nota independente (0 a 10) e compõe automaticamente a Nota Final ponderada do semestre.</p>' +
          '</div>' +
          '<div style="display:flex;gap:0.45rem;align-items:center;flex-wrap:wrap;">' +
            (isDocente ? (
              '<button class="btn ' + (BANCA_STATE.ativo ? 'btn-primary' : 'btn-outline') + '" onclick="PI2.alternarPainelBanca()" style="font-size:0.78rem;padding:0.4rem 0.78rem;font-weight:700;' + (BANCA_STATE.ativo ? 'background:var(--accent-purple,#7c3aed);color:#fff;border-color:var(--accent-purple,#7c3aed);' : 'color:var(--accent-purple,#a855f7);border-color:rgba(168,85,247,0.45);') + '" title="Abrir painel rápido da Banca com os ' + CRITERIOS_BANCA.length + ' critérios e cronômetro de 10 min"><i class="fa-solid fa-person-chalkboard"></i> Avaliação da Banca</button>' +
              '<button class="btn btn-outline" onclick="PI2.abrirModalPesosGrade()" style="font-size:0.78rem;padding:0.4rem 0.75rem;" title="Ajustar pesos percentuais dos 5 blocos"><i class="fa-solid fa-scale-balanced"></i> Pesos</button>' +
              '<button class="btn btn-outline" onclick="PI2.abrirModalParesDocente()" style="font-size:0.78rem;padding:0.4rem 0.75rem;color:var(--accent-cyan);" title="Ver todas as avaliações de pares enviadas pelos grupos"><i class="fa-solid fa-user-group"></i> Pares da Turma</button>' +
              '<button class="btn btn-outline" onclick="PI2.alternarParesSemestreUI()" style="font-size:0.78rem;padding:0.4rem 0.75rem;color:' + (paresAberto() ? 'var(--ifsc-green-light)' : 'var(--text-dim)') + ';" title="Abrir ou fechar avaliação de pares para os estudantes"><i class="fa-solid ' + (paresAberto() ? 'fa-lock-open' : 'fa-lock') + '"></i> Pares: ' + (paresAberto() ? 'Abertos' : 'Fechados') + '</button>' +
              '<button class="btn btn-outline" onclick="PI2.abrirModalCriarDemanda(\'*\')" style="font-size:0.78rem;padding:0.4rem 0.75rem;color:var(--accent-blue);"><i class="fa-solid fa-bullhorn"></i> Nova Demanda</button>'
            ) : '') +
            '<button class="btn btn-outline" onclick="PI2.sincronizar()" style="font-size:0.78rem;padding:0.4rem 0.75rem;"><i class="fa-solid fa-arrows-rotate"></i> Sincronizar</button>' +
          '</div>' +
        '</div>' +

        // PAINEL RÁPIDO "AVALIAÇÃO DA BANCA" (DOCENTE — 5 CRITÉRIOS + CRONÔMETRO 10 MIN)
        (isDocente ? '<div id="pi2-painel-banca"></div>' : '') +

        // FAIXA DA FÓRMULA PONDERADA
        '<div class="pi2-formula-bar">' +
          '<span><i class="fa-solid fa-calculator" style="color:var(--accent-amber);"></i> <strong>Nota Final Ponderada:</strong></span>' +
          '<span class="pi2-fw-pill"><strong>N3 COTB 2027/JEMS</strong> ' + w.cotb + '%</span>' +
          '<span class="pi2-fw-pill"><strong>N2 Apresentação</strong> ' + w.apresentacao + '%</span>' +
          '<span class="pi2-fw-pill"><strong>N1 Projeto/Rubricas</strong> ' + w.projeto + '%</span>' +
          '<span class="pi2-fw-pill"><strong>N4 Pontualidade</strong> ' + w.pontualidade + '%</span>' +
          '<span class="pi2-fw-pill"><strong>N5 Part./Pares</strong> ' + w.participacao + '%</span>' +
        '</div>' +

        // LEGENDA DOS ITENS AVALIADOS E SÍMBOLOS
        '<details class="pi2-legenda-box" open>' +
          '<summary class="pi2-legenda-summary">' +
            '<span><i class="fa-solid fa-circle-info" style="color:var(--accent-cyan);"></i> Legenda dos Itens Avaliados &amp; Critérios de Nota</span>' +
            '<span class="pi2-legenda-toggle">clique para recolher/expandir</span>' +
          '</summary>' +
          '<div class="pi2-legenda-grid">' +
            '<div class="pi2-legenda-item">' +
              '<div class="pi2-legenda-tit"><span class="pi2-legenda-dot" style="background:var(--accent-amber);"></span>N1 · Projeto &amp; Rubricas (' + w.projeto + '%)</div>' +
              '<p>Objetivo Geral (verbo, produto, público e propósito), 4 Degraus Metodológicos (D1 Diagnóstico, D2 Modelagem, D3 Implementação, D4 Validação) e artefatos (Overleaf, GitHub, Diagrama e Pitch).</p>' +
            '</div>' +
            '<div class="pi2-legenda-item">' +
              '<div class="pi2-legenda-tit"><span class="pi2-legenda-dot" style="background:var(--accent-purple,#a855f7);"></span>N2 · Apresentação Final / Banca (' + w.apresentacao + '%)</div>' +
              '<p>7 critérios (até 2,0 pts cada, convertidos proporcionalmente para 0–10,0): Participação de todos do grupo, Cordialidade &amp; Postura, Demonstração de Código/Funcionalidades, Domínio Técnico/Método &amp; Resultados, Gestão do Tempo (≤ 10 min) &amp; Slides, Entrega da Apresentação no Prazo e Educação &amp; Respeito às Apresentações dos Colegas.</p>' +
            '</div>' +
            '<div class="pi2-legenda-item">' +
              '<div class="pi2-legenda-tit"><span class="pi2-legenda-dot" style="background:var(--accent-cyan);"></span>N3 · Artigo COTB 2027 / JEMS (' + w.cotb + '%)</div>' +
              '<p>Artigo completo ou resumo estendido (ACM/SBC) submetido pelo <strong>sistema JEMS da SBC</strong> (<a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" style="color:#60a5fa;font-weight:700;text-decoration:underline;">jems3.sbc.org.br/cotb2027</a>) + registro obrigatório do <strong>Código ID</strong> e do <strong>texto de confirmação</strong> aqui no dashboard.</p>' +
            '</div>' +
            '<div class="pi2-legenda-item">' +
              '<div class="pi2-legenda-tit"><span class="pi2-legenda-dot" style="background:var(--accent-blue);"></span>N4 · Pontualidade (' + w.pontualidade + '%)</div>' +
              '<p>Cumprimento dos prazos das demandas, checkpoints, atualizações da ficha e registros de evolução solicitados pelos docentes ao longo do semestre.</p>' +
            '</div>' +
            '<div class="pi2-legenda-item">' +
              '<div class="pi2-legenda-tit"><span class="pi2-legenda-dot" style="background:var(--ifsc-green-light);"></span>N5 · Participação &amp; Pares (' + w.participacao + '%)</div>' +
              '<p>Engajamento colaborativo do grupo com avaliação sigilosa entre colegas. Em projetos individuais (#07 e #11), funciona como <strong>Autoavaliação &amp; Autonomia</strong>.</p>' +
            '</div>' +
          '</div>' +
          '<div class="pi2-legenda-simbolos">' +
            '<span><strong>Degraus:</strong> <span class="pi2-deg-badge conforme" style="font-size:0.65rem;padding:0.05rem 0.3rem;">D1✓</span> Conforme · <span class="pi2-deg-badge ajustar" style="font-size:0.65rem;padding:0.05rem 0.3rem;">D2!</span> Ajustar · <span class="pi2-deg-badge ausente" style="font-size:0.65rem;padding:0.05rem 0.3rem;">D3×</span> Ausente</span>' +
            '<span><strong>Cálculo Ponderado:</strong> A <strong>Nota Final</strong> soma o peso real de cada bloco sobre 100% (ex.: N1 = 10,0 com peso 20% acumula <strong>2,0 de 2,0 pts</strong> já avaliados; ao lançar N2, N3, N4 e N5 fecha em 10,0). · <span class="pi2-jems-pill" style="cursor:default;"><i class="fa-solid fa-file-circle-check"></i> #ID</span> Recibo JEMS clicável · <strong style="color:var(--ifsc-green-light);">≥ 7,0</strong> aprovado / <strong style="color:var(--accent-amber);">&lt; 7,0</strong> atenção</span>' +
          '</div>' +
        '</details>' +

        // CARD DE DESTAQUE DO ESTUDANTE LOGADO (BOLETIM EXCLUSIVO DO(S) PROJETO(S) DO ESTUDANTE)
        (!isDocente && meusItens.length > 0 ? (
          meusItens.map(function (meu) {
            var c = meu.calc;
            var meuIndiv = ehIndividualProj(meu.bruto);
            var classeFinalMeu = c.final === null ? '' : (c.parcial ? '' : (c.final >= 7 ? 'excelente' : 'ajuste'));
            return '<div class="pi2-aluno-destaque" style="margin-bottom:1.25rem;">' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:1rem;margin-bottom:1rem;">' +
                '<div>' +
                  '<span class="proj-id-badge" style="background:rgba(37,99,235,0.15);color:var(--accent-blue);font-weight:700;"><i class="fa-solid fa-star"></i> ' + (meuIndiv ? 'SEU PROJETO INDIVIDUAL' : 'SUA EQUIPE') + ' — PROJETO #' + dd(meu.projeto.id) + '</span>' +
                  '<h3 style="font-size:1.2rem;font-weight:700;color:var(--text-main);margin:0.35rem 0 0.15rem 0;">' + esc(meu.projeto.title) + '</h3>' +
                  '<span style="font-size:0.8rem;color:var(--text-muted);"><i class="fa-solid ' + (meuIndiv ? 'fa-user' : 'fa-users') + '" style="color:var(--accent-blue);"></i> ' + esc(meu.projeto.team) + '</span>' +
                '</div>' +
                '<div style="display:flex;gap:0.55rem;align-items:center;flex-wrap:wrap;">' +
                  '<a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" class="btn btn-primary" style="background:#2563eb;border-color:#3b82f6;color:#fff;font-size:0.8rem;padding:0.45rem 0.85rem;text-decoration:none;" title="Abrir sistema de submissões JEMS direto no COTB 2027">' +
                    '<i class="fa-solid fa-cloud-arrow-up"></i> Submeter no JEMS (COTB 2027) <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:0.72rem;"></i>' +
                  '</a>' +
                  '<button type="button" class="btn btn-primary" onclick="PI2.abrirModalSubmissaoCotb(' + meu.projeto.id + ')" style="background:var(--ifsc-green);color:#fff;font-size:0.8rem;padding:0.45rem 0.85rem;">' +
                    '<i class="fa-solid fa-file-circle-check"></i> ' + (meu.cotb.enviado ? 'Ver/Editar Comprovante COTB (#' + esc(meu.cotb.idJems) + ')' : 'Assinalar Submissão COTB (JEMS)') +
                  '</button>' +
                  '<button type="button" class="btn btn-outline" onclick="PI2.abrirModalSlidesApresentacao && PI2.abrirModalSlidesApresentacao(' + meu.projeto.id + ')" style="border-color:var(--accent-purple,#a855f7);color:var(--accent-purple,#a855f7);font-size:0.8rem;padding:0.45rem 0.85rem;">' +
                    '<i class="fa-solid fa-display"></i> ' + (meu.vagaApr && meu.vagaApr.slides ? 'Trocar Slides da Banca' : 'Enviar Slides da Banca') +
                  '</button>' +
                  (paresAberto() ? '<button type="button" class="btn btn-outline" onclick="PI2.abrirModalAvaliarPares(' + meu.projeto.id + ')" style="border-color:var(--accent-cyan);color:var(--accent-cyan);font-size:0.8rem;padding:0.45rem 0.85rem;"><i class="fa-solid ' + (meuIndiv ? 'fa-user-check' : 'fa-user-group') + '"></i> ' + (meuIndiv ? 'Autoavaliação de Participação' : 'Avaliar Colegas do Grupo') + '</button>' : '') +
                '</div>' +
              '</div>' +

              (!meu.cotb.enviado ? (
                '<div style="background:rgba(37,99,235,0.1);border:1px solid rgba(59,130,246,0.35);border-left:4px solid #3b82f6;border-radius:8px;padding:0.6rem 0.85rem;margin-bottom:0.9rem;font-size:0.8rem;color:var(--text-main);line-height:1.45;">' +
                  '<i class="fa-solid fa-circle-info" style="color:#60a5fa;"></i> <strong>Submissão COTB 2027 (via sistema JEMS):</strong> primeiro envie o artigo em <a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" style="color:#60a5fa;font-weight:700;text-decoration:underline;">jems3.sbc.org.br/cotb2027</a> e depois clique em <strong>Assinalar Submissão COTB (JEMS)</strong> acima para informar o Código ID e o comprovante.' +
                '</div>'
              ) : '') +

              '<div class="pi2-boletim-grid">' +
                '<div class="pi2-boletim-card"><div class="pi2-boletim-lbl">N1 · Projeto (' + w.projeto + '%)</div>' + badgeNotaMini(c.notas.projeto, meu.status === 'aprovado' ? 'Conforme' : 'Ajustar') + '</div>' +
                '<div class="pi2-boletim-card"><div class="pi2-boletim-lbl">N2 · Apresentação (' + w.apresentacao + '%)</div>' + badgeNotaMini(c.notas.apresentacao, meu.vagaApr && meu.vagaApr.tipo !== 'sem_vaga' ? esc(meu.vagaApr.texto) : 'Aguardando') + '</div>' +
                '<div class="pi2-boletim-card"><div class="pi2-boletim-lbl">N3 · COTB 2027 (' + w.cotb + '%)</div>' + badgeNotaMini(c.notas.cotb, meu.cotb.enviado ? ('ID #' + esc(meu.cotb.idJems)) : 'Pendente') + '</div>' +
                '<div class="pi2-boletim-card"><div class="pi2-boletim-lbl">N4 · Pontualidade (' + w.pontualidade + '%)</div>' + badgeNotaMini(c.notas.pontualidade, 'Entregas') + '</div>' +
                '<div class="pi2-boletim-card"><div class="pi2-boletim-lbl">' + (meuIndiv ? 'N5 · Autoaval. (' : 'N5 · Part./Pares (') + w.participacao + '%)</div>' + badgeNotaMini(c.notas.participacao, meuIndiv ? (meu.respPares > 0 ? 'Autoaval. OK' : 'Autoaval.') : (meu.respPares + ' resp.')) + '</div>' +
                '<div class="pi2-boletim-card destaque" title="Projeção se mantiver o aproveitamento atual: ' + fmtNota(c.projecao) + '"><div class="pi2-boletim-lbl">' + (c.parcial ? 'Acumulado (' + c.pesoUsado + '%)' : 'Nota Final') + '</div>' +
                  '<div class="pi2-nota-val ' + classeFinalMeu + '" style="font-size:1.45rem;' + (c.parcial ? 'color:var(--accent-blue);' : '') + '">' + fmtNota(c.final) + '</div>' +
                  (c.parcial ? '<div style="font-size:0.68rem;color:var(--text-muted);margin-top:0.12rem;">de ' + fmtNota(c.maxAvaliado) + ' pts avaliados</div>' : '') +
                '</div>' +
              '</div>' +

              renderCriteriosBancaEstudante(meu.bruto, meu.crit) +
              (meu.crit.apresentacao_obs ? '<div class="pi2-feedback-box" style="border-left-color:var(--accent-purple,#a855f7);"><strong><i class="fa-solid fa-person-chalkboard"></i> Feedback da Apresentação:</strong> ' + esc(meu.crit.apresentacao_obs) + '</div>' : '') +
              (meu.crit.cotb_obs ? '<div class="pi2-feedback-box" style="border-left-color:var(--accent-cyan);"><strong><i class="fa-solid fa-file-lines"></i> Feedback Artigo COTB/JEMS:</strong> ' + esc(meu.crit.cotb_obs) + '</div>' : '') +
              (meu.avaliacao && meu.avaliacao.parecer ? '<div class="pi2-feedback-box" style="border-left-color:var(--accent-blue);"><strong><i class="fa-solid fa-comment-dots"></i> Parecer Geral:</strong> ' + esc(meu.avaliacao.parecer) + '</div>' : '') +
            '</div>';
          }).join('') +
          '<div style="background:var(--chip-bg);border:1px solid var(--border-color);border-radius:8px;padding:0.75rem 1rem;font-size:0.8rem;color:var(--text-muted);display:flex;align-items:center;gap:0.55rem;">' +
            '<i class="fa-solid fa-lock" style="color:var(--ifsc-green-light);"></i> ' +
            '<span><strong>Privacidade das notas:</strong> você visualiza exclusivamente as notas, critérios e feedbacks do(s) projeto(s) do(s) qual(is) faz parte.</span>' +
          '</div>'
        ) : '') +

        // BLOQUEIO DE PRIVACIDADE PARA VISITANTES SEM LOGIN OU CONTA SEM PROJETO VINCULADO
        (!isDocente && meusItens.length === 0 ? (
          '<div id="pi2-notas-privado" style="background:var(--bg-card);border:1px solid var(--border-color);border-left:4px solid var(--accent-amber);border-radius:12px;padding:1.5rem;margin-top:0.5rem;text-align:center;">' +
            '<div style="font-size:2rem;color:var(--accent-amber);margin-bottom:0.6rem;"><i class="fa-solid fa-user-lock"></i></div>' +
            '<h3 style="margin:0 0 0.45rem;font-size:1.15rem;color:var(--text-main);">' +
              (PI2.usuario
                ? (PI2.usuario.status === 'pendente' ? 'Seu acesso ainda aguarda aprovação docente' : 'Sua conta não está vinculada a um projeto')
                : 'Acesso privado às notas e avaliações') +
            '</h3>' +
            '<p style="margin:0 auto 1rem;max-width:560px;font-size:0.86rem;color:var(--text-muted);line-height:1.55;">' +
              (PI2.usuario
                ? (PI2.usuario.status === 'pendente'
                    ? 'Assim que um docente aprovar seu vínculo ao grupo, o boletim completo da sua equipe aparecerá automaticamente aqui.'
                    : 'Por privacidade, cada estudante visualiza apenas as notas do próprio grupo. Solicite vínculo ao seu projeto ou fale com os docentes.')
                : 'Por privacidade, as notas e pareceres são exibidos apenas após autenticação: docentes visualizam toda a turma e cada estudante visualiza exclusivamente o boletim do(s) projeto(s) do(s) qual(is) faz parte.') +
            '</p>' +
            (!PI2.usuario
              ? '<button type="button" class="btn btn-primary" onclick="PI2.interno && PI2.interno.abrirLogin && PI2.interno.abrirLogin(function(){ PI2.renderNotasTab && PI2.renderNotasTab(); })" style="background:var(--ifsc-green);border-color:var(--ifsc-green);font-weight:700;padding:0.55rem 1.2rem;"><i class="fa-solid fa-right-to-bracket"></i> Entrar com Google para ver minhas notas</button>'
              : '') +
          '</div>'
        ) : '') +

        // VISÃO CONSOLIDADA DA TURMA (EXCLUSIVA PARA DOCENTES AUTENTICADOS)
        (isDocente ? (
        // KPIS CONSOLIDADOS
        '<div class="pi2-notas-kpi-grid">' +
          '<div class="pi2-kpi-card"><span class="pi2-kpi-val">' + totalProjetos + '</span><span class="pi2-kpi-lbl">Equipes na Turma</span></div>' +
          '<div class="pi2-kpi-card"><span class="pi2-kpi-val" style="color:var(--accent-purple,#a855f7);">' + aprAvaliadasCount + '/' + totalProjetos + '</span><span class="pi2-kpi-lbl">Apresentações Avaliadas</span></div>' +
          '<div class="pi2-kpi-card"><span class="pi2-kpi-val" style="color:var(--ifsc-green-light);">' + cotbSubmetidosCount + '/' + totalProjetos + '</span><span class="pi2-kpi-lbl">COTB/JEMS Submetidos</span></div>' +
          '<div class="pi2-kpi-card"><span class="pi2-kpi-val" style="color:var(--accent-cyan);">' + paresGruposCount + '/' + totalProjetos + '</span><span class="pi2-kpi-lbl">Grupos c/ Pares</span></div>' +
          '<div class="pi2-kpi-card"><span class="pi2-kpi-val" style="color:var(--accent-blue);">' + mediaTurma + '</span><span class="pi2-kpi-lbl">Média Ponderada</span></div>' +
        '</div>' +

        // FILTROS
        '<div class="pi2-notas-toolbar">' +
          '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">' +
            '<input type="text" id="pi2-notas-search" class="pi2-search-input" placeholder="🔍 Buscar por projeto ou integrante..." oninput="PI2.filtrarTabelaNotas()" />' +
            '<button class="btn-detail active-filter" id="pi2-filter-btn-todos" onclick="PI2.filtrarNotasPorStatus(\'todos\')" style="font-size:0.75rem;padding:0.35rem 0.65rem;">Todos (' + totalProjetos + ')</button>' +
            '<button class="btn-detail" id="pi2-filter-btn-aprovado" onclick="PI2.filtrarNotasPorStatus(\'aprovado\')" style="font-size:0.75rem;padding:0.35rem 0.65rem;color:var(--ifsc-green-light);">🟢 Conformes (' + aprovadosCount + ')</button>' +
            '<button class="btn-detail" id="pi2-filter-btn-ajustar" onclick="PI2.filtrarNotasPorStatus(\'ajustar\')" style="font-size:0.75rem;padding:0.35rem 0.65rem;color:var(--accent-amber);">🟡 Ajustar (' + ajustarCount + ')</button>' +
            '<button class="btn-detail" id="pi2-filter-btn-pendente" onclick="PI2.filtrarNotasPorStatus(\'pendente\')" style="font-size:0.75rem;padding:0.35rem 0.65rem;color:var(--text-dim);">⚪ Pendentes (' + pendentesCount + ')</button>' +
          '</div>' +
          (isDocente ? '<div style="font-size:0.78rem;color:var(--accent-purple);font-weight:600;"><i class="fa-solid fa-user-shield"></i> Clique em <strong>Banca</strong>, <strong>COTB</strong> ou <strong>Avaliar</strong> para lançar cada bloco sem alterar os demais</div>' : '') +
        '</div>' +

        // TABELA MODULAR DAS 11 EQUIPES
        '<div class="pi2-notas-table-wrapper">' +
          '<table class="pi2-notas-table" id="pi2-tabela-notas">' +
            '<thead><tr>' +
              '<th style="width:42px;">#</th>' +
              '<th style="min-width:210px;">Projeto, Equipe &amp; Rubricas</th>' +
              '<th style="min-width:92px;text-align:center;" title="Objetivo Geral, 4 Degraus (D1–D4) e Artefatos (Overleaf, GitHub, Diagrama, Pitch)">N1 Projeto<br><small style="font-weight:500;">(' + w.projeto + '%)</small></th>' +
              '<th style="min-width:110px;text-align:center;" title="Apresentação Final em 03/12 ou 10/12 — 7 critérios (até 2,0 pts cada, convertidos proporcionalmente para 0–10): Participação do Grupo, Cordialidade & Postura, Demo de Código/Funcionalidades, Domínio Técnico/Resultados, Tempo/Slides, Entrega no Prazo e Educação & Respeito aos Colegas">N2 Banca<br><small style="font-weight:500;">(' + w.apresentacao + '%)</small></th>' +
              '<th style="min-width:125px;text-align:center;" title="Artigo submetido ao COTB 2027 (edição do ano que vem, ACM/SBC) + Código ID e texto de confirmação da plataforma JEMS">N3 COTB 2027<br><small style="font-weight:500;">(' + w.cotb + '%)</small></th>' +
              '<th style="min-width:85px;text-align:center;" title="Cumprimento dos prazos das demandas, checkpoints e entregas solicitadas">N4 Pont.<br><small style="font-weight:500;">(' + w.pontualidade + '%)</small></th>' +
              '<th style="min-width:95px;text-align:center;" title="Engajamento e participação na equipe com base na avaliação sigilosa entre integrantes">N5 Pares<br><small style="font-weight:500;">(' + w.participacao + '%)</small></th>' +
              '<th style="min-width:95px;text-align:center;" title="Média ponderada dos blocos avaliados (Parcial enquanto houver blocos pendentes; Final quando todos forem fechados)">Nota Final</th>' +
              '<th style="min-width:155px;text-align:right;">Ações</th>' +
            '</tr></thead>' +
            '<tbody>' +
              projsComAval.map(function (item) {
                var p = item.projeto;
                var c = item.calc;
                var crit = item.crit;
                var nomeProj = p.title || ('Projeto #' + p.id);
                var teamTxt = p.team || 'Integrantes a definir';

                var dBadges = [1, 2, 3, 4].map(function (n) {
                  var st = crit['esp' + n + '_status'] || 'ausente';
                  return '<span class="pi2-deg-badge ' + st + '" style="font-size:0.64rem;padding:0.08rem 0.3rem;" title="D' + n + ': ' + esc(crit['esp' + n + '_obs'] || st) + '">D' + n + (st === 'conforme' ? '✓' : (st === 'ajustar' ? '!' : '×')) + '</span>';
                }).join('');

                // Coluna N2 Apresentação
                var resCritBanca = resumoCriteriosBanca(crit);
                var slLink = (item.vagaApr && item.vagaApr.slides)
                  ? '<div style="margin-top:0.2rem;"><a href="' + esc(item.vagaApr.slides) + '" target="_blank" rel="noopener" class="pi2-apr-slides" style="font-size:0.68rem;padding:0.12rem 0.42rem;" title="Abrir slides da apresentação"><i class="fa-solid fa-play"></i> Slides</a></div>'
                  : '';
                var critTag = resCritBanca.preenchidos > 0
                  ? '<div style="font-size:0.65rem;color:var(--accent-purple,#a855f7);margin-top:0.1rem;font-weight:600;">' + resCritBanca.preenchidos + '/' + CRITERIOS_BANCA.length + ' critérios</div>'
                  : '';
                var colApr = '';
                if (c.notas.apresentacao !== null) {
                  colApr = '<div title="' + esc(crit.apresentacao_obs || (item.vagaApr ? item.vagaApr.rotulo : '')) + '">' +
                    badgeNotaMini(c.notas.apresentacao, item.vagaApr && item.vagaApr.tipo !== 'sem_vaga' ? esc(item.vagaApr.texto) : '✔️ Banca') + critTag + slLink + '</div>';
                } else if (item.vagaApr && item.vagaApr.tipo !== 'sem_vaga') {
                  colApr = '<div><span class="status-tag" style="font-size:0.69rem;padding:0.2rem 0.45rem;background:rgba(168,85,247,0.14);color:var(--accent-purple,#a855f7);border:1px solid rgba(168,85,247,0.35);white-space:nowrap;" title="' + esc(item.vagaApr.rotulo) + '">' +
                    '<i class="fa-solid ' + (item.vagaApr.tipo === 'video' ? 'fa-video' : 'fa-calendar-day') + '"></i> ' + esc(item.vagaApr.texto) + '</span>' + critTag + slLink + '</div>';
                } else {
                  colApr = '<div><span style="font-size:0.72rem;color:var(--text-dim);">⏳ Sem vaga</span>' + critTag + slLink + '</div>';
                }

                // Coluna N3 COTB / JEMS
                var colCotb = '';
                if (item.cotb.enviado) {
                  var badgeId = '<button type="button" onclick="PI2.abrirModalSubmissaoCotb(' + p.id + ')" class="pi2-jems-pill" title="Clique para ver o comprovante JEMS completo"><i class="fa-solid fa-file-circle-check"></i> #' + esc(item.cotb.idJems || 'JEMS') + '</button>';
                  colCotb = c.notas.cotb !== null
                    ? ('<div>' + badgeNotaMini(c.notas.cotb, '') + '<div style="margin-top:0.2rem;">' + badgeId + '</div></div>')
                    : ('<div>' + badgeId + '<div style="font-size:0.66rem;color:var(--accent-cyan);margin-top:0.15rem;">Aguard. nota</div></div>');
                } else {
                  colCotb = c.notas.cotb !== null
                    ? badgeNotaMini(c.notas.cotb, 'Sem ID JEMS')
                    : '<span style="font-size:0.72rem;color:var(--text-dim);">⚪ Pendente</span>';
                }

                // Coluna N4 Pontualidade
                var demEq = (PI2.demandas || []).filter(function (d) { return d.projeto === '*' || Number(d.projeto) === Number(p.id); });
                var demDone = demEq.filter(function (d) { return d.status === 'concluida'; }).length;
                var colPont = c.notas.pontualidade !== null
                  ? badgeNotaMini(c.notas.pontualidade, demEq.length ? (demDone + '/' + demEq.length + ' dem.') : '')
                  : '<span style="font-size:0.72rem;color:var(--text-dim);">' + (demEq.length ? (demDone + '/' + demEq.length + ' dem.') : '—') + '</span>';

                // Coluna N5 Pares / Autoavaliação
                var indivRow = ehIndividualProj(item.bruto);
                var paresSub = indivRow
                  ? (item.respPares > 0 ? '👤 Autoaval. OK' : 'Autoaval.')
                  : (item.respPares > 0 ? ('👥 ' + item.respPares + ' resp.') : 'Sem resp.');
                var colPart = c.notas.participacao !== null
                  ? badgeNotaMini(c.notas.participacao, paresSub)
                  : '<span style="font-size:0.72rem;color:' + (item.respPares > 0 ? 'var(--accent-cyan)' : 'var(--text-dim)') + ';">' + paresSub + '</span>';

                // Coluna Nota Final (soma ponderada real sobre 100%)
                var finalTitle = c.final !== null
                  ? ('Acumulado: ' + fmtNota(c.final) + ' de ' + fmtNota(c.maxAvaliado) + ' pts já avaliados (' + c.pesoUsado + '%). Projeção se mantiver o aproveitamento atual: ' + fmtNota(c.projecao))
                  : 'Nenhum bloco avaliado ainda';
                var classeFinal = c.final === null ? '' : (c.parcial ? '' : (c.final >= 7.0 ? 'excelente' : 'ajuste'));
                var colFinal = c.final !== null
                  ? ('<div title="' + esc(finalTitle) + '"><span class="pi2-nota-val ' + classeFinal + '" style="font-size:1.05rem;' + (c.parcial ? 'color:var(--accent-blue);background:rgba(37,99,235,0.12);border-color:rgba(37,99,235,0.3);' : '') + '">' + fmtNota(c.final) + '</span>' +
                     '<div style="font-size:0.66rem;font-weight:700;color:' + (c.parcial ? 'var(--text-dim)' : 'var(--ifsc-green-light)') + ';margin-top:0.12rem;white-space:nowrap;">' +
                       (c.parcial ? ('de ' + fmtNota(c.maxAvaliado) + ' pts (' + c.pesoUsado + '%)') : 'Final ✓') +
                     '</div></div>')
                  : '<span style="color:var(--text-dim);">—</span>';

                return '<tr class="pi2-nota-row" data-id="' + p.id + '" data-status="' + item.status + '" data-nome="' + esc(nomeProj).toLowerCase() + '" data-integrantes="' + esc(teamTxt).toLowerCase() + '">' +
                  '<td><span class="proj-id-badge" style="font-weight:700;">#' + dd(p.id) + '</span></td>' +
                  '<td>' +
                    '<strong style="color:var(--text-main);font-size:0.9rem;display:block;margin-bottom:0.15rem;">' + esc(nomeProj) + '</strong>' +
                    '<div style="font-size:0.74rem;color:var(--text-dim);margin-bottom:0.3rem;"><i class="fa-solid fa-users" style="color:var(--accent-blue);"></i> ' + esc(teamTxt) + '</div>' +
                    '<div style="display:flex;gap:0.2rem;flex-wrap:wrap;align-items:center;">' + dBadges +
                      (p.overleaf ? ' <a href="' + esc(i.urlSegura(p.overleaf)) + '" target="_blank" rel="noopener" class="pi2-mini-art" title="Artigo Overleaf"><i class="fa-solid fa-file-lines"></i></a>' : '') +
                      (p.github ? ' <a href="' + esc(i.urlSegura(p.github)) + '" target="_blank" rel="noopener" class="pi2-mini-art" title="GitHub"><i class="fa-brands fa-github"></i></a>' : '') +
                      (p.pitch ? ' <a href="' + esc(i.urlSegura(p.pitch)) + '" target="_blank" rel="noopener" class="pi2-mini-art" title="Vídeo Pitch"><i class="fa-solid fa-video"></i></a>' : '') +
                    '</div>' +
                  '</td>' +
                  '<td style="text-align:center;" title="' + esc((item.avaliacao && item.avaliacao.parecer) || '') + '">' +
                    badgeNotaMini(c.notas.projeto, item.status === 'aprovado' ? '🟢 OK' : (item.status === 'ajustar' ? '🟡 Ajustar' : '⚪ Pend.')) +
                  '</td>' +
                  '<td style="text-align:center;">' + colApr + '</td>' +
                  '<td style="text-align:center;">' + colCotb + '</td>' +
                  '<td style="text-align:center;">' + colPont + '</td>' +
                  '<td style="text-align:center;">' + colPart + '</td>' +
                  '<td style="text-align:center;background:rgba(148,163,184,0.06);">' + colFinal + '</td>' +
                  '<td style="text-align:right;">' +
                    '<div style="display:flex;gap:0.3rem;justify-content:flex-end;flex-wrap:wrap;">' +
                      (isDocente ? (
                        '<button class="btn-action" onclick="PI2.abrirModalAvaliarObjetivos(' + p.id + ', \'apresentacao\')" style="background:var(--accent-purple,#7c3aed);color:#fff;font-size:0.7rem;padding:0.28rem 0.48rem;" title="Lançar nota N2 (Banca)"><i class="fa-solid fa-person-chalkboard"></i> Banca</button>' +
                        '<button class="btn-action" onclick="PI2.abrirModalAvaliarObjetivos(' + p.id + ', \'cotb\')" style="background:var(--accent-cyan,#0891b2);color:#fff;font-size:0.7rem;padding:0.28rem 0.48rem;" title="Conferir JEMS e lançar nota N3 (COTB)"><i class="fa-solid fa-paper-plane"></i> COTB</button>' +
                        '<button class="btn-action" onclick="PI2.abrirModalAvaliarObjetivos(' + p.id + ', \'rubricas\')" style="background:var(--accent-amber);color:#fff;font-size:0.7rem;padding:0.28rem 0.5rem;" title="Abrir avaliação completa em abas"><i class="fa-solid fa-pen-to-square"></i> Avaliar</button>'
                      ) : '') +
                      '<button class="btn-detail" onclick="openModal(' + p.id + ')" style="font-size:0.7rem;padding:0.28rem 0.48rem;" title="Abrir ficha do Projeto #' + p.id + '"><i class="fa-solid fa-eye"></i></button>' +
                    '</div>' +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>'
        ) : '') +
      '</div>';

    if (isDocente && BANCA_STATE.ativo) {
      renderizarPainelBanca(projsComAval);
    }
  }

  // =========================================================================
  // 5. MODAL DOCENTE DE AVALIAÇÃO EM 4 ABAS INDEPENDENTES
  // =========================================================================
  function abrirModalAvaliarObjetivos(projId, abaInicial) {
    var i = I();
    if (!i.ehDocente || !i.ehDocente()) {
      return i.aviso('Apenas docentes podem realizar avaliações formais dos projetos.', 'warning');
    }
    var proj = i.projetoBruto ? i.projetoBruto(projId) : null;
    if (!proj) return i.aviso('Projeto #' + projId + ' não encontrado.', 'warning');

    var abaAtiva = abaInicial === true ? 'apresentacao' : (typeof abaInicial === 'string' ? abaInicial : 'rubricas');
    var aval = (PI2.avaliacoes || []).find(function (a) {
      return Number(a.projeto) === Number(projId) && (a.tipo === 'objetivos' || !a.tipo);
    });

    var rawObj = (i.valorAtual && i.valorAtual(proj, 'objective')) || proj.objective || '';
    var parsedObj = i.parseObjetivos ? i.parseObjetivos(rawObj) : { geral: rawObj, d1: '', d2: '', d3: '', d4: '', extras: [] };
    var crit = Object.assign({
      geral_status: parsedObj.geral ? 'conforme' : 'ausente',
      esp1_status: parsedObj.d1 ? 'conforme' : 'ausente',
      esp2_status: parsedObj.d2 ? 'conforme' : 'ausente',
      esp3_status: parsedObj.d3 ? 'conforme' : 'ausente',
      esp4_status: parsedObj.d4 ? 'conforme' : 'ausente',
      apresentacao_status: 'pendente',
      apresentacao_nota: '',
      apresentacao_tempo: false,
      apresentacao_dominio: false,
      apresentacao_demo: false,
      apresentacao_equipe: false,
      apresentacao_obs: '',
      cotb_status: 'pendente',
      cotb_nota: '',
      cotb_obs: '',
      pontualidade_nota: '',
      pontualidade_obs: '',
      participacao_nota: '',
      participacao_obs: ''
    }, (aval && aval.criterios) ? aval.criterios : {});

    var cotb = cotbDoProjeto(proj);
    if (cotb.enviado && (!crit.cotb_status || crit.cotb_status === 'pendente')) crit.cotb_status = 'submetido';
    var vagaApr = i.vagaApresentacaoProjeto ? i.vagaApresentacaoProjeto(projId) : null;
    var w = pesosAtuais();
    var membros = integrantes(proj);
    var partIndivSalvo = (crit.participacao && typeof crit.participacao === 'object') ? crit.participacao : {};

    var notaN1 = campoNota(aval && aval.nota);
    var statusN1 = aval ? (aval.status || 'aprovado') : 'aprovado';
    var parecerN1 = aval ? (aval.parecer || '') : '';

    var demEquipe = (PI2.demandas || []).filter(function (d) { return d.projeto === '*' || Number(d.projeto) === Number(projId); });
    var demConcluidas = demEquipe.filter(function (d) { return d.status === 'concluida'; }).length;

    function degRow(num, titulo, txt) {
      var st = crit['esp' + num + '_status'] || 'ausente';
      return '<div class="pi2-degrau-row">' +
        '<div class="pi2-degrau-top">' +
          '<div class="pi2-degrau-tag"><strong>D' + num + ' — ' + titulo + '</strong></div>' +
          '<select id="crit-esp' + num + '-status" class="pi2-status-select">' +
            '<option value="conforme"' + (st === 'conforme' ? ' selected' : '') + '>✔️ Conforme</option>' +
            '<option value="ajustar"' + (st === 'ajustar' ? ' selected' : '') + '>⚠️ Ajustar</option>' +
            '<option value="ausente"' + (st === 'ausente' ? ' selected' : '') + '>❌ Ausente</option>' +
          '</select>' +
        '</div>' +
        '<div style="font-size:0.78rem;color:var(--text-muted);margin:0.25rem 0 0.35rem;background:var(--bg-card);padding:0.35rem 0.55rem;border-radius:4px;border:1px solid var(--border-color);">' + esc(txt || 'Não preenchido pela equipe.') + '</div>' +
        '<input type="text" id="crit-esp' + num + '-obs" placeholder="Observação do degrau D' + num + '" value="' + esc(crit['esp' + num + '_obs'] || '') + '" style="font-size:0.8rem;padding:0.35rem 0.6rem;" />' +
      '</div>';
    }

    function artRow(key, label, hasUrl, icon) {
      var st = crit[key + '_status'] || (hasUrl ? 'conforme' : 'ausente');
      return '<div class="pi2-degrau-row">' +
        '<div class="pi2-degrau-top">' +
          '<div class="pi2-degrau-tag"><i class="' + icon + '"></i> <strong>' + label + '</strong></div>' +
          '<select id="crit-' + key + '-status" class="pi2-status-select">' +
            '<option value="conforme"' + (st === 'conforme' ? ' selected' : '') + '>✔️ Conforme</option>' +
            '<option value="ajustar"' + (st === 'ajustar' ? ' selected' : '') + '>⚠️ Ajustar</option>' +
            '<option value="ausente"' + (st === 'ausente' ? ' selected' : '') + '>❌ Ausente</option>' +
          '</select>' +
        '</div>' +
        '<input type="text" id="crit-' + key + '-obs" placeholder="Observação de ' + label + '" value="' + esc(crit[key + '_obs'] || '') + '" style="font-size:0.8rem;padding:0.35rem 0.6rem;" />' +
      '</div>';
    }

    var html =
      '<div style="margin-bottom:0.9rem;">' +
        '<span class="proj-id-badge" style="background:rgba(245,158,11,0.15);color:var(--accent-amber);font-weight:700;"><i class="fa-solid fa-clipboard-check"></i> AVALIAÇÃO MODULAR POR BLOCOS</span>' +
        '<h2 style="font-size:1.3rem;font-weight:700;margin:0.35rem 0 0.15rem;color:var(--text-main);">#' + dd(proj.id) + ' ' + esc(proj.title) + '</h2>' +
        '<div style="color:var(--accent-cyan);font-size:0.84rem;"><i class="fa-solid fa-users"></i> ' + esc(proj.team) + '</div>' +
      '</div>' +

      // BARRA DE ABAS DO MODAL
      '<div class="pi2-eval-tabs" role="tablist">' +
        '<button type="button" class="pi2-eval-tab' + (abaAtiva === 'rubricas' ? ' active' : '') + '" data-etab="rubricas"><i class="fa-solid fa-bullseye"></i> N1 · Projeto (' + w.projeto + '%)</button>' +
        '<button type="button" class="pi2-eval-tab' + (abaAtiva === 'apresentacao' ? ' active' : '') + '" data-etab="apresentacao"><i class="fa-solid fa-person-chalkboard"></i> N2 · Banca (' + w.apresentacao + '%)</button>' +
        '<button type="button" class="pi2-eval-tab' + (abaAtiva === 'cotb' ? ' active' : '') + '" data-etab="cotb"><i class="fa-solid fa-paper-plane"></i> N3 · COTB (' + w.cotb + '%)</button>' +
        '<button type="button" class="pi2-eval-tab' + (abaAtiva === 'fechamento' ? ' active' : '') + '" data-etab="fechamento"><i class="fa-solid fa-scale-balanced"></i> N4/N5 &amp; Final</button>' +
      '</div>' +

      '<form id="pi2-form-avaliar-objetivos" class="pi2-modal-form">' +

        // ================= ABA 1: N1 PROJETO & RUBRICAS =================
        '<div class="pi2-eval-pane" data-epane="rubricas"' + (abaAtiva !== 'rubricas' ? ' style="display:none;"' : '') + '>' +
          '<div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-bottom:0.85rem;">' +
            (proj.overleaf ? '<a href="' + esc(i.urlSegura(proj.overleaf)) + '" target="_blank" rel="noopener" class="pi2-item-badge link"><i class="fa-solid fa-file-lines"></i> Overleaf</a>' : '<span class="pi2-item-badge ausente">Sem Overleaf</span>') +
            (proj.github ? '<a href="' + esc(i.urlSegura(proj.github)) + '" target="_blank" rel="noopener" class="pi2-item-badge link"><i class="fa-brands fa-github"></i> GitHub</a>' : '<span class="pi2-item-badge ausente">Sem GitHub</span>') +
            (proj.canva ? '<a href="' + esc(i.urlSegura(proj.canva)) + '" target="_blank" rel="noopener" class="pi2-item-badge link"><i class="fa-solid fa-project-diagram"></i> Diagrama</a>' : '<span class="pi2-item-badge ausente">Sem Diagrama</span>') +
            (proj.pitch ? '<a href="' + esc(i.urlSegura(proj.pitch)) + '" target="_blank" rel="noopener" class="pi2-item-badge link"><i class="fa-solid fa-video"></i> Pitch</a>' : '<span class="pi2-item-badge ausente">Sem Pitch</span>') +
          '</div>' +
          '<div class="pi2-obj-preview-box" style="margin-bottom:0.85rem;">' +
            '<div class="pi2-obj-preview-title"><i class="fa-solid fa-bullseye"></i> Objetivo Geral Cadastrado</div>' +
            '<div class="pi2-obj-preview-text">' + esc(parsedObj.geral || 'Não cadastrado.') + '</div>' +
          '</div>' +
          '<div class="pi2-rubrica-section">' +
            '<div class="pi2-rubrica-header"><h3>1. Objetivo Geral</h3>' +
              '<select id="pi2-eval-geral-status" class="pi2-status-select" style="font-weight:700;">' +
                '<option value="conforme"' + (crit.geral_status === 'conforme' ? ' selected' : '') + '>✔️ Conforme</option>' +
                '<option value="ajustar"' + (crit.geral_status === 'ajustar' ? ' selected' : '') + '>⚠️ Ajustar</option>' +
                '<option value="ausente"' + (crit.geral_status === 'ausente' ? ' selected' : '') + '>❌ Ausente</option>' +
              '</select>' +
            '</div>' +
            '<div class="pi2-checklist-grid">' +
              '<label class="pi2-check-item"><input type="checkbox" id="crit-geral-verbo"' + (crit.geral_verbo ? ' checked' : '') + ' /><span><strong>Verbo</strong> no infinitivo</span></label>' +
              '<label class="pi2-check-item"><input type="checkbox" id="crit-geral-produto"' + (crit.geral_produto ? ' checked' : '') + ' /><span><strong>Produto</strong> tangível</span></label>' +
              '<label class="pi2-check-item"><input type="checkbox" id="crit-geral-publico"' + (crit.geral_publico ? ' checked' : '') + ' /><span><strong>Público</strong> / contexto</span></label>' +
              '<label class="pi2-check-item"><input type="checkbox" id="crit-geral-proposito"' + (crit.geral_proposito ? ' checked' : '') + ' /><span><strong>Propósito</strong> / impacto</span></label>' +
            '</div>' +
          '</div>' +
          '<div class="pi2-rubrica-section"><div class="pi2-rubrica-header"><h3>2. Degraus Metodológicos (D1–D4)</h3></div>' +
            degRow(1, 'Diagnóstico & Requisitos', parsedObj.d1) +
            degRow(2, 'Modelagem & Arquitetura', parsedObj.d2) +
            degRow(3, 'Implementação & Código', parsedObj.d3) +
            degRow(4, 'Validação & Testes', parsedObj.d4) +
          '</div>' +
          '<div class="pi2-rubrica-section"><div class="pi2-rubrica-header"><h3>3. Artefatos Técnicos</h3></div>' +
            artRow('artigo', 'Artigo SBC (Overleaf)', !!proj.overleaf, 'fa-solid fa-file-lines') +
            artRow('github', 'Repositório GitHub', !!proj.github, 'fa-brands fa-github') +
            artRow('diagrama', 'Diagrama de Arquitetura', !!proj.canva, 'fa-solid fa-project-diagram') +
            artRow('pitch', 'Vídeo Pitch', !!proj.pitch, 'fa-solid fa-video') +
          '</div>' +
          '<div class="pi2-rubrica-section" style="background:var(--chip-bg);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;flex-wrap:wrap;gap:0.5rem;">' +
              '<strong>Nota N1 — Projeto &amp; Rubricas (Peso ' + w.projeto + '%)</strong>' +
              '<button type="button" class="btn btn-outline" id="pi2-btn-calc-n1" style="font-size:0.74rem;padding:0.25rem 0.6rem;color:var(--accent-amber);border-color:var(--accent-amber);"><i class="fa-solid fa-calculator"></i> Sugerir N1 pelas rubricas</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:160px 1fr;gap:0.75rem;margin-bottom:0.75rem;">' +
              '<div class="pi2-form-group" style="margin:0;"><label>Nota N1 (0 a 10)</label><input type="text" id="pi2-eval-nota" placeholder="Ex: 9,5" value="' + esc(notaN1) + '" style="font-size:1.05rem;font-weight:700;text-align:center;" /></div>' +
              '<div class="pi2-form-group" style="margin:0;"><label>Situação das Rubricas</label><select id="pi2-eval-status" style="font-weight:700;">' +
                '<option value="aprovado"' + (statusN1 === 'aprovado' ? ' selected' : '') + '>🟢 Aprovado / Conforme</option>' +
                '<option value="ajustar"' + (statusN1 === 'ajustar' ? ' selected' : '') + '>🟡 Requer Ajustes</option>' +
                '<option value="pendente"' + (statusN1 === 'pendente' ? ' selected' : '') + '>⚪ Em Elaboração</option>' +
              '</select></div>' +
            '</div>' +
            '<div class="pi2-form-group" style="margin:0;"><label>Parecer Geral do Projeto (visível aos estudantes)</label><textarea id="pi2-eval-parecer" rows="3">' + esc(parecerN1) + '</textarea></div>' +
          '</div>' +
        '</div>' +

        // ================= ABA 2: N2 APRESENTAÇÃO FINAL =================
        '<div class="pi2-eval-pane" data-epane="apresentacao"' + (abaAtiva !== 'apresentacao' ? ' style="display:none;"' : '') + '>' +
          '<div class="pi2-rubrica-section" style="border-color:rgba(168,85,247,0.45);background:linear-gradient(135deg, rgba(168,85,247,0.08) 0%, var(--bg-card) 75%);">' +
            '<div class="pi2-rubrica-header">' +
              '<h3><i class="fa-solid fa-person-chalkboard" style="color:var(--accent-purple,#a855f7);"></i> N2 · Apresentação Final (Peso ' + w.apresentacao + '%)</h3>' +
              '<select id="crit-apresentacao-status" class="pi2-status-select" style="font-weight:700;">' +
                '<option value="pendente"' + (!crit.apresentacao_status || crit.apresentacao_status === 'pendente' ? ' selected' : '') + '>⏳ Aguardando Apresentação</option>' +
                '<option value="realizada"' + (crit.apresentacao_status === 'realizada' ? ' selected' : '') + '>✔️ Apresentada / Aprovada</option>' +
                '<option value="ajustar"' + (crit.apresentacao_status === 'ajustar' ? ' selected' : '') + '>⚠️ Apresentada com Ressalvas</option>' +
                '<option value="ausente"' + (crit.apresentacao_status === 'ausente' ? ' selected' : '') + '>❌ Não Apresentou</option>' +
              '</select>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;font-size:0.82rem;color:var(--text-muted);">' +
              '<span style="display:inline-flex;align-items:center;gap:0.5rem;flex-wrap:wrap;"><i class="fa-regular fa-calendar" style="color:var(--accent-purple,#a855f7);"></i> <strong>Agendamento:</strong> ' + (vagaApr && vagaApr.tipo !== 'sem_vaga' ? esc(vagaApr.rotulo) : 'Ainda sem vaga marcada') +
                (vagaApr && vagaApr.slides
                  ? ' <a href="' + esc(vagaApr.slides) + '" target="_blank" rel="noopener" class="pi2-apr-slides"><i class="fa-solid fa-play"></i> Abrir Slides da Equipe</a>'
                  : ' <button type="button" class="pi2-btn mini" onclick="PI2.abrirModalSlidesApresentacao && PI2.abrirModalSlidesApresentacao(' + projId + ')"><i class="fa-solid fa-display"></i> Cadastrar slides</button>') +
              '</span>' +
              '<span style="display:inline-flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">' +
                '<span id="modal-banca-soma-badge" class="pi2-banca-soma-pill">0/' + CRITERIOS_BANCA.length + ' critérios preenchidos</span>' +
                '<button type="button" class="pi2-btn mini" id="modal-banca-todos-max" title="Marcar todos os ' + CRITERIOS_BANCA.length + ' critérios com 2,0 (nota 10,0)"><i class="fa-solid fa-wand-magic-sparkles"></i> Tudo 2,0</button>' +
              '</span>' +
            '</div>' +
            renderCriteriosBancaHtml(proj, crit, 'modal') +
            '<div style="display:grid;grid-template-columns:160px 1fr;gap:0.75rem;align-items:start;margin-top:0.85rem;">' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-apresentacao-nota">Nota N2 (0 a 10)</label><input type="text" id="crit-apresentacao-nota" inputmode="decimal" placeholder="Ex: 9,5" value="' + esc(campoNota(crit.apresentacao_nota)) + '" style="font-size:1.1rem;font-weight:700;text-align:center;" /></div>' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-apresentacao-obs">Feedback Geral da Banca (visível aos estudantes)</label><textarea id="crit-apresentacao-obs" rows="3" placeholder="Pontos fortes da defesa, demonstração e recomendações da banca...">' + esc(crit.apresentacao_obs || '') + '</textarea></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // ================= ABA 3: N3 ARTIGO COTB / JEMS =================
        '<div class="pi2-eval-pane" data-epane="cotb"' + (abaAtiva !== 'cotb' ? ' style="display:none;"' : '') + '>' +
          '<div class="pi2-rubrica-section" style="border-color:rgba(14,165,233,0.45);background:linear-gradient(135deg, rgba(14,165,233,0.08) 0%, var(--bg-card) 75%);">' +
            '<div class="pi2-rubrica-header">' +
              '<h3><i class="fa-solid fa-paper-plane" style="color:var(--accent-cyan);"></i> N3 · Artigo Científico COTB 2027 / JEMS (Peso ' + w.cotb + '%)</h3>' +
              '<select id="crit-cotb-status" class="pi2-status-select" style="font-weight:700;">' +
                '<option value="pendente"' + (!crit.cotb_status || crit.cotb_status === 'pendente' ? ' selected' : '') + '>⚪ Pendente de Submissão</option>' +
                '<option value="submetido"' + (crit.cotb_status === 'submetido' ? ' selected' : '') + '>📄 Submetido no JEMS (em conferência)</option>' +
                '<option value="validado"' + (crit.cotb_status === 'validado' ? ' selected' : '') + '>✅ Submissão Validada</option>' +
                '<option value="ajustar"' + (crit.cotb_status === 'ajustar' ? ' selected' : '') + '>⚠️ Requer Ajuste no Artigo/Comprovante</option>' +
              '</select>' +
            '</div>' +
            '<div class="pi2-cotb-recibo" style="margin-bottom:0.85rem;">' +
              (cotb.enviado ? (
                '<div class="pi2-cotb-meta">' +
                  '<span><strong>ID JEMS:</strong> <code>' + esc(cotb.idJems || '—') + '</code></span>' +
                  (cotb.modalidade ? '<span><strong>Modalidade:</strong> ' + esc(cotb.modalidade) + '</span>' : '') +
                  (cotb.data ? '<span><strong>Data:</strong> ' + esc(cotb.data) + '</span>' : '') +
                  (cotb.autor ? '<span><strong>Por:</strong> ' + esc(cotb.autor) + '</span>' : '') +
                  '<button type="button" class="pi2-btn mini" onclick="PI2.abrirModalSubmissaoCotb(' + projId + ')" style="margin-left:auto;"><i class="fa-solid fa-pen"></i> Editar recibo</button>' +
                '</div>' +
                '<pre class="pi2-cotb-pre">' + esc(cotb.confirmacao || cotb.bruto) + '</pre>'
              ) : (
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">' +
                  '<span style="font-size:0.84rem;color:var(--text-muted);"><i class="fa-solid fa-clock"></i> A equipe ainda não registrou o código ID do JEMS e o texto de confirmação (<a href="' + JEMS_COTB_URL + '" target="_blank" rel="noopener" style="color:#60a5fa;text-decoration:underline;">jems3.sbc.org.br/cotb2027</a>).</span>' +
                  '<button type="button" class="pi2-btn mini" onclick="PI2.abrirModalSubmissaoCotb(' + projId + ')"><i class="fa-solid fa-plus"></i> Registrar manualmente</button>' +
                '</div>'
              )) +
            '</div>' +
            '<div style="display:grid;grid-template-columns:160px 1fr;gap:0.75rem;align-items:start;">' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-cotb-nota">Nota N3 (0 a 10)</label><input type="text" id="crit-cotb-nota" placeholder="Ex: 10,0" value="' + esc(campoNota(crit.cotb_nota)) + '" style="font-size:1.1rem;font-weight:700;text-align:center;" /></div>' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-cotb-obs">Parecer sobre o Artigo e Submissão COTB</label><textarea id="crit-cotb-obs" rows="3" placeholder="Formatação ACM/SBC, qualidade científica, resultados e validação do recibo JEMS...">' + esc(crit.cotb_obs || '') + '</textarea></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // ================= ABA 4: N4 PONTUALIDADE, N5 PARES & FECHAMENTO =================
        '<div class="pi2-eval-pane" data-epane="fechamento"' + (abaAtiva !== 'fechamento' ? ' style="display:none;"' : '') + '>' +
          '<div class="pi2-rubrica-section">' +
            '<div class="pi2-rubrica-header"><h3><i class="fa-solid fa-clock" style="color:var(--accent-blue);"></i> N4 · Pontualidade nas Entregas (Peso ' + w.pontualidade + '%)</h3>' +
              '<span style="font-size:0.78rem;color:var(--text-muted);">Demandas concluídas: <strong>' + demConcluidas + '/' + demEquipe.length + '</strong></span>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:160px 1fr;gap:0.75rem;">' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-pontualidade-nota">Nota N4 (0 a 10)</label><input type="text" id="crit-pontualidade-nota" placeholder="Ex: 9,0" value="' + esc(campoNota(crit.pontualidade_nota)) + '" style="font-size:1.05rem;font-weight:700;text-align:center;" /></div>' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-pontualidade-obs">Observação de Pontualidade</label><input type="text" id="crit-pontualidade-obs" placeholder="Cumprimento de prazos, entregas e cronograma..." value="' + esc(crit.pontualidade_obs || '') + '" /></div>' +
            '</div>' +
          '</div>' +

          '<div class="pi2-rubrica-section">' +
            '<div class="pi2-rubrica-header"><h3><i class="fa-solid fa-user-group" style="color:var(--ifsc-green-light);"></i> N5 · Participação &amp; Avaliação de Pares (Peso ' + w.participacao + '%)</h3>' +
              '<button type="button" class="btn btn-outline" id="pi2-btn-aplicar-pares" style="font-size:0.74rem;padding:0.25rem 0.6rem;display:none;"><i class="fa-solid fa-wand-magic-sparkles"></i> Aplicar média dos pares em N5</button>' +
            '</div>' +
            '<div id="pi2-eval-pares-box" style="margin-bottom:0.85rem;font-size:0.82rem;color:var(--text-muted);">' +
              '<i class="fa-solid fa-spinner fa-spin"></i> Carregando avaliações de pares enviadas pelo grupo...' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:160px 1fr;gap:0.75rem;margin-bottom:0.75rem;">' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-participacao-nota">Nota N5 Grupo (0 a 10)</label><input type="text" id="crit-participacao-nota" placeholder="Ex: 10,0" value="' + esc(campoNota(crit.participacao_nota)) + '" style="font-size:1.05rem;font-weight:700;text-align:center;" /></div>' +
              '<div class="pi2-form-group" style="margin:0;"><label for="crit-participacao-obs">Observação de Participação</label><input type="text" id="crit-participacao-obs" placeholder="Colaboração, engajamento e distribuição de tarefas..." value="' + esc(crit.participacao_obs || '') + '" /></div>' +
            '</div>' +
            (membros.length ? (
              '<details style="font-size:0.8rem;"><summary style="cursor:pointer;color:var(--accent-blue);font-weight:600;">Ajuste individual por integrante (opcional)</summary>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:0.5rem;margin-top:0.5rem;">' +
                  membros.map(function (nome) {
                    var valInd = partIndivSalvo[nome] !== undefined ? String(partIndivSalvo[nome]) : '';
                    return '<div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:6px;padding:0.45rem 0.6rem;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">' +
                      '<span style="font-weight:600;">' + esc(nome) + '</span>' +
                      '<input type="text" class="pi2-eval-participacao-input" data-aluno-id="' + esc(nome) + '" value="' + esc(valInd) + '" placeholder="10,0" style="width:62px;text-align:center;font-weight:700;padding:0.2rem 0.35rem;border:1px solid var(--border-color);border-radius:4px;background:var(--bg-main);color:var(--text-main);" />' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</details>'
            ) : '') +
          '</div>' +

          // RESUMO AO VIVO DA NOTA FINAL PONDERADA
          '<div class="pi2-rubrica-section" style="background:var(--chip-bg);border-color:rgba(34,197,94,0.45);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">' +
              '<div>' +
                '<strong style="font-size:0.95rem;color:var(--text-main);"><i class="fa-solid fa-award" style="color:var(--ifsc-green-light);"></i> Prévia da Nota Final Ponderada</strong>' +
                '<div id="pi2-eval-final-detalhe" style="font-size:0.78rem;color:var(--text-muted);margin-top:0.2rem;"></div>' +
              '</div>' +
              '<div id="pi2-eval-final-val" class="pi2-nota-val excelente" style="font-size:1.6rem;">—</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // RODAPÉ FIXO DO MODAL
        '<div class="pi2-modal-footer">' +
          '<button type="button" class="btn btn-outline" onclick="PI2.fecharModal()">Cancelar</button>' +
          '<button type="submit" class="btn btn-primary" style="background:var(--ifsc-green);color:#fff;" id="pi2-btn-submit-eval">' +
            '<i class="fa-solid fa-floppy-disk"></i> Salvar Avaliação dos Blocos' +
          '</button>' +
        '</div>' +
      '</form>';

    var corpo = i.abrirModal(html, true);

    // Alternância de abas internas
    $$('.pi2-eval-tab', corpo).forEach(function (btn) {
      btn.onclick = function () {
        var alvo = btn.getAttribute('data-etab');
        $$('.pi2-eval-tab', corpo).forEach(function (b) { b.classList.toggle('active', b === btn); });
        $$('.pi2-eval-pane', corpo).forEach(function (p) { p.style.display = p.getAttribute('data-epane') === alvo ? '' : 'none'; });
      };
    });

    // Prévia ao vivo da nota final ponderada
    function atualizarPreviaFinal() {
      var sim = calcularFinal({
        nota: $('#pi2-eval-nota', corpo).value,
        criterios: {
          apresentacao_nota: $('#crit-apresentacao-nota', corpo).value,
          cotb_nota: $('#crit-cotb-nota', corpo).value,
          pontualidade_nota: $('#crit-pontualidade-nota', corpo).value,
          participacao_nota: $('#crit-participacao-nota', corpo).value
        }
      }, w);
      var elVal = $('#pi2-eval-final-val', corpo);
      var elDet = $('#pi2-eval-final-detalhe', corpo);
      if (elVal) {
        elVal.textContent = fmtNota(sim.final);
        elVal.className = 'pi2-nota-val ' + (sim.final !== null && !sim.parcial ? (sim.final >= 7 ? 'excelente' : 'ajuste') : '');
        elVal.style.color = sim.parcial ? 'var(--accent-blue)' : '';
      }
      if (elDet) {
        elDet.textContent = 'N1 ' + fmtNota(sim.notas.projeto) + ' (' + w.projeto + '%) · N2 ' + fmtNota(sim.notas.apresentacao) + ' (' + w.apresentacao + '%) · N3 ' + fmtNota(sim.notas.cotb) + ' (' + w.cotb + '%) · N4 ' + fmtNota(sim.notas.pontualidade) + ' (' + w.pontualidade + '%) · N5 ' + fmtNota(sim.notas.participacao) + ' (' + w.participacao + '%) — ' + (sim.parcial ? ('Acumulado: ' + fmtNota(sim.final) + ' de ' + fmtNota(sim.maxAvaliado) + ' pts (' + sim.pesoUsado + '%) · Projeção: ' + fmtNota(sim.projecao)) : 'Fechamento completo (100%)');
      }
    }
    ['#pi2-eval-nota', '#crit-apresentacao-nota', '#crit-cotb-nota', '#crit-pontualidade-nota', '#crit-participacao-nota'].forEach(function (sel) {
      var el = $(sel, corpo);
      if (el) el.addEventListener('input', atualizarPreviaFinal);
    });
    atualizarPreviaFinal();

    // Calculadoras rápidas N1 e N2
    var btnN1 = $('#pi2-btn-calc-n1', corpo);
    if (btnN1) {
      btnN1.onclick = function () {
        var pts = 0;
        var stG = $('#pi2-eval-geral-status', corpo).value;
        pts += stG === 'conforme' ? 1.5 : (stG === 'ajustar' ? 0.8 : 0);
        ['esp1', 'esp2', 'esp3', 'esp4'].forEach(function (k) {
          var st = $('#crit-' + k + '-status', corpo).value;
          pts += st === 'conforme' ? 1.0 : (st === 'ajustar' ? 0.5 : 0);
        });
        ['artigo', 'github', 'diagrama', 'pitch'].forEach(function (k) {
          var st = $('#crit-' + k + '-status', corpo).value;
          pts += st === 'conforme' ? 0.75 : (st === 'ajustar' ? 0.35 : 0);
        });
        pts += demEquipe.length ? (demConcluidas / demEquipe.length) * 1.5 : 1.5;
        var nf = Math.min(10, Math.max(0, pts)).toFixed(1).replace('.', ',');
        $('#pi2-eval-nota', corpo).value = nf;
        $('#pi2-eval-status', corpo).value = parseNota(nf) >= 7 ? 'aprovado' : 'ajustar';
        atualizarPreviaFinal();
        i.aviso('N1 sugerida: ' + nf);
      };
    }

    ligarCriteriosBanca(corpo, 'modal', '#crit-apresentacao-nota', '#crit-apresentacao-status', atualizarPreviaFinal);

    // Carregar avaliações de pares do grupo via API docente
    i.api('paresPainelDocente').then(function (res) {
      PI2.paresDocente = res;
      var box = $('#pi2-eval-pares-box', corpo);
      if (!box) return;
      var g = res && res.porProjeto && res.porProjeto[String(projId)];
      if (!g || !g.integrantes || !g.integrantes.length) {
        box.innerHTML = '<div style="padding:0.65rem 0.85rem;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-card);">Nenhum integrante deste grupo respondeu à avaliação de pares ainda.</div>';
        return;
      }
      var btnAp = $('#pi2-btn-aplicar-pares', corpo);
      if (btnAp && g.mediaGrupo !== null) {
        btnAp.style.display = '';
        btnAp.onclick = function () {
          $('#crit-participacao-nota', corpo).value = fmtNota(g.mediaGrupo);
          g.integrantes.forEach(function (m) {
            $$('.pi2-eval-participacao-input', corpo).forEach(function (inp) {
              if (inp.getAttribute('data-aluno-id').toLowerCase() === m.nome.toLowerCase() && m.media !== null) {
                inp.value = fmtNota(m.media);
              }
            });
          });
          atualizarPreviaFinal();
          i.aviso('Média dos pares (' + fmtNota(g.mediaGrupo) + ') aplicada em N5 e nos ajustes individuais!');
        };
      }
      var linhas = g.integrantes.map(function (m) {
        var det = (m.detalhes || []).map(function (d) { return esc(d.de) + ': ' + fmtNota(d.nota); }).join(' · ');
        return '<tr><td><strong>' + esc(m.nome) + '</strong></td><td style="text-align:center;"><strong>' + fmtNota(m.media) + '</strong></td><td style="font-size:0.74rem;color:var(--text-muted);">' + det + '</td></tr>';
      }).join('');
      var coms = (g.comentarios || []).map(function (c) {
        return '<div style="font-size:0.75rem;margin-top:0.35rem;padding:0.35rem 0.55rem;background:var(--chip-bg);border-radius:4px;"><strong>' + esc(c.autor) + ':</strong> ' + esc(c.texto) + '</div>';
      }).join('');
      box.innerHTML =
        '<div style="font-size:0.76rem;margin-bottom:0.4rem;">Responderam (' + g.respondentes.length + '): <strong>' + esc(g.respondentes.join(', ')) + '</strong> · Média do grupo: <strong>' + fmtNota(g.mediaGrupo) + '</strong></div>' +
        '<div class="pi2-table-wrap"><table class="pi2-table" style="font-size:0.78rem;"><thead><tr><th>Integrante</th><th style="text-align:center;width:75px;">Média</th><th>Notas recebidas</th></tr></thead><tbody>' + linhas + '</tbody></table></div>' + coms;
    }).catch(function () {
      var box = $('#pi2-eval-pares-box', corpo);
      if (box) box.innerHTML = '<div style="font-size:0.78rem;color:var(--text-dim);">Avaliações de pares serão exibidas após a republicação do Code.gs no Apps Script.</div>';
    });

    // Foco automático no campo principal da aba aberta
    setTimeout(function () {
      var alvoFoco = abaAtiva === 'apresentacao' ? '#crit-apresentacao-nota'
        : (abaAtiva === 'cotb' ? '#crit-cotb-nota'
        : (abaAtiva === 'fechamento' ? '#crit-pontualidade-nota' : null));
      if (alvoFoco && $(alvoFoco, corpo)) $(alvoFoco, corpo).focus();
    }, 80);

    // Envio do formulário (preserva todos os 5 blocos de uma só vez)
    var form = $('#pi2-form-avaliar-objetivos', corpo);
    form.onsubmit = function (e) {
      e.preventDefault();
      var btn = $('#pi2-btn-submit-eval', corpo);
      btn.disabled = true;
      btn.innerText = 'Salvando avaliação...';

      var participacaoMap = {};
      $$('.pi2-eval-participacao-input', corpo).forEach(function (inp) {
        var aId = inp.getAttribute('data-aluno-id');
        var v = (inp.value || '').trim();
        if (aId && v) participacaoMap[aId] = v.replace('.', ',');
      });

      var bancaModal = coletarCriteriosBanca(corpo, 'modal');
      var criteriosObj = {
        geral_status: $('#pi2-eval-geral-status', corpo).value,
        geral_verbo: $('#crit-geral-verbo', corpo).checked,
        geral_produto: $('#crit-geral-produto', corpo).checked,
        geral_publico: $('#crit-geral-publico', corpo).checked,
        geral_proposito: $('#crit-geral-proposito', corpo).checked,
        esp1_status: $('#crit-esp1-status', corpo).value,
        esp1_obs: $('#crit-esp1-obs', corpo).value.trim(),
        esp2_status: $('#crit-esp2-status', corpo).value,
        esp2_obs: $('#crit-esp2-obs', corpo).value.trim(),
        esp3_status: $('#crit-esp3-status', corpo).value,
        esp3_obs: $('#crit-esp3-obs', corpo).value.trim(),
        esp4_status: $('#crit-esp4-status', corpo).value,
        esp4_obs: $('#crit-esp4-obs', corpo).value.trim(),
        artigo_status: $('#crit-artigo-status', corpo).value,
        artigo_obs: $('#crit-artigo-obs', corpo).value.trim(),
        github_status: $('#crit-github-status', corpo).value,
        github_obs: $('#crit-github-obs', corpo).value.trim(),
        diagrama_status: $('#crit-diagrama-status', corpo).value,
        diagrama_obs: $('#crit-diagrama-obs', corpo).value.trim(),
        pitch_status: $('#crit-pitch-status', corpo).value,
        pitch_obs: $('#crit-pitch-obs', corpo).value.trim(),
        apresentacao_status: $('#crit-apresentacao-status', corpo).value,
        apresentacao_nota: ($('#crit-apresentacao-nota', corpo).value || '').trim().replace('.', ','),
        apresentacao_tempo: bancaModal.legados.apresentacao_tempo,
        apresentacao_dominio: bancaModal.legados.apresentacao_dominio,
        apresentacao_demo: bancaModal.legados.apresentacao_demo,
        apresentacao_equipe: bancaModal.legados.apresentacao_equipe,
        apresentacao_criterios: bancaModal.mapa,
        apresentacao_obs: $('#crit-apresentacao-obs', corpo).value.trim(),
        cotb_status: $('#crit-cotb-status', corpo).value,
        cotb_nota: ($('#crit-cotb-nota', corpo).value || '').trim().replace('.', ','),
        cotb_obs: $('#crit-cotb-obs', corpo).value.trim(),
        pontualidade_nota: ($('#crit-pontualidade-nota', corpo).value || '').trim().replace('.', ','),
        pontualidade_obs: $('#crit-pontualidade-obs', corpo).value.trim(),
        participacao_nota: ($('#crit-participacao-nota', corpo).value || '').trim().replace('.', ','),
        participacao_obs: $('#crit-participacao-obs', corpo).value.trim(),
        participacao: participacaoMap
      };

      var payload = {
        projeto: projId,
        tipo: 'objetivos',
        nota: ($('#pi2-eval-nota', corpo).value || '').trim().replace('.', ','),
        status: $('#pi2-eval-status', corpo).value,
        criterios: criteriosObj,
        parecer: $('#pi2-eval-parecer', corpo).value.trim()
      };

      i.api('salvarAvaliacao', payload).then(function (res) {
        var idx = (PI2.avaliacoes || []).findIndex(function (a) { return Number(a.projeto) === Number(projId) && (a.tipo === 'objetivos' || !a.tipo); });
        var itemSalvo = {
          id: res.id || ('AV-' + projId + '-OBJETIVOS'),
          projeto: projId,
          tipo: 'objetivos',
          nota: payload.nota,
          status: payload.status,
          criterios: criteriosObj,
          parecer: payload.parecer,
          avaliador: (PI2.usuario && (PI2.usuario.nome || PI2.usuario.email)) || 'Docente'
        };
        if (idx >= 0) PI2.avaliacoes[idx] = Object.assign(PI2.avaliacoes[idx], itemSalvo);
        else PI2.avaliacoes.push(itemSalvo);

        i.aviso('Avaliação modular salva com sucesso!');
        i.fecharModal();
        PI2.renderNotasTab();
        if (i.redesenhar) i.redesenhar();
      }).catch(function (err) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Avaliação dos Blocos';
        i.aviso('Erro ao salvar avaliação: ' + (err.message || err), 'warning');
      });
    };
  }

  // Exposição pública no namespace PI2
  PI2.renderNotasTab = renderNotasTab;
  PI2.abrirModalAvaliarObjetivos = abrirModalAvaliarObjetivos;
  PI2.abrirModalSubmissaoCotb = abrirModalSubmissaoCotb;
  PI2.abrirModalAvaliarPares = abrirModalAvaliarPares;
  PI2.abrirModalPesosGrade = abrirModalPesosGrade;
  PI2.alternarParesSemestreUI = alternarParesSemestreUI;
  PI2.abrirModalParesDocente = abrirModalParesDocente;
  PI2.alternarPainelBanca = alternarPainelBanca;
  PI2.abrirPainelBancaProjeto = abrirPainelBancaProjeto;
  PI2.CRITERIOS_BANCA = CRITERIOS_BANCA;

  if ($('#tab-notas') && $('#tab-notas').classList.contains('active')) {
    renderNotasTab();
  }
})();
