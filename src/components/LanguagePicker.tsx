import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, TouchableWithoutFeedback } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Feather } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, Shadow } from '../constants/theme';
import { setLanguage, AppLanguage } from '../i18n';

interface LanguagePickerProps {
  lightTheme?: boolean;
}

export default function LanguagePicker({ lightTheme = false }: LanguagePickerProps) {
  const { i18n } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [btnLayout, setBtnLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const btnRef = useRef<View>(null);

  const currentLang = i18n.language as AppLanguage;
  
  const languages = [
    { code: 'zh', label: '简体中文' },
    { code: 'zh-Hant', label: '繁體中文' },
    { code: 'en', label: 'English' },
  ];

  const handleSelect = async (code: AppLanguage) => {
    await setLanguage(code);
    setVisible(false);
  };

  const activeLangLabel = languages.find(l => l.code === currentLang)?.label || 'Language';

  const openDropdown = () => {
    btnRef.current?.measureInWindow((x, y, width, height) => {
      setBtnLayout({ x, y, width, height });
      setVisible(true);
    });
  };

  return (
    <View style={styles.container} ref={btnRef}>
      <Pressable 
        style={[styles.button, lightTheme ? styles.buttonLight : styles.buttonDark]} 
        onPress={openDropdown}
      >
        <Feather name="globe" size={16} color={lightTheme ? Colors.text : Colors.textLight} />
        <Text style={[styles.buttonText, lightTheme ? styles.textLight : styles.textDark]}>
          {activeLangLabel}
        </Text>
        <Feather name="chevron-down" size={16} color={lightTheme ? Colors.textSecondary : 'rgba(255,255,255,0.7)'} />
      </Pressable>

      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.dropdown, {
                position: 'absolute',
                top: btnLayout.y + btnLayout.height + 8,
                right: 20, // Align to right side of screen instead of left edge of button
              }]}>
                {languages.map((lang, index) => (
                  <Pressable
                    key={lang.code}
                    style={[
                      styles.option,
                      index < languages.length - 1 && styles.optionBorder
                    ]}
                    onPress={() => handleSelect(lang.code as AppLanguage)}
                  >
                    <Text style={[
                      styles.optionText,
                      currentLang === lang.code && styles.optionTextActive
                    ]}>
                      {lang.label}
                    </Text>
                    {currentLang === lang.code && (
                      <Feather name="check" size={16} color={Colors.primary} />
                    )}
                  </Pressable>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    gap: 6,
  },
  buttonDark: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  buttonLight: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  textDark: {
    color: Colors.textLight,
  },
  textLight: {
    color: Colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  dropdown: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    width: 160,
    ...Shadow.lg,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  optionText: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: '500',
  },
  optionTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
