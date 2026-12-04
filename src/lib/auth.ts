export type UserRole = 'USHER' | 'MEDIA';

export type AppTemplate = 'participants' | 'overall' | 'draw' | 'winners';

/** Central per-role template permissions. */
export const ROLE_ACCESS: Record<UserRole, readonly AppTemplate[]> = {
  USHER: ['participants', 'overall', 'winners'],
  MEDIA: ['participants', 'draw', 'winners'],
};

const PASSCODES: Record<UserRole, string> = {
  USHER: 'usher2026',
  MEDIA: 'media2026',
};

export function canAccess(role: UserRole | null, template: AppTemplate): boolean {
  if (!role) return false;
  return ROLE_ACCESS[role].includes(template);
}

export function verifyCredentials(role: UserRole, passcode: string): boolean {
  return passcode.trim() === PASSCODES[role];
}
