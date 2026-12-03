export type ParticipantCategory = 'Member' | 'Visitor';

export interface Participant {
  id: string;
  /** Stable display number (#1, #2, ...) also printed on the ball. */
  number: number;
  fullName: string;
  age: number;
  category: ParticipantCategory;
  /** ISO timestamp, stamped automatically when the person is added. */
  addedAt: string;
}

export interface Winner extends Participant {
  /** Row id of the winner record. */
  winnerId: number;
  /** ISO timestamp of when the person was drawn from the tambiolo. */
  drawnAt: string;
}
