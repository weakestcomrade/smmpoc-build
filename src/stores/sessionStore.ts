import { create } from "zustand";
import type { SessionItem } from "../types/electron";

interface SessionState {
  sessions: SessionItem[];
  activeSessionId: number | null;
}

const useSessionStore = create<SessionState>()(() => ({
  sessions: [],
  activeSessionId: null,
}));

export async function initializeSessions(): Promise<void> {
  const sessions = (await window.electronAPI?.getSessions?.(null, 100)) ?? [];
  useSessionStore.setState({ sessions });
}

export function setActiveSessionId(id: number | null): void {
  useSessionStore.setState({ activeSessionId: id });
}

export function getActiveSessionId(): number | null {
  return useSessionStore.getState().activeSessionId;
}

export function clearActiveSessionId(): void {
  useSessionStore.setState({ activeSessionId: null });
}

export function addSession(session: SessionItem): void {
  useSessionStore.setState((s) => ({
    sessions: [session, ...s.sessions],
  }));
}

export function updateSessionInStore(id: number, updates: Partial<SessionItem>): void {
  useSessionStore.setState((s) => ({
    sessions: s.sessions.map((sess) =>
      sess.id === id ? { ...sess, ...updates } : sess
    ),
  }));
}

export function removeSession(id: number): void {
  useSessionStore.setState((s) => ({
    sessions: s.sessions.filter((sess) => sess.id !== id),
  }));
}

export function useSessions(): SessionItem[] {
  return useSessionStore((s) => s.sessions);
}

export function useActiveSessionId(): number | null {
  return useSessionStore((s) => s.activeSessionId);
}

export default useSessionStore;
