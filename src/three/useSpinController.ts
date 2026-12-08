import { useCallback, useRef, useState } from 'react';
import { easeInOutCubic, planStop, spinTiming, stopProgress, wrapAngle } from '@/lib/spinMath';

export type SpinPhase = 'idle' | 'spinning' | 'stopping' | 'ejecting' | 'revealed';

// Angle where the drum's hinged door faces toward the front-bottom-right camera.
const DOOR_STOP_ANGLE = 0.25;

export type SpinDuration = 1 | 2 | 3 | 4 | 5 | 10;
export type SpinMode = 'spin' | 'shake';

export interface SpinRuntime {
  phase: SpinPhase;
  mode: SpinMode;
  phaseTime: number;
  drumAngle: number;
  omega: number;
  doorOpen: number;
  ejectProgress: number;
  winnerId: string | null;
  accelSec: number;
  cruiseSec: number;
  minDecelSec: number;
  stopStartAngle: number;
  stopStartOmega: number;
  stopDistance: number;
  stopDuration: number;
}

export function useSpinController(
  onSelectWinner: () => string | null,
  onReveal: (winnerId: string) => void,
) {
  const [phase, setPhase] = useState<SpinPhase>('idle');
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const stateRef = useRef<SpinRuntime>({
    phase: 'idle',
    mode: 'spin',
    phaseTime: 0,
    drumAngle: DOOR_STOP_ANGLE,
    omega: 0,
    doorOpen: 0,
    ejectProgress: 0,
    winnerId: null,
    accelSec: spinTiming.accelSec,
    cruiseSec: spinTiming.cruiseSec,
    minDecelSec: spinTiming.minDecelSec,
    stopStartAngle: DOOR_STOP_ANGLE,
    stopStartOmega: 0,
    stopDistance: 0,
    stopDuration: 0,
  });

  const onSelectRef = useRef(onSelectWinner);
  onSelectRef.current = onSelectWinner;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;

  const applyTiming = (s: SpinRuntime, durationSec: SpinDuration) => {
    const accel =
      durationSec === 1 ? 0.25 : durationSec === 2 ? 0.35 : durationSec === 3 ? 0.5 : durationSec === 4 ? 0.55 : durationSec === 5 ? 0.6 : 0.8;
    const decel =
      durationSec === 1 ? 0.45 : durationSec === 2 ? 0.9 : durationSec === 3 ? 1.4 : durationSec === 4 ? 1.5 : durationSec === 5 ? 1.6 : 1.8;
    s.accelSec = accel;
    s.minDecelSec = decel;
    s.cruiseSec = Math.max(0.25, durationSec - accel - decel);
  };

  const startSpin = useCallback((durationSec: SpinDuration = 3) => {
    const s = stateRef.current;
    if (s.phase !== 'idle' && s.phase !== 'revealed') return false;
    s.mode = 'spin';
    applyTiming(s, durationSec);
    s.phase = 'spinning';
    s.phaseTime = 0;
    s.omega = 0;
    s.doorOpen = 0;
    s.ejectProgress = 0;
    s.winnerId = null;
    setWinnerId(null);
    setPhase('spinning');
    return true;
  }, []);

  const startShake = useCallback((durationSec: SpinDuration = 3) => {
    const s = stateRef.current;
    if (s.phase !== 'idle' && s.phase !== 'revealed') return false;
    s.mode = 'shake';
    applyTiming(s, durationSec);
    s.phase = 'spinning';
    s.phaseTime = 0;
    s.omega = 0;
    s.doorOpen = 0;
    s.ejectProgress = 0;
    s.winnerId = null;
    setWinnerId(null);
    setPhase('spinning');
    return true;
  }, []);

  const resetToIdle = useCallback(() => {
    const s = stateRef.current;
    s.phase = 'idle';
    s.phaseTime = 0;
    s.omega = 0;
    s.doorOpen = 0;
    s.ejectProgress = 0;
    s.winnerId = null;
    setWinnerId(null);
    setPhase('idle');
  }, []);

  /** Advances the spin state machine by `dt` seconds inside `useFrame`. */
  const step = useCallback((dt: number) => {
    const s = stateRef.current;
    s.phaseTime += dt;

    if (s.phase === 'spinning') {
      const { maxOmega } = spinTiming;
      if (s.phaseTime < s.accelSec) {
        s.omega = maxOmega * easeInOutCubic(s.phaseTime / s.accelSec);
      } else {
        s.omega = maxOmega;
      }
      s.drumAngle += s.omega * dt;

      if (s.phaseTime >= s.accelSec + s.cruiseSec) {
        const plan = planStop(s.drumAngle, s.omega, DOOR_STOP_ANGLE, s.minDecelSec);
        s.phase = 'stopping';
        s.phaseTime = 0;
        s.stopStartAngle = s.drumAngle;
        s.stopStartOmega = s.omega;
        s.stopDistance = plan.distance;
        s.stopDuration = plan.duration;
        setPhase('stopping');
      }
    } else if (s.phase === 'stopping') {
      const prog = stopProgress(s.stopStartOmega, s.stopDuration, s.phaseTime);
      s.drumAngle = s.stopStartAngle + prog.angle;
      s.omega = prog.omega;

      if (s.phaseTime >= s.stopDuration) {
        s.drumAngle = wrapAngle(DOOR_STOP_ANGLE);
        s.omega = 0;
        if (s.mode === 'shake') {
          s.phase = 'idle';
          s.phaseTime = 0;
          setPhase('idle');
        } else {
          const picked = onSelectRef.current();
          if (picked) {
            s.winnerId = picked;
            setWinnerId(picked);
            s.phase = 'ejecting';
            s.phaseTime = 0;
            setPhase('ejecting');
          } else {
            s.phase = 'idle';
            s.phaseTime = 0;
            setPhase('idle');
          }
        }
      }
    } else if (s.phase === 'ejecting') {
      // First 0.45s: swing door open; 0.25s..1.25s: winner ball emerges out toward camera.
      s.doorOpen = easeInOutCubic(Math.min(1, s.phaseTime / 0.45));
      s.ejectProgress = easeInOutCubic(Math.min(1, Math.max(0, (s.phaseTime - 0.22) / 1.05)));

      if (s.phaseTime >= 1.32) {
        s.doorOpen = 1;
        s.ejectProgress = 1;
        s.phase = 'revealed';
        s.phaseTime = 0;
        setPhase('revealed');
        if (s.winnerId) onRevealRef.current(s.winnerId);
      }
    } else if (s.phase === 'idle') {
      s.doorOpen = Math.max(0, s.doorOpen - dt * 3.5);
    }

    return s;
  }, []);

  return { phase, winnerId, stateRef, startSpin, startShake, resetToIdle, step };
}
