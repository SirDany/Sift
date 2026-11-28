import { defineConfig } from 'wxt';

const YOUTUBE_HOST_PERMISSIONS = [
  '*://youtube.com/*',
  '*://www.youtube.com/*',
  '*://m.youtube.com/*',
];

export default defineConfig({
  srcDir: 'src',
  publicDir: 'public',
  manifest: ({ browser }) => ({
    name: 'Sift',
    version: '0.1.0',
    description:
      'Remove engagement-driven distractions and restore intentional browsing with deliberate unlock friction.',
    permissions: ['storage', 'alarms', 'declarativeNetRequestWithHostAccess'],
    host_permissions: YOUTUBE_HOST_PERMISSIONS,
    web_accessible_resources: [
      {
        resources: ['blocked.html', 'chunks/*', 'assets/*', 'icon/*'],
        matches: YOUTUBE_HOST_PERMISSIONS,
      },
    ],
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'sift@sirdany.dev',
              strict_min_version: '113.0',
              data_collection_permissions: {
                required: ['none'],
              },
            },
            gecko_android: {
              strict_min_version: '120.0',
            },
          },
        }
      : {}),
  }),
});
