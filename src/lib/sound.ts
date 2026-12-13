// Native fallback (Web Audio implementation lives in sound.web.ts).

let muted = false;

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
}

export function unlockAudio(): void {}
export function playBallClack(_intensity = 0.7): void {}
export function playDoorLatch(): void {}
export function playWinnerFanfare(): void {}
