import type { SiteModuleId } from '../core/types';
import { type SiteModule, youtubeModule } from './youtube';

export const SITE_MODULES: readonly SiteModule[] = [youtubeModule];

export function getAllSiteModules(): readonly SiteModule[] {
  return SITE_MODULES;
}

export function getSiteModule(id: SiteModuleId): SiteModule | undefined {
  return SITE_MODULES.find((mod) => mod.id === id);
}

export function findModuleForUrl(url: URL): SiteModule | undefined {
  return SITE_MODULES.find((mod) => mod.matchesHost(url.hostname));
}
