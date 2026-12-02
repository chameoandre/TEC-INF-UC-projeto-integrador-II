/* PI-II — Inscrição das apresentações finais (dezembro/2026).
 * Quadro desenhado no topo da aba Demandas. Os grupos #1 a #10 escolhem uma vaga (2 dias × 5);
 * o #11 apresenta por vídeo gravado. Toda gravação passa pelo Apps Script
 * (inscreverApresentacao / cancelarApresentacao), que confere o login, o grupo e o prazo
 * e impede que dois grupos fiquem com a mesma vaga.
 * Depende de PI2.interno, exposto pelo pi2-live.js. */
(function () {
  'use strict';
  var PI2 = window.PI2 || (window.PI2 = {});
  function I() { return PI2.interno || {}; }
  function esc(v) { return I().esc ? I().esc(v) : String(v == null ? '' : v); }
  function dd(n) { return (n < 10 ? '0' : '') + n; }

  function titulo(id) {
    var p = (PI2.bruto || []).find(function (x) { return Number(x.id) === Number(id); });
    return p ? p.title : '';
  }
  function meusGrupos(q) {
    var u = PI2.usuario;
    if (!u || u.status !== 'ativo' || u.papel === 'docente') return [];
    return (u.projetos || []).map(Number).filter(function (n) { return q.projetos.indexOf(n) >= 0; });
  }
  function meusGruposComVideo(q) {
    var u = PI2.usuario;
    if (!u || u.status !== 'ativo' || u.papel === 'docente') return [];
    var todos = (q.projetos || []).concat(q.video ? [Number(q.video.projeto)] : []);
    return (u.projetos || []).map(Number).filter(function (n) { return todos.indexOf(n) >= 0; });
  }
  function slidesDo(q, projeto) {
    if (!q || !projeto) return '';
    var url = (q.slidesPorProjeto && q.slidesPorProjeto[String(projeto)]) || '';
    if (!url) {
      (q.dias || []).forEach(function (d) {
        (d.vagas || []).forEach(function (v) { if (Number(v.projeto) === Number(projeto) && v.slides) url = v.slides; });
      });
    }
    return I().urlSegura ? I().urlSegura(url) : url;
  }
  function vagaDo(q, projeto) {
    var achada = null;
    q.dias.forEach(function (d) { d.vagas.forEach(function (v) { if (Number(v.projeto) === Number(projeto)) achada = { dia: d, vaga: v }; }); });
    return achada;
  }
  function prazoTexto(q) {
    var d = new Date(q.prazo);
    return dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + ' às ' + dd(d.getHours()) + 'h' + dd(d.getMinutes());
  }
  function aberta(q) { return q.aberta && Date.now() <= new Date(q.prazo).getTime(); }
  function dataVideo(q) { var p = String(q.video.prazo).split('-'); return p[2] + '/' + p[1]; }

  function desenhar() {
    var alvo = document.getElementById('pi2-apresentacoes');
    var q = PI2.apresentacoes;
    if (!alvo) return;
    if (!q || !q.dias) { alvo.innerHTML = ''; return; }
    var docente = I().ehDocente && I().ehDocente();
    var logado = !!(PI2.usuario && PI2.usuario.status === 'ativo');
    var meus = meusGrupos(q);
    var meusTodos = meusGruposComVideo(q);
    var podeEscolher = docente || (meus.length && aberta(q));
    var inscritos = q.dias.reduce(function (t, d) { return t + d.vagas.filter(function (v) { return v.projeto; }).length; }, 0);

    var status = aberta(q)
      ? '<span class="pi2-apr-selo aberta"><i class="fa-solid fa-door-open"></i> Inscrições abertas até ' + esc(prazoTexto(q)) + '</span>'
      : '<span class="pi2-apr-selo fechada"><i class="fa-solid fa-lock"></i> Inscrições encerradas</span>';

    var meuStatus = '';
    if (meusTodos.length) {
      meuStatus = meusTodos.map(function (n) {
        var ehVideo = q.video && Number(q.video.projeto) === n;
        var sl = slidesDo(q, n);
        var btnSlides = ' <button type="button" class="pi2-apr-btn' + (sl ? '' : ' primario') + '" data-apr-slides="' + n + '" style="margin-left:0.35rem;"><i class="fa-solid ' + (ehVideo ? 'fa-video' : 'fa-display') + '"></i> ' +
          (sl ? (ehVideo ? 'Atualizar vídeo/slides' : 'Trocar slides') : (ehVideo ? 'Enviar link do vídeo' : 'Enviar link dos slides')) + '</button>' +
          (sl ? ' <a href="' + esc(sl) + '" target="_blank" rel="noopener" class="pi2-apr-slides"><i class="fa-solid fa-up-right-from-square"></i> Abrir</a>' : '');
        if (ehVideo) {
          return '<div class="pi2-apr-meu ' + (sl ? 'ok' : 'pendente') + '"><i class="fa-solid fa-video"></i> Projeto #' + dd(n) + ': apresentação por vídeo gravado (entrega até ' + esc(dataVideo(q)) + ').' + btnSlides + '</div>';
        }
        var v = vagaDo(q, n);
        if (v) {
          return '<div class="pi2-apr-meu ok"><i class="fa-solid fa-circle-check"></i> Grupo #' + dd(n) + ': <b>' + esc(v.vaga.ordem) + 'ª apresentação</b> de ' + esc(v.dia.rotulo) + '.' +
            (aberta(q) ? ' Até o fim do prazo é possível trocar de vaga ou <button type="button" class="pi2-apr-link" data-apr-cancelar="' + n + '">cancelar a inscrição</button>.' : '') + btnSlides + '</div>';
        }
        return '<div class="pi2-apr-meu pendente"><i class="fa-solid fa-triangle-exclamation"></i> Grupo #' + dd(n) + ' ainda sem vaga.' +
          (aberta(q) ? ' Escolha uma vaga livre abaixo.' : ' As inscrições encerraram: fale com um docente.') + btnSlides + '</div>';
      }).join('');
    } else if (!logado) {
      meuStatus = '<div class="pi2-apr-meu"><i class="fa-solid fa-right-to-bracket"></i> Para inscrever o seu grupo ou enviar o link dos slides, <button type="button" class="pi2-apr-link" data-apr-login="1">entre com a sua conta Google</button>.</div>';
    } else if (!docente) {
      meuStatus = '<div class="pi2-apr-meu pendente"><i class="fa-solid fa-circle-info"></i> Sua conta não está vinculada a um grupo. Peça a um colega para enviar ou fale com um docente.</div>';
    }

    var colunas = q.dias.map(function (d) {
      var linhas = d.vagas.map(function (v) {
        var ocupada = !!v.projeto;
        var minha = ocupada && meus.indexOf(Number(v.projeto)) >= 0;
        var sl = ocupada ? slidesDo(q, v.projeto) : '';
        var linkSlides = sl
          ? '<a href="' + esc(sl) + '" target="_blank" rel="noopener" class="pi2-apr-slides" title="Abrir slides da apresentação do grupo #' + dd(Number(v.projeto)) + '"><i class="fa-solid fa-play"></i> Slides</a>'
          : (minha ? '<button type="button" class="pi2-apr-btn" data-apr-slides="' + Number(v.projeto) + '" title="Enviar link dos slides (Canva, Google Slides, PDF no Drive)"><i class="fa-solid fa-display"></i> Enviar slides</button>' : '');
        var acao = '';
        if (docente) {
          acao = (ocupada ? '<button type="button" class="pi2-apr-btn" data-apr-slides="' + Number(v.projeto) + '" title="Cadastrar ou editar link dos slides"><i class="fa-solid fa-display"></i></button>' : '') +
            '<button type="button" class="pi2-apr-btn" data-apr-vaga="' + esc(v.id) + '">' + (ocupada ? 'Remanejar' : 'Definir grupo') + '</button>';
        } else if (!ocupada && podeEscolher) {
          acao = '<button type="button" class="pi2-apr-btn primario" data-apr-vaga="' + esc(v.id) + '">Escolher esta vaga</button>';
        }
        return '<li class="pi2-apr-vaga' + (ocupada ? ' ocupada' : ' livre') + (minha ? ' minha' : '') + '">' +
          '<span class="pi2-apr-ordem">' + esc(v.ordem) + 'ª</span>' +
          '<span class="pi2-apr-grupo">' + (ocupada
            ? '<b>#' + dd(Number(v.projeto)) + '</b> ' + esc(titulo(v.projeto)) + (minha ? ' <span class="pi2-apr-tag">seu grupo</span>' : '')
            : '<span class="pi2-apr-livre">Vaga livre</span>') + '</span>' + linkSlides + acao + '</li>';
      }).join('');
      return '<div class="pi2-apr-dia"><h4><i class="fa-regular fa-calendar"></i> ' + esc(d.rotulo) + '</h4><ol class="pi2-apr-vagas">' + linhas + '</ol></div>';
    }).join('');

    var slVideo = q.video ? slidesDo(q, q.video.projeto) : '';
    var faltam = '';
    if (docente) {
      var sem = q.projetos.filter(function (n) { return !vagaDo(q, n); });
      faltam = '<p class="pi2-apr-nota"><b>Docente:</b> ' + (sem.length ? 'grupos sem vaga: ' + sem.map(function (n) { return '#' + dd(n); }).join(', ') + '.' : 'todos os grupos estão inscritos.') +
        ' Você pode definir/remanejar vagas e cadastrar links de slides a qualquer momento.</p>';
    }

    alvo.innerHTML =
      '<section class="pi2-apr" aria-labelledby="pi2-apr-titulo">' +
        '<div class="pi2-apr-topo"><div>' +
          '<h3 id="pi2-apr-titulo"><i class="fa-solid fa-person-chalkboard"></i> Apresentações finais do PI-II</h3>' +
          '<p>Até ' + esc(q.duracaoMin) + ' minutos por grupo · uma vaga por grupo · ' + inscritos + ' de ' + q.projetos.length + ' grupos inscritos · envie o link dos slides para projeção direta</p>' +
        '</div>' + status + '</div>' +
        meuStatus +
        '<div class="pi2-apr-dias">' + colunas + '</div>' +
        '<p class="pi2-apr-nota"><i class="fa-solid fa-video"></i> <b>Projeto #' + dd(q.video.projeto) + '</b> apresenta por vídeo gravado, com entrega até ' + esc(dataVideo(q)) +
          ' (quinta-feira).' + (slVideo ? ' <a href="' + esc(slVideo) + '" target="_blank" rel="noopener" class="pi2-apr-slides" style="margin-left:0.35rem;"><i class="fa-solid fa-play"></i> Abrir vídeo/slides</a>' : ' Envie o link clicando em "Enviar link do vídeo" acima (ou em "Links" no card).') +
          (docente ? ' <button type="button" class="pi2-apr-link" data-apr-slides="' + q.video.projeto + '">[editar link #11]</button>' : '') + '</p>' +
        faltam +
      '</section>';
  }

  function aplicar(res, msg) {
    if (res && res.apresentacoes) PI2.apresentacoes = res.apresentacoes;
    if (I().fecharModal) I().fecharModal();
    desenhar();
    if (PI2._notasRenderizado && typeof PI2.renderNotasTab === 'function') PI2.renderNotasTab();
    if (msg && I().aviso) I().aviso(msg);
  }

  /** Depois de um conflito, busca o quadro atualizado para mostrar quem ficou com a vaga. */
  function recarregar() {
    var url = window.PI2_CONFIG && window.PI2_CONFIG.apiUrl;
    if (!url) return;
    fetch(url + '?t=' + Date.now(), { redirect: 'follow' }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.apresentacoes) { PI2.apresentacoes = d.apresentacoes; desenhar(); } }).catch(function () {});
  }

  function rotuloVaga(q, vagaId) {
    var r = '';
    q.dias.forEach(function (d) { d.vagas.forEach(function (v) { if (v.id === vagaId) r = v.ordem + 'ª apresentação de ' + d.rotulo; }); });
    return r;
  }

  function abrirEscolha(vagaId) {
    var q = PI2.apresentacoes; if (!q) return;
    var i = I(); var docente = i.ehDocente && i.ehDocente();
    var vaga = null; q.dias.forEach(function (d) { d.vagas.forEach(function (v) { if (v.id === vagaId) vaga = v; }); });
    if (!vaga) return;
    var opcoes = docente ? q.projetos : meusGrupos(q);
    if (!opcoes.length) return;
    var select = '<select id="pi2-apr-projeto" required>' + opcoes.map(function (n) {
      var atual = vagaDo(q, n);
      var sel = (vaga.projeto ? Number(vaga.projeto) === n : opcoes.length === 1) ? ' selected' : '';
      return '<option value="' + n + '"' + sel + '>#' + dd(n) + ' — ' + esc(titulo(n)) + (atual && atual.vaga.id !== vagaId ? ' (hoje na ' + esc(rotuloVaga(q, atual.vaga.id)) + ')' : '') + '</option>';
    }).join('') + '</select>';
    var aviso = vaga.projeto && docente
      ? '<p class="pi2-apr-nota">Ocupada pelo grupo #' + dd(Number(vaga.projeto)) + '. Para colocar outro grupo aqui, libere a vaga primeiro.</p>' : '';
    var corpo = i.abrirModal(i.cabecalho('Inscrição na apresentação final', esc(rotuloVaga(q, vagaId)) + ' · até ' + esc(q.duracaoMin) + ' minutos') +
      '<form id="pi2-apr-form" class="pi2-form">' +
        '<div class="pi2-field"><label for="pi2-apr-projeto">Grupo</label>' + select + '</div>' + aviso +
        '<p class="pi2-apr-nota">Se o grupo já tiver outra vaga, ela é liberada automaticamente.</p>' +
        '<div class="pi2-erro" role="alert"></div>' +
        '<div class="pi2-actions">' +
          (vaga.projeto && docente ? '<button type="button" class="pi2-btn perigo" id="pi2-apr-liberar">Liberar vaga</button>' : '') +
          '<button type="submit" class="pi2-btn primario">' + (docente ? 'Salvar' : 'Confirmar inscrição') + '</button>' +
        '</div>' +
      '</form>');
    var form = i.$('#pi2-apr-form', corpo);
    i.aoEnviar(form, function () {
      var projeto = Number(i.$('#pi2-apr-projeto', corpo).value);
      return i.api('inscreverApresentacao', { vaga: vagaId, projeto: projeto }).then(function (res) {
        aplicar(res, 'Grupo #' + dd(projeto) + ' inscrito: ' + rotuloVaga(res.apresentacoes || q, vagaId) + '.');
      }).catch(function (e) { recarregar(); throw e; });
    });
    var lib = i.$('#pi2-apr-liberar', corpo);
    if (lib) lib.onclick = function () { cancelar(Number(vaga.projeto)); };
  }

  function cancelar(projeto) {
    var i = I();
    if (!window.confirm('Cancelar a inscrição do grupo #' + dd(projeto) + '? A vaga fica livre para outro grupo.')) return;
    i.api('cancelarApresentacao', { projeto: projeto }).then(function (res) {
      aplicar(res, 'Inscrição do grupo #' + dd(projeto) + ' cancelada.');
    }).catch(function (e) { if (i.aviso) i.aviso(e.message || String(e), 'warning'); });
  }

  function abrirSlides(projeto) {
    var i = I();
    var q = PI2.apresentacoes || {};
    if (!PI2.usuario || PI2.usuario.status !== 'ativo') {
      if (i.abrirLogin) i.abrirLogin(function () { abrirSlides(projeto); });
      return;
    }
    var ehVideo = q.video && Number(q.video.projeto) === Number(projeto);
    var atual = slidesDo(q, projeto);
    var corpo = i.abrirModal(
      i.cabecalho(ehVideo ? 'Link do Vídeo / Slides — Projeto #' + dd(projeto) : 'Link dos Slides — Grupo #' + dd(projeto), esc(titulo(projeto))) +
      '<p style="font-size:0.84rem;color:var(--text-muted);margin:0 0 0.85rem;line-height:1.45;">' +
        'Cole o link público da apresentação (<strong>Google Slides, Canva, PDF no Google Drive, PowerPoint Online</strong>' + (ehVideo ? ' ou YouTube' : '') + '). ' +
        'Lembre-se de liberar o acesso como <em>"Qualquer pessoa com o link pode visualizar"</em> para abertura imediata no projetor da sala.' +
      '</p>' +
      '<form id="pi2-apr-slides-form" class="pi2-form">' +
        '<div class="pi2-field">' +
          '<label for="pi2-apr-slides-url">URL dos Slides ' + (ehVideo ? '/ Vídeo ' : '') + '(https://...)</label>' +
          '<input type="url" id="pi2-apr-slides-url" placeholder="https://docs.google.com/presentation/... ou https://www.canva.com/..." value="' + esc(atual) + '" />' +
          '<span class="pi2-hint">Você pode atualizar o link até o momento da apresentação. Deixe vazio se quiser remover.</span>' +
        '</div>' +
        '<div class="pi2-erro" role="alert"></div>' +
        '<div class="pi2-actions">' +
          '<button type="button" class="pi2-btn" onclick="PI2.fecharModal()">Cancelar</button>' +
          '<button type="submit" class="pi2-btn primario"><i class="fa-solid fa-floppy-disk"></i> Salvar Link</button>' +
        '</div>' +
      '</form>'
    );
    i.aoEnviar(i.$('#pi2-apr-slides-form', corpo), function () {
      var url = (i.$('#pi2-apr-slides-url', corpo).value || '').trim();
      return i.api('salvarSlidesApresentacao', { projeto: projeto, slides: url }).then(function (res) {
        aplicar(res, url ? ('Link dos slides do grupo #' + dd(projeto) + ' salvo com sucesso!') : ('Link dos slides do grupo #' + dd(projeto) + ' removido.'));
      });
    });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-apr-vaga],[data-apr-cancelar],[data-apr-login],[data-apr-slides]');
    if (!b) return;
    if (b.dataset.aprVaga) abrirEscolha(b.dataset.aprVaga);
    else if (b.dataset.aprCancelar) cancelar(Number(b.dataset.aprCancelar));
    else if (b.dataset.aprSlides) abrirSlides(Number(b.dataset.aprSlides));
    else if (b.dataset.aprLogin && I().abrirLogin) I().abrirLogin(function () { desenhar(); });
  });

  PI2.desenharApresentacoes = desenhar;
  PI2.abrirModalSlidesApresentacao = abrirSlides;
})();
