// Hermes ships neither Intl.Locale nor Intl.DisplayNames, which react-intl's
// formatDisplayName relies on. Intl.Locale must be installed first: the
// DisplayNames polyfill uses it to register its locale data.
import '@formatjs/intl-displaynames/polyfill.js';
import '@formatjs/intl-locale/polyfill.js';

// Data files are no-ops when the native Intl.DisplayNames is used. They are
// only evaluated once required, so only the active locales are loaded.
// Synchronous require() rather than import(): see loadDisplayNamesLocaleData.
/* eslint-disable @typescript-eslint/no-require-imports */
const displayNamesLocaleData: Record<string, () => void> = {
  ar: () => require('@formatjs/intl-displaynames/locale-data/ar.js'),
  bg: () => require('@formatjs/intl-displaynames/locale-data/bg.js'),
  ca: () => require('@formatjs/intl-displaynames/locale-data/ca.js'),
  cs: () => require('@formatjs/intl-displaynames/locale-data/cs.js'),
  da: () => require('@formatjs/intl-displaynames/locale-data/da.js'),
  de: () => require('@formatjs/intl-displaynames/locale-data/de.js'),
  el: () => require('@formatjs/intl-displaynames/locale-data/el.js'),
  en: () => require('@formatjs/intl-displaynames/locale-data/en.js'),
  es: () => require('@formatjs/intl-displaynames/locale-data/es.js'),
  'es-MX': () => require('@formatjs/intl-displaynames/locale-data/es-MX.js'),
  et: () => require('@formatjs/intl-displaynames/locale-data/et.js'),
  fi: () => require('@formatjs/intl-displaynames/locale-data/fi.js'),
  fr: () => require('@formatjs/intl-displaynames/locale-data/fr.js'),
  he: () => require('@formatjs/intl-displaynames/locale-data/he.js'),
  hi: () => require('@formatjs/intl-displaynames/locale-data/hi.js'),
  hr: () => require('@formatjs/intl-displaynames/locale-data/hr.js'),
  hu: () => require('@formatjs/intl-displaynames/locale-data/hu.js'),
  it: () => require('@formatjs/intl-displaynames/locale-data/it.js'),
  lb: () => require('@formatjs/intl-displaynames/locale-data/lb.js'),
  ja: () => require('@formatjs/intl-displaynames/locale-data/ja.js'),
  ko: () => require('@formatjs/intl-displaynames/locale-data/ko.js'),
  lt: () => require('@formatjs/intl-displaynames/locale-data/lt.js'),
  'nb-NO': () => require('@formatjs/intl-displaynames/locale-data/nb.js'),
  nl: () => require('@formatjs/intl-displaynames/locale-data/nl.js'),
  pl: () => require('@formatjs/intl-displaynames/locale-data/pl.js'),
  'pt-BR': () => require('@formatjs/intl-displaynames/locale-data/pt.js'),
  'pt-PT': () => require('@formatjs/intl-displaynames/locale-data/pt-PT.js'),
  ro: () => require('@formatjs/intl-displaynames/locale-data/ro.js'),
  ru: () => require('@formatjs/intl-displaynames/locale-data/ru.js'),
  sq: () => require('@formatjs/intl-displaynames/locale-data/sq.js'),
  sr: () => require('@formatjs/intl-displaynames/locale-data/sr.js'),
  sv: () => require('@formatjs/intl-displaynames/locale-data/sv.js'),
  tr: () => require('@formatjs/intl-displaynames/locale-data/tr.js'),
  uk: () => require('@formatjs/intl-displaynames/locale-data/uk.js'),
  vi: () => require('@formatjs/intl-displaynames/locale-data/vi.js'),
  'zh-CN': () => require('@formatjs/intl-displaynames/locale-data/zh.js'),
  'zh-TW': () => require('@formatjs/intl-displaynames/locale-data/zh-Hant.js'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

/**
 * Must run before the locale reaches IntlProvider: react-intl caches its
 * DisplayNames formatters, so one created without data would keep falling
 * back to English.
 */
export const loadDisplayNamesLocaleData = (locale: string) => {
  displayNamesLocaleData[locale]?.();
};

// English is the fallback for locales without data
loadDisplayNamesLocaleData('en');
