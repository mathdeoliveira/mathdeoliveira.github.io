/* Menu no celular */
(function () {
    var toggle = document.getElementById('nav-toggle');
    var list = document.getElementById('nav-list');
    if (!toggle || !list) return;
    toggle.addEventListener('click', function () {
        var open = list.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    list.addEventListener('click', function (e) {
        if (e.target.closest('a')) {
            list.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
        }
    });
})();

/* Projetos: filtro por área e janela de detalhe */
(function () {
    var grid = document.getElementById('project-grid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    var filters = document.querySelectorAll('.filter');

    Array.prototype.forEach.call(filters, function (btn) {
        btn.addEventListener('click', function () {
            var f = btn.getAttribute('data-filter');
            Array.prototype.forEach.call(filters, function (b) {
                b.classList.toggle('is-active', b === btn);
                b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
            });
            cards.forEach(function (c) { c.hidden = !(f === 'todos' || c.getAttribute('data-cat') === f); });
        });
    });

    var modal = document.getElementById('project-modal');
    if (!modal || typeof modal.showModal !== 'function') return;
    var $ = function (id) { return document.getElementById(id); };
    var text = function (el, sel) { var x = el.querySelector(sel); return x ? x.textContent : ''; };

    var shareBtn = $('modal-share');
    var shareLabel = shareBtn ? shareBtn.querySelector('span') : null;
    var SHARE_TEXT = 'Copiar link deste projeto';
    var bySlug = {};
    var clearHash = function () {
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    };

    function open(card, updateUrl) {
        var detail = card.querySelector('.card__detail');
        $('modal-org').textContent = text(card, '.card__org');
        $('modal-title').textContent = text(card, 'h3');
        $('modal-num').textContent = text(card, '.card__num');
        $('modal-cap').textContent = text(card, '.card__cap');
        $('modal-body').innerHTML = detail.innerHTML;
        var tag = card.querySelector('.tag');
        $('modal-tag').innerHTML = tag ? tag.outerHTML : '';
        if (shareLabel) shareLabel.textContent = SHARE_TEXT;
        if (updateUrl && card.id) history.replaceState(null, '', '#' + card.id);
        if (!modal.open) modal.showModal();
    }

    cards.forEach(function (card) {
        var detail = card.querySelector('.card__detail');
        var btn = card.querySelector('button.card__btn');
        if (!detail || !btn) return;
        if (card.id) bySlug[card.id] = card;
        btn.addEventListener('click', function () { open(card, true); });
    });

    function openFromHash() {
        var card = bySlug[decodeURIComponent(location.hash.slice(1))];
        if (!card) return;
        card.scrollIntoView({ block: 'center', behavior: 'instant' });
        open(card, false);
    }
    openFromHash();
    window.addEventListener('hashchange', openFromHash);

    if (shareBtn) {
        shareBtn.addEventListener('click', function () {
            var url = location.origin + location.pathname + location.hash;
            var done = function () { shareLabel.textContent = 'Link copiado'; };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(done, function () { shareLabel.textContent = url; });
            } else {
                shareLabel.textContent = url;
            }
        });
    }
    var closeModal = function () { modal.close(); clearHash(); };
    modal.addEventListener('close', clearHash);
    modal.addEventListener('cancel', clearHash);
    modal.querySelector('.modal__close').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
})();

/* Esteira de demonstração: regras e parâmetros fictícios */
(function () {
    var form = document.getElementById('engine-form');
    if (!form) return;

    var RATINGS = [
        { letra: 'A', min: 80, pd: 3, taxa: 1.9, apetite: 100 },
        { letra: 'B', min: 65, pd: 6, taxa: 2.4, apetite: 90 },
        { letra: 'C', min: 50, pd: 11, taxa: 2.9, apetite: 75 },
        { letra: 'D', min: 35, pd: 18, taxa: 3.6, apetite: 60 },
        { letra: 'E', min: 0, pd: 28, taxa: 4.5, apetite: 45 }
    ];
    var COMPROMETIMENTO = 0.35;
    var TETO = 120000;
    var MINIMO = 1000;

    var $ = function (id) { return document.getElementById(id); };
    var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    var pct = function (v) { return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'; };
    var round100 = function (v) { return Math.floor(v / 100) * 100; };

    function valorPresente(parcela, taxaMes, n) {
        var i = taxaMes / 100;
        return parcela * (1 - Math.pow(1 + i, -n)) / i;
    }
    function parcelaDe(valor, taxaMes, n) {
        var i = taxaMes / 100;
        return valor * i / (1 - Math.pow(1 + i, -n));
    }

    function calcular() {
        var score = +$('i-score').value;
        var restr = +$('i-restr').value;
        var renda = +$('i-renda').value;
        var divida = +$('i-divida').value;
        var pedido = +$('i-pedido').value;
        var prazo = +$('i-prazo').value;

        /* 1. Rating: só dados do cliente */
        var pontos = Math.round(score / 1000 * 70 + restr);
        var r = RATINGS.find(function (x) { return pontos >= x.min; });

        /* 2. Capacidade: quanto cabe por mês */
        var capacidade = Math.max(0, renda * COMPROMETIMENTO - divida);

        /* 3. Limite e preço: capacidade × apetite do rating, ao preço do rating */
        var parcelaAceita = capacidade * r.apetite / 100;
        var limiteCap = valorPresente(parcelaAceita, r.taxa, prazo);
        var limite = round100(Math.min(limiteCap, TETO));
        var peloTeto = limiteCap > TETO;

        /* 4. Decisão com motivo: o pedido só entra aqui */
        var dec, det, cls;
        if (capacidade <= 0) {
            dec = 'Recusa'; cls = 'is-no';
            det = 'A parcela não cabe: as dívidas do mês já ocupam toda a capacidade de pagamento. O rating não recusa; a capacidade, sim.';
        } else if (limite < MINIMO) {
            dec = 'Recusa'; cls = 'is-no';
            det = 'O limite que cabe na capacidade fica abaixo do valor mínimo de uma operação.';
        } else if (pedido <= limite) {
            dec = 'Aprova ' + brl.format(pedido); cls = 'is-yes';
            det = 'Parcela de ' + brl.format(parcelaDe(pedido, r.taxa, prazo)) + ' em ' + prazo + ' meses, a ' + pct(r.taxa) + ' a.m. pelo rating ' + r.letra + '.' + (r.letra === 'E' ? ' Risco alto não recusou: virou preço.' : '');
        } else {
            dec = 'Aprova até ' + brl.format(limite); cls = 'is-counter';
            det = peloTeto
                ? 'O pedido passa do teto por cliente. A contraproposta é o teto.'
                : 'O pedido passa do limite. Ele é definido pela capacidade' + (r.apetite < 100 ? ' e pelo apetite do rating ' + r.letra + ' (' + r.apetite + '% da parcela que cabe)' : '') + ', não pelo valor pedido.';
        }

        $('o-score').textContent = score;
        $('o-renda').textContent = brl.format(renda);
        $('o-divida').textContent = brl.format(divida);
        $('o-pedido').textContent = brl.format(pedido);

        $('r-rating').textContent = r.letra;
        $('r-rating-d').textContent = 'PD ' + pct(r.pd) + ' · ' + pontos + ' de 100 pontos · usa só o cliente';
        $('r-cap').textContent = brl.format(capacidade) + '/mês';
        $('r-cap-d').textContent = Math.round(COMPROMETIMENTO * 100) + '% da renda menos as dívidas do mês';
        $('r-lim').textContent = brl.format(limite);
        $('r-lim-d').textContent = 'taxa ' + pct(r.taxa) + ' a.m. · apetite ' + r.apetite + '% do rating ' + r.letra + (peloTeto ? ' · no teto' : '');
        $('r-dec').textContent = dec;
        $('r-dec-d').textContent = det;
        var s4 = $('s4');
        s4.classList.remove('is-yes', 'is-no', 'is-counter');
        s4.classList.add(cls);
    }

    var stages = document.querySelector('.stages');
    var timer;
    form.addEventListener('input', function (e) {
        var pedidoMudou = e.target.id === 'i-pedido';
        stages.classList.toggle('is-stable', pedidoMudou);
        clearTimeout(timer);
        if (pedidoMudou) timer = setTimeout(function () { stages.classList.remove('is-stable'); }, 1800);
        calcular();
    });
    calcular();
})();

/* Formulário de contato (Formspree) */
(function () {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var emailInput = document.getElementById('cf-email');
    var msgInput = document.getElementById('cf-message');
    var submitBtn = document.getElementById('cf-submit');
    var status = document.getElementById('cf-status');
    var honeypot = form.querySelector('[name="_gotcha"]');
    var loadedAt = Date.now(), lastSentAt = 0, sending = false;
    var MIN_TIME_MS = 3000, COOLDOWN_MS = 60000;
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setError(field, message) {
        var el = form.querySelector('.form__error[data-for="' + field + '"]');
        if (el) el.textContent = message || '';
        (field === 'email' ? emailInput : msgInput).classList.toggle('is-invalid', !!message);
    }
    function setStatus(message, type) {
        status.textContent = message || '';
        status.classList.remove('is-error', 'is-success');
        if (type) status.classList.add('is-' + type);
    }
    function validate() {
        var ok = true, email = emailInput.value.trim(), msg = msgInput.value.trim();
        if (!email) { setError('email', 'Informe seu e-mail.'); ok = false; }
        else if (!emailRe.test(email)) { setError('email', 'E-mail inválido.'); ok = false; }
        else setError('email', '');
        if (!msg) { setError('message', 'Escreva uma mensagem.'); ok = false; }
        else if (msg.length < 10) { setError('message', 'Mensagem muito curta (mínimo de 10 caracteres).'); ok = false; }
        else setError('message', '');
        return ok;
    }
    emailInput.addEventListener('input', function () { setError('email', ''); });
    msgInput.addEventListener('input', function () { setError('message', ''); });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (sending) return;
        setStatus('');
        if (honeypot && honeypot.value.trim() !== '') { setStatus('Mensagem enviada. Obrigado!', 'success'); form.reset(); return; }
        if (Date.now() - loadedAt < MIN_TIME_MS) { setStatus('Aguarde um instante antes de enviar.', 'error'); return; }
        if (Date.now() - lastSentAt < COOLDOWN_MS) { setStatus('Você acabou de enviar. Tente de novo em instantes.', 'error'); return; }
        if (!validate()) { setStatus('Corrija os campos destacados.', 'error'); return; }
        sending = true; submitBtn.disabled = true;
        var original = submitBtn.textContent; submitBtn.textContent = 'Enviando…';
        try {
            var res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } });
            if (res.ok) { lastSentAt = Date.now(); form.reset(); setStatus('Mensagem enviada. Respondo em breve.', 'success'); }
            else {
                var msg = 'Não foi possível enviar agora. Tente de novo mais tarde.';
                try { var data = await res.json(); if (data && data.errors && data.errors.length) msg = data.errors.map(function (x) { return x.message; }).join(' '); } catch (_) {}
                setStatus(msg, 'error');
            }
        } catch (_) { setStatus('Falha de conexão. Verifique a internet e tente de novo.', 'error'); }
        finally { sending = false; submitBtn.disabled = false; submitBtn.textContent = original; }
    });
})();
