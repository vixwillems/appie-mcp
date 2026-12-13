/**
 * Albert Heijn runs two storefronts on the same mobile API, with different
 * hosts, application headers and OAuth client IDs:
 *
 *   nl — api.ah.nl / login.ah.nl / AHWEBSHOP  / appie-android
 *   be — api.ah.be / login.ah.be / AHBEWEBSHOP / appie-be-ios
 *
 * Belgium is the default; pass `--site nl` or set `APPIE_SITE=nl` for the
 * Dutch store.
 */
export type AhSite = "nl" | "be";

/** Storefront used when nothing else selects one. */
export const DEFAULT_SITE: AhSite = "be";

export interface SiteConfig {
  site: AhSite;
  apiBase: string;
  loginHost: string;
  websiteBase: string;
  application: string;
  clientId: string;
  clientName: string;
  clientVersion: string;
  locale: string;
}

const SITE_CONFIGS: Record<AhSite, SiteConfig> = {
  nl: {
    site: "nl",
    apiBase: "https://api.ah.nl",
    loginHost: "login.ah.nl",
    websiteBase: "https://www.ah.nl",
    application: "AHWEBSHOP",
    clientId: "appie-android",
    clientName: "Appie",
    clientVersion: "9.47.3",
    locale: "nl-NL",
  },
  be: {
    site: "be",
    apiBase: "https://api.ah.be",
    loginHost: "login.ah.be",
    websiteBase: "https://www.ah.be",
    application: "AHBEWEBSHOP",
    clientId: "appie-be-ios",
    clientName: "Appie",
    clientVersion: "9.47.3",
    locale: "nl-BE",
  },
};

/** Parse a site name (`nl`, `be`, `ah.nl`, `ah.be`, ...). */
export function normalizeSite(value?: string | null): AhSite | undefined {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return undefined;
  if (["be", "belgium", "belgie", "belgië", "ah.be"].includes(raw)) return "be";
  if (["nl", "netherlands", "nederland", "ah.nl"].includes(raw)) return "nl";
  return undefined;
}

let siteOverride: AhSite | undefined;
let tokenSite: AhSite | undefined;

/**
 * Set the explicit site from a CLI flag. Throws on an unknown value so a typo
 * cannot silently fall back to the default storefront.
 */
export function setSiteOverride(value?: string | null): void {
  if (value === undefined || value === null || value === "") {
    siteOverride = undefined;
    return;
  }
  const normalized = normalizeSite(value);
  if (!normalized) {
    throw new Error(`Unknown Albert Heijn site "${value}". Use "nl" or "be".`);
  }
  siteOverride = normalized;
}

/** Remember the site stored in a token file; explicit env/flags still win. */
export function adoptSiteFromTokens(value?: string | null): void {
  tokenSite = normalizeSite(value);
}

/** Test helper: forget a token-file site. */
export function clearTokenSite(): void {
  tokenSite = undefined;
}

/**
 * Resolve the active storefront. Precedence: explicit CLI flag, APPIE_SITE,
 * site persisted in the token file, then Belgium as the default storefront.
 */
export function getActiveSite(): AhSite {
  return siteOverride ?? normalizeSite(process.env.APPIE_SITE) ?? tokenSite ?? DEFAULT_SITE;
}

export function getSiteConfig(site: AhSite = getActiveSite()): SiteConfig {
  return SITE_CONFIGS[site];
}
