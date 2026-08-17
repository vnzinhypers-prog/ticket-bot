const { EmbedBuilder } = require('discord.js');
const config = require('../config');

const embeds = {
  ticketPanel() {
    return new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle('📬 Sistema de Tickets')
      .setDescription(
        '**Precisa de ajuda?**\n\n' +
        'Nosso sistema de suporte está aqui para você!\n' +
        'Clique no botão abaixo para abrir um ticket e selecionar o motivo do seu atendimento.\n\n' +
        '⚡ **Atendimento rápido e profissional**\n' +
        '🔒 **Canal privado e seguro**\n' +
        '👥 **Equipe dedicada para ajudar**'
      )
      .setThumbnail('https://cdn-icons-png.flaticon.com/512/2991/2991148.png')
      .setFooter({
        text: 'Atendimento 24/7 • Suporte Profissional',
        iconURL: 'https://cdn-icons-png.flaticon.com/512/2991/2991148.png',
      })
      .setTimestamp();
  },

  ticketCreated(reason, user) {
    return new EmbedBuilder()
      .setColor(config.colors.ticket_open)
      .setTitle('✅ Ticket Aberto')
      .setDescription(
        `Olá ${user}! Seu ticket foi criado com sucesso.`
      )
      .addFields(
        {
          name: '📋 Motivo',
          value: `\`${reason}\``,
          inline: true,
        },
        {
          name: '👤 Atendente',
          value: 'Aguardando...',
          inline: true,
        },
        {
          name: '📅 Criado em',
          value: `<t:${Math.floor(Date.now() / 1000)}:f>`,
          inline: true,
        }
      )
      .setThumbnail(user.displayAvatarURL({ dynamic: true }))
      .setFooter({
        text: 'Explique seu problema detalhadamente',
        iconURL: user.displayAvatarURL({ dynamic: true }),
      })
      .setTimestamp();
  },

  ticketClaimed(staff, user) {
    return new EmbedBuilder()
      .setColor(config.colors.ticket_claimed)
      .setTitle('👋 Ticket Assumido')
      .setDescription(
        `Este ticket foi assumido por ${staff}.\nAgora ele será atendido diretamente.`
      )
      .addFields(
        {
          name: '👤 Atendente',
          value: `${staff}`,
          inline: true,
        },
        {
          name: '📋 Cliente',
          value: `${user}`,
          inline: true,
        }
      )
      .setThumbnail(staff.displayAvatarURL({ dynamic: true }))
      .setTimestamp();
  },

  ticketClosed(closedBy, reason) {
    return new EmbedBuilder()
      .setColor(config.colors.ticket_closed)
      .setTitle('🔒 Ticket Fechado')
      .setDescription(
        `Este ticket foi fechado por ${closedBy}.`
      )
      .addFields(
        {
          name: '👤 Fechado por',
          value: `${closedBy}`,
          inline: true,
        },
        {
          name: '📝 Motivo',
          value: reason || 'Não especificado',
          inline: true,
        },
        {
          name: '⏰ Fechado em',
          value: `<t:${Math.floor(Date.now() / 1000)}:f>`,
          inline: true,
        }
      )
      .setTimestamp();
  },

  ticketTranscript(messages, channelName) {
    const embed = new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle('📜 Transcrição do Ticket')
      .setDescription(`Histórico de mensagens do canal **${channelName}**`)
      .setTimestamp();

    if (messages.length === 0) {
      embed.addFields({
        name: 'Mensagens',
        value: 'Nenhuma mensagem registrada.',
      });
    } else {
      const text = messages
        .map((m) => {
          const date = new Date(m.created_at).toLocaleString('pt-BR');
          return `**[${date}]** <@${m.author_id}>: ${m.content}`;
        })
        .join('\n');

      if (text.length > 4000) {
        embed.addFields({
          name: 'Mensagens',
          value: text.substring(0, 4000) + '\n... (truncado)',
        });
      } else {
        embed.addFields({ name: 'Mensagens', value: text || 'Nenhuma mensagem.' });
      }
    }

    return embed;
  },

  error(message) {
    return new EmbedBuilder()
      .setColor(config.colors.danger)
      .setTitle('❌ Erro')
      .setDescription(message)
      .setTimestamp();
  },

  success(message) {
    return new EmbedBuilder()
      .setColor(config.colors.success)
      .setTitle('✅ Sucesso')
      .setDescription(message)
      .setTimestamp();
  },

  info(message) {
    return new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle('ℹ️ Informação')
      .setDescription(message)
      .setTimestamp();
  },

  staffJoin(staff) {
    return new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle('👤 Staff Entrou')
      .setDescription(`${staff} entrou no ticket.`)
      .setTimestamp();
  },

  closeConfirm() {
    return new EmbedBuilder()
      .setColor(config.colors.danger)
      .setTitle('⚠️ Fechar Ticket')
      .setDescription(
        'Tem certeza que deseja fechar este ticket?\n\n' +
        'Após fechar, o canal será deletado em **10 segundos**.'
      )
      .setTimestamp();
  },

  staffInviteModal() {
    return new EmbedBuilder()
      .setColor(config.colors.primary)
      .setTitle('👥 Convidar Staff')
      .setDescription('Mencione ou insira o ID do staff que deseja convidar para este ticket.')
      .setTimestamp();
  },
};

module.exports = embeds;
