import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
const prisma = new PrismaClient();

async function main() {
  await bootstrapAdmin();
  const categories = [
    ['Welcome Hall', 'Say hello, find your way around, and meet other builders.', 'Social'],
    ['Skybridge Sprint', 'Race across floating platforms and discover hidden shortcuts.', 'Racing'],
    ['Little Brick Harbor', 'A peaceful building prompt for your next cozy creation.', 'Building'],
  ] as const;
  for (const [title, description, category] of categories) {
    await prisma.game.upsert({
      where: { slug: `community-${title.toLowerCase().replaceAll(' ', '-')}` },
      create: {
        slug: `community-${title.toLowerCase().replaceAll(' ', '-')}`,
        title,
        description,
        category,
        featured: true,
        creatorId: await starterCreator(),
      },
      update: {},
    });
  }
  await prisma.forumCategory.createMany({
    data: [
      { name: 'Introductions', description: 'Meet fellow members.' },
      { name: 'Building Help', description: 'Share ideas and get help.' },
      { name: 'Community', description: 'Talk about community events.' },
    ],
    skipDuplicates: true,
  });
  await prisma.siteSetting.upsert({
    where: { key: 'news.welcome' },
    create: {
      key: 'news.welcome',
      value: 'Welcome to Noxi! Explore the community and share a world of your own.',
    },
    update: {},
  });
  const creatorId = await starterCreator();
  const items = [
    ['Sky Blue Cap', 'A bright cap for breezy afternoons.', 'Hat', 35],
    ['Builder Tee', 'A classic shirt for your next big idea.', 'Shirt', 20],
    ['Friendly Face', 'A cheerful look for your avatar.', 'Face', 15],
  ] as const;
  for (const [name, description, category, price] of items)
    await prisma.item.upsert({
      where: { id: `starter-${category.toLowerCase()}` },
      create: {
        id: `starter-${category.toLowerCase()}`,
        name,
        description,
        category,
        price,
        creatorId,
      },
      update: {},
    });
  for (const [name, description, icon] of [
    ['First Steps', 'Joined the Noxi community.', '✦'],
    ['Maker', 'Published your first world.', '▰'],
    ['Good Neighbor', 'Made a new friend.', '♥'],
  ])
    await prisma.badge.upsert({ where: { name }, create: { name, description, icon }, update: {} });
  console.log('Starter content is ready.');
}
async function starterCreator() {
  const admin = await prisma.user.findUnique({ where: { username: 'noxi' } });
  if (admin) return admin.id;
  const email = 'community@noxi.local';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing.id;
  const user = await prisma.user.create({
    data: {
      username: 'NoxiTeam',
      email,
      passwordHash: await hash(crypto.randomUUID(), 12),
      bio: 'The friendly folks keeping the lights on.',
    },
  });
  return user.id;
}
async function bootstrapAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) return;
  const username = (process.env.BOOTSTRAP_ADMIN_USERNAME ?? 'noxi').trim();
  if (username.toLowerCase() !== 'noxi')
    throw new Error('BOOTSTRAP_ADMIN_USERNAME must be "noxi".');
  const existing = await prisma.user.findUnique({ where: { email } });
  const usernameOwner = await prisma.user.findFirst({
    where: { username: { equals: username, mode: 'insensitive' } },
  });
  if (usernameOwner && usernameOwner.id !== existing?.id)
    throw new Error('The reserved @noxi username is already assigned to a different account.');
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { username, role: 'ADMIN' } });
    return;
  }
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!password || password.length < 16)
    throw new Error('Set BOOTSTRAP_ADMIN_PASSWORD to a unique password of at least 16 characters.');
  await prisma.user.create({
    data: {
      username,
      email,
      passwordHash: await hash(password, 12),
      bio: 'Noxi administrator account.',
      role: 'ADMIN',
    },
  });
  console.log('Created the @noxi administrator account.');
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
