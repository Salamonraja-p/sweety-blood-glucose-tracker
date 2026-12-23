const bcrypt = require('bcrypt');
const { PrismaClient, ReadingSlot } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('SweetyDemo123!', 12);
  const user = await prisma.user.upsert({ where: { email: 'demo@sweety.local' }, update: {}, create: { name: 'Demo User', email: 'demo@sweety.local', password } });
  const dates = [new Date('2026-12-20'), new Date('2026-12-21'), new Date('2026-12-22')];
  const readings = [[dates[0], ReadingSlot.MORNING, 108], [dates[0], ReadingSlot.AFTER_LUNCH, 132], [dates[1], ReadingSlot.MORNING, 96], [dates[1], ReadingSlot.AFTER_DINNER, 145], [dates[2], ReadingSlot.MORNING, 101]];
  for (const [readingDate, slot, value] of readings) await prisma.glucoseReading.upsert({ where: { userId_readingDate_slot: { userId: user.id, readingDate, slot } }, update: {}, create: { userId: user.id, readingDate, slot, value } });
  console.log('Seeded demo@sweety.local / SweetyDemo123!');
}
main().finally(() => prisma.$disconnect());
