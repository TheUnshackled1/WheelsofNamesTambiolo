import { create } from 'zustand';
import * as db from '@/db/database';
import { newId } from '@/lib/secureRandom';
import { supabase } from '@/lib/supabase';
import type { Participant, ParticipantCategory, Winner } from '@/types';

interface RaffleState {
  ready: boolean;
  error: string | null;
  participants: Participant[];
  winners: Winner[];
  init: () => Promise<void>;
  addParticipant: (fullName: string, age: number, category: ParticipantCategory) => Promise<Participant>;
  editParticipant: (id: string, fullName: string, age: number, category: ParticipantCategory) => Promise<void>;
  removeParticipant: (id: string) => Promise<void>;
  clearParticipants: () => Promise<void>;
  /** Removes the participant from the drum and records them as a winner. */
  recordWinner: (participantId: string) => Promise<Winner | null>;
  restoreWinner: (winnerId: number) => Promise<void>;
  clearWinners: () => Promise<void>;
}

export const useRaffleStore = create<RaffleState>((set, get) => ({
  ready: false,
  error: null,
  participants: [],
  winners: [],

  init: async () => {
    if (get().ready) return;
    try {
      const [participants, winners] = await Promise.all([db.listParticipants(), db.listWinners()]);
      set({ participants, winners, ready: true, error: null });

      if (supabase) {
        const refresh = async () => {
          try {
            const [p, w] = await Promise.all([db.listParticipants(), db.listWinners()]);
            set({ participants: p, winners: w });
          } catch (err) {
            console.error('Realtime refresh failed', err);
          }
        };
        supabase
          .channel('tambiolo-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'participants' }, refresh)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'winners' }, refresh)
          .subscribe();
      }
    } catch (e) {
      console.error('Database init failed', e);
      set({ ready: true, error: 'Could not open the database. Check your connection or local storage.' });
    }
  },

  addParticipant: async (fullName, age, category) => {
    const base = { id: newId(), fullName, age, category, addedAt: new Date().toISOString() };
    let created: Participant;
    try {
      created = await db.insertParticipant(base);
    } catch (e) {
      console.error(e);
      const all = [...get().participants, ...get().winners];
      created = { ...base, number: all.reduce((m, p) => Math.max(m, p.number), 0) + 1 };
    }
    set({ participants: [...get().participants, created] });
    return created;
  },

  editParticipant: async (id, fullName, age, category) => {
    await db.updateParticipant(id, fullName, age, category).catch(console.error);
    set({ participants: get().participants.map((p) => (p.id === id ? { ...p, fullName, age, category } : p)) });
  },

  removeParticipant: async (id) => {
    await db.deleteParticipant(id).catch(console.error);
    set({ participants: get().participants.filter((p) => p.id !== id) });
  },

  clearParticipants: async () => {
    await db.deleteAllParticipants().catch(console.error);
    set({ participants: [] });
  },

  recordWinner: async (participantId) => {
    const p = get().participants.find((x) => x.id === participantId);
    if (!p) return null;
    const drawnAt = new Date().toISOString();
    let winner: Winner;
    try {
      winner = await db.moveToWinners(p, drawnAt);
    } catch (e) {
      console.error(e);
      winner = { ...p, winnerId: Date.now(), drawnAt };
    }
    set({
      participants: get().participants.filter((x) => x.id !== participantId),
      winners: [...get().winners, winner],
    });
    return winner;
  },

  restoreWinner: async (winnerId) => {
    const w = get().winners.find((x) => x.winnerId === winnerId);
    if (!w) return;
    await db.restoreWinner(w).catch(console.error);
    const restored: Participant = {
      id: w.id,
      number: w.number,
      fullName: w.fullName,
      age: w.age,
      category: w.category,
      addedAt: w.addedAt,
    };
    set({
      winners: get().winners.filter((x) => x.winnerId !== winnerId),
      participants: [...get().participants.filter((p) => p.id !== w.id), restored].sort((a, b) => a.number - b.number),
    });
  },

  clearWinners: async () => {
    await db.deleteAllWinners().catch(console.error);
    set({ winners: [] });
  },
}));
