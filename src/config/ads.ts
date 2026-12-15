/**
 * TechBySS centralized Adsterra configuration.
 * All article pages use the same AdSlot component, so future AI-generated posts
 * inherit these placements automatically through the shared article template.
 */
export const ADS = {
  enabled: true,
  provider: 'adsterra',
  slots: {
    homeTop: null,
    articleTop: 'banner',
    articleMiddle: null,
    articleBottom: 'native',
    sidebar: null,
    footer: null,
  },
} as const;
