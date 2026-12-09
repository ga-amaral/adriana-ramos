/* ============================================================
   Config da LP Insalubridade na Limpeza — carregado ANTES de js/main.js
   (defer em ordem). Só overrides; a lógica (CTAs, validação, webhook,
   consentimento, FAQ) vive em main.js.

   Funil: todo CTA abre o WhatsApp direto (directCtas). O formulário fica
   como caminho secundário no fim da página, com 3 perguntas e sem dados
   sensíveis (nome e WhatsApp são obrigatórios no formulário; nunca vão ao dataLayer).

   Tracking: gclid/gbraid/wbraid + UTMs ficam na sessão (adsCapture) e vão
   no payload do webhook; só o gclid vira "Ref: INS-xxxxxx" na mensagem.
   Webhook: mesmo endpoint do escritório; `page: 'insalubridade'` distingue
   no n8n. O link viewer.iurismidia.com.br é exclusivo da LP de burnout.
   ============================================================ */
window.ARADV_PAGE = {
  page: 'insalubridade',
  produto: 'insalubridade',
  campanha: 'insalubridade limpeza',
  extraTracking: true,

  /* Funil WhatsApp direto + captura de parâmetros de anúncio. */
  directCtas: true,
  adsCapture: true,
  refPrefix: 'INS-',
  noMobileAutofocus: true,    /* sem teclado automático no celular */
  scrollFormOffsetFix: true,  /* rolagem até o formulário descontando o cabeçalho fixo */
  scrollFormLinks: true,     /* link "Prefiro preencher o formulário" (scroll_to_form) */
  middleClickTracking: true,  /* clique do meio conta como whatsapp_click */

  defaultMessage:
    'Olá, Dra. Adriana! Gostaria de entender se minha atividade na limpeza pode dar direito à insalubridade.',

  h1Default: 'a',
  h1Variants: {
    a: 'Limpa banheiro de shopping ou supermercado? Você pode ter direito a insalubridade.',
    b: 'Auxiliar de limpeza: limpar banheiro público pode dar insalubridade de 40%',
    c: 'Recolhe o lixo de banheiros usados por muita gente? Entenda o adicional de insalubridade'
  },

  /* Nome e WhatsApp obrigatórios + 3 perguntas rápidas. Sem dado sensível. */
  questions: [
    { id: 'nome', label: 'Nome', type: 'text', required: true, autocomplete: 'name', placeholder: 'Como podemos te chamar?' },
    { id: 'telefone', label: 'WhatsApp para contato', type: 'tel', required: true, validate: 'phone', autocomplete: 'tel', placeholder: '(94) 99999-9999' },
    { id: 'funcao', label: 'Qual sua função?', type: 'select', required: false,
      options: ['Auxiliar de limpeza', 'Serviços gerais', 'Coletor(a) de lixo', 'Outra', 'Não sei'] },
    { id: 'local', label: 'Onde limpa ou limpava?', type: 'select', required: false,
      options: ['Banheiros de shopping', 'Supermercado', 'Academia', 'Rodoviária, aeroporto ou terminal',
        'Hospital ou clínica', 'Outro local com muito público', 'Residência ou escritório', 'Não sei'] },
    { id: 'vinculo', label: 'Ainda trabalha lá?', type: 'select', required: false,
      options: ['Sim', 'Saí há menos de 2 anos', 'Saí há mais de 2 anos', 'Não sei'] }
  ],

  formIntro:
    'Olá, Dra. Adriana! Vim pela página de insalubridade na limpeza e gostaria de entender a minha situação, com sigilo.',

  /* Mensagem do formulário com as respostas já escritas. */
  formMessage: function (v) {
    var lines = [
      'Olá, Dra. Adriana! Vim pela página de insalubridade na limpeza.',
      'Nome: ' + (v.nome || '—'),
      'WhatsApp: ' + (v.telefone || '—')
    ];
    if (v.funcao) lines.push('Função: ' + v.funcao);
    if (v.local) lines.push('Local: ' + v.local);
    if (v.vinculo) lines.push('Vínculo: ' + v.vinculo);
    return lines.join('\n') + '\n\nPode me orientar?';
  },

  webhookUrl: 'https://n8n.globalportfolio.com.br/webhook/adriana-horas-extras'
};
