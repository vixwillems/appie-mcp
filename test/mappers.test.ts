import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cacheKeyFor, cachePolicyFor } from "../src/cache-policy.js";
import { mapWithConcurrency } from "../src/concurrency.js";
import {
  mapGraphqlProduct,
  mapProductNutrition,
  mapStore,
  parsePositiveIntId,
} from "../src/mappers.js";

describe("mappers & pure helpers", () => {
  it("parsePositiveIntId strips optional prefixes and validates positive integers", () => {
    assert.equal(parsePositiveIntId("wi196825", /^wi/i, "product"), 196825);
    assert.equal(parsePositiveIntId("R-R1195610", /^R-R/i, "recipe"), 1195610);
    assert.equal(parsePositiveIntId("42", null, "category"), 42);
    assert.throws(() => parsePositiveIntId("wi0", /^wi/i, "product"), /Invalid product ID/);
    assert.throws(() => parsePositiveIntId("abc", /^R-R/i, "recipe"), /Invalid recipe ID/);
  });

  it("mapGraphqlProduct extracts string URLs and dimensions from imagePack objects", () => {
    const product = mapGraphqlProduct({
      id: "196825",
      title: "AH Halfvolle melk",
      brand: "AH",
      salesUnitSize: "1 l",
      priceV2: {
        now: { amount: 1.09 },
        was: { amount: 1.39 },
        unitInfo: { price: { formattedV2: "€ 1.09 / l" } },
        discount: { description: "Bonus", promotionType: "BONUS" },
      },
      availability: { isOrderable: true, online: { status: "ORDERABLE" } },
      imagePack: [
        {
          large: { url: "https://static.ah.nl/large.jpg", width: 800, height: 800 },
          medium: { url: "https://static.ah.nl/med.jpg", width: 400, height: 400 },
        },
        {
          medium: "https://static.ah.nl/string-fallback.jpg",
        },
      ],
    });

    assert.equal(product.id, 196825);
    assert.equal(product.webProductId, "wi196825");
    assert.equal(product.price.now, 1.09);
    assert.equal(product.price.was, 1.39);
    assert.equal(product.unitPriceDescription, "€ 1.09 / l");
    assert.equal(product.bonus, true);
    assert.deepEqual(product.images, [
      { url: "https://static.ah.nl/large.jpg", width: 800, height: 800 },
      { url: "https://static.ah.nl/string-fallback.jpg" },
    ]);
  });

  it("mapProductNutrition maps Inhoud en gewicht and Voedingswaarden sections", () => {
    const nutrition = mapProductNutrition({
      id: 397907,
      title: "AH Terra Walnoten ongebrand",
      brand: "AH Terra",
      salesUnitSize: "200 g",
      tradeItem: {
        gtin: "08719587133484",
        contents: {
          netContents: ["200.0 Gram"],
          servingSize: "25 gram",
          drainedWeight: null,
          servingsPerPackage: "8.0",
          statement: null,
          eMark: true,
        },
        nutritions: [
          {
            basisQuantity: "100.0 Gram",
            servingSize: "100.0 Gram",
            servingSizeDescription: "25 gram",
            dailyValueIntakeReference:
              "Referentie-inname van een gemiddelde volwassene is 8400 kJ / 2000 kcal",
            nutrients: [
              { type: "ENER-", name: "Energie", value: "2826.0 kJ (685.0 kcal)", dailyValue: null },
              { type: "FAT", name: "Vet", value: "65.0 g", dailyValue: null },
              { type: "MG", name: "Magnesium", value: "140.0 mg", dailyValue: "37.0%" },
            ],
          },
        ],
      },
    });

    assert.equal(nutrition.productId, 397907);
    assert.equal(nutrition.webProductId, "wi397907");
    assert.equal(nutrition.title, "AH Terra Walnoten ongebrand");
    assert.equal(nutrition.gtin, "08719587133484");
    assert.deepEqual(nutrition.contentAndWeight, {
      netContents: ["200.0 Gram"],
      salesUnitSize: "200 g",
      servingSize: "25 gram",
      servingsPerPackage: "8.0",
      eMark: true,
    });
    assert.equal(nutrition.nutritions.length, 1);
    assert.equal(nutrition.nutritions[0].basisQuantity, "100.0 Gram");
    assert.equal(nutrition.nutritions[0].servingSizeDescription, "25 gram");
    assert.match(
      nutrition.nutritions[0].dailyValueIntakeReference ?? "",
      /Referentie-inname/
    );
    assert.deepEqual(nutrition.nutritions[0].nutrients[0], {
      type: "ENER-",
      name: "Energie",
      value: "2826.0 kJ (685.0 kcal)",
    });
    assert.deepEqual(nutrition.nutritions[0].nutrients[2], {
      type: "MG",
      name: "Magnesium",
      value: "140.0 mg",
      dailyValue: "37.0%",
    });
  });

  it("mapProductNutrition tolerates products without trade-item data", () => {
    const nutrition = mapProductNutrition({
      id: 123,
      title: "Schoonmaakazijn",
      salesUnitSize: "1 l",
      tradeItem: null,
    });

    assert.deepEqual(nutrition.contentAndWeight, {
      netContents: [],
      salesUnitSize: "1 l",
    });
    assert.deepEqual(nutrition.nutritions, []);
  });

  it("mapStore formats street house numbers and service codes cleanly", () => {
    const store = mapStore({
      id: 1001,
      name: "AH Dam",
      address: {
        street: "Nieuwendijk",
        houseNumber: 120,
        houseNumberExtra: "A",
        postalCode: "1012MR",
        city: "Amsterdam",
      },
      services: [{ code: "ZELFSCAN", description: "Zelfscan" }, { description: "Bakery" }],
    });

    assert.equal(store.street, "Nieuwendijk 120A");
    assert.deepEqual(store.facilities, ["ZELFSCAN", "Bakery"]);
  });

  it("mapWithConcurrency preserves output order and bounds active workers", async () => {
    let active = 0;
    let maxActive = 0;
    const output = await mapWithConcurrency([10, 20, 30, 40, 50], 2, async (item) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 5));
      active -= 1;
      return item * 2;
    });

    assert.deepEqual(output, [20, 40, 60, 80, 100]);
    assert.ok(maxActive <= 2, `expected max concurrency <= 2, got ${maxActive}`);
  });

  it("cachePolicyFor and cacheKeyFor classify routes declaratively", () => {
    assert.ok(cachePolicyFor("/mobile-services/product/search/v2/products", { method: "GET" }));
    assert.equal(cachePolicyFor("/mobile-services/shoppinglist/v2/items", { method: "GET" }), null);
    assert.ok(
      cachePolicyFor("/graphql", {
        method: "POST",
        body: { operationName: "FetchProductDetails" },
      })
    );
    assert.equal(
      cachePolicyFor("/graphql", {
        method: "POST",
        body: { operationName: "FetchMember" },
      }),
      null
    );

    const k1 = cacheKeyFor(
      "https://api.ah.nl",
      "/mobile-services/product/search/v2",
      { query: { query: "melk", size: 10 } },
      "anon"
    );
    const k2 = cacheKeyFor(
      "https://api.ah.nl",
      "/mobile-services/product/search/v2",
      { query: { size: 10, query: "melk" } },
      "anon"
    );
    assert.equal(k1, k2);
  });
});
