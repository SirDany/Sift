// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { applyConfigPatch, normalizeConfig } from '@/core/config';
import { computeEffectiveState } from '@/core/restrictions';
import { applyYouTubeDomRestrictions, type AutoplayGuard } from '@/modules/youtube/dom';

describe('YouTube DOM restrictions', () => {
  const now = 1_700_000_000_000;

  it('hides Shorts shelves, Playables, and Explore without hiding Subscriptions or related videos', () => {
    document.body.innerHTML = `
      <ytd-guide-section-renderer id="subs-section">
        <ytd-guide-entry-renderer>
          <a href="/feed/subscriptions">Subscriptions</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="explore-section">
        <ytd-guide-entry-renderer>
          <a href="/feed/trending">Trending</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-reel-shelf-renderer id="shorts-shelf">
        <a href="/shorts/abc">Short</a>
      </ytd-reel-shelf-renderer>
      <ytd-rich-shelf-renderer id="playables-shelf">
        <a href="/playables">Playables</a>
      </ytd-rich-shelf-renderer>
      <ytd-rich-item-renderer id="regular-video">
        <a href="/watch?v=123">Normal Video</a>
      </ytd-rich-item-renderer>
      <div id="secondary">
        <div id="related">
          <ytd-compact-video-renderer id="related-1">
            <a href="/watch?v=456">Related</a>
          </ytd-compact-video-renderer>
        </div>
      </div>
    `;

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=123'),
      effective,
    );

    expect(document.getElementById('shorts-shelf')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(
      document.getElementById('playables-shelf')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(
      document.getElementById('explore-section')?.getAttribute('data-sift-hidden'),
    ).toBe('true');

    // Subscriptions, normal videos, and related sidebar must stay untouched
    expect(
      document.getElementById('subs-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(
      document.getElementById('regular-video')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(document.getElementById('related-1')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
  });

  it('disables autoplay toggle on watch pages but leaves explicit playlists untouched', () => {
    document.body.innerHTML = `
      <button class="ytp-autonav-toggle-button" aria-checked="true"></button>
    `;
    const btn = document.querySelector('button.ytp-autonav-toggle-button')!;
    const clickSpy = vi.fn();
    btn.addEventListener('click', clickSpy);

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    // Explicit playlist -> must NOT toggle autoplay
    const playlistGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 };
    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc&list=PL999'),
      effective,
      playlistGuard,
    );
    expect(clickSpy).not.toHaveBeenCalled();

    // Standalone watch video -> clicks autoplay toggle
    const watchGuard: AutoplayGuard = { lastVideoKey: null, attemptsForVideo: 0 };
    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc'),
      effective,
      watchGuard,
    );
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('filters related videos by same-channel when configured and fails open when owner missing', () => {
    document.body.innerHTML = `
      <ytd-watch-metadata>
        <ytd-video-owner-renderer>
          <a href="/@ownerChannel">Owner</a>
        </ytd-video-owner-renderer>
      </ytd-watch-metadata>
      <div id="secondary">
        <div id="related">
          <ytd-compact-video-renderer id="same">
            <a href="/@ownerChannel">Owner</a>
          </ytd-compact-video-renderer>
          <ytd-compact-video-renderer id="other">
            <a href="/@someoneElse">Other</a>
          </ytd-compact-video-renderer>
        </div>
      </div>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { relatedVideosMode: 'same-channel' } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc'),
      effective,
    );

    expect(
      document.getElementById('same')?.hasAttribute('data-sift-related-filtered'),
    ).toBe(false);
    expect(
      document.getElementById('other')?.getAttribute('data-sift-related-filtered'),
    ).toBe('true');
  });

  it('hides sidebar Home button, modern Explore, and More from YouTube while preserving Subscriptions, You, Settings, and masthead logo', () => {
    document.body.innerHTML = `
      <ytd-masthead>
        <a id="logo" href="/">YouTube</a>
      </ytd-masthead>
      <ytd-mini-guide-renderer>
        <ytd-mini-guide-entry-renderer id="mini-home">
          <a href="/">Home</a>
        </ytd-mini-guide-entry-renderer>
        <ytd-mini-guide-entry-renderer id="mini-subs">
          <a href="/feed/subscriptions">Subscriptions</a>
        </ytd-mini-guide-entry-renderer>
      </ytd-mini-guide-renderer>
      <ytd-guide-section-renderer id="primary-section">
        <ytd-guide-entry-renderer id="sidebar-home">
          <a id="endpoint" href="/">Home</a>
        </ytd-guide-entry-renderer>
        <ytd-guide-entry-renderer id="sidebar-subs">
          <a id="endpoint" href="/feed/subscriptions">Subscriptions</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="you-section">
        <ytd-guide-entry-renderer>
          <a href="/feed/history">History</a>
        </ytd-guide-entry-renderer>
        <ytd-guide-entry-renderer>
          <a href="/feed/playlists">Playlists</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="modern-explore-section">
        <div id="guide-section-title">Entdecken</div>
        <ytd-guide-entry-renderer>
          <a href="/channel/UC-9-kyTW8ZkZNDHQJ6FgpwQ">Music</a>
        </ytd-guide-entry-renderer>
        <ytd-guide-entry-renderer>
          <a href="/podcasts">Podcasts</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="more-from-yt-section">
        <div id="guide-section-title">More from YouTube</div>
        <ytd-guide-entry-renderer>
          <a href="/premium">YouTube Premium</a>
        </ytd-guide-entry-renderer>
        <ytd-guide-entry-renderer>
          <a href="https://music.youtube.com/">YouTube Music</a>
        </ytd-guide-entry-renderer>
        <ytd-guide-entry-renderer>
          <a href="https://www.youtubekids.com/">YouTube Kids</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
      <ytd-guide-section-renderer id="settings-section">
        <ytd-guide-entry-renderer>
          <a href="/account">Settings</a>
        </ytd-guide-entry-renderer>
      </ytd-guide-section-renderer>
    `;

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      effective,
    );

    expect(document.getElementById('mini-home')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('sidebar-home')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(
      document.getElementById('modern-explore-section')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(
      document.getElementById('more-from-yt-section')?.getAttribute('data-sift-hidden'),
    ).toBe('true');

    // Protected entries and masthead logo must stay untouched
    expect(document.getElementById('logo')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('mini-subs')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('sidebar-subs')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(
      document.getElementById('primary-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(document.getElementById('you-section')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(
      document.getElementById('settings-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);

    // Disabling hideHomeFeed & hideExploreUi restores hidden markers cleanly
    const disabledCfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideHomeFeed: false, hideExploreUi: false } },
    });
    const disabledEffective = computeEffectiveState(
      disabledCfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );
    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      disabledEffective,
    );
    expect(document.getElementById('sidebar-home')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(
      document.getElementById('modern-explore-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(
      document.getElementById('more-from-yt-section')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
  });

  it('dims videos watched >=60%, hides subscription view counts, and filters collab videos', () => {
    document.body.innerHTML = `
      <ytd-browse page-subtype="subscriptions">
        <ytd-rich-item-renderer id="card-59">
          <ytd-thumbnail-overlay-resume-playback-renderer>
            <div id="progress" style="width: 59%"></div>
          </ytd-thumbnail-overlay-resume-playback-renderer>
          <ytd-channel-name><a href="/@simonandmartina">Simon and Martina</a></ytd-channel-name>
          <div id="metadata-line">
            <span class="inline-metadata-item" id="views-en">124K views</span>
            <span class="inline-metadata-item" id="sep-en">•</span>
            <span class="inline-metadata-item" id="date-en">2 hours ago</span>
          </div>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="card-60">
          <yt-thumbnail-overlay-progress-bar-view-model>
            <div class="ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment" style="width: 60%"></div>
          </yt-thumbnail-overlay-progress-bar-view-model>
          <ytd-channel-name><a href="/@creatorone">Creator One</a></ytd-channel-name>
          <div id="metadata-line">
            <span class="inline-metadata-item" id="views-de">45.231 Aufrufe</span>
            <span class="inline-metadata-item" id="date-de">vor 1 Tag</span>
          </div>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="card-92">
          <ytd-thumbnail-overlay-resume-playback-renderer>
            <div id="progress" style="width: 92%"></div>
          </ytd-thumbnail-overlay-resume-playback-renderer>
          <ytd-channel-name><a href="/@creatortwo">Creator Two</a></ytd-channel-name>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="collab-avatar-stack">
          <yt-avatar-stack-view-model></yt-avatar-stack-view-model>
          <ytd-channel-name><a href="/@subbed">Subbed</a></ytd-channel-name>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="collab-two-links">
          <ytd-channel-name>
            <a href="/@subbed">Subbed</a>
            <a href="/@guestcreator">Guest</a>
          </ytd-channel-name>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="collab-text">
          <div id="byline-container">CreatorA and 2 more</div>
        </ytd-rich-item-renderer>
      </ytd-browse>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: {
        youtube: {
          dimWatchedVideos: true,
          hideSubscriptionViewCounts: true,
          hideCollabVideos: true,
        },
      },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      effective,
    );

    expect(
      document.getElementById('card-59')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);
    expect(document.getElementById('card-60')?.getAttribute('data-sift-watched-dimmed')).toBe(
      'true',
    );
    expect(document.getElementById('card-92')?.getAttribute('data-sift-watched-dimmed')).toBe(
      'true',
    );

    // View counts + orphaned separator hidden, dates preserved
    expect(document.getElementById('views-en')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('sep-en')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('date-en')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('views-de')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('date-de')?.hasAttribute('data-sift-hidden')).toBe(false);

    // Collaborations hidden while normal single-channel "Simon and Martina" stays visible
    expect(document.getElementById('card-59')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(
      document.getElementById('collab-avatar-stack')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(
      document.getElementById('collab-two-links')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(document.getElementById('collab-text')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
  });

  it('hides watch-page views and like/dislike buttons while preserving upload date and Share button', () => {
    document.body.innerHTML = `
      <ytd-watch-metadata>
        <div id="info">
          <span id="watch-views">812K views</span>
          <span id="watch-sep">•</span>
          <span id="watch-date">Nov 20, 2026</span>
        </div>
        <div id="actions">
          <segmented-like-dislike-button-view-model id="like-dislike">Like / Dislike</segmented-like-dislike-button-view-model>
          <button id="share-btn">Share</button>
        </div>
      </ytd-watch-metadata>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideWatchEngagement: true } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc123'),
      effective,
    );

    expect(document.getElementById('watch-views')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('watch-sep')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('watch-date')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('like-dislike')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('share-btn')?.hasAttribute('data-sift-hidden')).toBe(false);
  });

  it('hides German, French, and nested modern ViewModel view counts across multiple browse containers', () => {
    document.body.innerHTML = `
      <ytd-browse page-subtype="subscriptions" hidden>
        <ytd-rich-item-renderer>
          <yt-content-metadata-view-model>
            <span id="stale-views">123 Aufrufe</span>
          </yt-content-metadata-view-model>
        </ytd-rich-item-renderer>
      </ytd-browse>

      <ytd-browse page-subtype="subscriptions">
        <ytd-rich-item-renderer>
          <yt-content-metadata-view-model>
            <div>
              <span id="de-outer"><span>542 Tsd. Aufrufe</span></span>
              <span id="de-sep">•</span>
              <span id="de-date"><span>vor 3 Stunden</span></span>
            </div>
          </yt-content-metadata-view-model>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer>
          <yt-lockup-metadata-view-model>
            <div>
              <span id="mio-views">1,2 Mio. Aufrufe</span>
              <span id="mio-sep">·</span>
              <span id="mio-date">vor 2 Tagen</span>
            </div>
            <div>
              <span id="fr-views">1,2 M de vues</span>
              <span id="nbsp-views">12\u202f345 Aufrufe</span>
              <span id="zero-views">Keine Aufrufe</span>
            </div>
          </yt-lockup-metadata-view-model>
        </ytd-rich-item-renderer>
      </ytd-browse>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideSubscriptionViewCounts: true } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      effective,
    );

    expect(document.getElementById('de-outer')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('de-sep')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('de-date')?.hasAttribute('data-sift-hidden')).toBe(false);

    expect(document.getElementById('mio-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('mio-sep')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('mio-date')?.hasAttribute('data-sift-hidden')).toBe(false);

    expect(document.getElementById('fr-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('nbsp-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('zero-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('stale-views')?.hasAttribute('data-sift-hidden')).toBe(false);
  });

  it('hides watch-page localized view counts, spacers, factoids, and tooltips while keeping upload date', () => {
    document.body.innerHTML = `
      <ytd-watch-metadata>
        <ytd-watch-info-text>
          <div id="info">
            <span id="w-de-views">1,2 Mio. Aufrufe</span>
            <span id="w-spacer">  </span>
            <span id="w-de-date">25.11.2026</span>
          </div>
          <tp-yt-paper-tooltip id="w-tooltip">1.234.567 Aufrufe</tp-yt-paper-tooltip>
        </ytd-watch-info-text>
        <view-count-factoid-renderer id="w-factoid">1.2M views</view-count-factoid-renderer>
      </ytd-watch-metadata>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideWatchEngagement: true } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=xyz'),
      effective,
    );

    expect(document.getElementById('w-de-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('w-spacer')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('w-tooltip')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('w-factoid')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('w-de-date')?.hasAttribute('data-sift-hidden')).toBe(false);
  });

  it('hides compact icon-only view counts (▷ 65K  3h ago) while preserving channel, verified badge, duration, and date', () => {
    document.body.innerHTML = `
      <ytd-browse page-subtype="subscriptions">
        <ytd-rich-item-renderer id="compact-wrapped">
          <ytd-thumbnail>
            <ytd-thumbnail-overlay-time-status-renderer>
              <span id="dur-1">12:34</span>
            </ytd-thumbnail-overlay-time-status-renderer>
          </ytd-thumbnail>
          <yt-lockup-metadata-view-model>
            <h3><a id="title-1" href="/watch?v=1">I Woke Up at 5am for Japan's Biggest Morning Market</a></h3>
            <yt-content-metadata-view-model>
              <div>
                <a id="chan-1" href="/@abroadinjapan">Abroad in Japan</a>
                <ytd-badge-supported-renderer id="verified-1" aria-label="Verified"><svg></svg></ytd-badge-supported-renderer>
                <span id="views-wrap-1"><svg></svg><span>65K</span></span>
                <span id="time-1">3h ago</span>
              </div>
            </yt-content-metadata-view-model>
          </yt-lockup-metadata-view-model>
        </ytd-rich-item-renderer>

        <ytd-rich-item-renderer id="compact-sibling">
          <yt-lockup-metadata-view-model>
            <h3><a id="title-2" href="/watch?v=2">Another Video 100</a></h3>
            <yt-content-metadata-view-model>
              <div>
                <span id="chan-2">Channel Two</span>
                <span id="verified-2" aria-label="Verified"><svg></svg></span>
                <yt-icon id="play-icon-2"><svg></svg></yt-icon>
                <span id="views-num-2">65K</span>
                <span id="time-2">3h ago</span>
              </div>
            </yt-content-metadata-view-model>
          </yt-lockup-metadata-view-model>
        </ytd-rich-item-renderer>
      </ytd-browse>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideSubscriptionViewCounts: true } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      effective,
    );

    // Variant A: wrapped icon + number hidden together
    expect(document.getElementById('views-wrap-1')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('chan-1')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('verified-1')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('time-1')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('dur-1')?.hasAttribute('data-sift-hidden')).toBe(false);

    // Variant B: sibling play icon + number both hidden; verified badge + title + time untouched
    expect(document.getElementById('play-icon-2')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('views-num-2')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('verified-2')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('chan-2')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('time-2')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('title-2')?.hasAttribute('data-sift-hidden')).toBe(false);
  });

  it('hides exact 2026 YouTube ytContentMetadataViewModel view counter while keeping channel, verified icon, and time', () => {
    document.body.innerHTML = `
      <div class="ytLockupMetadataViewModelTextContainer">
        <h3 class="ytLockupMetadataViewModelHeadingReset" title="I Woke Up at 5am for Japan's Biggest Morning Market">
          <a href="/watch?v=g-gIX8qD8Xc&amp;t=13s" class="ytLockupMetadataViewModelTitle" aria-label="I Woke Up at 5am for Japan's Biggest Morning Market 18 minutes">
            <span class="ytAttributedStringHost ytAttributedStringWhiteSpacePreWrap" dir="auto" role="text">I Woke Up at 5am for Japan's Biggest Morning Market</span>
          </a>
        </h3>
        <div class="ytLockupMetadataViewModelMetadata">
          <yt-content-metadata-view-model class="ytContentMetadataViewModelHost ytContentMetadataViewModelMediumText">
            <div class="ytContentMetadataViewModelMetadataRow" role="group">
              <span class="ytAttributedStringHost ytContentMetadataViewModelMetadataText ytAttributedStringWhiteSpacePreWrap ytAttributedStringLinkInheritColor" dir="auto">
                <span dir="auto" style="font-weight: 400;">
                  <a id="exact-channel" class="ytAttributedStringLink ytAttributedStringLinkCallToActionColor ytAttributedStringLinkInheritColor" href="/@AbroadinJapan" tabindex="0">Abroad in Japan</a>
                </span>
              </span>
              <span id="exact-verified" class="ytIconWrapperHost ytContentMetadataViewModelIcon" aria-label="Verified" style="width: 14px; height: 14px;">
                <span class="yt-icon-shape ytSpecIconShapeHost"><div><svg></svg></div></span>
              </span>
              <span id="exact-delim-1" aria-hidden="true" class="ytContentMetadataViewModelDelimiter"> </span>
              <span id="exact-leading-icon" class="ytIconWrapperHost ytContentMetadataViewModelLeadingIcon" style="width: 12px; height: 12px;">
                <span class="yt-icon-shape ytSpecIconShapeHost"><div><svg></svg></div></span>
              </span>
              <span id="exact-views" class="ytAttributedStringHost ytContentMetadataViewModelMetadataText ytAttributedStringWhiteSpacePreWrap ytAttributedStringLinkInheritColor" dir="auto" aria-label="68 thousand views" role="text">68K</span>
              <span id="exact-delim-2" aria-hidden="true" class="ytContentMetadataViewModelDelimiter"> </span>
              <span id="exact-time" class="ytAttributedStringHost ytContentMetadataViewModelMetadataText ytContentMetadataViewModelMetadataTextLastPart ytAttributedStringWhiteSpacePreWrap ytAttributedStringLinkInheritColor" dir="auto" aria-label="3 hours ago" role="text">3h ago</span>
            </div>
          </yt-content-metadata-view-model>
        </div>
      </div>
    `;

    const cfg = applyConfigPatch(normalizeConfig(undefined), {
      sites: { youtube: { hideSubscriptionViewCounts: true } },
    });
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/feed/subscriptions'),
      effective,
    );

    expect(
      document.getElementById('exact-leading-icon')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect((document.getElementById('exact-views') as HTMLElement | null)?.style.display).toBe(
      'none',
    );
    expect(document.getElementById('exact-views')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('exact-delim-2')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );

    expect(document.getElementById('exact-channel')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('exact-verified')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('exact-time')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
  });

  it('hides view counts globally across Watch #related, Search results, and Channel pages and cleans Search descriptions', () => {
    document.body.innerHTML = `
      <div id="secondary">
        <div id="related">
          <yt-lockup-view-model>
            <yt-lockup-metadata-view-model>
              <yt-content-metadata-view-model>
                <div class="ytContentMetadataViewModelMetadataRow">
                  <span id="rel-chan">Channel</span>
                  <span id="rel-icon" class="ytContentMetadataViewModelLeadingIcon"><svg></svg></span>
                  <span id="rel-views" aria-label="68 thousand views">68K</span>
                  <span id="rel-time">3h ago</span>
                </div>
              </yt-content-metadata-view-model>
            </yt-lockup-metadata-view-model>
          </yt-lockup-view-model>
        </div>
      </div>

      <ytd-search>
        <ytd-video-renderer id="search-card-watched">
          <ytd-thumbnail-overlay-resume-playback-renderer>
            <div id="progress" style="width: 75%"></div>
          </ytd-thumbnail-overlay-resume-playback-renderer>
          <div id="metadata-line">
            <span id="search-views">210K views</span>
            <span id="search-date">1 day ago</span>
          </div>
          <div class="metadata-snippet-container" id="search-desc">Clickbait summary text</div>
        </ytd-video-renderer>
      </ytd-search>
    `;

    const cfg = normalizeConfig(undefined);
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/watch?v=abc'),
      effective,
    );
    expect(document.getElementById('rel-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('rel-icon')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('rel-time')?.hasAttribute('data-sift-hidden')).toBe(false);

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/results?search_query=test'),
      effective,
    );
    expect(document.getElementById('search-views')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('search-date')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('search-desc')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(
      document.getElementById('search-card-watched')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
  });

  it('hides channel subscriber and stat counts everywhere except the About/Details modal', () => {
    document.body.innerHTML = `
      <ytd-watch-metadata>
        <div id="owner">
          <ytd-video-owner-renderer>
            <ytd-channel-name><a id="owner-name" href="/@creator">Creator</a></ytd-channel-name>
            <div id="owner-sub-count">1.4M subscribers</div>
          </ytd-video-owner-renderer>
        </div>
      </ytd-watch-metadata>

      <ytd-channel-renderer>
        <span id="subscribers">900K subscribers</span>
        <span id="metadata-separator">•</span>
        <span id="video-count">320 videos</span>
      </ytd-channel-renderer>

      <yt-page-header-renderer>
        <yt-content-metadata-view-model>
          <div>
            <span id="header-handle">@creator</span>
            <span id="header-sep-1">•</span>
            <span id="header-subs">1.4M subscribers</span>
            <span id="header-sep-2">•</span>
            <span id="header-videos">320 videos</span>
          </div>
        </yt-content-metadata-view-model>
      </yt-page-header-renderer>

      <tp-yt-paper-dialog>
        <ytd-about-channel-renderer>
          <span id="about-subs">1.4M subscribers</span>
          <span id="about-views">500M views</span>
        </ytd-about-channel-renderer>
      </tp-yt-paper-dialog>
    `;

    const cfg = normalizeConfig(undefined);
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/@creator'),
      effective,
    );

    expect(document.getElementById('owner-name')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('owner-sub-count')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('subscribers')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('video-count')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('header-handle')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('header-subs')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(document.getElementById('header-videos')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('about-subs')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('about-views')?.hasAttribute('data-sift-hidden')).toBe(false);
  });

  it('handles realistic YouTube Search results: channel stats inside a#main-link, chapters, lockup playlists, and Shorts lockups', () => {
    document.body.innerHTML = `
      <ytd-search>
        <ytd-item-section-renderer>
          <div id="contents">
            <ytd-channel-renderer id="search-chan">
              <div id="content-section">
                <div id="info-section">
                  <a id="main-link" href="/@creator">
                    <div id="info">
                      <ytd-channel-name><span id="search-chan-title">Creator</span></ytd-channel-name>
                      <div id="metadata">
                        <span id="search-chan-handle">@creator</span>
                        <span id="metadata-separator">•</span>
                        <span id="search-chan-subs">1.4M subscribers</span>
                      </div>
                      <div id="description">Channel bio clutter that should be hidden</div>
                    </div>
                  </a>
                </div>
              </div>
            </ytd-channel-renderer>

            <ytd-video-renderer id="search-video">
              <div id="dismissible">
                <a id="video-title" href="/watch?v=vid1">Video With Chapters</a>
                <div class="metadata-snippet-container" id="search-snippet">Snippet text</div>
                <a class="metadata-snippet-text-navigation" id="search-snippet-nav" href="/watch?v=vid1">Nav snippet</a>
                <div id="expandable-metadata">
                  <ytd-expandable-metadata-renderer id="search-chapters">Chapters list</ytd-expandable-metadata-renderer>
                </div>
              </div>
            </ytd-video-renderer>

            <yt-lockup-view-model id="search-playlist">
              <div>
                <a class="yt-lockup-view-model__content-image" href="/playlist?list=PL123">
                  <yt-collection-thumbnail-view-model>
                    <yt-thumbnail-view-model></yt-thumbnail-view-model>
                  </yt-collection-thumbnail-view-model>
                </a>
                <div class="yt-lockup-view-model__metadata">
                  <yt-lockup-metadata-view-model>
                    <h3><a class="yt-lockup-metadata-view-model__title" href="/playlist?list=PL123">Playlist Title</a></h3>
                    <div class="yt-lockup-metadata-view-model__description" id="playlist-desc">Playlist description</div>
                    <yt-content-metadata-view-model>
                      <div>
                        <a href="/watch?v=sample1"><span id="playlist-sample-title">100</span></a>
                        <span id="playlist-updated">Updated 2 days ago</span>
                      </div>
                    </yt-content-metadata-view-model>
                  </yt-lockup-metadata-view-model>
                </div>
              </div>
            </yt-lockup-view-model>

            <yt-lockup-view-model id="search-short-lockup">
              <div>
                <a href="/shorts/xyz">Short in Search</a>
              </div>
            </yt-lockup-view-model>

            <ytm-shorts-lockup-view-model id="search-ytm-short">
              <a href="/shorts/uvw">Shorts Card</a>
            </ytm-shorts-lockup-view-model>
          </div>
        </ytd-item-section-renderer>
      </ytd-search>
    `;

    const cfg = normalizeConfig(undefined);
    const effective = computeEffectiveState(
      cfg,
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/results?search_query=test'),
      effective,
    );

    // Channel card: @handle and main-link stay visible; subscriber count, separator, and description hidden
    expect(document.getElementById('main-link')?.hasAttribute('data-sift-hidden')).toBe(false);
    expect(document.getElementById('search-chan-title')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('search-chan-handle')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );
    expect(document.getElementById('metadata-separator')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('search-chan-subs')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('description')?.getAttribute('data-sift-hidden')).toBe('true');

    // Video card: snippets and expandable chapters hidden
    expect(document.getElementById('search-snippet')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('search-snippet-nav')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('expandable-metadata')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
    expect(document.getElementById('search-chapters')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );

    // Playlist lockup: description hidden, numeric preview video title "100" inside /watch link preserved
    expect(document.getElementById('playlist-desc')?.getAttribute('data-sift-hidden')).toBe('true');
    expect(
      document.getElementById('playlist-sample-title')?.hasAttribute('data-sift-hidden'),
    ).toBe(false);
    expect(document.getElementById('playlist-updated')?.hasAttribute('data-sift-hidden')).toBe(
      false,
    );

    // Shorts lockups in Search hidden
    expect(
      document.getElementById('search-short-lockup')?.getAttribute('data-sift-hidden'),
    ).toBe('true');
    expect(document.getElementById('search-ytm-short')?.getAttribute('data-sift-hidden')).toBe(
      'true',
    );
  });

  it('dims watched search videos across progress width, scaleX, kebab-case BEM segments, and WATCHED status overlays without double-dimming', () => {
    document.body.innerHTML = `
      <ytd-search>
        <ytd-item-section-renderer>
          <div id="contents">
            <ytd-video-renderer id="search-progress-width">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-resume-playback-renderer>
                  <div id="progress" style="width: 75%"></div>
                </ytd-thumbnail-overlay-resume-playback-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-video-renderer id="search-progress-scalex">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-resume-playback-renderer>
                  <div id="progress" style="transform: scaleX(0.8)"></div>
                </ytd-thumbnail-overlay-resume-playback-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <yt-lockup-view-model id="search-kebab-bem">
              <thumbnail-overlay-progress-bar-view-model>
                <div class="yt-thumbnail-overlay-progress-bar-view-model__progress-bar-segment" style="width: 68%"></div>
              </thumbnail-overlay-progress-bar-view-model>
            </yt-lockup-view-model>

            <ytd-video-renderer id="search-watched-status">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-playback-status-renderer>WATCHED</ytd-thumbnail-overlay-playback-status-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-video-renderer id="search-hidden-status">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-playback-status-renderer hidden>WATCHED</ytd-thumbnail-overlay-playback-status-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-video-renderer id="search-empty-status">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-playback-status-renderer>   </ytd-thumbnail-overlay-playback-status-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-video-renderer id="search-under-threshold">
              <ytd-thumbnail>
                <ytd-thumbnail-overlay-resume-playback-renderer>
                  <div id="progress" style="width: 45%"></div>
                </ytd-thumbnail-overlay-resume-playback-renderer>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-rich-item-renderer id="nested-outer">
              <yt-lockup-view-model id="nested-inner">
                <yt-thumbnail-overlay-progress-bar-view-model>
                  <div class="ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment" style="width: 90%"></div>
                </yt-thumbnail-overlay-progress-bar-view-model>
              </yt-lockup-view-model>
            </ytd-rich-item-renderer>

            <ytd-video-renderer id="search-ytw-watched">
              <ytd-thumbnail>
                <div id="overlays">
                  <ytw-thumbnail-overlay-resume-playback-renderer class="ytwThumbnailOverlayResumePlaybackRendererHost">
                    <div class="ytwThumbnailOverlayResumePlaybackRendererThumbnailOverlayResumePlaybackProgress" style="width: 100%;"></div>
                  </ytw-thumbnail-overlay-resume-playback-renderer>
                </div>
              </ytd-thumbnail>
            </ytd-video-renderer>

            <ytd-video-renderer id="search-ytw-unwatched">
              <ytd-thumbnail>
                <div id="overlays">
                  <ytw-thumbnail-overlay-resume-playback-renderer class="ytwThumbnailOverlayResumePlaybackRendererHost">
                    <div class="ytwThumbnailOverlayResumePlaybackRendererThumbnailOverlayResumePlaybackProgress" style="width: 40%;"></div>
                  </ytw-thumbnail-overlay-resume-playback-renderer>
                </div>
              </ytd-thumbnail>
            </ytd-video-renderer>
          </div>
        </ytd-item-section-renderer>
      </ytd-search>
    `;

    const effective = computeEffectiveState(
      normalizeConfig(undefined),
      { pendingChallenge: null, activeUnlocks: [] },
      now,
    );

    applyYouTubeDomRestrictions(
      document,
      new URL('https://www.youtube.com/results?search_query=test'),
      effective,
    );

    expect(
      document.getElementById('search-progress-width')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
    expect(
      document.getElementById('search-progress-scalex')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
    expect(
      document.getElementById('search-kebab-bem')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
    expect(
      document.getElementById('search-watched-status')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');

    expect(
      document.getElementById('search-hidden-status')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);
    expect(
      document.getElementById('search-empty-status')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);
    expect(
      document.getElementById('search-under-threshold')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);

    expect(
      document.getElementById('nested-outer')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
    expect(
      document.getElementById('nested-inner')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);
    expect(
      document.getElementById('search-ytw-watched')?.getAttribute('data-sift-watched-dimmed'),
    ).toBe('true');
    expect(
      document.getElementById('search-ytw-unwatched')?.hasAttribute('data-sift-watched-dimmed'),
    ).toBe(false);
  });
});
