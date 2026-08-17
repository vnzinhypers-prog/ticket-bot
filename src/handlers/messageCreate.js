const { Events } = require('discord.js');
const TicketSystem = require('../ticket-system/ticket-manager');

let ticketSystem;

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (message.author.bot) return;
    if (!message.guild) return;

    if (!ticketSystem) {
      ticketSystem = new TicketSystem(message.client);
    }

    await ticketSystem.logMessage(message);
  },
};
