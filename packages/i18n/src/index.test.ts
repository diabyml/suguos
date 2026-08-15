import { describe, expect, it } from 'vitest'
import { createI18n, formatDate, formatQuantity, formatXof, resolveLocale } from './index'
describe('Sugu localization',()=>{ it('falls back to fr-ML',()=>expect(resolveLocale('bm-ML')).toBe('fr-ML')); it('has bundled French keys',async()=>expect((await createI18n()).t('app.foundationReady')).toBe('Fondation prête')); it('formats XOF, dates and quantities',()=>{ expect(formatXof(1250)).toContain('1'); expect(formatDate('2026-08-13T00:00:00Z')).toBeTruthy(); expect(formatQuantity(1.25)).toContain('1') }) })
