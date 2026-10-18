/* ============================================================
   Config da LP Burnout — carregado ANTES de js/main.js (defer em ordem).
   Só overrides; TODA a lógica (scroll, validação, máscara, webhook,
   consentimento, FAQ) vive em main.js e é compartilhada.
   Webhook: mesmo endpoint de horas extras; o campo `page: 'burnout'`
   no payload permite distinguir no n8n. Se o volume justificar,
   criar webhook dedicado e trocar `webhookUrl` aqui (1 linha).
   ============================================================ */
window.ARADV_PAGE = {
  page: 'burnout',
  campanha: 'burnout',
  /* Destino dos botões de WhatsApp: link rastreado (viewer Iuris Mídia). */
  whatsappUrl: 'https://viewer.iurismidia.com.br/draadriana-burnout',
  defaultMessage:
    'Olá, gostaria de conversar sobre orientação trabalhista relacionada a metas e condições de trabalho.',
  /* Mensagens por posição do botão (wa.me direto, sem dados de saúde). */
  ctaMessages: {
    meio: 'Olá, gostaria de entender como funciona a orientação trabalhista para profissionais do setor bancário.',
    contato: 'Olá, gostaria de agendar uma conversa inicial sobre uma questão trabalhista. Prefiro não enviar documentos ou dados pessoais por aqui.'
  },
  extraTracking: true,
  h1Default: 'a',
  h1Variants: {
    a: 'Orientação trabalhista sobre metas e condições de trabalho',
    b: 'Dúvidas trabalhistas no setor bancário?',
    c: 'Entenda as opções jurídicas para a sua situação de trabalho'
  },
  questions: [
    { id: 'nome', label: 'Nome', type: 'text', required: true, autocomplete: 'name', placeholder: 'Como podemos te chamar?' },
    { id: 'telefone', label: 'WhatsApp para contato', type: 'tel', required: true, validate: 'phone', autocomplete: 'tel', placeholder: '(11) 99999-9999' },
    { id: 'situacao', label: 'Breve descrição da situação', type: 'textarea', required: true, full: true, placeholder: 'Ex.: sua função, há quanto tempo sente esgotamento…' }
  ],
  formIntro:
    'Olá, Dra. Adriana! Vim pela página sobre Burnout e metas abusivas e gostaria de entender melhor a minha situação, com sigilo.',
  webhookUrl: 'https://n8n.globalportfolio.com.br/webhook/adriana-horas-extras'
};
