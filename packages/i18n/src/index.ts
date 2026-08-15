import i18next, { type i18n } from 'i18next'
export const DEFAULT_LOCALE = 'fr-ML' as const
export const SUPPORTED_LOCALES = ['fr-ML'] as const
export const PLANNED_LOCALES = ['bm-ML'] as const
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]
export const resources = { 'fr-ML': { common: { app: { businessName: 'Sugu Business', commerceName: 'Sugu Commerce', foundationReady: 'Fondation prête' }, status: { offlineReady: 'Disponible hors connexion' } } } } as const
export const resolveLocale = (locale?: string | null): SupportedLocale => locale?.toLowerCase().startsWith('fr') ? DEFAULT_LOCALE : DEFAULT_LOCALE
export async function createI18n(locale?: string | null): Promise<i18n> { const instance = i18next.createInstance(); await instance.init({ lng:resolveLocale(locale), fallbackLng:DEFAULT_LOCALE, defaultNS:'common', resources, returnNull:false }); return instance }
export const formatXof = (amountMinor:number, locale:SupportedLocale=DEFAULT_LOCALE) => { if (!Number.isSafeInteger(amountMinor)) throw new TypeError('XOF amount must be an integer'); return new Intl.NumberFormat(locale,{style:'currency',currency:'XOF',maximumFractionDigits:0}).format(amountMinor) }
export const formatDate = (value:Date|string|number, locale:SupportedLocale=DEFAULT_LOCALE) => new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Africa/Bamako'}).format(new Date(value))
export const formatQuantity = (value:number, locale:SupportedLocale=DEFAULT_LOCALE) => new Intl.NumberFormat(locale,{maximumFractionDigits:3}).format(value)
