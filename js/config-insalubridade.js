/* ============================================================
   Config da LP Insalubridade na Limpeza — carregado ANTES de js/main.js
   (defer em ordem). Só overrides; a lógica (CTAs, validação, webhook,
   consentimento, FAQ) vive em main.js.

   Funil: todo CTA rola até o formulário; o envio chama o webhook e abre o
   WhatsApp com a mensagem pronta. O formulário tem 3 perguntas e sem dados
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
  directCtas: false, /* todo CTA rola até o formulário; o wa.me abre só no envio */
  adsCapture: true,
  refPrefix: 'INS-',

  defaultMessage:
    'Olá, Dra. Adriana! Vim pela página de insalubridade na limpeza. Trabalho/trabalhei na limpeza de banheiros e quero entender se tenho direito à insalubridade. Pode me orientar?',

  h1Default: 'a',
  h1Variants: {
    a: 'Limpa banheiro de shopping, supermercado ou rodoviária? Você pode ter direito a insalubridade em grau máximo (40%)',
    b: 'Auxiliar de limpeza: limpar banheiro público pode dar insalubridade de 40%',
    c: 'Recolhe o lixo de banheiros usados por muita gente? Entenda o adicional de insalubridade'
  },

  /* Nome e WhatsApp obrigatórios + 3 perguntas rápidas. Sem dado sensível. */
  questions: [
    { id: 'nome', label: 'Nome', type: 'text', required: true, autocomplete: 'name', placeholder: 'Como podemos te chamar?' },
    { id: 'telefone', label: 'WhatsApp para contato', type: 'tel', required: true, validate: 'phone', autocomplete: 'tel', placeholder: '(94) 99999-9999' },
    { id: 'funcao', label: 'Qual sua função?', type: 'select', required: true,
      options: ['Auxiliar de limpeza', 'Serviços gerais', 'Coletor(a) de lixo', 'Outra'] },
    { id: 'local', label: 'Onde limpa ou limpava?', type: 'select', required: true,
      options: ['Banheiros de shopping', 'Supermercado', 'Academia', 'Rodoviária, aeroporto ou terminal',
        'Hospital ou clínica', 'Outro local com muito público', 'Residência ou escritório'] },
    { id: 'vinculo', label: 'Ainda trabalha lá?', type: 'select', required: true,
      options: ['Sim', 'Saí há menos de 2 anos', 'Saí há mais de 2 anos'] }
  ],

  formIntro:
    'Olá, Dra. Adriana! Vim pela página de insalubridade na limpeza e gostaria de entender a minha situação, com sigilo.',

  /* Mensagem do formulário com as respostas já escritas. */
  formMessage: function (v) {
    return 'Olá, Dra. Adriana! Vim pela página de insalubridade na limpeza.\n' +
      'Nome: ' + (v.nome || '—') + '\n' +
      'WhatsApp: ' + (v.telefone || '—') + '\n' +
      'Função: ' + (v.funcao || '—') + '\n' +
      'Local: ' + (v.local || '—') + '\n' +
      'Vínculo: ' + (v.vinculo || '—') + '\n\n' +
      'Pode me orientar?';
  },

  webhookUrl: 'https://n8n.globalportfolio.com.br/webhook/adriana-horas-extras'
};
