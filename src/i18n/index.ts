import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import en from './en';
import zh from './zh';

const LANGUAGE_KEY = '@tonguescan_language';

// Detect system language
// Returns 'zh' if device language starts with 'zh' (zh-CN, zh-TW, etc.), else 'en'
const getSystemLanguage = () => {
  const locales = Localization.getLocales();
  if (locales && locales.length > 0) {
    const primaryLocale = locales[0].languageTag;
    return primaryLocale.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  return 'en';
};

const defaultLanguage = getSystemLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh: { translation: zh },
  },
  lng: defaultLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export async function loadSavedLanguage() {
  try {
    const lang = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (lang && (lang === 'zh' || lang === 'en')) {
      await i18n.changeLanguage(lang);
    } else {
      // If no saved preference, ensure it uses system language
      await i18n.changeLanguage(defaultLanguage);
    }
  } catch {
    await i18n.changeLanguage(defaultLanguage);
  }
}

export async function setLanguage(lang: 'zh' | 'en') {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch {}
}

export default i18n;
