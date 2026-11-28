export type SiteModuleId = 'youtube' | (string & {});

export type RestrictionId = string;

export type RelatedVideosMode = 'all' | 'same-channel' | 'hidden';

export interface UnlockSettings {
  countdownSeconds: number;
  requireConfirmation: boolean;
  temporaryUnlockMinutes: number;
}

export type YouTubeSiteConfig = {
  enabled: boolean;
  redirectHomepage: boolean;
  hideHomeFeed: boolean;
  blockShorts: boolean;
  hideShortsUi: boolean;
  blockPlayables: boolean;
  hidePlayablesUi: boolean;
  blockExplore: boolean;
  hideExploreUi: boolean;
  blockedDiscoveryPaths: string[];
  relatedVideosMode: RelatedVideosMode;
  hideRecommendationMixes: boolean;
  disableAutoplay: boolean;
  hideEndScreens: boolean;
  hideComments: boolean;
  hideLiveChat: boolean;
  subscriptionsTitleFirst: boolean;
  subscriptionsListView: boolean;
  dimWatchedVideos: boolean;
  hideSubscriptionViewCounts: boolean;
  hideCollabVideos: boolean;
  hideWatchEngagement: boolean;
  hideChannelStats: boolean;
  cleanSearchResults: boolean;
};

export interface SiftSitesConfig {
  youtube: YouTubeSiteConfig;
  [siteId: string]: Record<string, unknown>;
}

export interface SiftConfig {
  schemaVersion: number;
  masterEnabled: boolean;
  unlock: UnlockSettings;
  sites: SiftSitesConfig;
}

export interface PartialConfigPatch {
  masterEnabled?: boolean;
  unlock?: Partial<UnlockSettings>;
  sites?: {
    youtube?: Partial<YouTubeSiteConfig>;
    [siteId: string]: Record<string, unknown> | undefined;
  };
}

export type ChallengePurpose =
  | 'temporary-unlock'
  | 'modify-config'
  | 'modify-unlock-settings';

export interface PendingChallenge {
  id: string;
  purpose: ChallengePurpose;
  requestedAt: number;
  readyAt: number;
  expiresAt: number;
  confirmationPhrase: string;
  phraseRequired: boolean;
  targetRestrictionIds?: RestrictionId[];
  pendingConfigPatch?: PartialConfigPatch;
  summary: string;
}

export interface ActiveTemporaryUnlock {
  id: string;
  restrictionIds: RestrictionId[];
  startedAt: number;
  expiresAt: number;
}

export interface UnlockState {
  pendingChallenge: PendingChallenge | null;
  activeUnlocks: ActiveTemporaryUnlock[];
}

export interface SiftPersistedState {
  config: SiftConfig;
  unlockState: UnlockState;
}

export interface EffectiveState {
  masterActive: boolean;
  restrictions: Record<RestrictionId, boolean>;
  activeUnlocks: ActiveTemporaryUnlock[];
  sites: SiftSitesConfig;
  relatedVideosMode: RelatedVideosMode;
  blockedDiscoveryPaths: string[];
}

export type NavigationDecision =
  | { action: 'allow' }
  | {
      action: 'redirect';
      targetUrl: string;
      restrictionId: RestrictionId;
    }
  | {
      action: 'block';
      restrictionId: RestrictionId;
      reason: string;
    };

export interface DnrRuleSpec {
  id: number;
  priority: number;
  regexFilter: string;
  redirectUrl?: string;
  extensionPath?: string;
}

export interface RestrictionSettingMeta {
  key: string;
  restrictionId?: RestrictionId;
  label: string;
  description: string;
  kind: 'boolean' | 'select' | 'path-list' | 'info';
  optional?: boolean;
  options?: Array<{ value: string; label: string }>;
}

export interface RestrictionGroupDefinition {
  id: string;
  title: string;
  description: string;
  preservedNote?: string;
  settings: RestrictionSettingMeta[];
}

export interface BrowserCapabilities {
  browserFamily: 'chromium' | 'firefox' | 'unknown';
  manifestVersion: number;
  hasDeclarativeNetRequest: boolean;
  hasAlarms: boolean;
  hasStorage: boolean;
  hasYouTubeHostPermission: boolean;
  userAgent: string;
}
