const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const config = require('../config');
require('dotenv').config();

const commands = [
  new SlashCommandBuilder()
    .setName('setup-ticket')
    .setDescription('Envia o painel de tickets no canal atual')
    .setDefaultMemberPermissions(0),
].map((command) => command.toJSON());

async function deployCommands() {
  const rest = new REST({ version: '10' }).setToken(
    config.token
  );

  try {
    console.log('🔄 Registrando comandos slash...');

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.BOT_CLIENT_ID || '',
        config.guildId
      ),
      { body: commands }
    );

    console.log('✅ Comandos registrados com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao registrar comandos:', error);
  }
}

deployCommands();
