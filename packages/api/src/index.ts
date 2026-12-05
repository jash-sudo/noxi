import { z } from 'zod';

export const API_VERSION = 'v1';
const reservedUsernames = new Set([
  'admin', 'administrator', 'adminroblox', 'noxi', 'noxiteam', 'noxiofficial',
  'noxistaff', 'noxisupport', 'moderator', 'mod', 'staff', 'support', 'help',
  'official', 'owner', 'root', 'system', 'service', 'roblox', 'robloxadmin',
  'robloxadministrator',
]);
export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .refine((value) => !reservedUsernames.has(value.toLowerCase().replaceAll('_', '')), {
      message: 'That username is reserved.',
    }),
  email: z.string().email().max(254),
  password: z.string().min(10).max(128),
});
export const gameCreateSchema = z.object({
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(4000),
  category: z.enum(['Adventure', 'Building', 'Roleplay', 'Puzzle', 'Racing', 'Social']),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
});
export const catalogItemCreateSchema = z.object({
  name: z.string().trim().min(3).max(80),
  description: z.string().trim().min(5).max(1000),
  category: z.enum(['Hat', 'Shirt', 'Pants', 'Face', 'Gear']),
  price: z.coerce.number().int().min(0).max(50_000),
  assetId: z.string().optional(),
});
