import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import en from './en';
import zh from './zh';
import zhHant from './zhHant';

const LANGUAGE_KEY = '@tonguescan_language';

export type AppLanguage = 'zh' | 'zh-Hant' | 'en';

// Detect system language
const getSystemLanguage = (): AppLanguage => {
  const locales = Localization.getLocales();
  if (locales && locales.length > 0) {
    const tag = locales[0].languageTag.toLowerCase();
    if (tag.startsWith('zh')) {
      // zh-TW, zh-HK, zh-Hant → Traditional Chinese
      if (tag.includes('tw') || tag.includes('hk') || tag.includes('hant')) {
        return 'zh-Hant';
      }
      return 'zh';
    }
  }
  return 'en';
};

const defaultLanguage = getSystemLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh: { translation: zh },
    'zh-Hant': { translation: zhHant },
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
    if (lang && (lang === 'zh' || lang === 'zh-Hant' || lang === 'en')) {
      await i18n.changeLanguage(lang);
    } else {
      await i18n.changeLanguage(defaultLanguage);
    }
  } catch {
    await i18n.changeLanguage(defaultLanguage);
  }
}

export async function setLanguage(lang: AppLanguage) {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch {}
}

export default i18n;
