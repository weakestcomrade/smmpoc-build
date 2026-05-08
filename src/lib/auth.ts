export const AUTH_URL = "";
export const authClient = null;

export function updateLastSignInTime(): void {}
export function isWithinGracePeriod(): boolean {
  return false;
}

export async function deleteAccount(): Promise<{ error?: Error }> {
  return {};
}

export async function signOut(): Promise<void> {}

export async function withSessionRefresh<T>(operation: () => Promise<T>): Promise<T> {
  return operation();
}

export type SocialProvider = "google" | "microsoft" | "apple";

export async function signInWithSocial(_provider: SocialProvider): Promise<{ error?: Error }> {
  return {};
}

export async function requestPasswordReset(_email: string): Promise<{ error?: Error }> {
  return {};
}
