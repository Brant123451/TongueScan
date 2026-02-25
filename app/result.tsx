import { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Image, Animated, Easing, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../src/constants/theme';
import { analyzeTongue, AnalysisResult } from '../src/services/api';
import { useCredit } from '../src/services/credits';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';

type Status = 'loading' | 'success' | 'error';

export default function ResultScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { imageUri } = useLocalSearchParams<{ imageUri: string }>();
  const [status, setStatus] = useState<Status>('loading');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [analysisTime, setAnalysisTime] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0.3)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const reportRef = useRef<View>(null);

  const isZh = i18n.language === 'zh' || i18n.language === 'zh-Hant';

  useEffect(() => {
    if (status === 'loading') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.3, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();

      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      pulseAnim.stopAnimation();
      spinAnim.stopAnimation();
    }
  }, [status]);

  useEffect(() => {
    if (imageUri) {
      doAnalysis();
    }
  }, [imageUri]);

  const doAnalysis = async () => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await analyzeTongue(imageUri!, i18n.language);
      setResult(res);
      setAnalysisTime(new Date());
      if (!res.imageQuality.acceptable) {
        setErrorMsg(t('result.imageQualityBad'));
      }
      setStatus('success');
      await useCredit();
    } catch (err: any) {
      if (err.message === 'API_NOT_CONFIGURED') {
        setErrorMsg(t('settings.notConfigured'));
      } else {
        setErrorMsg(err.message || t('result.error'));
      }
      setStatus('error');
    }
  };

  const getConfidenceColor = (c: string) => {
    if (c === 'high') return Colors.confidenceHigh;
    if (c === 'medium') return Colors.confidenceMedium;
    return Colors.confidenceLow;
  };

  const getConfidenceLabel = (c: string) => {
    if (c === 'high') return t('result.confidenceHigh');
    if (c === 'medium') return t('result.confidenceMedium');
    return t('result.confidenceLow');
  };

  const formatTime = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}:${s}`;
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const { status: permStatus } = await MediaLibrary.requestPermissionsAsync();
      if (permStatus !== 'granted') {
        Alert.alert('', t('result.savedFail'));
        setSaving(false);
        return;
      }
      const uri = await captureRef(reportRef, {
        format: 'png',
        quality: 1,
      });
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('', t('result.savedSuccess'));
    } catch (e) {
      Alert.alert('', t('result.savedFail'));
    } finally {
      setSaving(false);
    }
  };

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const featureCards = result
    ? [
        {
          icon: <MaterialCommunityIcons name="target" size={20} color={Colors.primary} />,
          title: t('result.tongueTip'),
          value: isZh ? result.features.tongueTip.value : result.features.tongueTip.valueEn,
          desc: isZh ? result.features.tongueTip.description : result.features.tongueTip.descriptionEn,
          confidence: result.features.tongueTip.confidence,
        },
        {
          icon: <MaterialCommunityIcons name="arrow-left-right" size={20} color={Colors.primary} />,
          title: t('result.tongueEdge'),
          value: isZh ? result.features.tongueEdge.value : result.features.tongueEdge.valueEn,
          desc: isZh ? result.features.tongueEdge.description : result.features.tongueEdge.descriptionEn,
          confidence: result.features.tongueEdge.confidence,
        },
        {
          icon: <MaterialCommunityIcons name="circle-double" size={20} color={Colors.primary} />,
          title: t('result.tongueCenter'),
          value: isZh ? result.features.tongueCenter.value : result.features.tongueCenter.valueEn,
          desc: isZh ? result.features.tongueCenter.description : result.features.tongueCenter.descriptionEn,
          confidence: result.features.tongueCenter.confidence,
        },
        {
          icon: <MaterialCommunityIcons name="circle-slice-8" size={20} color={Colors.primary} />,
          title: t('result.tongueRoot'),
          value: isZh ? result.features.tongueRoot.value : result.features.tongueRoot.valueEn,
          desc: isZh ? result.features.tongueRoot.description : result.features.tongueRoot.descriptionEn,
          confidence: result.features.tongueRoot.confidence,
        },
        {
          icon: <MaterialCommunityIcons name="palette-outline" size={20} color={Colors.primary} />,
          title: t('result.tongueColor'),
          value: isZh ? result.features.tongueColor.value : result.features.tongueColor.valueEn,
          desc: isZh ? result.features.tongueColor.description : result.features.tongueColor.descriptionEn,
          confidence: result.features.tongueColor.confidence,
        },
        {
          icon: <MaterialCommunityIcons name="layers-outline" size={20} color={Colors.primary} />,
          title: t('result.coating'),
          value: isZh ? result.features.coating.value : result.features.coating.valueEn,
          desc: isZh ? result.features.coating.description : result.features.coating.descriptionEn,
          confidence: result.features.coating.confidence,
          extra: [
            isZh ? result.features.coating.thickness : result.features.coating.thicknessEn,
            isZh ? result.features.coating.moisture : result.features.coating.moistureEn,
          ].filter(Boolean).join(' / ') || undefined,
        },
        {
          icon: <MaterialCommunityIcons name="tooth-outline" size={20} color={Colors.primary} />,
          title: t('result.toothMarks'),
          value: result.features.toothMarks.present
            ? (isZh ? result.features.toothMarks.severity : result.features.toothMarks.severityEn)
            : t('result.absent'),
          desc: isZh ? result.features.toothMarks.description : result.features.toothMarks.descriptionEn,
          confidence: result.features.toothMarks.confidence,
        },
      ]
    : [];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('result.title')}</Text>
        {status === 'success' ? (
          <Pressable onPress={handleSave} hitSlop={12} style={styles.saveHeaderBtn} disabled={saving}>
            <Feather name={saving ? 'loader' : 'download'} size={18} color={Colors.primary} />
            <Text style={styles.saveHeaderText}>{saving ? t('result.savingReport') : t('result.saveToAlbum')}</Text>
          </Pressable>
        ) : (
          <View style={styles.backBtn} />
        )}
      </View>

      {/* Loading */}
      {status === 'loading' && (
        <View style={styles.loadingContainer}>
          <Animated.View style={[styles.loadingCircle, { opacity: pulseAnim }]}>
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Ionicons name="scan-outline" size={48} color={Colors.primary} />
            </Animated.View>
          </Animated.View>
          <Text style={styles.loadingTitle}>{t('result.analyzing')}</Text>
          <Text style={styles.loadingHint}>{t('result.analyzingHint')}</Text>
          {imageUri && (
            <Image source={{ uri: imageUri }} style={styles.loadingThumb} resizeMode="cover" />
          )}
        </View>
      )}

      {/* Error */}
      {status === 'error' && (
        <View style={styles.errorContainer}>
          <View style={styles.errorCircle}>
            <Feather name="alert-triangle" size={36} color={Colors.error} />
          </View>
          <Text style={styles.errorTitle}>{t('result.error')}</Text>
          <Text style={styles.errorMsg}>{errorMsg}</Text>
          <View style={styles.errorActions}>
            <Pressable
              style={({ pressed }) => [pressed && styles.btnPressed]}
              onPress={doAnalysis}
            >
              <LinearGradient
                colors={[Colors.gradientStart, Colors.gradientEnd]}
                style={styles.retryBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Feather name="refresh-cw" size={18} color={Colors.textLight} style={{ marginRight: 8 }} />
                <Text style={styles.retryBtnText}>{t('result.retryButton')}</Text>
              </LinearGradient>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.settingsLink, pressed && styles.btnPressed]}
              onPress={() => router.push('/settings')}
            >
              <Text style={styles.settingsLinkText}>{t('settings.apiConfig')}</Text>
              <Feather name="chevron-right" size={16} color={Colors.primary} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Results */}
      {status === 'success' && result && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View ref={reportRef} collapsable={false} style={styles.reportCapture}>

          {/* Analysis Time */}
          {analysisTime && (
            <View style={styles.timeRow}>
              <Feather name="clock" size={14} color={Colors.textTertiary} />
              <Text style={styles.timeText}>{t('result.analysisTime')}: {formatTime(analysisTime)}</Text>
            </View>
          )}

          {/* Thumbnail */}
          {imageUri && (
            <View style={styles.thumbContainer}>
              <View style={styles.thumbBorder}>
                <Image source={{ uri: imageUri }} style={styles.thumb} resizeMode="cover" />
                <View style={styles.thumbOverlay}>
                  <Feather name="check-circle" size={14} color={Colors.textLight} />
                  <Text style={styles.thumbOverlayText}>Analyzed</Text>
                </View>
              </View>
            </View>
          )}

          {/* Feature Cards */}
          <View style={styles.cardsGrid}>
            {featureCards.map((card, i) => (
              <View key={i} style={styles.featureCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconContainer}>
                    {card.icon}
                  </View>
                  <Text style={styles.cardTitle}>{card.title}</Text>
                  <View style={[styles.confidenceBadge, { backgroundColor: getConfidenceColor(card.confidence) + '15' }]}>
                    <View style={[styles.confidenceDot, { backgroundColor: getConfidenceColor(card.confidence) }]} />
                    <Text style={[styles.confidenceText, { color: getConfidenceColor(card.confidence) }]}>
                      {getConfidenceLabel(card.confidence)}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardBody}>
                  <View style={styles.cardValueRow}>
                    <Text style={styles.cardValue}>{card.value}</Text>
                    {card.extra ? <Text style={styles.cardExtra}>{card.extra}</Text> : null}
                  </View>
                  <Text style={styles.cardDesc}>{card.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Assessment */}
          <View style={styles.assessmentCard}>
            <LinearGradient
              colors={[Colors.primarySoft, Colors.surface]}
              style={styles.assessmentGradient}
            >
              <View style={styles.sectionHeader}>
                <Feather name="file-text" size={20} color={Colors.primaryDark} />
                <Text style={styles.assessmentTitle}>{t('result.assessment')}</Text>
              </View>
              <Text style={styles.assessmentText}>
                {isZh ? result.overallAssessment : result.overallAssessmentEn}
              </Text>
            </LinearGradient>
          </View>

          {/* Suggestions */}
          {((isZh ? result.suggestions : result.suggestionsEn) || []).length > 0 && (
            <View style={styles.suggestionsCard}>
              <View style={styles.sectionHeader}>
                <Feather name="heart" size={20} color={Colors.primaryDark} />
                <Text style={styles.suggestionsTitle}>{t('result.suggestions')}</Text>
              </View>
              {(isZh ? result.suggestions : result.suggestionsEn).map((s, i) => (
                <View key={i} style={styles.suggestionRow}>
                  <Feather name="check" size={16} color={Colors.success} style={styles.suggestionIcon} />
                  <Text style={styles.suggestionText}>{s}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Disclaimer */}
          <View style={styles.disclaimerContainer}>
            <Feather name="info" size={14} color={Colors.textTertiary} style={styles.disclaimerIcon} />
            <Text style={styles.disclaimer}>{t('app.disclaimer')}</Text>
          </View>

          </View>{/* end reportCapture */}

          {/* Scan Again */}
          <Pressable
            style={({ pressed }) => [pressed && styles.btnPressed]}
            onPress={() => router.replace('/scan')}
          >
            <LinearGradient
              colors={[Colors.gradientStart, Colors.gradientEnd]}
              style={styles.scanAgainBtn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Feather name="camera" size={20} color={Colors.textLight} style={{ marginRight: Spacing.sm }} />
              <Text style={styles.scanAgainText}>{t('result.scanAgain')}</Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      )}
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
  saveHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  saveHeaderText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.primary,
  },
  reportCapture: {
    backgroundColor: Colors.background,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    marginTop: Spacing.xs,
    gap: 6,
  },
  timeText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: '500',
  },
  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  loadingCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxl,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
  },
  loadingTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
    letterSpacing: 0.5,
  },
  loadingHint: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.xxl,
  },
  loadingThumb: {
    width: 120,
    height: 90,
    borderRadius: Radius.md,
    opacity: 0.5,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // Error
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  errorCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  errorTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.error,
    marginBottom: Spacing.sm,
    letterSpacing: 0.5,
  },
  errorMsg: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
    lineHeight: 22,
  },
  errorActions: {
    gap: Spacing.md,
    width: '100%',
  },
  retryBtn: {
    flexDirection: 'row',
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  retryBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textLight,
  },
  settingsLink: {
    flexDirection: 'row',
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsLinkText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
    marginRight: 4,
  },
  // Results
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.huge,
  },
  thumbContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    marginTop: Spacing.sm,
  },
  thumbBorder: {
    padding: 4,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  thumb: {
    width: 140,
    height: 105,
    borderRadius: Radius.md,
  },
  thumbOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  thumbOverlayText: {
    color: Colors.textLight,
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },
  cardsGrid: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  featureCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.background,
  },
  cardIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  cardTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
    flex: 1,
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.full,
    gap: 4,
  },
  confidenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  cardBody: {
    padding: Spacing.md,
  },
  cardValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: Spacing.xs,
    flexWrap: 'wrap',
  },
  cardValue: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginRight: Spacing.sm,
  },
  cardExtra: {
    fontSize: FontSize.sm,
    color: Colors.secondary,
    fontWeight: '600',
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  cardDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  // Assessment
  assessmentCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    marginBottom: Spacing.lg,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  assessmentGradient: {
    padding: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  assessmentTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginLeft: Spacing.sm,
    letterSpacing: 0.5,
  },
  assessmentText: {
    fontSize: FontSize.md,
    color: Colors.text,
    lineHeight: 24,
  },
  // Suggestions
  suggestionsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  suggestionsTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    marginLeft: Spacing.sm,
    letterSpacing: 0.5,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    backgroundColor: Colors.background,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  suggestionIcon: {
    marginTop: 2,
    marginRight: Spacing.md,
  },
  suggestionText: {
    fontSize: FontSize.md,
    color: Colors.text,
    flex: 1,
    lineHeight: 22,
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
  scanAgainBtn: {
    flexDirection: 'row',
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
    ...Shadow.md,
  },
  scanAgainText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.5,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
