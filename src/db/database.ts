import * as SQLite from 'expo-sqlite';
import { supabase } from '@/lib/supabase';
import type { Participant, ParticipantCategory, Winner } from '@/types';

const DB_NAME = 'tambiolo.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Opens (once) and migrates the local SQLite database. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await migrate(db);
      return db;
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

async function migrate(db: SQLite.SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS participants (
        id TEXT PRIMARY KEY NOT NULL,
        number INTEGER NOT NULL,
        full_name TEXT NOT NULL,
        age INTEGER NOT NULL,
        added_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS winners (
        winner_id INTEGER PRIMARY KEY AUTOINCREMENT,
        participant_id TEXT NOT NULL,
        number INTEGER NOT NULL,
        full_name TEXT NOT NULL,
        age INTEGER NOT NULL,
        added_at TEXT NOT NULL,
        drawn_at TEXT NOT NULL
      );
      PRAGMA user_version = 1;
    `);
  }
  if (version < 2) {
    const pCols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(participants)');
    if (!pCols.some((c) => c.name === 'category')) {
      await db.execAsync(`ALTER TABLE participants ADD COLUMN category TEXT NOT NULL DEFAULT 'Member';`);
    }
    const wCols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(winners)');
    if (!wCols.some((c) => c.name === 'category')) {
      await db.execAsync(`ALTER TABLE winners ADD COLUMN category TEXT NOT NULL DEFAULT 'Member';`);
    }
    await db.execAsync('PRAGMA user_version = 2;');
  }
  if (version < 3) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT
      );
      PRAGMA user_version = 3;
    `);
  }
}

interface ParticipantRow {
  id: string;
  number: number;
  full_name: string;
  age: number;
  category: string;
  added_at: string;
}

interface WinnerRow extends ParticipantRow {
  winner_id: number;
  participant_id: string;
  drawn_at: string;
}

const normalizeCategory = (c: string | undefined): ParticipantCategory => (c === 'Visitor' ? 'Visitor' : 'Member');

const toParticipant = (r: ParticipantRow): Participant => ({
  id: r.id,
  number: r.number,
  fullName: r.full_name,
  age: r.age,
  category: normalizeCategory(r.category),
  addedAt: r.added_at,
});

const toWinner = (r: WinnerRow): Winner => ({
  winnerId: r.winner_id,
  id: r.participant_id,
  number: r.number,
  fullName: r.full_name,
  age: r.age,
  category: normalizeCategory(r.category),
  addedAt: r.added_at,
  drawnAt: r.drawn_at,
});

export async function listParticipants(): Promise<Participant[]> {
  if (supabase) {
    const { data, error } = await supabase.from('participants').select('*').order('number', { ascending: true });
    if (error) throw error;
    return (data as ParticipantRow[]).map(toParticipant);
  }
  const db = await getDb();
  const rows = await db.getAllAsync<ParticipantRow>('SELECT * FROM participants ORDER BY number ASC');
  return rows.map(toParticipant);
}

export async function listWinners(): Promise<Winner[]> {
  if (supabase) {
    const { data, error } = await supabase.from('winners').select('*').order('winner_id', { ascending: true });
    if (error) throw error;
    return (data as WinnerRow[]).map(toWinner);
  }
  const db = await getDb();
  const rows = await db.getAllAsync<WinnerRow>(
    'SELECT winner_id, participant_id, participant_id AS id, number, full_name, age, category, added_at, drawn_at FROM winners ORDER BY winner_id ASC',
  );
  return rows.map(toWinner);
}

/** Next stable display number, continuing after both active participants and winners. */
async function nextNumber(db: SQLite.SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number | null }>(
    'SELECT MAX(number) AS n FROM (SELECT number FROM participants UNION ALL SELECT number FROM winners)',
  );
  return (row?.n ?? 0) + 1;
}

export async function insertParticipant(p: Omit<Participant, 'number'>): Promise<Participant> {
  if (supabase) {
    const { data, error } = await supabase
      .from('participants')
      .insert({
        id: p.id,
        full_name: p.fullName,
        age: p.age,
        category: p.category,
        added_at: p.addedAt,
      })
      .select()
      .single();
    if (error) throw error;
    return toParticipant(data as ParticipantRow);
  }
  const db = await getDb();
  const number = await nextNumber(db);
  await db.runAsync(
    'INSERT INTO participants (id, number, full_name, age, category, added_at) VALUES (?, ?, ?, ?, ?, ?)',
    p.id,
    number,
    p.fullName,
    p.age,
    p.category,
    p.addedAt,
  );
  return { ...p, number };
}

export async function updateParticipant(
  id: string,
  fullName: string,
  age: number,
  category: ParticipantCategory,
): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('participants').update({ full_name: fullName, age, category }).eq('id', id);
    if (error) throw error;
    return;
  }
  const db = await getDb();
  await db.runAsync('UPDATE participants SET full_name = ?, age = ?, category = ? WHERE id = ?', fullName, age, category, id);
}

export async function deleteParticipant(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('participants').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM participants WHERE id = ?', id);
}

export async function deleteAllParticipants(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('participants').delete().neq('id', '');
    if (error) throw error;
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM participants');
}

/** Moves a participant out of the drum and into the winners table (atomic). */
export async function moveToWinners(p: Participant, drawnAt: string): Promise<Winner> {
  if (supabase) {
    const { data, error } = await supabase.rpc('move_to_winners', { p_id: p.id, p_drawn_at: drawnAt });
    if (error) throw error;
    return toWinner(data as WinnerRow);
  }
  const db = await getDb();
  let winnerId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      'INSERT INTO winners (participant_id, number, full_name, age, category, added_at, drawn_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      p.id,
      p.number,
      p.fullName,
      p.age,
      p.category,
      p.addedAt,
      drawnAt,
    );
    winnerId = res.lastInsertRowId;
    await db.runAsync('DELETE FROM participants WHERE id = ?', p.id);
  });
  return { ...p, winnerId, drawnAt };
}

/** Puts a winner back into the drum. */
export async function restoreWinner(w: Winner): Promise<void> {
  if (supabase) {
    const { error } = await supabase.rpc('restore_winner', { p_winner_id: w.winnerId });
    if (error) throw error;
    return;
  }
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT OR REPLACE INTO participants (id, number, full_name, age, category, added_at) VALUES (?, ?, ?, ?, ?, ?)',
      w.id,
      w.number,
      w.fullName,
      w.age,
      w.category,
      w.addedAt,
    );
    await db.runAsync('DELETE FROM winners WHERE winner_id = ?', w.winnerId);
  });
}

export async function deleteAllWinners(): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('winners').delete().gt('winner_id', 0);
    if (error) throw error;
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM winners');
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string | null }>('SELECT value FROM app_settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  const db = await getDb();
  if (value === null) {
    await db.runAsync('DELETE FROM app_settings WHERE key = ?', key);
  } else {
    await db.runAsync('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)', key, value);
  }
}
