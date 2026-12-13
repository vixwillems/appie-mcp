import { getTokensFilePath, loadTokens, loginCli, refreshTokens, tokensMatchActiveSite } from "./auth.js";
import { AhClient } from "./client.js";
import { getActiveSite, getSiteConfig } from "./site.js";

export async function showStatus(client: AhClient): Promise<void> {
  let tokens = await loadTokens();
  if (!tokens && (process.env.APPIE_REFRESH_TOKEN || process.env.AH_REFRESH_TOKEN)) {
    try {
      tokens = await refreshTokens();
    } catch (error: any) {
      console.error(`⚠️ Bootstrap from refresh token failed: ${error.message}`);
    }
  }

  console.log("=".repeat(60));
  console.log("📋 ALBERT HEIJN (APPIE) MCP STATUS");
  console.log("=".repeat(60));
  console.log(`Storefront:   ${getActiveSite()} (${getSiteConfig().apiBase})`);
  console.log(`Token storage: ${getTokensFilePath()}`);

  if (tokens && !tokensMatchActiveSite(tokens)) {
    console.log(
      `\n⚠️ The stored session belongs to ah.${tokens.site ?? "nl"}, but the active storefront ` +
        `is ah.${getActiveSite()}. It cannot be used here — run ` +
        `'appie-mcp login --site ${getActiveSite()}' to sign in to ah.${getActiveSite()}.`
    );
  } else if (tokens) {
    console.log(`Session site: ${tokens.site || "nl (legacy token file)"}`);
  }

  if (!tokens) {
    console.log("⚠️ No user session found. Operating in anonymous / public search mode.");
    console.log(
      `\nRun 'npx appie-mcp login --site ${getActiveSite()}' to connect your personal Albert Heijn account.`
    );
  } else {
    console.log(`Access Token:  ${tokens.access_token ? "✅ Present" : "❌ Missing"}`);
    console.log(`Refresh Token: ${tokens.refresh_token ? "✅ Active (Permanent)" : "❌ None"}`);
    console.log(`Last Saved:    ${tokens.saved_at || "Unknown"}`);
  }

  console.log("\nVerifying live API connection...");
  const cacheStats = client.cacheStats();
  console.log(
    `Response cache: ${cacheStats.enabled ? "enabled" : "disabled"} — ` +
      `max ${cacheStats.maxEntries} entries. ` +
      `Call ah_cache_stats for live hit/miss counters of the running server.`
  );
  try {
    const prof = await client.getProfile();
    console.log(`Customer Name: ${prof.name || "Anonymous / Public"}`);
    if (prof.bonusCardNumber) {
      console.log(`Bonus Card:    ${prof.bonusCardNumber}`);
    }
    console.log("✅ Connection healthy and operational!");
  } catch (err: any) {
    console.log(`⚠️ Note: ${err.message}`);
    console.log("Testing public product search...");
    try {
      const search = await client.searchProducts({ query: "koffie", size: 1 });
      console.log(`✅ Public API operational (${search.total} products accessible)`);
    } catch (searchErr: any) {
      console.log(`❌ API check failed: ${searchErr.message}`);
    }
  }
}

/** First non-flag argument, skipping values of flags that take one. */
function commandArg(args: string[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("-")) {
      if (!arg.includes("=") && (arg === "--site" || arg === "--transport")) i++;
      continue;
    }
    return arg.toLowerCase();
  }
  return undefined;
}

export async function runCliCommand(
  args: string[],
  client: AhClient
): Promise<boolean> {
  const cmd = commandArg(args);
  if (cmd === "login") {
    const manual = args.includes("--manual");
    const save = args.includes("--save");
    await loginCli({ manual, save });
    return true;
  }
  if (cmd === "status") {
    await showStatus(client);
    return true;
  }
  return false;
}
