import { Platform } from 'react-native';

/** Palette derived from the WOLM Talisay brand image (images/wolm1.png). */
export const colors = {
  bgDeep: '#1E1A17',
  bgSurface: '#2B2521',
  bgElevated: '#3A322C',
  smoke: '#6B655E',
  smokeLight: '#9C958C',
  copper: '#9A4E1F',
  copperDark: '#6E3414',
  copperLight: '#C8693A',
  amber: '#E8954A',
  gold: '#F2B66D',
  ivory: '#F5EFE6',
  danger: '#C2483A',
  overlay: 'rgba(20, 16, 13, 0.78)',
} as const;

/** Background gradient echoing the warm light streaks of the logo. */
export const backgroundGradient = ['#1E1A17', '#2E241E', '#4A2C1A', '#6E3414'] as const;

/** Colors used for the raffle balls inside the drum. */
export const ballColors = [
  '#E8954A',
  '#F2B66D',
  '#F5EFE6',
  '#C8693A',
  '#9C958C',
  '#B5562B',
  '#D9A066',
] as const;

export function ballColorFor(num: number): string {
  return ballColors[(Math.max(1, num) - 1) % ballColors.length];
}

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }),
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;
