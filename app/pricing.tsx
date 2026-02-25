import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../src/constants/theme';
import { PRICING_TIERS, PricingTier, getCredits, addCredits, recordPurchase } from '../src/services/credits';
import {
  isIAPAvailable,
  initIAP,
  fetchProducts,
  purchaseProduct,
  setupPurchaseListeners,
  endIAP,
  IAPProduct,
  PRODUCT_CREDITS_MAP,
} from '../src/services/iap';

export default function PricingScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [credits, setCredits] = useState(0);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [iapProducts, setIapProducts] = useState<IAPProduct[]>([]);
  const [iapReady, setIapReady] = useState(false);

  const isZh = i18n.language === 'zh' || i18n.language === 'zh-Hant';
  const useRealIAP = isIAPAvailable();

  // Initialize IAP on iOS
  useEffect(() => {
    getCredits().then(setCredits);

    if (!useRealIAP) return;

    let cleanupListeners: (() => void) | null = null;

    (async () => {
      const connected = await initIAP();
      if (!connected) return;

      const products = await fetchProducts();
      if (products.length > 0) {
        // Sort by credits ascending
        products.sort((a, b) => a.credits - b.credits);
        setIapProducts(products);
        setIapReady(true);
      }

      // Listen for purchase completions
      cleanupListeners = await setupPurchaseListeners(
        (productId, grantedCredits) => {
          // Purchase succeeded
          getCredits().then(setCredits);
          Alert.alert(
            t('pricing.successTitle'),
            t('pricing.successMsg', { credits: grantedCredits, total: 0 }).replace('0', '...'),
          );
          // Refresh credits after a tick
          setTimeout(() => getCredits().then(setCredits), 300);
          setPurchasing(null);
        },
        (errorMsg) => {
          Alert.alert(t('pricing.errorTitle'), t('pricing.errorMsg'));
          setPurchasing(null);
        },
      );
    })();

    return () => {
      cleanupListeners?.();
      endIAP();
    };
  }, []);

  // Get IAP product for a tier (by matching credits)
  const getIAPProduct = (tier: PricingTier): IAPProduct | undefined => {
    return iapProducts.find(p => p.credits === tier.credits);
  };

  const formatPrice = (tier: PricingTier) => {
    if (useRealIAP && iapReady) {
      const product = getIAPProduct(tier);
      if (product) return product.localizedPrice;
    }
    if (isZh) return `¥${tier.priceCNY}`;
    return `$${tier.priceUSD}`;
  };

  const unitPrice = (tier: PricingTier) => {
    if (useRealIAP && iapReady) {
      const product = getIAPProduct(tier);
      if (product) {
        const priceNum = parseFloat(product.price);
        if (!isNaN(priceNum)) {
          const unit = (priceNum / tier.credits).toFixed(2);
          return `${product.currency === 'CNY' ? '¥' : '$'}${unit}/${t('pricing.perUse')}`;
        }
      }
    }
    const price = isZh ? tier.priceCNY : tier.priceUSD;
    const unit = (price / tier.credits).toFixed(2);
    return isZh ? `¥${unit}/${t('pricing.perUse')}` : `$${unit}/${t('pricing.perUse')}`;
  };

  const handlePurchase = async (tier: PricingTier) => {
    setPurchasing(tier.id);

    if (useRealIAP && iapReady) {
      // Real Apple IAP
      const product = getIAPProduct(tier);
      if (!product) {
        Alert.alert(t('pricing.errorTitle'), t('pricing.errorMsg'));
        setPurchasing(null);
        return;
      }
      try {
        await purchaseProduct(product.productId);
        // Purchase result handled by setupPurchaseListeners
      } catch {
        Alert.alert(t('pricing.errorTitle'), t('pricing.errorMsg'));
        setPurchasing(null);
      }
    } else {
      // Simulated purchase (Android / development)
      Alert.alert(
        t('pricing.confirmTitle'),
        t('pricing.confirmMsg', { price: formatPrice(tier), credits: tier.credits }),
        [
          { text: t('pricing.cancel'), style: 'cancel', onPress: () => setPurchasing(null) },
          {
            text: t('pricing.confirmPay'),
            onPress: async () => {
              const newTotal = await addCredits(tier.credits);
              await recordPurchase(tier.id, tier.credits, formatPrice(tier));
              setCredits(newTotal);
              Alert.alert(
                t('pricing.successTitle'),
                t('pricing.successMsg', { credits: tier.credits, total: newTotal }),
              );
              setPurchasing(null);
            },
          },
        ],
        { cancelable: true, onDismiss: () => setPurchasing(null) },
      );
    }
  };

  const getSavingsPercent = (tier: PricingTier) => {
    const baseTier = PRICING_TIERS[0];
    const baseUnitPrice = (isZh ? baseTier.priceCNY : baseTier.priceUSD) / baseTier.credits;
    const thisUnitPrice = (isZh ? tier.priceCNY : tier.priceUSD) / tier.credits;
    const savings = Math.round((1 - thisUnitPrice / baseUnitPrice) * 100);
    return savings > 0 ? savings : 0;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('pricing.title')}</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Credits Balance */}
        <LinearGradient
          colors={[Colors.gradientStart, Colors.gradientEnd]}
          style={styles.balanceCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.balanceIcon}>
            <MaterialCommunityIcons name="lightning-bolt" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.balanceLabel}>{t('pricing.currentCredits')}</Text>
          <Text style={styles.balanceValue}>{credits}</Text>
          <Text style={styles.balanceHint}>{t('pricing.creditsHint')}</Text>
        </LinearGradient>

        {/* Pricing Tiers */}
        <Text style={styles.sectionTitle}>{t('pricing.choosePlan')}</Text>

        {PRICING_TIERS.map((tier) => {
          const savings = getSavingsPercent(tier);
          const isActive = purchasing === tier.id;

          return (
            <Pressable
              key={tier.id}
              style={({ pressed }) => [
                styles.tierCard,
                tier.popular && styles.tierCardPopular,
                tier.bestValue && styles.tierCardBest,
                pressed && styles.btnPressed,
              ]}
              onPress={() => handlePurchase(tier)}
              disabled={purchasing !== null}
            >
              {/* Badge */}
              {tier.popular && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{t('pricing.popular')}</Text>
                </View>
              )}
              {tier.bestValue && (
                <View style={[styles.badge, styles.badgeBest]}>
                  <Text style={styles.badgeText}>{t('pricing.bestValue')}</Text>
                </View>
              )}

              <View style={styles.tierContent}>
                {/* Left: credits info */}
                <View style={styles.tierLeft}>
                  <View style={styles.tierCreditsRow}>
                    <MaterialCommunityIcons name="lightning-bolt" size={24} color={Colors.primary} />
                    <Text style={styles.tierCredits}>{tier.credits}</Text>
                    <Text style={styles.tierCreditsLabel}>{t('pricing.uses')}</Text>
                  </View>
                  <Text style={styles.tierUnitPrice}>{unitPrice(tier)}</Text>
                  {savings > 0 && (
                    <View style={styles.savingsBadge}>
                      <Text style={styles.savingsText}>{t('pricing.save', { percent: savings })}</Text>
                    </View>
                  )}
                </View>

                {/* Right: price + button */}
                <View style={styles.tierRight}>
                  <Text style={styles.tierPrice}>{formatPrice(tier)}</Text>
                  <LinearGradient
                    colors={
                      (tier.popular || tier.bestValue) 
                        ? [Colors.gradientStart, Colors.gradientEnd]
                        : [Colors.surface, Colors.surface]
                    }
                    style={[
                      styles.buyBtn,
                      !(tier.popular || tier.bestValue) && styles.buyBtnNormal
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Text style={[
                      styles.buyBtnText,
                      (tier.popular || tier.bestValue) ? styles.buyBtnTextHighlight : styles.buyBtnTextNormal
                    ]}>
                      {isActive ? t('pricing.processing') : t('pricing.buy')}
                    </Text>
                  </LinearGradient>
                </View>
              </View>
            </Pressable>
          );
        })}

        {/* Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Feather name="shield" size={16} color={Colors.secondary} style={styles.infoIcon} />
            <Text style={styles.infoText}>{t('pricing.securePayment')}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="refresh-cw" size={16} color={Colors.secondary} style={styles.infoIcon} />
            <Text style={styles.infoText}>{t('pricing.noExpiry')}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="help-circle" size={16} color={Colors.secondary} style={styles.infoIcon} />
            <Text style={styles.infoText}>{t('pricing.support')}</Text>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerContainer}>
          <Feather name="info" size={14} color={Colors.textTertiary} style={styles.disclaimerIcon} />
          <Text style={styles.disclaimer}>{t('pricing.disclaimer')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: 0.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.huge,
  },
  // Balance Card
  balanceCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  balanceIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  balanceLabel: {
    fontSize: FontSize.sm,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  balanceValue: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: Spacing.xs,
  },
  balanceHint: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  // Section
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.lg,
    letterSpacing: 0.5,
  },
  // Tier Card
  tierCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    marginBottom: Spacing.md,
    ...Shadow.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  tierCardPopular: {
    borderColor: Colors.primary,
    ...Shadow.md,
  },
  tierCardBest: {
    borderColor: Colors.warning,
    ...Shadow.md,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderBottomLeftRadius: Radius.md,
    zIndex: 1,
  },
  badgeBest: {
    backgroundColor: Colors.warning,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.5,
  },
  tierContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  tierLeft: {
    flex: 1,
  },
  tierCreditsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tierCredits: {
    fontSize: FontSize.xxxl,
    fontWeight: '800',
    color: Colors.text,
    marginLeft: 4,
    marginRight: 4,
    lineHeight: 34,
  },
  tierCreditsLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  tierUnitPrice: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: '500',
    marginBottom: 4,
  },
  savingsBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.successLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  savingsText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.success,
  },
  tierRight: {
    alignItems: 'flex-end',
  },
  tierPrice: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  buyBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  buyBtnNormal: {
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buyBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  buyBtnTextNormal: {
    color: Colors.text,
  },
  buyBtnTextHighlight: {
    color: Colors.textLight,
  },
  // Info
  infoCard: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.1)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  infoIcon: {
    marginRight: Spacing.md,
  },
  infoText: {
    fontSize: FontSize.sm,
    color: Colors.secondary,
    fontWeight: '500',
    flex: 1,
  },
  // Disclaimer
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  disclaimerIcon: {
    marginTop: 2,
    marginRight: Spacing.xs,
  },
  disclaimer: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    lineHeight: 18,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
