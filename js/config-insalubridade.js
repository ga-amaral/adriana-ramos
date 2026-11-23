/* ============================================================
   Config da LP Insalubridade na Limpeza — carregado ANTES de js/main.js
   (defer em ordem). Só overrides; a lógica (scroll, validação, máscara,
   webhook, consentimento, FAQ, campos condicionais) vive em main.js.

   WhatsApp: fluxo padrão formulário -> wa.me (sem viewer). O link
   viewer.iurismidia.com.br é exclusivo da LP de burnout.

   Formulário: qualifica a viabilidade jurídica (função, local, tempo de
   empresa, adicional atual, vínculo) SEM dados pessoais sensíveis.
   Webhook: mesmo endpoint do escritório; `page: 'insalubridade'` no
   payload permite distinguir no n8n.
   ============================================================ */
window.ARADV_PAGE = {
  page: 'insalubridade',
  campanha: 'insalubridade limpeza',
  defaultMessage:
    'Olá, Dra. Adriana! Vi a página sobre adicional de insalubridade na limpeza e gostaria de entender a minha situação, com sigilo.',
  extraTracking: true,
  h1Default: 'a',
  h1Variants: {
    a: 'Você limpa banheiros de shopping ou supermercado e não recebe insalubridade?',
    b: 'Você recolhe lixo e limpa banheiros usados por muitas pessoas?',
    c: 'Auxiliar de limpeza: sua empresa paga corretamente os adicionais da sua atividade?'
  },
  questions: [
    { id: 'nome', label: 'Nome', type: 'text', required: true, autocomplete: 'name', placeholder: 'Como podemos te chamar?' },
    { id: 'telefone', label: 'WhatsApp para contato', type: 'tel', required: true, validate: 'phone', autocomplete: 'tel', placeholder: '(11) 99999-9999' },
    {
      id: 'funcao',
      label: 'Qual é sua função?',
      type: 'select',
      required: true,
      options: ['Auxiliar de limpeza', 'Auxiliar de serviços gerais', 'Coletor(a) de lixo', 'Outra função']
    },
    {
      id: 'locais',
      label: 'Onde você faz ou fazia a limpeza? (pode marcar mais de uma)',
      type: 'checkboxes',
      required: true,
      full: true,
      options: [
        'Banheiros de shopping',
        'Supermercado',
        'Academia',
        'Rodoviária, aeroporto ou terminal',
        'Outro estabelecimento de grande circulação',
        'Limpeza urbana / coleta de lixo',
        'Galerias ou esgoto',
        'Outro local'
      ]
    },
    {
      id: 'tempo_empresa',
      label: 'Há quanto tempo você trabalha ou trabalhou na empresa?',
      type: 'select',
      required: true,
      options: ['Menos de 1 ano', 'De 1 a 2 anos', 'Mais de 2 a 5 anos', 'Mais de 5 anos', 'Não sei informar']
    },
    {
      id: 'recebe_insalubridade',
      label: 'Você recebe ou recebia adicional de insalubridade?',
      type: 'select',
      required: true,
      options: [
        { value: 'sim', label: 'Sim' },
        { value: 'nao', label: 'Não' },
        { value: 'nao_sei', label: 'Não sei informar' }
      ]
    },
    {
      id: 'ainda_trabalha',
      label: 'Você ainda trabalha nessa empresa?',
      type: 'select',
      required: true,
      options: [
        { value: 'sim', label: 'Sim' },
        { value: 'nao', label: 'Não' }
      ]
    },
    {
      id: 'tempo_saida',
      label: 'Se não trabalha mais, há quanto tempo saiu?',
      type: 'select',
      required: true,
      showIf: { id: 'ainda_trabalha', equals: 'nao' },
      options: ['Menos de 1 ano', 'De 1 a 2 anos', 'Mais de 2 anos', 'Não sei informar']
    }
  ],
  formIntro:
    'Olá, Dra. Adriana! Vim pela página sobre adicional de insalubridade na limpeza e gostaria de entender melhor a minha situação, com sigilo.',
  webhookUrl: 'https://n8n.globalportfolio.com.br/webhook/adriana-horas-extras'
};
