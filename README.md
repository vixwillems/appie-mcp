# appie-mcp

Model Context Protocol (MCP) server for **Albert Heijn (Appie)**. Connects AI assistants (like Claude Desktop, Cursor, and Continue) directly to Albert Heijn’s supermarket services.

Features include **product search**, **weekly Bonus offers**, **personal Bonus Box**, **Mijn Lijstjes (favorite lists) with item completion**, **digital receipts (kassabonnen)**, **Allerhande recipes**, and **habit-based discount alerts**.

---

## ⚡ Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Log In
Run the interactive login command:
```bash
npm run login                          # Albert Heijn Belgium (ah.be), the default
npm run login -- --site nl             # Albert Heijn Netherlands (ah.nl)
```
* **Seamless Authentication:** Automatically launches Google Chrome in stealth mode, opens Albert Heijn's sign-in page, intercepts the `appie://login-exit` redirect, and saves the tokens to `tokens.json`. No copy-pasting required!
* **Headless / Manual Fallback:** If you're on a headless server, run `npm run login -- --manual` to paste the authorization redirect manually.

### 3. Check Status
```bash
npm run status
```
Verifies your live Albert Heijn connection, checks your Bonus card number, and confirms session validity.

### 4. Build
```bash
npm run build
```

---

## 🇧🇪 Belgium (`ah.be`) — default

The server targets **Albert Heijn Belgium (`ah.be`)** by default and can run
against **Albert Heijn Netherlands (`ah.nl`)** instead. The mobile API is the
same; the storefront differs in hosts, application header and OAuth client ID.

```bash
# Log in to the Belgian storefront (the default)
npx appie-mcp login
# or run the server with no extra arguments
node dist/index.js
```

Pick the Dutch storefront with `--site` or `APPIE_SITE`:

```bash
# Log in to Albert Heijn Netherlands
npx appie-mcp login --site nl            # or: APPIE_SITE=nl npm run login

# Point an MCP client at the Dutch storefront
APPIE_SITE=nl node dist/index.js
# or pass it as an argument
node dist/index.js --site nl
```

Precedence: `--site` → `APPIE_SITE` → the site recorded in the token file →
`be`. The site is written into `tokens.json` at login and restored on the next
run, so a one-off `--site nl login` keeps using `ah.nl` afterwards. A server
process serves a single storefront; run two processes to talk to both.

Only one session is stored at a time. If the token file belongs to the other
storefront, the server falls back to anonymous browsing and tells you to log in
again for the active site; it never sends `ah.be` tokens to `ah.nl` or the
reverse.

Known `ah.be` differences:

* **No online-order cart.** `ah_get_cart` returns an empty basket on `ah.be`;
  the Belgian *mijnlijst* is the shopping list, so use `ah_get_shopping_list`
  and `ah_add_to_shopping_list`.
* **Stores are Dutch-only.** The mobile store search knows no Belgian stores,
  even for Belgian postal codes.
* Receipts and personal Bonus Box depend on what your Belgian account exposes
  through this API; anonymous browsing, product search, Bonus folder, recipes
  and shopping lists are verified to work.

---

## 🛠️ MCP Tools (27 Tools)

### 1. Authentication & Member Profile
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_login` | Read | Check session status and verify customer identity & Bonus card connection. |
| `ah_get_profile` | Read | Get customer loyalty profile, name, email, and 13-digit Bonus card number. |

### 2. Product Catalog & Search
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_search_products` | Read | Search product catalog by keyword, with price sorting and bonus filters. |
| `ah_get_product` | Read | Get detailed product info (pricing, unit sizes). |
| `ah_get_product_nutrition` | Read | Get *Inhoud en gewicht* (net contents, portion size, servings per package, drained weight) and *Voedingswaarden* (nutrients per 100 g/ml, with RI daily values) for a product. |
| `ah_get_product_alternatives` | Read | Find brand swaps, store-brand alternatives, or dietary substitutes. |
| `ah_get_products_bulk` | Read | Fetch product cards in bulk for multiple product IDs (e.g. `['wi196825', 'wi187593']`). |
| `ah_get_search_suggestions` | Read | Get search query autocomplete keywords and suggestions. |
| `ah_get_predictive_favorites` | Read | Fetch predictive favorite recommendations and frequently reordered products. |

### 3. Categories & Shelves
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_get_categories` | Read | Browse top-level supermarket shelves/categories. |
| `ah_get_sub_categories` | Read | Fetch child subcategories for a given supermarket category ID. |

### 4. Promotions, Bonus Deals & Personal Bonus Box
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_get_bonus_offers` | Read | Browse active weekly Bonus folder promotions (1+1 gratis, 2e halve prijs). |
| `ah_get_personal_bonus` | Read | View the 5 personalized weekly Bonus Box offers for the member. |
| `ah_activate_personal_bonus` | Write | Activate selected weekly Bonus Box promotions for a Bonus card number. |
| `ah_get_promo_digest` | Read | Mines recent receipts to answer: *"What that I frequently buy is on Bonus discount right now?"* |

### 5. Shopping Lists & Favorites (Mijn Lijstjes)
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_get_shopping_list` | Read | Retrieve the primary in-app shopping list items and notes. |
| `ah_add_to_shopping_list` | Write | Add free-text items or products to the primary shopping list. |
| `ah_remove_from_shopping_list` | Write | Remove an item from the primary shopping list by ID. |
| `ah_get_favorite_lists` | Read | List saved custom lists (*Mijn Lijstjes*, e.g., 'Weekly Staples', 'Party'). |
| `ah_check_favorite_list_item` | Write | Tick off items as collected in a favorite list (`checked: true/false`). |

### 6. Active Online Cart
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_get_cart` | Read | Read-only view of the user's active Albert Heijn online shopping cart and order summary. |

### 7. Digital Receipts (Kassabonnen)
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_list_receipts` | Read | List in-store receipts (*kassabonnen*) with dates, store name, and totals. `page`/`size` walk the full history; a `size` above 100 is fetched in 100-row windows. |
| `ah_get_receipt_details` | Read | Inspect line items, unit prices, discounts, and payment methods for a receipt. |

### 8. Allerhande Recipes
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_search_recipes` | Read | Search official Allerhande recipes by dish name or ingredient. |
| `ah_get_recipe_details` | Read | Get step-by-step cooking instructions and mapped ingredient lists. |

### 9. Store Locator & Clearance
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_search_stores` | Read | Search nearby AH stores, facilities, and opening hours. |
| `ah_get_clearance_bargains` | Read | Query store-specific clearance markdowns (*vandaag-af* / 35% discount items). |

### 10. Diagnostics
| Tool | Type | Description |
| :--- | :---: | :--- |
| `ah_cache_stats` | Read | Report the response cache: enabled state, hits, misses, hit rate, entries, evictions. |

---

## 🗄️ Caching & Data Freshness

Albert Heijn's API sends `cache-control: no-store` and no `ETag`, so nothing can
be cached at the HTTP layer. To cut request volume (and the load a bot-managed
edge puts on your account), this server keeps a **process-local TTL cache** in
front of its single HTTP choke point.

**Scope:** in memory only, for the lifetime of the running MCP server process.
Nothing is written to disk, no cache survives a restart, and no cached response
contains your tokens.

### What is cached, and for how long

| Data | TTL | Why |
| :--- | :---: | :--- |
| Product detail (`ah_get_product`, `ah_get_product_nutrition`, `ah_get_product_alternatives`, `ah_get_products_bulk`) | 24 hours | A product page is stable for a day |
| Categories & sub-categories, stores, Allerhande recipes | 24 hours | Near-static reference data |
| Product search results | 30 minutes | Offer prices churn daily |
| Bonus folder, personal Bonus Box, clearance (*vandaag-af*), predictive favorites | 30 minutes | Weekly campaign, daily markdowns |
| Receipt line items (`ah_get_receipt_details`) | 30 days | A closed receipt is immutable |
| Everything else | — | See below |

### What is never cached

Your member profile, the receipt **overview** list, your shopping list, your
favorite lists, and the active online cart are **always fetched live**, never
served from the cache. Those carry live personal state, and a stale read there
would make the assistant re-add an item you just added.

### What this means for you

* **Prices and offers can be up to 30 minutes old**, and **product pages up to
  24 hours old**. A price change during that window is not reflected. If you
  need the current shelf price, say so and the assistant can rely on a
  fresh search result for a *different* term, or you can restart the server to
  drop the cache.
* **Caching is per process, not per client.** One cache instance serves every
  tool call in the server process, and an anonymous session reuses a single
  minted token instead of one per request. Only a client that spawns a
  **new process per tool call** loses the cache between calls — then every
  `ah_cache_stats` reading is all zeros however many searches precede it.
* **Kill switch:** set `APPIE_MCP_CACHE=off` to disable the cache entirely (for
  debugging, or if you need guaranteed-live data). `APPIE_MCP_CACHE_MAX_ENTRIES`
  caps the number of cached responses (default 500).
* **Verify it:** call `ah_cache_stats` for the live hit/miss counters of the
  running server. `npm run status` prints the cache *configuration* (enabled
  state and size cap) — it starts a separate process, so it cannot show the
  running server's counters.

---

## ⚙️ Configuration in Claude Desktop

Add this to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "appie": {
      "command": "node",
      "args": ["/Users/robert/Developer/appie-mcp/dist/index.js"]
    }
  }
}
```

For the Dutch storefront, add the site argument (or set `APPIE_SITE=nl` in
the server environment):

```json
{
  "mcpServers": {
    "appie-nl": {
      "command": "node",
      "args": ["/Users/robert/Developer/appie-mcp/dist/index.js", "--site", "nl"]
    }
  }
}
```

---

## 🔒 Safety & Guardrails
* **No Automatic Checkout:** The server does not handle payment, credit cards, or final order submission. All purchases and checkout actions remain strictly human-in-the-loop.
* **Pluggable Token Storage:** For headless or containerized environments, custom implementations of `TokenStore` (`FileTokenStore`, `MemoryTokenStore`, `HttpTokenStore`, or custom backends) can be plugged in via `setTokenStore()`.

## 📄 License
MIT © Robert Schulze Dieckhoff
