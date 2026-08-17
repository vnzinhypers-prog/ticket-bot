const { Events, ActivityType } = require('discord.js');
const embeds = require('../utils/embeds');
const config = require('../config');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`✅ Bot conectado como ${client.user.tag}`);
    console.log(`📊 Servidores: ${client.guilds.cache.size}`);
    console.log(`👥 Usuários: ${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)}`);

    client.user.setPresence({
      activities: [
        {
          name: 'Sistema de Tickets',
          type: ActivityType.Watching,
        },
      ],
      status: 'online',
    });
  },
};
