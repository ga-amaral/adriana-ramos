/* ============================================================
   main.js — LÓGICA COMPARTILHADA das LPs (vanilla, modular leve)
   Responsabilidades: links/CTA, H1 A/B, formulário, dataLayer/eventos,
   webhook, consentimento LGPD, ano automático.
   Multi-página: js/config-<pagina>.js (carregado ANTES, defer em ordem)
   define window.ARADV_PAGE com overrides — merge raso abaixo.
   Sem PII no dataLayer. Sem innerHTML com dados externos.
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    page: 'horas-extras',
    campanha: 'Horas Extras',
    whatsappNumber: '5594984264945',
    whatsappDisplay: '(94) 98426-4945',
    defaultMessage:
      'Olá, Dra. Adriana! Li sobre horas extras (7ª e 8ª hora) para cargo de confiança em banco e gostaria de entender melhor a minha situação, com sigilo.',
    h1Default: 'a',
    h1Variants: {
      a: 'Trabalha como gerente ou especialista no banco e faz mais de 6 horas por dia?',
      b: 'Seu cargo de confiança no banco é real ou só no papel?',
      c: 'Entenda se você tem direito às horas extras da 7ª e 8ª hora no banco'
    },
    consentKey: 'aradv_consent_v1',
    /* ==========================================================
       FORMULÁRIO (seção 10.2 da nota). PLACEHOLDER — cliente vai
       definir as perguntas exatas. Para editar: ajuste este array.
       Tipos suportados: 'text' | 'tel' | 'email' | 'textarea' |
       'select' (options: [{value,label}] ou string) |
       'checkboxes' (options idem; valor final vira "a; b").
       showIf: { id: 'campo', equals: 'valor' } exibe o campo só quando
       o dependente tem aquele valor (limpo/oculto ao não casar).
       validate: 'phone' valida DDD+numero BR (10–11 dígitos,
       com ou sem 55). required marca campo obrigatório.
       ========================================================== */
    questions: [
      { id: 'nome', label: 'Nome', type: 'text', required: true, autocomplete: 'name', placeholder: 'Como podemos te chamar?' },
      { id: 'telefone', label: 'WhatsApp para contato', type: 'tel', required: true, validate: 'phone', autocomplete: 'tel', placeholder: '(11) 99999-9999' },
      { id: 'situacao', label: 'Breve descrição da situação', type: 'textarea', required: true, full: true, placeholder: 'Ex.: cargo, jornada diária, há quanto tempo…' }
    ],
    formIntro:
      'Olá, Dra. Adriana! Vim pela página sobre horas extras (7ª e 8ª hora) e gostaria de entender melhor a minha situação, com sigilo.',
    // Webhook do escritório (n8n): recebe os dados do formulário via POST JSON.
    // Fire-and-forget com keepalive — nunca bloqueia a abertura do WhatsApp.
    webhookUrl: 'https://n8n.globalportfolio.com.br/webhook/adriana-horas-extras'
  };

  /* Merge raso: arrays/objetos da página (questions, h1Variants) substituem
     por completo; resto usa default. Sem ARADV_PAGE = página horas extras. */
  var CONFIG = Object.assign({}, DEFAULTS, window.ARADV_PAGE || {});

  window.ARADV = window.ARADV || {};
  window.ARADV.config = CONFIG;
  window.dataLayer = window.dataLayer || [];

  function getH1Variant() {
    try {
      var params = new URLSearchParams(window.location.search);
      var v = (params.get('h1') || '').toLowerCase();
      if (v === 'a' || v === 'b' || v === 'c') return v;
    } catch (e) { /* mantém padrão */ }
    return CONFIG.h1Default;
  }

  /* ---------- Parâmetros de anúncio (opt-in: CONFIG.adsCapture) ----------
     Guarda na sessão apenas identificadores de clique/campanha — nunca nome,
     telefone ou texto digitado. Preserva o primeiro valor recebido e completa
     o que faltar em recarregamentos (ex.: gclid + utm em links diferentes). */
  var ADS_KEY = 'aradv_ads_v1';
  var ADS = {};

  function readAdsParams() {
    if (!CONFIG.adsCapture) return {};
    var keys = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_campaign', 'utm_term'];
    var stored = {};
    try {
      stored = JSON.parse(window.sessionStorage.getItem(ADS_KEY) || '{}') || {};
    } catch (e) { stored = {}; }
    var params = null;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    if (!params) return stored;
    var changed = false;
    keys.forEach(function (k) {
      var v = params.get(k);
      if (v && !stored[k]) { stored[k] = v; changed = true; }
    });
    if (changed) {
      try { window.sessionStorage.setItem(ADS_KEY, JSON.stringify(stored)); } catch (e) {}
    }
    return stored;
  }

  /* Ref curta do clique de anúncio no fim da mensagem do WhatsApp (só com gclid). */
  function appendRef(text) {
    if (!CONFIG.refPrefix || !ADS.gclid) return text;
    return text + '\n\nRef: ' + CONFIG.refPrefix + String(ADS.gclid).slice(0, 6);
  }

  function buildWaLink(location) {
    if (CONFIG.whatsappUrl) return CONFIG.whatsappUrl;
    var msgs = CONFIG.ctaMessages || {};
    var text = msgs[location] || CONFIG.defaultMessage;
    return (
      'https://wa.me/' + CONFIG.whatsappNumber +
      '?text=' + encodeURIComponent(appendRef(text))
    );
  }

  function pushEvent(location, h1variant) {
    // Nunca enviar PII (nome, telefone, mensagem) ao analytics.
    var ev = {
      event: 'whatsapp_click',
      cta_location: location || 'unknown',
      page_path: window.location.pathname,
      h1_variant: h1variant || CONFIG.h1Default
    };
    if (CONFIG.produto) ev.produto = CONFIG.produto;
    window.dataLayer.push(ev);
  }

  function applyH1() {
    var variant = getH1Variant();
    var el = document.getElementById('hero-h1');
    if (el && CONFIG.h1Variants[variant]) {
      el.textContent = CONFIG.h1Variants[variant];
    }
    document.body.setAttribute('data-h1-variant', variant);
    // QA: variação do H1 (teste A/B) visível só no console — nunca em texto renderizado.
    if (window.console && typeof window.console.info === 'function') {
      window.console.info('[ARADV] H1 variant ativa: ' + variant + ' (troque com ?h1=a|b|c)');
    }
    return variant;
  }

  /* ---------- CTAs -> rolam até o formulário (o wa.me direto vive SÓ no submit) ----------
     Todos os [data-wa-cta] levam a #contact-form com scroll + foco no 1º campo.
     Sem JS, o href estático (wa.me) segue como fallback. Em páginas sem o
     formulário (ex.: política), mantém o comportamento wa.me original. */
  function prefersReducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { return false; }
  }

  /* Opt-in (scrollFormOffsetFix): rola até o alvo descontando a altura do
     cabeçalho fixo. O scrollIntoView do watchdog ignorava o scroll-margin-top
     e interrompia o scroll suave no meio, deixando o título atrás do
     cabeçalho. Consertar DEPOIS de um scroll suave nativo é instável (se a
     thread principal engasga, pageYOffset congela e a correção briga com a
     animação), então aqui a animação é própria (requestAnimationFrame): o alvo
     é recalculado a cada quadro e o scroll termina exatamente no ponto certo. */
  function formScrollOffset() {
    var header = document.querySelector('.site-header');
    var h = header ? header.getBoundingClientRect().height : 0;
    return Math.max(96, Math.round(h + 16));
  }

  function targetScrollTop(form) {
    return Math.max(0, Math.round(form.getBoundingClientRect().top + window.pageYOffset - formScrollOffset()));
  }

  function scrollToFormWithOffset(form) {
    var htmlEl = document.documentElement;
    var prevBehavior = htmlEl.style.scrollBehavior;
    var startY = window.pageYOffset;
    var dist = Math.abs(targetScrollTop(form) - startY);
    var duration = prefersReducedMotion() ? 0 : Math.min(900, Math.max(350, dist * 0.12));
    var t0 = null, rafId = 0;
    function stop() {
      window.cancelAnimationFrame(rafId);
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
        window.removeEventListener(ev, stop);
      });
      htmlEl.style.scrollBehavior = prevBehavior;
    }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var want = targetScrollTop(form);
      var t = duration ? Math.min(1, (ts - t0) / duration) : 1;
      var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo(0, Math.round(startY + (want - startY) * eased));
      if (t < 1) { rafId = window.requestAnimationFrame(step); return; }
      stop();
    }
    /* Se a pessoa tocar/rolar durante a animação, ela perde o controle. */
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
      window.addEventListener(ev, stop, { passive: true });
    });
    htmlEl.style.scrollBehavior = 'auto'; /* o CSS smooth atrasaria cada quadro */
    rafId = window.requestAnimationFrame(step);
  }

  function scrollToForm(form) {
    if (form && CONFIG.scrollFormOffsetFix) {
      scrollToFormWithOffset(form);
    } else if (form && typeof form.scrollIntoView === 'function') {
      form.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
      /* Watchdog: em alguns navegadores a animação de smooth scroll pode
         iniciar e travar no meio do caminho sem completar (não é "não
         se mover", é "parar de se mover"). Por isso comparamos a posição
         de CHEGADA (form perto do topo da viewport), não a de partida.
         Se não chegou perto do topo em 700ms, força o salto instantâneo,
         ignorando explicitamente o `scroll-behavior` herdado do CSS
         (que é o que trava) via estilo inline de maior especificidade —
         o CTA nunca pode falhar. */
      window.setTimeout(function () {
        /* Posição de chegada ESPERADA = scroll-margin-top (o CSS desloca o
           repouso final para baixo do header fixo). Sem isso, o watchdog
           dispararia em todo scroll bem-sucedido (top final ~84px > 24px). */
        var expectedTop = 0;
        try {
          var cs = window.getComputedStyle ? window.getComputedStyle(form) : null;
          if (cs && cs.scrollMarginTop) expectedTop = parseFloat(cs.scrollMarginTop) || 0;
        } catch (e) { /* mantém 0 */ }
        var top = form.getBoundingClientRect().top;
        if (Math.abs(top - expectedTop) > 24) {
          var htmlEl = document.documentElement;
          var prevBehavior = htmlEl.style.scrollBehavior;
          htmlEl.style.scrollBehavior = 'auto';
          form.scrollIntoView({ behavior: 'auto', block: 'start' });
          htmlEl.style.scrollBehavior = prevBehavior;
        }
      }, 700);
    }
    var first = form ? form.querySelector('input, textarea, select') : null;
    /* Opt-in (noMobileAutofocus): no celular o foco abriria o teclado sozinho. */
    var skipFocus = CONFIG.noMobileAutofocus && window.innerWidth < 768;
    if (first && !skipFocus && typeof first.focus === 'function') {
      window.setTimeout(function () {
        try { first.focus({ preventScroll: true }); }
        catch (e) { first.focus(); }
      }, prefersReducedMotion() ? 0 : 850);
    }
  }

  function wireCtas(h1variant) {
    var form = document.getElementById('contact-form');
    var links = document.querySelectorAll('[data-wa-cta]');
    links.forEach(function (a) {
      var loc = a.getAttribute('data-wa-cta') || 'unknown';
      if (CONFIG.directCtas) {
        /* Funil direto (LP de Ads): todo CTA abre o wa.me na hora, sem passar
           pelo formulário. O form fica como caminho secundário da seção final. */
        a.href = buildWaLink(loc);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
        if (!a.hasAttribute('data-wa-bound')) {
          a.setAttribute('data-wa-bound', '1');
          a.addEventListener('click', function () {
            pushEvent(loc, h1variant);
          });
          /* Opt-in (middleClickTracking): clique do meio (nova aba) também conta. */
          if (CONFIG.middleClickTracking) {
            a.addEventListener('auxclick', function (e) {
              if (e.button === 1) pushEvent(loc, h1variant);
            });
          }
        }
        return;
      }
      if (!form) {
        // Fallback (página sem formulário): wa.me direto, como antes.
        a.href = buildWaLink(loc);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
        if (!a.hasAttribute('data-wa-bound')) {
          a.setAttribute('data-wa-bound', '1');
          a.addEventListener('click', function () {
            pushEvent(loc, h1variant);
          });
        }
        return;
      }
      a.setAttribute('href', '#contact-form');
      a.removeAttribute('target');
      a.removeAttribute('rel');
      if (!a.hasAttribute('data-wa-bound')) {
        a.setAttribute('data-wa-bound', '1');
        a.addEventListener('click', function (e) {
          e.preventDefault();
          window.dataLayer.push({
            event: 'scroll_to_form',
            cta_location: loc,
            page_path: window.location.pathname,
            h1_variant: h1variant || CONFIG.h1Default
          });
          scrollToForm(form);
        });
      }
    });
    /* Opt-in (scrollFormLinks): links "Prefiro preencher o formulário" rolam até o
       bloco do formulário e medem a conversão secundária (scroll_to_form). */
    if (CONFIG.scrollFormLinks) {
      var formBlock = document.getElementById('formulario') || form;
      document.querySelectorAll('a[data-scroll-form]').forEach(function (a) {
        if (a.hasAttribute('data-scroll-bound')) return;
        a.setAttribute('data-scroll-bound', '1');
        a.addEventListener('click', function (e) {
          e.preventDefault();
          window.dataLayer.push({
            event: 'scroll_to_form',
            cta_location: a.getAttribute('data-scroll-form'),
            page_path: window.location.pathname,
            h1_variant: h1variant || CONFIG.h1Default,
            produto: CONFIG.produto
          });
          scrollToForm(formBlock);
        });
      });
    }
    var telLinks = document.querySelectorAll('[data-wa-phone]');
    telLinks.forEach(function (el) {
      el.textContent = CONFIG.whatsappDisplay;
    });
  }

  /* ---------- Consentimento LGPD ---------- */
  function readConsent() {
    try {
      var raw = window.localStorage.getItem(CONFIG.consentKey);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveConsent(status) {
    var payload = {
      status: status, // 'accepted' | 'rejected'
      version: 1,
      date: new Date().toISOString()
    };
    try { window.localStorage.setItem(CONFIG.consentKey, JSON.stringify(payload)); } catch (e) {}
    window.dataLayer.push({
      event: 'consent_update',
      consent_status: status
    });
    // Hook GTM (modo de consentimento) — ativado quando o GTM real for instalado:
    if (CONFIG.extraTracking && typeof window.gtag === 'function') {
      var v = status === 'accepted' ? 'granted' : 'denied';
      window.gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    }
    return payload;
  }
  function initConsent() {
    var banner = document.getElementById('cookie-banner');
    if (!banner) return;
    var existing = readConsent();
    if (!existing) banner.classList.add('is-visible');
    var accept = document.getElementById('cookie-accept');
    var reject = document.getElementById('cookie-reject');
    if (accept) accept.addEventListener('click', function () {
      saveConsent('accepted');
      banner.classList.remove('is-visible');
    });
    if (reject) reject.addEventListener('click', function () {
      saveConsent('rejected');
      banner.classList.remove('is-visible');
    });
    var reopen = document.getElementById('cookie-reopen');
    if (reopen) reopen.addEventListener('click', function (e) {
      e.preventDefault();
      banner.classList.add('is-visible');
    });
  }

  function initYear() {
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function initFaqSingleOpen() {
    // Mantém <details> nativo (funciona sem JS); com JS, abre só um por vez.
    var items = document.querySelectorAll('.faq details');
    items.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) {
          items.forEach(function (other) {
            if (other !== d && other.open) other.removeAttribute('open');
          });
        }
      });
    });
  }

  /* ---------- Formulário → WhatsApp (sem backend) ---------- */
  function isValidPhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    return /^(55)?\d{10,11}$/.test(digits);
  }

  function fieldWrapId(id) { return 'f-' + id + '-wrap'; }
  function optionValue(opt) { return typeof opt === 'string' ? opt : opt.value; }
  function optionLabel(opt) { return typeof opt === 'string' ? opt : (opt.label || opt.value); }

  /* Valor legível de um campo, independente do tipo. Checkboxes viram uma
     lista "opção; opção"; select usa o texto da opção (ex.: "Não"), não o
     value interno — a mensagem do WhatsApp precisa ser clara para leitura. */
  function readFieldValue(q) {
    if (q.type === 'checkboxes') {
      var checked = document.querySelectorAll('#' + fieldWrapId(q.id) + ' input[type="checkbox"]:checked');
      var picked = [];
      checked.forEach(function (cb) { picked.push(cb.value); });
      return picked.join('; ');
    }
    var el = document.getElementById('f-' + q.id);
    if (!el) return '';
    if (q.type === 'select') {
      if (!el.value) return '';
      var opt = el.options[el.selectedIndex];
      return opt ? opt.textContent.trim() : el.value.trim();
    }
    return el.value.trim();
  }

  /* Campo condicional: só vale quando o campo dependente tem o valor esperado.
     A comparação usa o value bruto do select (não o rótulo). Sem showIf, o
     campo é sempre considerado visível (retrocompatível). */
  function isFieldVisible(q) {
    if (!q.showIf) return true;
    if (q.showIf.type === 'checkboxes') {
      return readFieldValue({ id: q.showIf.id, type: 'checkboxes' }) === String(q.showIf.equals);
    }
    var dep = document.getElementById('f-' + q.showIf.id);
    return dep ? dep.value === String(q.showIf.equals) : false;
  }

  function clearField(q) {
    if (q.type === 'checkboxes') {
      document.querySelectorAll('#' + fieldWrapId(q.id) + ' input[type="checkbox"]').forEach(function (cb) {
        cb.checked = false;
      });
    } else {
      var el = document.getElementById('f-' + q.id);
      if (el) el.value = '';
    }
  }

  /* Mostra/esconde os condicionais; ao esconder, limpa o valor para não
     enviar resposta obsoleta ao WhatsApp/Webhook. */
  function syncConditionals() {
    CONFIG.questions.forEach(function (q) {
      if (!q.showIf) return;
      var wrap = document.getElementById(fieldWrapId(q.id));
      if (!wrap) return;
      var show = isFieldVisible(q);
      if (wrap.hidden === !show) return;
      wrap.hidden = !show;
      if (!show) {
        clearField(q);
        var err = document.getElementById('f-' + q.id + '-err');
        if (err) err.textContent = '';
      }
    });
  }

  function renderFormFields(container) {
    CONFIG.questions.forEach(function (q) {
      var wrap = document.createElement('div');
      wrap.className = 'form-field' + (q.full ? ' form-field--full' : '');
      wrap.id = fieldWrapId(q.id);
      if (q.showIf) wrap.hidden = true;

      var input;

      if (q.type === 'checkboxes') {
        /* Grupo de múltipla escolha: fieldset + legend (a11y nativa). */
        var fs = document.createElement('fieldset');
        fs.className = 'form-fieldset';
        var legend = document.createElement('legend');
        legend.textContent = q.label + (q.required ? ' *' : '');
        var options = document.createElement('div');
        options.className = 'form-options';
        (q.options || []).forEach(function (opt) {
          var optLabel = document.createElement('label');
          optLabel.className = 'form-option';
          var cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.name = q.id;
          cb.value = optionValue(opt);
          cb.setAttribute('data-form-id', q.id);
          if (q.required) cb.setAttribute('aria-required', 'true');
          var text = document.createElement('span');
          text.textContent = optionLabel(opt);
          optLabel.appendChild(cb);
          optLabel.appendChild(text);
          options.appendChild(optLabel);
        });
        fs.appendChild(legend);
        fs.appendChild(options);
        wrap.appendChild(fs);
        input = fs;
      } else {
        var label = document.createElement('label');
        label.setAttribute('for', 'f-' + q.id);
        label.textContent = q.label + (q.required ? ' *' : '');

        if (q.type === 'select') {
          input = document.createElement('select');
          var placeholder = document.createElement('option');
          placeholder.value = '';
          placeholder.textContent = q.placeholder || 'Selecione uma opção';
          input.appendChild(placeholder);
          (q.options || []).forEach(function (opt) {
            var o = document.createElement('option');
            o.value = optionValue(opt);
            o.textContent = optionLabel(opt);
            input.appendChild(o);
          });
        } else if (q.type === 'textarea') {
          input = document.createElement('textarea');
        } else {
          input = document.createElement('input');
          input.setAttribute('type', q.type || 'text');
        }

        input.id = 'f-' + q.id;
        input.name = q.id;
        if (q.placeholder && q.type !== 'select') input.setAttribute('placeholder', q.placeholder);
        if (q.autocomplete) input.setAttribute('autocomplete', q.autocomplete);
        /* Obrigatoriedade SÓ na validação customizada (validateField): não usar o
           atributo nativo `required` para nunca disparar a bolha nativa do
           navegador — só nossos erros inline. AT recebe aria-required. */
        if (q.required) input.setAttribute('aria-required', 'true');
        if (q.type === 'tel') input.setAttribute('inputmode', 'tel');
        input.setAttribute('aria-describedby', 'f-' + q.id + '-err');

        wrap.appendChild(label);
        wrap.appendChild(input);
      }

      var err = document.createElement('p');
      err.className = 'form-error';
      err.id = 'f-' + q.id + '-err';
      wrap.appendChild(err);
      container.appendChild(wrap);
    });
  }

  function setStatus(kind, message) {
    var box = document.getElementById('form-status');
    if (!box) return;
    box.hidden = !message;
    box.className = 'form-status' + (kind ? ' form-status--' + kind : '');
    box.textContent = message || '';
  }

  function validateField(q, input) {
    var err = document.getElementById('f-' + q.id + '-err');
    var value = readFieldValue(q);
    var message = '';
    if (q.required && isFieldVisible(q) && !value) {
      message = q.type === 'checkboxes'
        ? 'Selecione pelo menos uma opção.'
        : 'Por favor, preencha este campo.';
    } else if (value && q.validate === 'phone' && !isValidPhone(value)) {
      message = 'Informe um telefone válido com DDD, ex.: (94) 98426-4945.';
    }
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (err) err.textContent = message;
    return message;
  }

  function buildFormMessage(values) {
    if (typeof CONFIG.formMessage === 'function') {
      try {
        var custom = CONFIG.formMessage(values);
        if (custom) return String(custom);
      } catch (e) { /* usa o formato padrão abaixo */ }
    }
    var lines = [CONFIG.formIntro, ''];
    CONFIG.questions.forEach(function (q) {
      if (!isFieldVisible(q)) return;
      lines.push(q.label + ': ' + (values[q.id] || '—'));
    });
    return lines.join('\n');
  }

  /* Envia os dados ao webhook do escritório SEM bloquear o usuário: dispara o
     fetch (keepalive p/ sobreviver à abertura da aba do WhatsApp) e segue o
     fluxo imediatamente. Falha de rede = só console.warn; o WhatsApp já leva
     a mensagem completa, então não há perda de informação. */
  function sendToWebhook(values, h1variant) {
    if (!CONFIG.webhookUrl || typeof window.fetch !== 'function') return;
    var payload = {};
    CONFIG.questions.forEach(function (q) {
      if (!isFieldVisible(q)) return;
      payload[q.id] = values[q.id] || '';
    });
    payload.page = CONFIG.page || 'horas-extras';
    payload.campanha = CONFIG.campanha || 'horas extras';
    payload.page_path = window.location.pathname;
    payload.h1_variant = h1variant || CONFIG.h1Default;
    payload.timestamp = new Date().toISOString();
    if (CONFIG.adsCapture) {
      payload.gclid = ADS.gclid || '';
      payload.gbraid = ADS.gbraid || '';
      payload.wbraid = ADS.wbraid || '';
      payload.utm_source = ADS.utm_source || '';
      payload.utm_campaign = ADS.utm_campaign || '';
      payload.utm_term = ADS.utm_term || '';
    }
    try {
      window.fetch(CONFIG.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function (err) {
        if (window.console && typeof window.console.warn === 'function') {
          window.console.warn('[ARADV] webhook indisponível; seguindo para o WhatsApp.', err);
        }
      });
    } catch (err) { /* segue o fluxo normalmente */ }
  }

  /* Máscara BR progressiva: só dígitos, máx 11. Digitação normal (do início
     ao fim) mantém o cursor no final naturalmente; edição no meio do número
     pode reposicionar o cursor — limitação aceita para o fluxo comum. */
  function maskPhone(value) {
    var d = String(value || '').replace(/\D/g, '').slice(0, 11);
    var len = d.length;
    if (len === 0) return '';
    var out = '(' + d.substring(0, 2);
    if (len < 3) return out;
    out += ') ';
    if (len <= 10) {
      out += d.substring(2, 6);
      if (len > 6) out += '-' + d.substring(6);
    } else {
      out += d.substring(2, 7);
      out += '-' + d.substring(7);
    }
    return out;
  }

  function initContactForm(h1variant) {
    var form = document.getElementById('contact-form');
    var container = document.getElementById('form-fields');
    if (!form || !container) return;
    form.noValidate = true; /* reforço via JS ao novalidate do HTML */
    renderFormFields(container);
    syncConditionals();

    // Máscara em tempo real + validação progressiva ao digitar.
    container.addEventListener('input', function (e) {
      var input = e.target;
      var q = CONFIG.questions.filter(function (x) { return 'f-' + x.id === input.id; })[0];
      if (!q && input.getAttribute) {
        var fieldId = input.getAttribute('data-form-id');
        q = CONFIG.questions.filter(function (x) { return x.id === fieldId; })[0];
      }
      if (!q) return;
      if (q.validate === 'phone') {
        var masked = maskPhone(input.value);
        if (masked !== input.value) input.value = masked;
      }
      validateField(q, q.type === 'checkboxes' ? document.getElementById(fieldWrapId(q.id)) : input);
    });

    // Campos condicionais (showIf) reagem a select/checkbox; 'change' cobre
    // navegadores que não disparam 'input' em select.
    container.addEventListener('change', function () {
      syncConditionals();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      var firstInvalid = null;
      CONFIG.questions.forEach(function (q) {
        if (!isFieldVisible(q)) { values[q.id] = ''; return; }
        var field = q.type === 'checkboxes'
          ? document.getElementById(fieldWrapId(q.id))
          : document.getElementById('f-' + q.id);
        var raw = readFieldValue(q);
        // Telefone: wa.me e webhook recebem SÓ dígitos; a máscara é visual.
        values[q.id] = q.validate === 'phone' ? raw.replace(/\D/g, '') : raw;
        if (validateField(q, field) && !firstInvalid) {
          firstInvalid = q.type === 'checkboxes' ? field.querySelector('input') : field;
        }
      });
      if (firstInvalid) {
        setStatus('error', 'Verifique os campos destacados e tente novamente.');
        firstInvalid.focus();
        return;
      }
      var url = 'https://wa.me/' + CONFIG.whatsappNumber +
        '?text=' + encodeURIComponent(appendRef(buildFormMessage(values)));
      sendToWebhook(values, h1variant);
      pushEvent(CONFIG.directCtas ? 'form' : 'form_cta_final', h1variant);
      setStatus('success', 'Mensagem pronta! Abrimos o WhatsApp — é só apertar enviar por lá.');
      window.open(url, '_blank', 'noopener');
    });
  }

  /* ---------- Eventos extras (opt-in por página: CONFIG.extraTracking) ----------
     Só contadores/índices — nunca texto digitado nem PII. */
  function pushSimple(name, extra, h1variant) {
    var ev = { event: name, page_path: window.location.pathname, h1_variant: h1variant || CONFIG.h1Default };
    Object.keys(extra || {}).forEach(function (k) { ev[k] = extra[k]; });
    window.dataLayer.push(ev);
  }

  function initExtraTracking(h1variant) {
    // Scroll depth 25/50/75/90 (1x cada)
    var depths = [25, 50, 75, 90], fired = {};
    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      var pct = (window.pageYOffset / max) * 100;
      depths.forEach(function (d) {
        if (pct >= d && !fired[d]) { fired[d] = true; pushSimple('scroll_depth', { percent: d }, h1variant); }
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    // Tempo engajado 15/30/60 s (só conta com a aba visível)
    var thresholds = [15, 30, 60], seconds = 0, tfired = {};
    window.setInterval(function () {
      if (document.hidden) return;
      seconds += 1;
      thresholds.forEach(function (t) {
        if (seconds >= t && !tfired[t]) { tfired[t] = true; pushSimple('engagement_time', { threshold: t }, h1variant); }
      });
    }, 1000);

    // FAQ aberto (só índice)
    document.querySelectorAll('.faq details').forEach(function (d, i) {
      d.addEventListener('toggle', function () {
        if (d.open) pushSimple('faq_open', { question_index: i + 1 }, h1variant);
      });
    });

    // Avaliações Google e telefone
    document.querySelectorAll('[data-track]').forEach(function (a) {
      a.addEventListener('click', function () {
        pushSimple(a.getAttribute('data-track'), { cta_location: a.getAttribute('data-track-loc') || 'unknown' }, h1variant);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    ADS = readAdsParams();
    var h1variant = applyH1();
    if (CONFIG.extraTracking) initExtraTracking(h1variant);
    wireCtas(h1variant);
    initContactForm(h1variant);
    initConsent();
    initYear();
    initFaqSingleOpen();
    document.body.classList.add('has-sticky');
  });
})();
