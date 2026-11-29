import { expect, test } from './fixtures';

const YT_BASE = 'https://www.youtube.com';

interface SwChromeApi {
  declarativeNetRequest: {
    getDynamicRules: () => Promise<Array<{ id: number }>>;
  };
  storage: {
    local: {
      get: (key: string) => Promise<Record<string, unknown>>;
      set: (items: Record<string, unknown>) => Promise<void>;
    };
  };
}

function htmlPage(body: string, title = 'YouTube'): string {
  return `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>${title}</title></head>
  <body>${body}</body>
</html>`;
}

async function mockYouTubeRoutes(
  context: Parameters<typeof test>[2] extends never
    ? never
    : import('@playwright/test').BrowserContext,
): Promise<void> {
  await context.route(`${YT_BASE}/**`, async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path === '/') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(
          `<ytd-browse page-subtype="home"><ytd-rich-grid-renderer>Home Feed</ytd-rich-grid-renderer></ytd-browse>`,
          'YouTube Home',
        ),
      });
      return;
    }

    if (path === '/feed/subscriptions') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(
          `
          <ytd-guide-section-renderer id="subs-nav">
            <ytd-guide-entry-renderer id="home-nav-entry"><a href="/">Home</a></ytd-guide-entry-renderer>
            <ytd-guide-entry-renderer id="subs-nav-entry"><a href="/feed/subscriptions">Subscriptions</a></ytd-guide-entry-renderer>
          </ytd-guide-section-renderer>
          <ytd-guide-section-renderer id="explore-sidebar-section">
            <div id="guide-section-title">Explore</div>
            <ytd-guide-entry-renderer><a href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ">Music</a></ytd-guide-entry-renderer>
          </ytd-guide-section-renderer>
          <ytd-guide-section-renderer id="more-yt-sidebar-section">
            <div id="guide-section-title">More from YouTube</div>
            <ytd-guide-entry-renderer><a href="https://music.youtube.com/">YouTube Music</a></ytd-guide-entry-renderer>
          </ytd-guide-section-renderer>
          <ytd-reel-shelf-renderer id="shorts-shelf"><a href="/shorts/s1">Short</a></ytd-reel-shelf-renderer>
          <ytd-rich-item-renderer id="sub-video"><a href="/watch?v=sub1">Subscribed Video</a></ytd-rich-item-renderer>
          `,
          'Subscriptions - YouTube',
        ),
      });
      return;
    }

    if (path === '/results') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(
          `<ytd-video-renderer id="search-result"><a href="/watch?v=res1">TypeScript Result</a></ytd-video-renderer>`,
          'Search - YouTube',
        ),
      });
      return;
    }

    if (path === '/watch') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(
          `
          <main id="player">
            <button class="ytp-autonav-toggle-button" aria-checked="true" onclick="this.setAttribute('aria-checked','false')">Autoplay</button>
            <div class="ytp-ce-element" id="endscreen-card">End Screen</div>
          </main>
          <div id="secondary">
            <div id="related">
              <ytd-compact-video-renderer id="related-video"><a href="/watch?v=rel1">Related Video</a></ytd-compact-video-renderer>
            </div>
          </div>
          `,
          'Watch - YouTube',
        ),
      });
      return;
    }

    if (path.startsWith('/shorts')) {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(`<div id="shorts-player">Shorts Player</div>`, 'Shorts'),
      });
      return;
    }

    if (path.startsWith('/playables')) {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(`<div id="playables-hub">Playables</div>`, 'Playables'),
      });
      return;
    }

    if (path.startsWith('/feed/trending')) {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: htmlPage(`<div id="trending-hub">Trending</div>`, 'Trending'),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: htmlPage('<div>Other</div>'),
    });
  });
}

test.describe('Sift extension integration', () => {
  test('registers DNR rules, renders read-only popup, and exposes structured settings', async ({
    context,
    extensionId,
    serviceWorker,
  }) => {
    await expect
      .poll(async () => {
        const rules = await serviceWorker.evaluate(async () => {
          const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
          return await api.declarativeNetRequest.getDynamicRules();
        });
        return rules.length;
      })
      .toBeGreaterThanOrEqual(5);

    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(popup.locator('#status-badge')).toHaveText('Active');
    await expect(popup.locator('#restriction-count')).toContainText('16 / 16 active');
    await expect(popup.locator('#popup-mascot [data-sift-mascot="munching"]')).toBeVisible();
    await expect(popup.locator('#open-settings')).toBeVisible();
    // Ensure there is no quick disable switch in the popup
    await expect(popup.locator('input[type="checkbox"]')).toHaveCount(0);

    const options = await context.newPage();
    await options.goto(`chrome-extension://${extensionId}/options.html`);
    await expect(options.locator('#global-status-pill')).toHaveText('Protection Active');
    await expect(options.locator('#options-mascot [data-sift-mascot="snuffling"]')).toBeVisible();
    await expect(options.locator('[data-module-id="youtube"]')).toBeVisible();
    await expect(options.locator('[data-group-id="subscriptions"]')).toContainText('Preserved');
    await expect(options.locator('[data-group-id="search"]')).toContainText('Preserved');

    const onboarding = await context.newPage();
    await onboarding.goto(`chrome-extension://${extensionId}/onboarding.html`);
    await expect(
      onboarding.locator('#onboarding-mascot [data-sift-mascot="curious"]'),
    ).toBeVisible();
    await expect(onboarding.locator('[data-pillar="devours"]')).toBeVisible();
    await expect(onboarding.locator('[data-pillar="preserves"]')).toBeVisible();
    await expect(onboarding.locator('[data-pillar="friction"]')).toBeVisible();
  });

  test('persists unlock countdown across page reopen and restores restrictions on re-lock', async ({
    context,
    extensionId,
    serviceWorker,
  }) => {
    const options = await context.newPage();
    await options.goto(`chrome-extension://${extensionId}/options.html`);

    // Start a default 60s challenge for Shorts
    await options.selectOption('#unlock-target-select', 'youtube.blockShorts');
    await options.click('#request-unlock-btn');
    await expect(options.locator('#challenge-banner')).toBeVisible();
    await expect(options.locator('#challenge-mascot [data-sift-mascot="waiting"]')).toBeVisible();
    await expect(options.locator('#challenge-submit')).toBeDisabled();

    // Close and reopen options page; countdown must still be active
    await options.close();
    const reopened = await context.newPage();
    await reopened.goto(`chrome-extension://${extensionId}/options.html`);
    await expect(reopened.locator('#challenge-banner')).toBeVisible();
    await expect(reopened.locator('#challenge-submit')).toBeDisabled();

    // Fast-forward pendingChallenge.readyAt in storage to verify full phrase verification & unlock
    const phrase = await reopened.locator('#challenge-phrase').innerText();
    await serviceWorker.evaluate(async () => {
      const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
      const data = await api.storage.local.get('sift:unlockState');
      const unlockState = data['sift:unlockState'] as {
        pendingChallenge: { readyAt: number };
      };
      unlockState.pendingChallenge.readyAt = Date.now() - 1000;
      await api.storage.local.set({ 'sift:unlockState': unlockState });
    });

    await reopened.reload();
    await expect(reopened.locator('#challenge-submit')).toBeEnabled();
    await reopened.fill('#challenge-input', phrase);
    await reopened.click('#challenge-submit');

    await expect(reopened.locator('#active-unlocks-banner')).toBeVisible();
    await expect(reopened.locator('#unlocks-mascot [data-sift-mascot="hungry"]')).toBeVisible();
    await expect(reopened.locator('#options-mascot [data-sift-mascot="hungry"]')).toBeVisible();
    await expect(reopened.locator('#global-status-pill')).toHaveText(
      'Temporary Unlock Active',
    );

    // Immediate re-lock works without friction
    await reopened.click('#relock-all-btn');
    await expect(reopened.locator('#active-unlocks-banner')).toBeHidden();
    await expect(reopened.locator('#options-mascot [data-sift-mascot="snuffling"]')).toBeVisible();
    await expect(reopened.locator('#global-status-pill')).toHaveText('Protection Active');
  });

  test('redirects homepage, blocks distractions, preserves intentional views, and handles SPA + unlock', async ({
    context,
    extensionId,
    serviceWorker,
  }) => {
    await mockYouTubeRoutes(context);
    const page = await context.newPage();

    // 1. Homepage redirects to Subscriptions
    await Promise.all([
      page.waitForURL(`${YT_BASE}/feed/subscriptions`),
      page.goto(`${YT_BASE}/`).catch(() => {}),
    ]);
    await expect(page.locator('#sub-video')).toBeVisible();
    await expect(page.locator('#subs-nav-entry')).toBeVisible();
    await expect(page.locator('#home-nav-entry')).toBeHidden();
    await expect(page.locator('#explore-sidebar-section')).toBeHidden();
    await expect(page.locator('#more-yt-sidebar-section')).toBeHidden();
    await expect(page.locator('#shorts-shelf')).toBeHidden();

    // 2. Search works normally
    await page.goto(`${YT_BASE}/results?search_query=typescript`);
    await expect(page.locator('#search-result')).toBeVisible();

    // 3. Watch page preserves related videos, hides end screens, disables autoplay
    await page.goto(`${YT_BASE}/watch?v=dQw4w9WgXcQ`);
    await expect(page.locator('#related-video')).toBeVisible();
    await expect(page.locator('#endscreen-card')).toBeHidden();
    await expect(page.locator('.ytp-autonav-toggle-button')).toHaveAttribute(
      'aria-checked',
      'false',
    );

    // 4. Direct Shorts, Playables, Trending URLs redirect to blocked.html
    const blockedUrlRegex = new RegExp(`chrome-extension://${extensionId}/blocked\\.html`);
    await Promise.all([
      page.waitForURL(blockedUrlRegex),
      page.goto(`${YT_BASE}/shorts/abc123`).catch(() => {}),
    ]);
    await expect(page.locator('#heading')).toContainText('Shorts');
    await expect(page.locator('#blocked-mascot [data-sift-mascot="feasting"]')).toBeVisible();

    await Promise.all([
      page.waitForURL(blockedUrlRegex),
      page.goto(`${YT_BASE}/playables`).catch(() => {}),
    ]);
    await expect(page.locator('#heading')).toContainText('Playables');

    await Promise.all([
      page.waitForURL(blockedUrlRegex),
      page.goto(`${YT_BASE}/feed/trending`).catch(() => {}),
    ]);
    await expect(page.locator('#heading')).toContainText('Trending');

    // 5. SPA transition from Subscriptions -> Shorts redirects to blocked.html
    await page.goto(`${YT_BASE}/feed/subscriptions`);
    await page.evaluate(() => {
      history.pushState({}, '', '/shorts/spa123');
      window.dispatchEvent(new Event('yt-navigate-finish'));
    });
    await expect(page).toHaveURL(blockedUrlRegex);

    // 6. Temporary unlock allows Shorts, then re-lock blocks it again
    await serviceWorker.evaluate(async () => {
      const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
      const now = Date.now();
      await api.storage.local.set({
        'sift:unlockState': {
          pendingChallenge: null,
          activeUnlocks: [
            {
              id: 'e2e_unlock',
              restrictionIds: ['youtube.blockShorts'],
              startedAt: now,
              expiresAt: now + 60_000,
            },
          ],
        },
      });
    });

    await expect
      .poll(async () => {
        const rules = await serviceWorker.evaluate(async () => {
          const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
          return await api.declarativeNetRequest.getDynamicRules();
        });
        return rules.length;
      })
      .toBe(4);

    await page.goto(`${YT_BASE}/shorts/abc123`);
    await expect(page.locator('#shorts-player')).toBeVisible();

    await serviceWorker.evaluate(async () => {
      const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
      await api.storage.local.set({
        'sift:unlockState': { pendingChallenge: null, activeUnlocks: [] },
      });
    });

    await expect
      .poll(async () => {
        const rules = await serviceWorker.evaluate(async () => {
          const api = (globalThis as unknown as { chrome: SwChromeApi }).chrome;
          return await api.declarativeNetRequest.getDynamicRules();
        });
        return rules.length;
      })
      .toBe(5);

    await Promise.all([
      page.waitForURL(blockedUrlRegex),
      page.goto(`${YT_BASE}/shorts/abc123`).catch(() => {}),
    ]);
    await expect(page.locator('#heading')).toContainText('Shorts');
    await expect(page.locator('#blocked-mascot [data-sift-mascot="feasting"]')).toBeVisible();
  });

  test('applies default-on v0.3.0 metrics/layout rules, allows toggling List view freely, and cleans Search/Channel/Watch', async ({
    context,
    extensionId,
  }) => {
    await context.route(`${YT_BASE}/**`, async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/feed/subscriptions') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: htmlPage(
            `
            <ytd-browse page-subtype="subscriptions">
              <ytd-rich-item-renderer id="watched-card">
                <ytd-thumbnail-overlay-resume-playback-renderer>
                  <div id="progress" style="width: 65%"></div>
                </ytd-thumbnail-overlay-resume-playback-renderer>
                <ytd-channel-name><a href="/@subchannel">Sub Channel</a></ytd-channel-name>
                <yt-content-metadata-view-model>
                  <div class="ytContentMetadataViewModelMetadataRow" role="group">
                    <span class="ytIconWrapperHost ytContentMetadataViewModelLeadingIcon" id="sub-leading-icon"><svg></svg></span>
                    <span class="ytContentMetadataViewModelMetadataText" id="sub-views" aria-label="68 thousand views">68K</span>
                    <span class="ytContentMetadataViewModelDelimiter" id="sub-delim"> </span>
                    <span class="ytContentMetadataViewModelMetadataText" id="sub-date">3 hours ago</span>
                  </div>
                </yt-content-metadata-view-model>
              </ytd-rich-item-renderer>

              <ytd-rich-item-renderer id="unwatched-card">
                <ytd-thumbnail-overlay-resume-playback-renderer>
                  <div id="progress" style="width: 30%"></div>
                </ytd-thumbnail-overlay-resume-playback-renderer>
                <ytd-channel-name><a href="/@subchannel">Sub Channel</a></ytd-channel-name>
              </ytd-rich-item-renderer>

              <ytd-rich-item-renderer id="collab-card">
                <yt-avatar-stack-view-model></yt-avatar-stack-view-model>
                <ytd-channel-name><a href="/@subchannel">Sub Channel</a></ytd-channel-name>
              </ytd-rich-item-renderer>
            </ytd-browse>
            `,
            'Subscriptions',
          ),
        });
        return;
      }

      if (url.pathname === '/watch') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: htmlPage(
            `
            <ytd-watch-metadata>
              <div id="owner">
                <ytd-video-owner-renderer>
                  <ytd-channel-name><a id="watch-owner-name" href="/@creator">Creator</a></ytd-channel-name>
                  <div id="owner-sub-count">1.4M subscribers</div>
                </ytd-video-owner-renderer>
              </div>
              <div id="info">
                <span id="watch-views">540K views</span>
                <span id="watch-date">Nov 25, 2026</span>
              </div>
              <segmented-like-dislike-button-view-model id="watch-like-dislike">Like / Dislike</segmented-like-dislike-button-view-model>
              <button id="watch-share">Share</button>
            </ytd-watch-metadata>
            <div id="secondary">
              <div id="related">
                <yt-lockup-view-model>
                  <yt-content-metadata-view-model>
                    <div class="ytContentMetadataViewModelMetadataRow">
                      <span id="related-views" aria-label="19 thousand views">19K views</span>
                      <span id="related-date">1 day ago</span>
                    </div>
                  </yt-content-metadata-view-model>
                </yt-lockup-view-model>
              </div>
            </div>
            `,
            'Watch',
          ),
        });
        return;
      }

      if (url.pathname === '/results') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: htmlPage(
            `
            <ytd-search>
              <ytd-two-column-search-results-renderer>
                <div id="primary">
                  <ytd-section-list-renderer>
                    <ytd-item-section-renderer>
                      <div id="contents">
                        <ytd-channel-renderer id="search-channel-card">
                          <div id="content-section">
                            <div id="avatar-section">
                              <div id="avatar">
                                <yt-img-shadow width="136">
                                  <img id="search-chan-avatar-img" width="136" height="136" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
                                </yt-img-shadow>
                              </div>
                            </div>
                            <div id="info-section">
                              <a id="main-link" href="/@creator">
                                <div id="info">
                                  <ytd-channel-name><a id="search-chan-name" href="/@creator">Creator</a></ytd-channel-name>
                                  <div id="metadata">
                                    <span id="search-chan-handle">@creator</span>
                                    <span id="search-chan-sep">•</span>
                                    <span id="search-chan-subs">850K subscribers</span>
                                  </div>
                                  <div id="description">Channel bio clutter</div>
                                </div>
                              </a>
                            </div>
                          </div>
                        </ytd-channel-renderer>

                        <ytd-video-renderer id="search-video-1">
                          <div id="dismissible">
                            <ytd-thumbnail id="search-video-thumb">
                              Thumb
                              <ytd-thumbnail-overlay-resume-playback-renderer>
                                <div id="progress"></div>
                              </ytd-thumbnail-overlay-resume-playback-renderer>
                            </ytd-thumbnail>
                            <div class="text-wrapper">
                              <h3><a id="video-title" href="/watch?v=res1">Result Title</a></h3>
                              <div id="metadata-line">
                                <span id="search-views">120K views</span>
                                <span id="search-date">2 weeks ago</span>
                              </div>
                              <ytd-badge-supported-renderer class="badges">
                                <div class="badge badge-style-type-simple" id="search-badge-new">New</div>
                                <div class="badge badge-style-type-simple" id="search-badge-4k">4K</div>
                              </ytd-badge-supported-renderer>
                              <div class="metadata-snippet-container" id="search-desc">Hidden description snippet</div>
                              <div id="expandable-metadata">Chapters</div>
                            </div>
                          </div>
                        </ytd-video-renderer>

                        <yt-lockup-view-model id="search-playlist-lockup">
                          <div>
                            <a class="yt-lockup-view-model__content-image" id="search-lockup-media" href="/playlist?list=PL123">
                              <yt-collection-thumbnail-view-model id="search-lockup-collection">
                                <yt-thumbnail-view-model id="search-lockup-inner-thumb">Playlist Thumb</yt-thumbnail-view-model>
                              </yt-collection-thumbnail-view-model>
                            </a>
                            <div class="yt-lockup-view-model__metadata">
                              <yt-lockup-metadata-view-model>
                                <h3><a id="search-lockup-title" class="yt-lockup-metadata-view-model__title" href="/playlist?list=PL123">Modern Playlist</a></h3>
                                <div class="yt-lockup-metadata-view-model__description" id="search-lockup-desc">Hidden playlist description</div>
                              </yt-lockup-metadata-view-model>
                            </div>
                          </div>
                        </yt-lockup-view-model>

                        <ytd-playlist-renderer id="search-legacy-playlist">
                          <ytd-playlist-thumbnail id="search-legacy-thumb">Legacy Thumb</ytd-playlist-thumbnail>
                          <div id="content">
                            <h3><a id="search-legacy-title" href="/playlist?list=PL456">Legacy Playlist</a></h3>
                          </div>
                        </ytd-playlist-renderer>

                        <ytd-shelf-renderer id="search-shelf">
                          <ytd-vertical-list-renderer>
                            <div id="items">
                              <ytd-video-renderer id="search-shelf-video">
                                <div id="dismissible">
                                  <ytd-thumbnail id="search-shelf-thumb">
                                    Shelf Thumb
                                    <ytd-thumbnail-overlay-playback-status-renderer>WATCHED</ytd-thumbnail-overlay-playback-status-renderer>
                                  </ytd-thumbnail>
                                  <div class="text-wrapper">
                                    <h3><a id="video-title" href="/watch?v=shelf1">Shelf Video</a></h3>
                                    <ytd-badge-supported-renderer class="badges">
                                      <div class="badge badge-style-type-live-now-alternate" id="search-badge-live">LIVE</div>
                                    </ytd-badge-supported-renderer>
                                  </div>
                                </div>
                              </ytd-video-renderer>
                              <ytd-video-renderer id="search-ytw-video">
                                <div id="dismissible">
                                  <ytd-thumbnail id="search-ytw-thumb">
                                    YTW Thumb
                                    <div id="overlays">
                                      <ytw-thumbnail-overlay-resume-playback-renderer class="ytwThumbnailOverlayResumePlaybackRendererHost">
                                        <div class="ytwThumbnailOverlayResumePlaybackRendererThumbnailOverlayResumePlaybackProgress" style="width: 100%;"></div>
                                      </ytw-thumbnail-overlay-resume-playback-renderer>
                                    </div>
                                  </ytd-thumbnail>
                                  <div class="text-wrapper">
                                    <h3><a id="video-title" href="/watch?v=ytw1">Watched YTW Video</a></h3>
                                  </div>
                                </div>
                              </ytd-video-renderer>
                            </div>
                          </ytd-vertical-list-renderer>
                        </ytd-shelf-renderer>

                        <ytd-movie-renderer id="search-movie">
                          <div id="description-text">Movie plot description</div>
                        </ytd-movie-renderer>
                      </div>
                    </ytd-item-section-renderer>
                  </ytd-section-list-renderer>
                </div>
                <div id="secondary">
                  <ytd-secondary-search-container-renderer>
                    <ytd-video-renderer id="search-secondary-video">
                      <div id="dismissible">
                        <ytd-thumbnail id="search-secondary-thumb">Secondary Thumb</ytd-thumbnail>
                        <div class="text-wrapper">
                          <h3><a id="video-title" href="/watch?v=sec1">Secondary Video</a></h3>
                        </div>
                      </div>
                    </ytd-video-renderer>
                  </ytd-secondary-search-container-renderer>
                </div>
              </ytd-two-column-search-results-renderer>
            </ytd-search>
            `,
            'Search - YouTube',
          ),
        });
        return;
      }

      if (url.pathname === '/@creator') {
        await route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: htmlPage(
            `
            <ytd-browse page-subtype="channels">
              <yt-page-header-renderer>
                <yt-content-metadata-view-model>
                  <div>
                    <span id="chan-handle">@creator</span>
                    <span id="chan-subs">1.4M subscribers</span>
                    <span id="chan-videos">420 videos</span>
                  </div>
                </yt-content-metadata-view-model>
              </yt-page-header-renderer>
              <ytd-rich-item-renderer>
                <div id="metadata-line">
                  <span id="chan-video-views">45K views</span>
                  <span id="chan-video-date">5 days ago</span>
                </div>
              </ytd-rich-item-renderer>
              <tp-yt-paper-dialog>
                <ytd-about-channel-renderer>
                  <span id="about-modal-subs">1.4M subscribers</span>
                </ytd-about-channel-renderer>
              </tp-yt-paper-dialog>
            </ytd-browse>
            `,
            'Creator - YouTube',
          ),
        });
        return;
      }

      await route.fulfill({ status: 200, contentType: 'text/html', body: htmlPage('') });
    });

    const options = await context.newPage();
    await options.goto(`chrome-extension://${extensionId}/options.html`);

    // All new v0.3.0 switches start ON by default, except subscriptionsListView
    for (const key of [
      'subscriptionsTitleFirst',
      'dimWatchedVideos',
      'hideSubscriptionViewCounts',
      'hideCollabVideos',
      'hideWatchEngagement',
      'hideChannelStats',
      'cleanSearchResults',
    ]) {
      await expect(options.locator(`input[data-setting-key="${key}"]`)).toBeChecked();
    }
    await expect(
      options.locator('input[data-setting-key="subscriptionsListView"]'),
    ).not.toBeChecked();

    // Pure layout toggle (List View) switches ON -> OFF -> ON immediately with zero challenge
    const listSwitch = options.locator('label.switch:has(input[data-setting-key="subscriptionsListView"])');
    await listSwitch.scrollIntoViewIfNeeded();
    await listSwitch.click();
    await expect(options.locator('input[data-setting-key="subscriptionsListView"]')).toBeChecked();
    await listSwitch.click();
    await expect(options.locator('input[data-setting-key="subscriptionsListView"]')).not.toBeChecked();
    await expect(options.locator('#challenge-banner')).toBeHidden();
    await listSwitch.click();
    await expect(options.locator('input[data-setting-key="subscriptionsListView"]')).toBeChecked();

    const page = await context.newPage();
    await page.goto(`${YT_BASE}/feed/subscriptions`);

    await expect(page.locator('html')).toHaveAttribute('data-sift-yt-subs-list', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-sift-yt-subs-title-first', 'true');
    await expect(page.locator('#watched-card')).toHaveAttribute('data-sift-watched-dimmed', 'true');
    await expect(page.locator('#unwatched-card')).not.toHaveAttribute(
      'data-sift-watched-dimmed',
      'true',
    );
    await expect(page.locator('#sub-leading-icon')).toBeHidden();
    await expect(page.locator('#sub-views')).toBeHidden();
    await expect(page.locator('#sub-date')).toBeVisible();
    await expect(page.locator('#collab-card')).toBeHidden();
    await expect(page.locator('#unwatched-card')).toBeVisible();

    await page.goto(`${YT_BASE}/watch?v=test123`);
    await expect(page.locator('#watch-views')).toBeHidden();
    await expect(page.locator('#watch-like-dislike')).toBeHidden();
    await expect(page.locator('#owner-sub-count')).toBeHidden();
    await expect(page.locator('#related-views')).toBeHidden();
    await expect(page.locator('#watch-owner-name')).toBeVisible();
    await expect(page.locator('#watch-date')).toBeVisible();
    await expect(page.locator('#watch-share')).toBeVisible();
    await expect(page.locator('#related-date')).toBeVisible();

    await page.goto(`${YT_BASE}/results?search_query=test`);
    await expect(page.locator('html')).toHaveAttribute('data-sift-yt-clean-search', 'true');
    await expect(page.locator('#search-views')).toBeHidden();
    await expect(page.locator('#search-desc')).toBeHidden();
    await expect(page.locator('#expandable-metadata')).toBeHidden();
    await expect(page.locator('#search-chan-subs')).toBeHidden();
    await expect(page.locator('#description')).toBeHidden();
    await expect(page.locator('#search-lockup-desc')).toBeHidden();
    await expect(page.locator('#search-movie #description-text')).toBeHidden();
    await expect(page.locator('#search-badge-new')).toBeHidden();
    await expect(page.locator('#search-badge-4k')).toBeHidden();
    await expect(page.locator('#search-badge-live')).toBeVisible();
    await expect(page.locator('#search-chan-name')).toBeVisible();
    await expect(page.locator('#search-chan-handle')).toBeVisible();
    await expect(page.locator('#search-date')).toBeVisible();
    await expect(page.locator('#search-lockup-title')).toBeVisible();
    await expect(page.locator('#search-legacy-title')).toBeVisible();

    // Shelf video has WATCHED status overlay -> dimmed immediately; #search-ytw-video has ytw progress 100% -> dimmed immediately; #search-video-1 has empty #progress -> not dimmed yet
    await expect(page.locator('#search-shelf-video')).toHaveAttribute(
      'data-sift-watched-dimmed',
      'true',
    );
    await expect(page.locator('#search-ytw-video')).toHaveAttribute(
      'data-sift-watched-dimmed',
      'true',
    );
    await expect(page.locator('#search-ytw-video')).toHaveCSS('opacity', '0.42');
    await expect(page.locator('#search-video-1')).not.toHaveAttribute(
      'data-sift-watched-dimmed',
      'true',
    );

    // Simulate Polymer lazily setting #progress style.width = '85%' (pure attribute mutation)
    await page.evaluate(() => {
      const progress = document.querySelector('#search-video-1 #progress') as HTMLElement | null;
      if (progress) {
        progress.style.width = '85%';
      }
    });
    await expect(page.locator('#search-video-1')).toHaveAttribute(
      'data-sift-watched-dimmed',
      'true',
    );

    const searchAvatarStyles = await page.evaluate(() => {
      const avatarSection = document.querySelector('#search-channel-card #avatar-section');
      const avatarImg = document.getElementById('search-chan-avatar-img');
      return {
        sectionOverflow: avatarSection ? getComputedStyle(avatarSection).overflow : '',
        imgWidth: avatarImg ? getComputedStyle(avatarImg).width : '',
        imgHeight: avatarImg ? getComputedStyle(avatarImg).height : '',
      };
    });
    expect(searchAvatarStyles.sectionOverflow).toBe('hidden');
    expect(searchAvatarStyles.imgWidth).toBe('64px');
    expect(searchAvatarStyles.imgHeight).toBe('64px');

    // Verify List mode search layout CSS (currently subscriptionsListView is ON)
    const searchListStyles = await page.evaluate(() => {
      const contents = document.querySelector('ytd-search ytd-item-section-renderer > #contents');
      const shelfItems = document.querySelector('ytd-search ytd-shelf-renderer ytd-vertical-list-renderer > #items');
      const lockupMedia = document.getElementById('search-lockup-media');
      const lockupInner = document.getElementById('search-lockup-inner-thumb');
      const secondaryDismissible = document.querySelector('#search-secondary-video > #dismissible');
      return {
        contentsDisplay: contents ? getComputedStyle(contents).display : '',
        shelfItemsDisplay: shelfItems ? getComputedStyle(shelfItems).display : '',
        lockupMediaWidth: lockupMedia ? getComputedStyle(lockupMedia).width : '',
        lockupMediaMinWidth: lockupMedia ? getComputedStyle(lockupMedia).minWidth : '',
        lockupInnerMaxWidth: lockupInner ? getComputedStyle(lockupInner).maxWidth : '',
        secondaryFlexDir: secondaryDismissible ? getComputedStyle(secondaryDismissible).flexDirection : '',
      };
    });
    expect(searchListStyles.contentsDisplay).toBe('flex');
    expect(searchListStyles.shelfItemsDisplay).toBe('flex');
    expect(searchListStyles.lockupMediaWidth).toBe('150px');
    expect(searchListStyles.lockupMediaMinWidth).toBe('0px');
    expect(searchListStyles.lockupInnerMaxWidth).toBe('100%');
    expect(searchListStyles.secondaryFlexDir).not.toBe('row-reverse');

    // Switch List View OFF and verify Grid mode search layout CSS across all result types
    await listSwitch.click();
    await expect(page.locator('html')).not.toHaveAttribute('data-sift-yt-subs-list', 'true');

    const searchGridStyles = await page.evaluate(() => {
      const contents = document.querySelector('ytd-search ytd-item-section-renderer > #contents');
      const shelfItems = document.querySelector('ytd-search ytd-shelf-renderer ytd-vertical-list-renderer > #items');
      const chan = document.getElementById('search-channel-card');
      const shelf = document.getElementById('search-shelf');
      const movie = document.getElementById('search-movie');
      const videoThumb = document.getElementById('search-video-thumb');
      const lockupMedia = document.getElementById('search-lockup-media');
      const lockupInner = document.getElementById('search-lockup-inner-thumb');
      const legacyThumb = document.getElementById('search-legacy-thumb');
      const lockupRow = document.querySelector('#search-playlist-lockup > div');
      const secondaryContainer = document.querySelector('#secondary');
      return {
        contentsDisplay: contents ? getComputedStyle(contents).display : '',
        contentsAlignItems: contents ? getComputedStyle(contents).alignItems : '',
        shelfItemsDisplay: shelfItems ? getComputedStyle(shelfItems).display : '',
        chanGridColumn: chan ? getComputedStyle(chan).gridColumn : '',
        chanOrder: chan ? getComputedStyle(chan).order : '',
        shelfOrder: shelf ? getComputedStyle(shelf).order : '',
        movieGridColumn: movie ? getComputedStyle(movie).gridColumn : '',
        movieOrder: movie ? getComputedStyle(movie).order : '',
        videoThumbMinWidth: videoThumb ? getComputedStyle(videoThumb).minWidth : '',
        videoThumbMaxWidth: videoThumb ? getComputedStyle(videoThumb).maxWidth : '',
        lockupMediaMinWidth: lockupMedia ? getComputedStyle(lockupMedia).minWidth : '',
        lockupMediaMaxWidth: lockupMedia ? getComputedStyle(lockupMedia).maxWidth : '',
        lockupInnerMaxWidth: lockupInner ? getComputedStyle(lockupInner).maxWidth : '',
        legacyThumbMinWidth: legacyThumb ? getComputedStyle(legacyThumb).minWidth : '',
        lockupFlexDir: lockupRow ? getComputedStyle(lockupRow).flexDirection : '',
        secondaryDisplay: secondaryContainer ? getComputedStyle(secondaryContainer).display : '',
      };
    });
    expect(searchGridStyles.contentsDisplay).toBe('grid');
    expect(searchGridStyles.contentsAlignItems).toBe('stretch');
    expect(searchGridStyles.shelfItemsDisplay).toBe('grid');
    expect(searchGridStyles.chanGridColumn).toBe('1 / -1');
    expect(searchGridStyles.chanOrder).toBe('-2');
    expect(searchGridStyles.shelfOrder).toBe('2');
    expect(searchGridStyles.movieGridColumn).toBe('1 / -1');
    expect(searchGridStyles.movieOrder).toBe('2');
    expect(searchGridStyles.videoThumbMinWidth).toBe('0px');
    expect(searchGridStyles.videoThumbMaxWidth).toBe('100%');
    expect(searchGridStyles.lockupMediaMinWidth).toBe('0px');
    expect(searchGridStyles.lockupMediaMaxWidth).toBe('100%');
    expect(searchGridStyles.lockupInnerMaxWidth).toBe('100%');
    expect(searchGridStyles.legacyThumbMinWidth).toBe('0px');
    expect(searchGridStyles.lockupFlexDir).toBe('column-reverse');
    expect(searchGridStyles.secondaryDisplay).not.toBe('grid');

    await page.goto(`${YT_BASE}/@creator`);
    await expect(page.locator('html')).toHaveAttribute('data-sift-yt-page', 'channel');
    await expect(page.locator('#chan-subs')).toBeHidden();
    await expect(page.locator('#chan-videos')).toBeHidden();
    await expect(page.locator('#chan-video-views')).toBeHidden();
    await expect(page.locator('#chan-handle')).toBeVisible();
    await expect(page.locator('#chan-video-date')).toBeVisible();
    await expect(page.locator('#about-modal-subs')).toBeVisible();
  });
});
