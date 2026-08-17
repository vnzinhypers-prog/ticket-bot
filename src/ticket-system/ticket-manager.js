const {
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
} = require('discord.js');
const config = require('../config');
const { ticketQueries } = require('../utils/database');
const embeds = require('../utils/embeds');

class TicketSystem {
  constructor(client) {
    this.client = client;
    this.cooldowns = new Map();
  }

  async handlePanelInteraction(interaction) {
    if (interaction.customId === 'ticket_open') {
      const userId = interaction.user.id;
      const cooldownKey = `${userId}_ticket`;

      if (this.cooldowns.has(cooldownKey)) {
        const expires = this.cooldowns.get(cooldownKey);
        if (Date.now() < expires) {
          return interaction.reply({
            embeds: [
              embeds.error(
                `Aguarde ${Math.ceil(
                  (expires - Date.now()) / 1000
                )} segundos antes de abrir outro ticket.`
              ),
            ],
            ephemeral: true,
          });
        }
      }

      const openTickets = ticketQueries.getOpenByUser(userId, 'open');
      if (
        openTickets.count >= config.settings.maxTicketsPerUser
      ) {
        return interaction.reply({
          embeds: [
            embeds.error(
              `Você já possui um ticket aberto. Feche o atual antes de abrir um novo.`
            ),
          ],
          ephemeral: true,
        });
      }

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('ticket_reason_select')
        .setPlaceholder('Selecione o motivo do ticket...')
        .addOptions(
          config.ticketReasons.map((reason) => ({
            label: reason.label,
            description: reason.description,
            emoji: reason.emoji,
            value: reason.value,
          }))
        );

      const row = new ActionRowBuilder().addComponents(selectMenu);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('📋 Selecionar Motivo')
            .setDescription(
              'Escolha o motivo do seu ticket no menu abaixo.'
            )
            .setTimestamp(),
        ],
        components: [row],
        ephemeral: true,
      });
    }
  }

  async handleReasonSelect(interaction) {
    const reasonValue = interaction.values[0];
    const reasonData = config.ticketReasons.find(
      (r) => r.value === reasonValue
    );
    if (!reasonData) {
      return interaction.reply({
        embeds: [embeds.error('Motivo inválido.')],
        ephemeral: true,
      });
    }

    const userId = interaction.user.id;
    const guild = interaction.guild;

    await interaction.deferReply({ ephemeral: true });

    try {
      const channelName = `${config.settings.ticketNamePrefix}-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '');

      let parentId = config.ticketCategory;
      if (!parentId) {
        const category = await guild.channels.create({
          name: '📨 TICKETS',
          type: ChannelType.GuildCategory,
          permissionOverwrites: [
            {
              id: guild.id,
              deny: [PermissionFlagsBits.ViewChannel],
            },
          ],
        });
        parentId = category.id;
      }

      const ticketChannel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: parentId,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: userId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
          },
          {
            id: this.client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageChannels,
              PermissionFlagsBits.ManageMessages,
            ],
          },
        ],
      });

      ticketQueries.create(
        ticketChannel.id,
        userId,
        reasonData.label
      );

      const ticketRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_claim')
          .setLabel('Assumir')
          .setEmoji('👋')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket_invite_staff')
          .setLabel('Convidar Staff')
          .setEmoji('👥')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('ticket_close')
          .setLabel('Fechar')
          .setEmoji('🔒')
          .setStyle(ButtonStyle.Danger)
      );

      const staffRole = guild.roles.cache.find(
        (r) => r.name.toLowerCase().includes('staff') || r.name.toLowerCase().includes('suporte') || r.name.toLowerCase().includes('admin')
      );

      const mentionText = staffRole
        ? `${staffRole}\n`
        : '';

      await ticketChannel.send({
        content: mentionText,
        embeds: [
          embeds.ticketCreated(reasonData.label, interaction.user),
        ],
        components: [ticketRow],
      });

      const cooldownKey = `${userId}_ticket`;
      this.cooldowns.set(
        cooldownKey,
        Date.now() + config.settings.cooldownSeconds * 1000
      );

      setTimeout(() => {
        this.cooldowns.delete(cooldownKey);
      }, config.settings.cooldownSeconds * 1000);

      return interaction.editReply({
        embeds: [
          embeds.success(
            `Seu ticket foi criado em ${ticketChannel}`
          ),
        ],
      });
    } catch (error) {
      console.error('Erro ao criar ticket:', error);
      return interaction.editReply({
        embeds: [
          embeds.error(
            'Ocorreu um erro ao criar o ticket. Tente novamente.'
          ),
        ],
      });
    }
  }

  async handleClaimTicket(interaction) {
    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      return interaction.reply({
        embeds: [embeds.error('Este não é um canal de ticket válido.')],
        ephemeral: true,
      });
    }

    if (ticket.staff_id === interaction.user.id) {
      return interaction.reply({
        embeds: [embeds.error('Você já assumiu este ticket.')],
        ephemeral: true,
      });
    }

    const isStaff =
      interaction.member.permissions.has(
        PermissionFlagsBits.ManageGuild
      ) ||
      interaction.member.roles.cache.some(
        (r) =>
          r.name.toLowerCase().includes('staff') ||
          r.name.toLowerCase().includes('suporte') ||
          r.name.toLowerCase().includes('admin')
      );

    if (!isStaff) {
      return interaction.reply({
        embeds: [
          embeds.error('Apenas staff pode assumir tickets.'),
        ],
        ephemeral: true,
      });
    }

    ticketQueries.claim(
      interaction.user.id,
      interaction.channel.id
    );

    const user = await this.client.users
      .fetch(ticket.user_id)
      .catch(() => null);

    await interaction.channel.send({
      embeds: [
        embeds.ticketClaimed(interaction.user, user || 'Desconhecido'),
      ],
    });

    return interaction.reply({
      embeds: [embeds.success('Você assumiu este ticket.')],
      ephemeral: true,
    });
  }

  async handleCloseTicket(interaction) {
    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      return interaction.reply({
        embeds: [embeds.error('Este não é um canal de ticket válido.')],
        ephemeral: true,
      });
    }

    const isStaff =
      interaction.member.permissions.has(
        PermissionFlagsBits.ManageGuild
      ) ||
      interaction.member.roles.cache.some(
        (r) =>
          r.name.toLowerCase().includes('staff') ||
          r.name.toLowerCase().includes('suporte') ||
          r.name.toLowerCase().includes('admin')
      );

    const isOwner = ticket.user_id === interaction.user.id;

    if (!isStaff && !isOwner) {
      return interaction.reply({
        embeds: [
          embeds.error(
            'Você não tem permissão para fechar este ticket.'
          ),
        ],
        ephemeral: true,
      });
    }

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket_close_confirm')
        .setLabel('Sim, Fechar')
        .setEmoji('✅')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('ticket_close_cancel')
        .setLabel('Cancelar')
        .setEmoji('❌')
        .setStyle(ButtonStyle.Secondary)
    );

    return interaction.reply({
      embeds: [embeds.closeConfirm()],
      components: [confirmRow],
      ephemeral: true,
    });
  }

  async handleCloseConfirm(interaction) {
    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      return interaction.reply({
        embeds: [embeds.error('Ticket já foi processado.')],
        ephemeral: true,
      });
    }

    await interaction.update({
      embeds: [embeds.closeConfirm()],
      components: [],
    });

    const closeEmbed = embeds.ticketClosed(interaction.user, 'Fechado pelo staff');

    await interaction.channel.send({
      embeds: [closeEmbed],
    });

    ticketQueries.close(
      interaction.user.id,
      interaction.channel.id
    );

    const messages = ticketQueries.getMessages(ticket.id);
    if (messages.length > 0) {
      const user = await this.client.users
        .fetch(ticket.user_id)
        .catch(() => null);

      if (user) {
        try {
          const dmEmbed = embeds.ticketClosed(
            interaction.user,
            'Seu ticket foi fechado. Obrigado pelo contato!'
          );
          await user.send({ embeds: [dmEmbed] });
        } catch (e) {}
      }
    }

    setTimeout(async () => {
      try {
        if (interaction.channel.deletable) {
          await interaction.channel.delete();
        }
      } catch (e) {
        console.error('Erro ao deletar canal:', e);
      }
    }, 10000);
  }

  async handleCloseCancel(interaction) {
    await interaction.update({
      embeds: [embeds.info('Fechamento cancelado.')],
      components: [],
    });
  }

  async handleInviteStaff(interaction) {
    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      return interaction.reply({
        embeds: [embeds.error('Este não é um canal de ticket válido.')],
        ephemeral: true,
      });
    }

    const isStaff =
      interaction.member.permissions.has(
        PermissionFlagsBits.ManageGuild
      ) ||
      interaction.member.roles.cache.some(
        (r) =>
          r.name.toLowerCase().includes('staff') ||
          r.name.toLowerCase().includes('suporte') ||
          r.name.toLowerCase().includes('admin')
      );

    if (!isStaff) {
      return interaction.reply({
        embeds: [
          embeds.error('Apenas staff pode convidar outros staffs.'),
        ],
        ephemeral: true,
      });
    }

    const modal = new ModalBuilder()
      .setCustomId('ticket_invite_modal')
      .setTitle('Convidar Staff para Ticket');

    const staffInput = new TextInputBuilder()
      .setCustomId('staff_id_input')
      .setLabel('ID ou Mencione o Staff')
      .setPlaceholder('Ex: 123456789 ou @Staff')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const firstRow = new ActionRowBuilder().addComponents(staffInput);
    modal.addComponents(firstRow);

    return interaction.showModal(modal);
  }

  async handleInviteModal(interaction) {
    const staffInput = interaction.fields.getTextInputValue(
      'staff_id_input'
    );

    let staffId = staffInput.replace(/[<@!>]/g, '');

    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      return interaction.reply({
        embeds: [embeds.error('Ticket não encontrado.')],
        ephemeral: true,
      });
    }

    try {
      const member = await interaction.guild.members.fetch(staffId);

      await interaction.channel.permissionOverwrites.edit(member, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
      });

      await interaction.channel.send({
        embeds: [embeds.staffJoin(member)],
      });

      return interaction.reply({
        embeds: [
          embeds.success(`${member} foi adicionado ao ticket.`),
        ],
        ephemeral: true,
      });
    } catch (error) {
      return interaction.reply({
        embeds: [
          embeds.error(
            'Não foi possível encontrar o membro. Verifique o ID.'
          ),
        ],
        ephemeral: true,
      });
    }
  }

  async handleTranscript(interaction) {
    const ticket = ticketQueries.getByChannel(
      interaction.channel.id,
      'open'
    );

    if (!ticket) {
      const closedTicket = ticketQueries.getByChannel(
        interaction.channel.id,
        'closed'
      );
      if (!closedTicket) {
        return interaction.reply({
          embeds: [embeds.error('Ticket não encontrado.')],
          ephemeral: true,
        });
      }
    }

    const ticketData =
      ticket ||
      ticketQueries.getByChannel(
        interaction.channel.id,
        'closed'
      );

    const messages = ticketQueries.getMessages(ticketData.id);

    const transcriptEmbed = embeds.ticketTranscript(
      messages,
      interaction.channel.name
    );

    return interaction.reply({
      embeds: [transcriptEmbed],
      ephemeral: true,
    });
  }

  async logMessage(message) {
    if (message.author.bot) return;
    if (!message.guild) return;

    const ticket = ticketQueries.getByChannel(
      message.channel.id,
      'open'
    );

    if (!ticket) return;

    try {
      ticketQueries.saveMessage(
        ticket.id,
        message.author.id,
        message.content.substring(0, 2000)
      );
    } catch (e) {}
  }
}

module.exports = TicketSystem;
