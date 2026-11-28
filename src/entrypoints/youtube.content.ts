import { startYouTubeController } from '../modules/youtube/controller';

export default defineContentScript({
  matches: ['*://youtube.com/*', '*://www.youtube.com/*', '*://m.youtube.com/*'],
  runAt: 'document_start',
  main() {
    startYouTubeController();
  },
});
