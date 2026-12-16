/**
 * TechBySS centralized Adsterra configuration.
 * Change placement, responsive banner IDs/sizes or Native unit details here.
 * Shared article templates automatically use these settings for new articles.
 */
export const ADS = {
  enabled: true,
  provider: 'adsterra',
  banner: {
    desktopMinWidth: 820,
    desktop: {
      key: 'fda17c0dc1f66136a79b88eb517ecb84',
      src: 'https://bauval.org/22/fda17c0dc1f66136a79b88eb517ecb84',
      width: 728,
      height: 90,
    },
    mobile: {
      key: '47f419bd00d4d9e5f902c86a64983e62',
      src: 'https://bauval.org/22/47f419bd00d4d9e5f902c86a64983e62',
      width: 320,
      height: 50,
    },
  },
  native: {
    src: 'https://bauval.org/21/e115aaed31730008e87fffd38c5e3469',
    containerId: 'container-e115aaed31730008e87fffd38c5e3469',
  },
  slots: {
    homeTop: null,
    articleTop: 'banner',
    articleMiddle: null,
    articleBottom: 'native',
    sidebar: null,
    footer: null,
  },
} as const;
