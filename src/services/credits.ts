import AsyncStorage from '@react-native-async-storage/async-storage';

const CREDITS_KEY = '@tonguescan_credits';
const PURCHASE_HISTORY_KEY = '@tonguescan_purchases';

export interface PricingTier {
  id: string;
  credits: number;
  priceCNY: number;
  priceUSD: number;
  popular?: boolean;
  bestValue?: boolean;
}

export interface PurchaseRecord {
  tierId: string;
  credits: number;
  price: string;
  timestamp: number;
}

export const PRICING_TIERS: PricingTier[] = [
  { id: 'tier_1', credits: 2,  priceCNY: 10,  priceUSD: 10 },
  { id: 'tier_2', credits: 5,  priceCNY: 20,  priceUSD: 20, popular: true },
  { id: 'tier_3', credits: 15, priceCNY: 50,  priceUSD: 50 },
  { id: 'tier_4', credits: 40, priceCNY: 100, priceUSD: 100, bestValue: true },
];

// Get remaining credits
export async function getCredits(): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(CREDITS_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch {
    return 0;
  }
}

// Check if user has at least 1 credit
export async function hasCredits(): Promise<boolean> {
  const credits = await getCredits();
  return credits > 0;
}

// Deduct 1 credit (for one analysis). Returns false if insufficient.
export async function useCredit(): Promise<boolean> {
  const credits = await getCredits();
  if (credits <= 0) return false;
  try {
    await AsyncStorage.setItem(CREDITS_KEY, String(credits - 1));
    return true;
  } catch {
    return false;
  }
}

// Add credits after purchase
export async function addCredits(amount: number): Promise<number> {
  const current = await getCredits();
  const newTotal = current + amount;
  try {
    await AsyncStorage.setItem(CREDITS_KEY, String(newTotal));
  } catch {}
  return newTotal;
}

// Record a purchase
export async function recordPurchase(tierId: string, credits: number, price: string): Promise<void> {
  try {
    const existing = await AsyncStorage.getItem(PURCHASE_HISTORY_KEY);
    const history: PurchaseRecord[] = existing ? JSON.parse(existing) : [];
    history.push({ tierId, credits, price, timestamp: Date.now() });
    await AsyncStorage.setItem(PURCHASE_HISTORY_KEY, JSON.stringify(history));
  } catch {}
}

// Get purchase history
export async function getPurchaseHistory(): Promise<PurchaseRecord[]> {
  try {
    const existing = await AsyncStorage.getItem(PURCHASE_HISTORY_KEY);
    return existing ? JSON.parse(existing) : [];
  } catch {
    return [];
  }
}
