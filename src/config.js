const path = require('path');

module.exports = {
  // Token do bot (adicione no .env)
  token: process.env.DISCORD_TOKEN,

  // ID do servidor
  guildId: process.env.GUILD_ID,

  // Cores do bot (hex)
  colors: {
    primary: '#5865F2',      // Azul Discord
    success: '#57F287',      // Verde
    danger: '#ED4245',       // Vermelho
    warning: '#FEE75C',      // Amarelo
    blurple: '#5865F2',      // Blurple
    dark: '#2C2F33',         // Escuro
    embed_bg: '#2B2D31',     // Fundo dos embeds
    ticket_open: '#57F287',  // Ticket aberto
    ticket_claimed: '#FEE75C', // Ticket assumido
    ticket_closed: '#ED4245',  // Ticket fechado
  },

  // Configurações de categorias
  ticketCategory: process.env.TICKET_CATEGORY_ID || null,

  // Motivos dos tickets (dropdown)
  ticketReasons: [
    {
      label: 'Suporte Geral',
      description: 'Dúvidas gerais sobre o servidor',
      emoji: '💬',
      value: 'suporte_geral',
    },
    {
      label: 'Denúncia',
      description: 'Reportar um membro ou conteúdo',
      emoji: '🚨',
      value: 'denuncia',
    },
    {
      label: 'Bug Report',
      description: 'Reportar um bug ou erro',
      emoji: '🐛',
      value: 'bug_report',
    },
    {
      label: 'Parceria',
      description: 'Propostas de parceria',
      emoji: '🤝',
      value: 'parceria',
    },
    {
      label: 'Sugestão',
      description: 'Sugestões para o servidor',
      emoji: '💡',
      value: 'sugestao',
    },
    {
      label: 'Financeiro',
      description: 'Dúvidas sobre pagamentos ou compras',
      emoji: '💰',
      value: 'financeiro',
    },
    {
      label: 'Administrativo',
      description: 'Assuntos com a administração',
      emoji: '⚙️',
      value: 'administrativo',
    },
  ],

  // Configurações do sistema de tickets
  settings: {
    maxTicketsPerUser: 1,
    ticketNamePrefix: 'ticket',
    cooldownSeconds: 60,
    autoCloseMinutes: 30,
    transcriptEnabled: true,
  },
};
