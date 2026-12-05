import { describe, expect, it } from 'vitest';
import { registerSchema } from '@blockstead/api';
describe('username validation', () => {
  it('accepts a bounded username with safe characters', () => {
    expect(registerSchema.shape.username.safeParse('BlueBuilder_7').success).toBe(true);
  });
  it('rejects short usernames and markup', () => {
    expect(registerSchema.shape.username.safeParse('ab').success).toBe(false);
    expect(registerSchema.shape.username.safeParse('<img>').success).toBe(false);
  });
  it('reserves privileged and impersonation usernames', () => {
    for (const username of ['admin', 'Administrator', 'ro_blox', 'noxi', 'support']) {
      expect(registerSchema.shape.username.safeParse(username).success).toBe(false);
    }
  });
  it('requires a long password and valid email', () => {
    expect(
      registerSchema.safeParse({
        username: 'Maker_1',
        email: 'person@example.test',
        password: 'short',
      }).success,
    ).toBe(false);
  });
});
