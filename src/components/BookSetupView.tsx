import React from 'react';
import { BookCategory, BookProject, ComplexityLevel, Language, LineStyle, OutputMode } from '../core/types';
import { t } from '../core/i18n';

interface BookSetupViewProps {
  lang: Language;
  book: BookProject;
  onUpdateBook: (updater: (prev: BookProject) => BookProject) => void;
}

const ART_STYLES = [
  'Bold & Easy / Cozy Hygge',
  'Kawaii / Chibi',
  'Cartoon / Playful',
  'Minimalist Clean',
  'Mandala / Geometric Symmetry',
  'Zentangle / Intricate',
  'Stained Glass',
  'Realistic Botanical',
  'Fantasy Storybook',
];

const TRIM_PRESETS = [
  { label: '8.5 × 8.5 in (Cozy Square)', w: 8.5, h: 8.5 },
  { label: '8.5 × 11 in (US Letter)', w: 8.5, h: 11 },
  { label: '6 × 9 in (Portable Trade)', w: 6, h: 9 },
  { label: '8 × 10 in (Activity)', w: 8, h: 10 },
];

export const BookSetupView: React.FC<BookSetupViewProps> = ({ lang, book, onUpdateBook }) => {
  const highComplexityKidsWarning =
    (book.complexity === 'L5' || book.complexity === 'L6') &&
    book.audience.toLowerCase().includes('kids');

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {t(lang, 'تخصيص الكتاب وهوية الطباعة (Book DNA)', 'Book Setup & Print Profile (Book DNA)')}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {t(
            lang,
            'المصدر الواحد لإعدادات الكتاب والمقاس والأسلوب. تعديل الإعدادات هنا لا يحذف الأصول المعتمدة بل يعلم التبعيات المتأثرة.',
            'Single source of truth for book category, artistic DNA, and print specs. Changes never delete approved assets.',
          )}
        </p>
      </div>

      {/* Book Identity */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t(lang, 'البيانات الأساسية ونوع الكتاب التكيفي', 'Core Metadata & Adaptive Category')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'العنوان بالعربية', 'Arabic Title')}
            </label>
            <input
              type="text"
              value={book.titleAr}
              onChange={(e) => onUpdateBook((prev) => ({ ...prev, titleAr: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'العنوان بالإنجليزية', 'English Title')}
            </label>
            <input
              type="text"
              value={book.titleEn}
              onChange={(e) => onUpdateBook((prev) => ({ ...prev, titleEn: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'فئة الكتاب (تتحكم في تكييف المراحل)', 'Book Category (Adaptive Workflow)')}
            </label>
            <select
              value={book.category}
              onChange={(e) =>
                onUpdateBook((prev) => ({ ...prev, category: e.target.value as BookCategory }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="cozy">Cozy / Bold & Easy</option>
              <option value="mandala">Mandala (Skips Hero/Story in Stage 1)</option>
              <option value="educational">Educational & Activity</option>
              <option value="story">Story Coloring Book</option>
              <option value="realistic">Realistic (Shows SVG Detail Advisory)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'الجمهور المستهدف', 'Target Audience')}
            </label>
            <input
              type="text"
              value={book.audience}
              onChange={(e) => onUpdateBook((prev) => ({ ...prev, audience: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {book.category === 'realistic' && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3.5 py-2.5">
            {t(
              lang,
              'تنبيه الواقعية: يبقى SVG هو الافتراضي العام للنظام، ويمكنك تبديل أي مشهد فردي إلى Raster أو Hybrid في المرحلة 3 عند الحاجة لتفاصيل دقيقة.',
              'Realistic Advisory: SVG remains the studio default, and you can switch any individual scene to Raster or Hybrid in Stage 3.',
            )}
          </p>
        )}
      </section>

      {/* Artistic DNA */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t(lang, 'الهوية الفنية والخطوط وصيغة الإنتاج', 'Artistic DNA, Line Weight & Output Mode')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'الأسلوب الفني (V6-PAI-02)', 'Art Style (V6-PAI-02)')}
            </label>
            <select
              value={book.artStyle}
              onChange={(e) => onUpdateBook((prev) => ({ ...prev, artStyle: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {ART_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'أسلوب الخطوط (V6-PAI-03)', 'Line Style (V6-PAI-03)')}
            </label>
            <select
              value={book.lineStyle}
              onChange={(e) =>
                onUpdateBook((prev) => ({ ...prev, lineStyle: e.target.value as LineStyle }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="monoline">Monoline (خط موحد السمك)</option>
              <option value="variable_weight">Variable Weight (خط متغير السمك)</option>
              <option value="double_outline">Double Outline (حدود مزدوجة)</option>
              <option value="sketch">Sketch (اسكتش)</option>
              <option value="hatching">Hatching (تهشير)</option>
              <option value="continuous_line">Continuous Line (خط متصل)</option>
              <option value="filled_shapes">Filled Shapes (أشكال مملوءة)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'مستوى التعقيد (L1–L6)', 'Complexity Level (L1–L6)')}
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {(['L1', 'L2', 'L3', 'L4', 'L5', 'L6'] as ComplexityLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onUpdateBook((prev) => ({ ...prev, complexity: lvl }))}
                  className={`py-2 text-xs font-mono font-medium rounded-lg border transition-colors cursor-pointer ${
                    book.complexity === lvl
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'صيغة الإنتاج الافتراضية (VECTOR-01)', 'Default Output Mode (VECTOR-01)')}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['svg', 'raster', 'hybrid'] as OutputMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateBook((prev) => ({ ...prev, defaultOutputMode: mode }))}
                  className={`py-2 text-xs font-medium uppercase rounded-lg border transition-colors cursor-pointer ${
                    book.defaultOutputMode === mode
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {highComplexityKidsWarning && (
          <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3.5 py-2.5">
            {t(
              lang,
              'توصية قابلة للتجاوز (V6-PAI-03): مستوى التعقيد L5/L6 مرتفع بالنسبة لجمهور الأطفال، يمكنك الإبقاء عليه أو تخفيفه إلى L2/L3.',
              'Overridable Advisory (V6-PAI-03): L5/L6 complexity is high for a kids audience. You may keep it or adjust to L2/L3.',
            )}
          </p>
        )}
      </section>

      {/* Print Profile */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'مواصفات الطباعة والمقاس (V6-PRT)', 'Print Profile & Trim Specs (V6-PRT)')}
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {book.printProfile.rulesSource} · {book.printProfile.rulesDate}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TRIM_PRESETS.map((preset) => {
            const active =
              book.printProfile.trimWidthIn === preset.w &&
              book.printProfile.trimHeightIn === preset.h;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onUpdateBook((prev) => ({
                    ...prev,
                    printProfile: {
                      ...prev.printProfile,
                      trimWidthIn: preset.w,
                      trimHeightIn: preset.h,
                    },
                  }))
                }
                className={`p-3 rounded-lg border text-start text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-500 text-indigo-800 dark:text-indigo-300'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'نوع الورق', 'Paper Stock')}
            </label>
            <select
              value={book.printProfile.paperType}
              onChange={(e) =>
                onUpdateBook((prev) => ({
                  ...prev,
                  printProfile: {
                    ...prev.printProfile,
                    paperType: e.target.value as BookProject['printProfile']['paperType'],
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="white_55lb">White 55lb (0.002252"/pg)</option>
              <option value="cream_55lb">Cream 55lb (0.002500"/pg)</option>
              <option value="color_60lb">Color 60lb (0.002347"/pg)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'حافة القص (Bleed)', 'Bleed Setting')}
            </label>
            <select
              value={String(book.printProfile.bleedIn)}
              onChange={(e) =>
                onUpdateBook((prev) => ({
                  ...prev,
                  printProfile: {
                    ...prev.printProfile,
                    bleedIn: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="0">{t(lang, 'بلا Bleed (0 in)', 'No Bleed (0 in)')}</option>
              <option value="0.125">{t(lang, 'مع Bleed (0.125 in)', 'With Bleed (0.125 in)')}</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer py-2">
              <input
                type="checkbox"
                checked={book.printProfile.singleSided}
                onChange={(e) =>
                  onUpdateBook((prev) => ({
                    ...prev,
                    printProfile: { ...prev.printProfile, singleSided: e.target.checked },
                  }))
                }
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{t(lang, 'طباعة وجه واحد (ظهر فارغ للأقلام)', 'Single-sided (blank reverse)')}</span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
};
