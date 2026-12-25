import { defineTheme } from '@astryxdesign/core/theme';

export const colorModes = ['light'];

/** Astryx's controls in the game's card stock. The colours themselves live in src/ui/tokens.css. */
export const naniTheme = defineTheme({
  name: 'nani',
  typography: {
    scale: { base: 17, ratio: 1.2 },
    body: { family: 'var(--font-body)' },
    heading: { family: 'var(--font-body)', weight: '700' },
    code: { family: 'var(--font-code)' },
  },
  radius: { base: 6, multiplier: 1 },
  tokens: {
    '--color-accent': '#f4d118', '--color-on-accent': '#14171c', '--color-text-accent': '#1660b8',
    '--color-background-body': '#f8f5ec', '--color-background-surface': '#fdfbf6', '--color-background-card': '#fdfbf6', '--color-background-popover': '#fdfbf6', '--color-background-muted': '#efeadc',
    '--color-text-primary': '#14171c', '--color-text-secondary': '#565b63',
    '--color-border': '#d9d4c4', '--color-border-control': '#7d7a70', '--color-border-emphasized': '#c9bfa3',
  },
  components: {
    button: {
      base: { borderRadius: 'var(--radius-stock)', fontWeight: '700', minHeight: '48px', boxShadow: 'inset 0 0 0 1px var(--color-rule), 0 var(--edge, 4px) 0 0 var(--color-edge)', backgroundColor: 'var(--color-card)', color: 'var(--color-ink)' },
      'variant:primary': { backgroundColor: 'var(--color-pear)', boxShadow: '0 var(--edge, 4px) 0 0 var(--color-pear-deep)' },
      'variant:ghost': { backgroundColor: 'transparent', boxShadow: 'none' },
    },
    dialog: { base: { borderRadius: 'var(--radius-card)', backgroundColor: 'var(--color-paper)' } },
    'segmented-control': { base: { borderRadius: 'var(--radius-stock)' } },
    'text-input': { base: { borderRadius: 'var(--radius-input)', minHeight: '52px' } },
  },
});
