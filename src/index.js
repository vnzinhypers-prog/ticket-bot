const {
  Client,
  GatewayIntentBits,
  Collection,
  Events,
} = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config');
const { initDatabase } = require('./utils/database');
require('dotenv').config();

async function startBot() {
  await initDatabase();
  console.log('💾 Banco de dados inicializado!');

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
    ],
  });

  client.commands = new Collection();

  const handlersPath = path.join(__dirname, 'handlers');
  const handlerFiles = fs
    .readdirSync(handlersPath)
    .filter((file) => file.endsWith('.js'));

  for (const file of handlerFiles) {
    const filePath = path.join(handlersPath, file);
    const handler = require(filePath);

    if ('name' in handler && 'execute' in handler) {
      if (handler.once) {
        client.once(handler.name, (...args) =>
          handler.execute(...args)
        );
      } else {
        client.on(handler.name, (...args) =>
          handler.execute(...args)
        );
      }
      console.log(`📂 Handler carregado: ${file}`);
    }
  }

  client.once(Events.ClientReady, () => {
    console.log('🚀 Bot iniciado com sucesso!');
    console.log(`📊 Prefixo: /`);
    console.log(`🌐 Servidores: ${client.guilds.cache.size}`);
  });

  client.on(Events.Error, (error) => {
    console.error('Erro no cliente:', error);
  });

  client.on(Events.ShardError, (error, shardId) => {
    console.error(`Erro no shard ${shardId}:`, error);
  });

  process.on('unhandledRejection', (error) => {
    console.error('Promise rejeitada:', error);
  });

  const token = config.token;
  if (!token || token === 'SEU_TOKEN_AQUI') {
    console.error(
      '❌ Token não configurado! Adicione o token no arquivo .env'
    );
    process.exit(1);
  }

  client.login(token);
}

startBot().catch(console.error);
