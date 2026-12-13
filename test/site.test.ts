import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  AUTH_CONFIG,
  buildAuthorizeUrl,
  getAnonymousToken,
  tokensMatchActiveSite,
} from "../src/auth.js";
import {
  adoptSiteFromTokens,
  clearTokenSite,
  getActiveSite,
  getSiteConfig,
  normalizeSite,
  setSiteOverride,
} from "../src/site.js";
import { mapRecipeDetails, mapRecipeSummary } from "../src/mappers.js";
import {
  MemoryTokenStore,
  clearAnonymousTokenCache,
  loadTokens,
  setTokenStore,
} from "../src/auth.js";
import { TokensData } from "../src/types.js";

describe("site.ts", () => {
  let originalSiteEnv: string | undefined;
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalSiteEnv = process.env.APPIE_SITE;
    originalFetch = globalThis.fetch;
    delete process.env.APPIE_SITE;
    setSiteOverride(undefined);
    clearTokenSite();
    setTokenStore(null);
    clearAnonymousTokenCache();
  });

  afterEach(() => {
    if (originalSiteEnv === undefined) delete process.env.APPIE_SITE;
    else process.env.APPIE_SITE = originalSiteEnv;
    setSiteOverride(undefined);
    clearTokenSite();
    setTokenStore(null);
    clearAnonymousTokenCache();
    globalThis.fetch = originalFetch;
  });

  it("normalizes known site spellings and rejects unknown ones", () => {
    for (const value of ["be", "BE", " belgium ", "België", "ah.be"]) {
      assert.equal(normalizeSite(value), "be");
    }
    for (const value of ["nl", "NL", "netherlands", "Nederland", "ah.nl"]) {
      assert.equal(normalizeSite(value), "nl");
    }
    assert.equal(normalizeSite("de"), undefined);
    assert.equal(normalizeSite(""), undefined);
    assert.equal(normalizeSite(null), undefined);
  });

  it("defaults to the Belgian storefront", () => {
    assert.equal(getActiveSite(), "be");
    assert.equal(getSiteConfig().apiBase, "https://api.ah.be");
    assert.equal(getSiteConfig().application, "AHBEWEBSHOP");
    assert.equal(getSiteConfig().clientId, "appie-be-ios");
  });

  it("resolves site as flag > env > token file > be", () => {
    adoptSiteFromTokens("nl");
    assert.equal(getActiveSite(), "nl");

    process.env.APPIE_SITE = "be";
    assert.equal(getActiveSite(), "be");

    setSiteOverride("nl");
    assert.equal(getActiveSite(), "nl");

    adoptSiteFromTokens(undefined);
    setSiteOverride(undefined);
    delete process.env.APPIE_SITE;
    assert.equal(getActiveSite(), "be");
  });

  it("clears the remembered token site when tokens without one load", async () => {
    setTokenStore(new MemoryTokenStore({ access_token: "acc", site: "nl" }));
    await loadTokens();
    assert.equal(getActiveSite(), "nl");

    setTokenStore(new MemoryTokenStore({ access_token: "acc" }));
    await loadTokens();
    assert.equal(getActiveSite(), "be");
  });

  it("throws on an unknown --site value instead of falling back", () => {
    assert.throws(() => setSiteOverride("deutschland"), /Unknown Albert Heijn site/);
    assert.equal(getActiveSite(), "be");
  });

  it("exposes Belgian hosts, headers and client ID", () => {
    setSiteOverride("be");
    const config = getSiteConfig();
    assert.equal(config.apiBase, "https://api.ah.be");
    assert.equal(config.loginHost, "login.ah.be");
    assert.equal(config.websiteBase, "https://www.ah.be");
    assert.equal(config.application, "AHBEWEBSHOP");
    assert.equal(config.clientId, "appie-be-ios");
    assert.equal(config.locale, "nl-BE");

    assert.equal(AUTH_CONFIG.api_base, "https://api.ah.be");
    assert.equal(AUTH_CONFIG.application, "AHBEWEBSHOP");
    assert.equal(AUTH_CONFIG.client_id, "appie-be-ios");
    assert.equal(AUTH_CONFIG.locale, "nl-BE");
  });

  it("builds the Belgian OAuth authorize URL", () => {
    setSiteOverride("be");
    const url = new URL(buildAuthorizeUrl());
    assert.equal(url.hostname, "login.ah.be");
    assert.equal(url.searchParams.get("client_id"), "appie-be-ios");
    assert.equal(url.searchParams.get("redirect_uri"), "appie://login-exit");
  });

  it("mints Belgian anonymous tokens with the Belgian client ID", async () => {
    setSiteOverride("be");
    let seen: { url: string; body: any } | undefined;
    globalThis.fetch = (async (input: any, init?: any) => {
      seen = { url: String(input), body: JSON.parse(String(init?.body ?? "{}")) };
      return new Response(
        JSON.stringify({ access_token: "be-anon", expires_in: 3600 }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof globalThis.fetch;

    const tokens = await getAnonymousToken();
    assert.equal(tokens.access_token, "be-anon");
    assert.equal(seen?.url, "https://api.ah.be/mobile-auth/v1/auth/token/anonymous");
    assert.deepEqual(seen?.body, { clientId: "appie-be-ios" });
  });

  it("treats legacy tokens as Dutch and other-site tokens as foreign", () => {
    const legacy: TokensData = { access_token: "acc" };
    const dutch: TokensData = { access_token: "acc", site: "nl" };
    const belgian: TokensData = { access_token: "acc", site: "be" };

    assert.equal(tokensMatchActiveSite(legacy), false);
    assert.equal(tokensMatchActiveSite(dutch), false);
    assert.equal(tokensMatchActiveSite(belgian), true);

    setSiteOverride("nl");
    assert.equal(tokensMatchActiveSite(legacy), true);
    assert.equal(tokensMatchActiveSite(dutch), true);
    assert.equal(tokensMatchActiveSite(belgian), false);
  });

  it("builds recipe links for the active storefront", () => {
    const recipe = mapRecipeSummary({ id: 123, title: "Soep", slug: "soep" });
    assert.equal(recipe.url, "https://www.ah.be/allerhande/recept/R-R123/soep");

    setSiteOverride("nl");
    assert.equal(
      mapRecipeSummary({ id: 123, title: "Soep", slug: "soep" }).url,
      "https://www.ah.nl/allerhande/recept/R-R123/soep"
    );
    assert.equal(
      mapRecipeDetails({ href: "/allerhande/recept/R-R1/x", title: "x" }, 1).url,
      "https://www.ah.nl/allerhande/recept/R-R1/x"
    );
  });
});
