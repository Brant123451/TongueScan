import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../src/constants/theme';
import { getBackendUrl, setBackendUrl } from '../src/services/api';
import { getCredits } from '../src/services/credits';

export default function SettingsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [serverUrl, setServerUrl] = useState('');
  const [saved, setSaved] = useState(false);
  const [credits, setCredits] = useState(0);

  const refreshCredits = useCallback(() => {
    getCredits().then(setCredits);
  }, []);

  useEffect(() => {
    getBackendUrl().then(setServerUrl);
    refreshCredits();
  }, []);

  // Refresh credits when screen comes back into focus
  useEffect(() => {
    const interval = setInterval(refreshCredits, 1000);
    return () => clearInterval(interval);
  }, [refreshCredits]);

  const handleSaveUrl = async () => {
    if (!serverUrl.trim()) return;
    await setBackendUrl(serverUrl.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('settings.title')}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Credits / Pricing */}
        <View style={styles.sectionHeader}>
          <MaterialCommunityIcons name="lightning-bolt" size={18} color={Colors.primary} />
          <Text style={styles.sectionTitle}>{t('settings.credits')}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.creditsCardContainer, pressed && { opacity: 0.85 }]}
          onPress={() => router.push('/pricing')}
        >
          <LinearGradient
            colors={[Colors.primarySoft, Colors.surface]}
            style={styles.creditsCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.creditsLeft}>
              <View style={styles.creditsIconBg}>
                <MaterialCommunityIcons name="lightning-bolt" size={24} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.creditsValue}>{credits}</Text>
                <Text style={styles.creditsLabel}>{t('settings.credits')}</Text>
              </View>
            </View>
            <LinearGradient
              colors={[Colors.gradientStart, Colors.gradientEnd]}
              style={styles.buyCreditsBtn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Feather name="plus" size={16} color={Colors.textLight} />
              <Text style={styles.buyCreditsText}>{t('settings.buyCredits')}</Text>
            </LinearGradient>
          </LinearGradient>
        </Pressable>

        {/* Server Config */}
        <View style={styles.sectionHeader}>
          <Feather name="server" size={18} color={Colors.primary} />
          <Text style={styles.sectionTitle}>{t('settings.serverConfig')}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.inputLabel}>{t('settings.serverUrl')}</Text>
          <TextInput
            style={styles.input}
            value={serverUrl}
            onChangeText={setServerUrl}
            placeholder="http://192.168.x.x:3000"
            placeholderTextColor={Colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Text style={styles.inputHint}>{t('settings.serverHint')}</Text>
          <Pressable style={styles.saveBtn} onPress={handleSaveUrl}>
            <Feather name={saved ? 'check' : 'save'} size={16} color="#fff" />
            <Text style={styles.saveBtnText}>{saved ? t('settings.saved') : t('settings.save')}</Text>
          </Pressable>
        </View>

        {/* About */}
        <View style={styles.sectionHeader}>
          <Feather name="info" size={18} color={Colors.primary} />
          <Text style={styles.sectionTitle}>{t('settings.about')}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.aboutText}>{t('settings.aboutText')}</Text>
          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>{t('settings.version')}</Text>
            <Text style={styles.versionValue}>1.0.0</Text>
          </View>
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerContainer}>
          <Feather name="shield" size={14} color={Colors.textTertiary} style={styles.disclaimerIcon} />
          <Text style={styles.disclaimer}>{t('app.disclaimer')}</Text>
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
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    zIndex: -1,
  },
  headerRight: {
    // Spacer to balance the back button for absolute centered title
    minWidth: 40, 
    alignItems: 'flex-end',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.huge,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
    marginLeft: Spacing.sm,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  aboutText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  versionLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  versionValue: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.text,
  },
  inputLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    fontSize: FontSize.sm,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.xs,
  },
  inputHint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginBottom: Spacing.md,
    lineHeight: 16,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  saveBtnText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: '#fff',
  },
  creditsCardContainer: {
    marginBottom: Spacing.md,
    ...Shadow.md,
  },
  creditsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  creditsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  creditsIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  creditsValue: {
    fontSize: FontSize.xxxl,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 34,
  },
  creditsLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  buyCreditsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    gap: 4,
    ...Shadow.sm,
  },
  buyCreditsText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.textLight,
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginVertical: Spacing.xl,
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
});
