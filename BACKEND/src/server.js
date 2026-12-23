const app = require('./app');
const { port } = require('./config/env');
const prisma = require('./config/prisma');

async function start() {
  await prisma.$connect();
  app.listen(port, () => console.log(`Sweety API listening on port ${port}`));
}

start().catch(async (error) => {
  console.error('Unable to connect to PostgreSQL:', error.message);
  await prisma.$disconnect();
  process.exit(1);
});
