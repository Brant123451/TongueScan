import { Platform } from 'react-native';
import {
  initConnection,
  endConnection,
  fetchProducts as rnIapFetchProducts,
  requestPurchase as rnIapRequestPurchase,
  finishTransaction as rnIapFinishTransaction,
  purchaseUpdatedListener,
  purchaseErrorListener,
  clearTransactionIOS,
} from 'react-native-iap';
import type { Product, Purchase, PurchaseError } from 'react-native-iap';
import { addCredits, recordPurchase } from './credits';

// Apple IAP product IDs (consumable) — must match App Store Connect
export const IAP_PRODUCT_IDS = [
  'tonguescan_credits_2',
  'tonguescan_credits_5',
  'tonguescan_credits_15',
  'tonguescan_credits_40',
];

// Map product ID → credits granted
export const PRODUCT_CREDITS_MAP: Record<string, number> = {
  tonguescan_credits_2: 2,
  tonguescan_credits_5: 5,
  tonguescan_credits_15: 15,
  tonguescan_credits_40: 40,
};

export interface IAPProduct {
  productId: string;
  title: string;
  description: string;
  localizedPrice: string;
  price: string;
  currency: string;
  credits: number;
}

let isConnected = false;
let purchaseUpdateSubscription: { remove: () => void } | null = null;
let purchaseErrorSubscription: { remove: () => void } | null = null;

export function isIAPAvailable(): boolean {
  return Platform.OS === 'ios';
}

export async function initIAP(): Promise<boolean> {
  if (!isIAPAvailable()) return false;

  try {
    const result = await initConnection();
    isConnected = !!result;

    // Flush any pending transactions from previous sessions
    try {
      await clearTransactionIOS();
    } catch {}

    return isConnected;
  } catch (err) {
    console.warn('[IAP] initConnection failed:', err);
    isConnected = false;
    return false;
  }
}

export async function fetchProducts(): Promise<IAPProduct[]> {
  if (!isConnected) return [];

  try {
    const products = await rnIapFetchProducts({ skus: IAP_PRODUCT_IDS });
    if (!products) return [];
    return products.map((p: any) => ({
      productId: p.productId,
      title: p.title || '',
      description: p.description || '',
      localizedPrice: p.localizedPrice || '',
      price: String(p.price ?? '0'),
      currency: p.currency || '',
      credits: PRODUCT_CREDITS_MAP[p.productId] || 0,
    }));
  } catch (err) {
    console.warn('[IAP] fetchProducts failed:', err);
    return [];
  }
}

export async function purchaseProduct(productId: string): Promise<void> {
  try {
    await rnIapRequestPurchase({
      request: {
        apple: { sku: productId },
      },
      type: 'in-app',
    });
  } catch (err: any) {
    if (err?.code === 'E_USER_CANCELLED') return;
    throw err;
  }
}

// Setup listeners for purchase events. Returns cleanup function.
export function setupPurchaseListeners(
  onSuccess: (productId: string, credits: number) => void,
  onError: (error: string) => void,
): () => void {
  // Remove existing listeners
  purchaseUpdateSubscription?.remove();
  purchaseErrorSubscription?.remove();

  purchaseUpdateSubscription = purchaseUpdatedListener(async (purchase: Purchase) => {
    const productId = purchase.productId;
    const credits = PRODUCT_CREDITS_MAP[productId];

    if (credits) {
      // Grant credits
      await addCredits(credits);
      // Record purchase
      await recordPurchase(productId, credits, 'Apple IAP');

      // Finish the transaction (important! Apple requires this for consumables)
      try {
        await rnIapFinishTransaction({
          purchase: purchase as any,
          isConsumable: true,
        });
      } catch (finishErr) {
        console.warn('[IAP] finishTransaction failed:', finishErr);
      }

      onSuccess(productId, credits);
    }
  });

  purchaseErrorSubscription = purchaseErrorListener((error: PurchaseError) => {
    if (String(error.code) === 'E_USER_CANCELLED') return;
    console.warn('[IAP] Purchase error:', error);
    onError(error.message || 'Purchase failed');
  });

  return () => {
    purchaseUpdateSubscription?.remove();
    purchaseUpdateSubscription = null;
    purchaseErrorSubscription?.remove();
    purchaseErrorSubscription = null;
  };
}

export async function endIAP(): Promise<void> {
  try {
    await endConnection();
    isConnected = false;
  } catch {}
}
