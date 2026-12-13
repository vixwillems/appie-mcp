export interface TokensData {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  saved_at?: string;
  is_anonymous?: boolean;
  /** Storefront these tokens belong to. */
  site?: "nl" | "be";
}

export interface MemberProfile {
  name?: string;
  email?: string;
  bonusCardNumber?: string;
  hasBonusCard?: boolean;
  memberId?: string;
}

export interface AhPrice {
  now: number;
  was?: number;
  unitSizeDescription?: string;
  theme?: string;
}

export interface AhProduct {
  id: number | string;
  webProductId?: string;
  title: string;
  summary?: string;
  brand?: string;
  price: AhPrice;
  unitPriceDescription?: string;
  bonus?: boolean;
  bonusMechanism?: string;
  discountType?: string;
  images?: Array<{ url: string; width?: number; height?: number }>;
  category?: string;
  url?: string;
  availableOnline?: boolean;
}

/** One nutrient row from the "Voedingswaarden" table, e.g. Vet 65.0 g. */
export interface NutrientValue {
  type?: string;
  name: string;
  value: string;
  /** Reference-intake percentage as shown on the product page, e.g. "37.0%". */
  dailyValue?: string;
}

/** One nutrient group: values for a single basis, usually per 100 g/ml. */
export interface NutritionValues {
  /** Basis the values are declared for, e.g. "100.0 Gram" or "100.0 Milliliter". */
  basisQuantity?: string;
  basisQuantityDescription?: string;
  servingSize?: string;
  /** Portion the serving-based values relate to, e.g. "25 gram". */
  servingSizeDescription?: string;
  preparationState?: string;
  dailyValueIntakeReference?: string;
  nutrients: NutrientValue[];
}

/** The "Inhoud en gewicht" section of the product page. */
export interface ContentAndWeight {
  netContents: string[];
  salesUnitSize?: string;
  servingSize?: string;
  drainedWeight?: string;
  servingsPerPackage?: string;
  statement?: string;
  eMark?: boolean;
}

export interface ProductNutrition {
  productId: number | string;
  webProductId?: string;
  title: string;
  brand?: string;
  gtin?: string;
  contentAndWeight: ContentAndWeight;
  nutritions: NutritionValues[];
}

export interface BonusOffer {
  id: string | number;
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  discountType?: string;
  bonusMechanism?: string;
  segmentId?: number;
  products?: AhProduct[];
}

export interface ShoppingListItem {
  id?: string | number;
  type: "FREE_TEXT" | "PRODUCT";
  text?: string;
  productId?: number;
  product?: AhProduct;
  quantity?: number;
  checked?: boolean;
}

export interface ShoppingList {
  id?: string;
  items: ShoppingListItem[];
  totalItems: number;
}

export interface FavoriteList {
  id: string;
  title: string;
  itemCount: number;
  items?: ShoppingListItem[];
}

export interface ReceiptLine {
  description: string;
  quantity: number;
  price: number;
  discount?: number;
  unitPrice?: number;
}

export interface Receipt {
  transactionId: string;
  transactionDate: string;
  total: number;
  totalDiscount?: number;
  storeId?: number;
  storeName?: string;
  lines?: ReceiptLine[];
}

export interface RecipeIngredient {
  name: string;
  amount?: number;
  unit?: string;
  productId?: number;
  available?: boolean;
}

export interface Recipe {
  id: number | string;
  title: string;
  servings?: number;
  prepTimeMinutes?: number;
  ovenTimeMinutes?: number;
  waitTimeMinutes?: number;
  ingredients: RecipeIngredient[];
  instructions?: string[];
  imageUrl?: string;
  url?: string;
}

export interface StoreInfo {
  id: number;
  name: string;
  street: string;
  postalCode: string;
  city: string;
  distanceKm?: number;
  isOpenNow?: boolean;
  openingHours?: Record<string, string>;
  facilities?: string[];
}

export interface Category {
  id: number | string;
  name: string;
  slug?: string;
  active?: boolean;
  totalProductCount?: number;
  topLevelImage?: any;
  children?: any;
}

export interface ClearanceBargain {
  productId?: string | number;
  title?: string;
  brand?: string;
  unitSize?: string;
  category?: string;
  wasPrice?: number;
  nowPrice?: number;
  discountPercentage?: number;
  markdownType?: string;
  expirationDate?: string;
  stock?: number;
}

export interface PromoDigestOffer {
  frequentItem: string;
  purchasedTimes: number;
  matchedProduct: string;
  currentPrice: number;
  regularPrice?: number;
  discountType?: string;
  bonusMechanism?: string;
}

export interface PromoDigestResult {
  frequentProductsFound: number;
  currentOffersFound: number;
  offers: PromoDigestOffer[];
}

export interface CartSummary {
  basket: any | null;
  order: any | null;
}
