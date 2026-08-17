const {
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require('discord.js');
const config = require('../config');
const TicketSystem = require('../ticket-system/ticket-manager');
const embeds = require('../utils/embeds');

let ticketSystem;

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (!ticketSystem) {
      ticketSystem = new TicketSystem(interaction.client);
    }

    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'setup-ticket') {
        const hasPermission =
          interaction.member.permissions.has('ManageGuild') ||
          interaction.member.roles.cache.some(
            (r) =>
              r.name.toLowerCase().includes('admin') ||
              r.name.toLowerCase().includes('owner')
          );

        if (!hasPermission) {
          return interaction.reply({
            embeds: [
              embeds.error('Você não tem permissão para usar este comando.'),
            ],
            ephemeral: true,
          });
        }

        const panelEmbed = embeds.ticketPanel();

        const panelRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('ticket_open')
            .setLabel('Abrir Ticket')
            .setEmoji('📬')
            .setStyle(ButtonStyle.Primary)
        );

        await interaction.channel.send({
          embeds: [panelEmbed],
          components: [panelRow],
        });

        return interaction.reply({
          embeds: [embeds.success('Painel de tickets enviado!')],
          ephemeral: true,
        });
      }
    }

    if (interaction.isButton()) {
      switch (interaction.customId) {
        case 'ticket_open':
          return ticketSystem.handlePanelInteraction(interaction);
        case 'ticket_claim':
          return ticketSystem.handleClaimTicket(interaction);
        case 'ticket_close':
          return ticketSystem.handleCloseTicket(interaction);
        case 'ticket_close_confirm':
          return ticketSystem.handleCloseConfirm(interaction);
        case 'ticket_close_cancel':
          return ticketSystem.handleCloseCancel(interaction);
        case 'ticket_invite_staff':
          return ticketSystem.handleInviteStaff(interaction);
        case 'ticket_transcript':
          return ticketSystem.handleTranscript(interaction);
      }
    }

    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_reason_select') {
        return ticketSystem.handleReasonSelect(interaction);
      }
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'ticket_invite_modal') {
        return ticketSystem.handleInviteModal(interaction);
      }
    }
  },
};
