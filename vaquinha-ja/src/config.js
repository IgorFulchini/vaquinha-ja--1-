require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT || 3000),
  databasePath: process.env.DATABASE_PATH || './data/app.db',
  publicUrl: process.env.PUBLIC_URL || 'http://localhost:3000',
  gateway: (process.env.GATEWAY || 'mock').toLowerCase(),
  webhookSecret: process.env.WEBHOOK_SECRET || '',
  pagsmile: {
    baseUrl: process.env.PAGSMILE_BASE_URL || 'https://gateway-test.pagsmile.com',
    appId: process.env.PAGSMILE_APP_ID || '',
    authToken: process.env.PAGSMILE_AUTH_TOKEN || '',
  },
};
