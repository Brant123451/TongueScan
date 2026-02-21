import { View, Text, StyleSheet, ScrollView, Pressable, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../src/constants/theme';
import LanguagePicker from '../src/components/LanguagePicker';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const tips = [
    { icon: <Feather name="sun" size={20} color={Colors.primary} />, text: t('home.tip1') },
    { icon: <Feather name="maximize" size={20} color={Colors.primary} />, text: t('home.tip2') },
    { icon: <Feather name="zap-off" size={20} color={Colors.primary} />, text: t('home.tip3') },
    { icon: <Feather name="coffee" size={20} color={Colors.primary} />, text: t('home.tip4') },
    { icon: <Feather name="camera" size={20} color={Colors.primary} />, text: t('home.tip5') },
  ];

  const steps = [
    { num: '1', text: t('home.step1'), icon: <Feather name="camera" size={24} color={Colors.primary} /> },
    { num: '2', text: t('home.step2'), icon: <Feather name="cpu" size={24} color={Colors.primary} /> },
    { num: '3', text: t('home.step3'), icon: <Feather name="file-text" size={24} color={Colors.primary} /> },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Gradient */}
        <LinearGradient
          colors={[Colors.gradientStart, Colors.gradientMid, Colors.gradientEnd]}
          style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Top Actions: Language + Settings */}
          <View style={styles.topActions}>
            <LanguagePicker lightTheme={false} />
            <Pressable
              style={styles.settingsBtn}
              onPress={() => router.push('/settings')}
              hitSlop={12}
            >
              <Feather name="settings" size={20} color={Colors.textLight} />
            </Pressable>
          </View>

          {/* Logo Area */}
          <View style={styles.logoArea}>
            <View style={styles.logoCircle}>
              <Ionicons name="medical" size={40} color={Colors.textLight} />
            </View>
            <Text style={styles.title}>{t('app.title')}</Text>
            <Text style={styles.subtitle}>{t('app.subtitle')}</Text>
          </View>

          {/* Start Button */}
          <Pressable
            style={({ pressed }) => [styles.startBtn, pressed && styles.startBtnPressed]}
            onPress={() => router.push('/scan')}
          >
            <Text style={styles.startBtnText}>{t('home.startScan')}</Text>
            <Feather name="arrow-right" size={20} color={Colors.primaryDark} />
          </Pressable>
        </LinearGradient>

        {/* Content Area */}
        <View style={styles.content}>
          {/* How It Works */}
          <Text style={styles.sectionTitle}>{t('home.recentTitle')}</Text>
          <View style={styles.stepsRow}>
            {steps.map((step, i) => (
              <View key={i} style={styles.stepCard}>
                <View style={styles.stepIconCircle}>
                  {step.icon}
                </View>
                <Text style={styles.stepNum}>{step.num}</Text>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            ))}
          </View>

          {/* Tips */}
          <Text style={styles.sectionTitle}>{t('home.tipsTitle')}</Text>
          <View style={styles.tipsCard}>
            {tips.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <View style={styles.tipIconContainer}>
                  {tip.icon}
                </View>
                <Text style={styles.tipText}>{tip.text}</Text>
              </View>
            ))}
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimerContainer}>
            <Feather name="info" size={14} color={Colors.textTertiary} style={styles.disclaimerIcon} />
            <Text style={styles.disclaimer}>{t('app.disclaimer')}</Text>
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.huge,
  },
  header: {
    paddingHorizontal: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
  },
  topActions: {
    position: 'absolute',
    top: Spacing.huge,
    right: Spacing.xl,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoArea: {
    alignItems: 'center',
    marginTop: Spacing.xxxl + Spacing.lg, // Added space to clear topActions
    marginBottom: Spacing.xxl,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.textLight,
    marginBottom: Spacing.xs,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.textLight,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xxxl,
    borderRadius: Radius.full,
    alignSelf: 'center',
    ...Shadow.md,
  },
  startBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  startBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginRight: Spacing.sm,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.lg,
    marginTop: Spacing.md,
    letterSpacing: 0.5,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  stepCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stepIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  stepNum: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: Spacing.xs,
  },
  stepText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    fontWeight: '500',
  },
  tipsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  tipIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  tipText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 22,
    fontWeight: '500',
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginTop: Spacing.xxxl,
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
