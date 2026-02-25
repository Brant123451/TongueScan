import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Image, Alert, ActivityIndicator, Modal, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../src/constants/theme';
import { hasCredits } from '../src/services/credits';

export default function ScanScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCropGuide, setShowCropGuide] = useState(false);
  const [pendingAction, setPendingAction] = useState<'camera' | 'gallery' | null>(null);
  const fingerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showCropGuide) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(fingerAnim, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(fingerAnim, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      );
      anim.start();
      return () => anim.stop();
    }
  }, [showCropGuide]);

  const showGuide = (action: 'camera' | 'gallery') => {
    setPendingAction(action);
    setShowCropGuide(true);
  };

  const proceedAfterGuide = () => {
    setShowCropGuide(false);
    if (pendingAction === 'camera') takePhoto();
    else if (pendingAction === 'gallery') pickImage();
    setPendingAction(null);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Camera access is needed to take tongue photos.');
      return;
    }
    setLoading(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9,
        allowsEditing: true,
        aspect: [4, 3],
      });
      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to open camera.');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Photo library access is needed.');
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9,
        allowsEditing: true,
        aspect: [4, 3],
      });
      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to open gallery.');
    }
  };

  const startAnalysis = async () => {
    if (!imageUri) return;
    const hasCreds = await hasCredits();
    if (!hasCreds) {
      Alert.alert(
        t('pricing.noCreditsTitle'),
        t('pricing.noCreditsMsg'),
        [
          { text: t('pricing.cancel'), style: 'cancel' },
          { text: t('pricing.goToPricing'), onPress: () => router.push('/pricing') },
        ],
      );
      return;
    }
    router.push({ pathname: '/result', params: { imageUri } });
  };

  const retake = () => {
    setImageUri(null);
  };

  const reminders = [
    { icon: <Feather name="user" size={18} color={Colors.secondary} />, text: t('scan.reminder1') },
    { icon: <Feather name="sun" size={18} color={Colors.secondary} />, text: t('scan.reminder2') },
    { icon: <Feather name="camera-off" size={18} color={Colors.secondary} />, text: t('scan.reminder3') },
    { icon: <Feather name="maximize" size={18} color={Colors.secondary} />, text: t('scan.reminder4') },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('scan.title')}</Text>
        <View style={styles.backBtn} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Photo Area */}
        <View style={styles.photoArea}>
          {imageUri ? (
            <View style={styles.previewContainer}>
              <View style={styles.previewLabel}>
                <Feather name="check-circle" size={14} color={Colors.textLight} style={{ marginRight: 4 }} />
                <Text style={styles.previewLabelText}>{t('scan.preview')}</Text>
              </View>
              <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
            </View>
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="scan-outline" size={64} color={Colors.primary} style={styles.placeholderIcon} />
              <Text style={styles.placeholderText}>{t('scan.guidance')}</Text>
            </View>
          )}
        </View>

        {/* Reminders */}
        {!imageUri && (
          <View style={styles.remindersCard}>
            <View style={styles.remindersHeader}>
              <Feather name="info" size={18} color={Colors.secondary} />
              <Text style={styles.remindersTitle}>{t('scan.reminderTitle')}</Text>
            </View>
            {reminders.map((r, i) => (
              <View key={i} style={styles.reminderRow}>
                <View style={styles.reminderIconContainer}>{r.icon}</View>
                <Text style={styles.reminderText}>{r.text}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          {imageUri ? (
            <>
              <Pressable
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
                onPress={retake}
              >
                <Feather name="refresh-cw" size={18} color={Colors.text} style={{ marginRight: Spacing.sm }} />
                <Text style={styles.secondaryBtnText}>{t('scan.retake')}</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [pressed && styles.btnPressed]}
                onPress={startAnalysis}
              >
                <LinearGradient
                  colors={[Colors.gradientStart, Colors.gradientEnd]}
                  style={styles.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.primaryBtnText}>{t('scan.analyze')}</Text>
                  <Feather name="arrow-right" size={18} color={Colors.textLight} />
                </LinearGradient>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={({ pressed }) => [pressed && styles.btnPressed]}
                onPress={() => showGuide('camera')}
                disabled={loading}
              >
                <LinearGradient
                  colors={[Colors.gradientStart, Colors.gradientEnd]}
                  style={styles.primaryBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {loading ? (
                    <ActivityIndicator color={Colors.textLight} />
                  ) : (
                    <>
                      <Feather name="camera" size={20} color={Colors.textLight} style={{ marginRight: Spacing.sm }} />
                      <Text style={styles.primaryBtnText}>{t('scan.takePhoto')}</Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
                onPress={() => showGuide('gallery')}
              >
                <Feather name="image" size={18} color={Colors.text} style={{ marginRight: Spacing.sm }} />
                <Text style={styles.secondaryBtnText}>{t('scan.choosePhoto')}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      {/* Crop Guide Modal */}
      <Modal visible={showCropGuide} transparent animationType="fade">
        <Pressable style={styles.guideOverlay} onPress={proceedAfterGuide}>
          <View style={styles.guideContent}>
            <View style={styles.guideDashedFrame}>
              <Animated.View style={[
                styles.guideFingerWrap,
                {
                  transform: [
                    { translateX: fingerAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-15, 15, -15] }) },
                    { translateY: fingerAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [10, -10, 10] }) },
                    { scale: fingerAnim.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 1.08, 1, 0.92, 1] }) },
                  ],
                },
              ]}>
                <View style={styles.guideTouchRing}>
                  <MaterialCommunityIcons name="hand-pointing-up" size={32} color={Colors.primary} />
                </View>
              </Animated.View>
              <Feather name="maximize" size={24} color={Colors.primary} style={styles.guideMoveIcon} opacity={0.6} />
            </View>

            <Text style={styles.guideTitle}>{t('scan.cropGuideTitle')}</Text>
            <Text style={styles.guideSubtext}>{t('scan.cropGuideText')}</Text>

            <View style={styles.guideButton}>
              <Text style={styles.guideButtonText}>{t('scan.gotIt')}</Text>
              <Feather name="arrow-right" size={16} color={Colors.textLight} />
            </View>
          </View>
        </Pressable>
      </Modal>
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
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  photoArea: {
    aspectRatio: 4 / 3,
    width: '100%',
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.xl,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primaryLight,
    borderStyle: 'dashed',
    borderRadius: Radius.xl,
    margin: 4,
    backgroundColor: Colors.primarySoft,
  },
  placeholderIcon: {
    marginBottom: Spacing.md,
    opacity: 0.8,
  },
  placeholderText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xxl,
    lineHeight: 22,
    fontWeight: '500',
  },
  previewContainer: {
    flex: 1,
  },
  previewLabel: {
    position: 'absolute',
    top: Spacing.md,
    left: Spacing.md,
    zIndex: 10,
    backgroundColor: Colors.overlay,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  previewLabelText: {
    color: Colors.textLight,
    fontSize: FontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  remindersCard: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.1)',
  },
  remindersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  remindersTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.secondary,
    marginLeft: Spacing.sm,
    letterSpacing: 0.5,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  reminderIconContainer: {
    width: 28,
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  reminderText: {
    fontSize: FontSize.sm,
    color: Colors.secondary,
    flex: 1,
    fontWeight: '500',
  },
  actions: {
    gap: Spacing.md,
    marginTop: 'auto',
    paddingBottom: Spacing.xxxl,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
    gap: Spacing.sm,
    ...Shadow.md,
  },
  primaryBtnText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.5,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  secondaryBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  guideOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  guideDashedFrame: {
    width: 240,
    height: 180,
    borderRadius: Radius.xl,
    borderWidth: 2.5,
    borderColor: Colors.primaryLight,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xxl,
    backgroundColor: 'rgba(13, 148, 136, 0.08)',
  },
  guideFingerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  guideTouchRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    ...Shadow.sm,
  },
  guideMoveIcon: {
    position: 'absolute',
    bottom: 12,
    right: 12,
  },
  guideTitle: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.textLight,
    textAlign: 'center',
    marginBottom: Spacing.md,
    letterSpacing: 0.5,
  },
  guideSubtext: {
    fontSize: FontSize.md,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    marginBottom: Spacing.huge,
    lineHeight: 24,
    paddingHorizontal: Spacing.xl,
  },
  guideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xxxl,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
    gap: Spacing.sm,
    ...Shadow.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  guideButtonText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textLight,
  },
});
