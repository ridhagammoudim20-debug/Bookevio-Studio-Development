import React from 'react';
import { Download } from 'lucide-react';
import { BookProject, Language } from '../core/types';
import { buildCanonicalPagePlan } from '../core/qaEngine';
import { t } from '../core/i18n';

interface MarketingPublishingViewProps {
  lang: Language;
  book: BookProject;
  onUpdateBook: (updater: (prev: BookProject) => BookProject) => void;
}

export const MarketingPublishingView: React.FC<MarketingPublishingViewProps> = ({
  lang,
  book,
  onUpdateBook,
}) => {
  const pages = buildCanonicalPagePlan(book);
  const samplePages = pages.slice(0, book.marketing.samplePageLimit);

  const handleExportManifest = () => {
    const manifest = {
      format: 'bookevio.publishing.manifest',
      bookId: book.id,
      title: { ar: book.titleAr, en: book.titleEn },
      trim: `${book.printProfile.trimWidthIn}x${book.printProfile.trimHeightIn} in`,
      totalPages: pages.length,
      readSamplePages: samplePages.map((p) => ({ pageNumber: p.pageNumber, label: p.labelEn })),
      keywords: book.marketing.keywords,
      disclaimer:
        'Local publishing package only. External store publishing and Amazon acceptance are never claimed automatically (V6-MKT-03).',
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${book.id.toLowerCase()}-publish-manifest.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'مركز التسويق والنشر (خارج الإنتاج)', 'Marketing & Publishing Hub')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t(
              lang,
              'فصل تام بين عينة القراءة (Read Sample) وأصول A+ وبيانات النشر؛ لا ادعاء لنشر تلقائي أو قبول خارجي.',
              'Clean separation between Read Sample, A+ assets, and publishing metadata; zero automatic store upload claims.',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportManifest}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t(lang, 'تصدير Manifest النشر', 'Export Publishing Manifest')}</span>
        </button>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t(lang, 'وصف الكتاب والكلمات المفتاحية', 'Book Description & Keywords')}
        </h2>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t(lang, 'الوصف التسويقي', 'Marketing Description')}
          </label>
          <textarea
            rows={3}
            value={lang === 'ar' ? book.marketing.descriptionAr : book.marketing.descriptionEn}
            onChange={(e) =>
              onUpdateBook((prev) => ({
                ...prev,
                marketing:
                  lang === 'ar'
                    ? { ...prev.marketing, descriptionAr: e.target.value }
                    : { ...prev.marketing, descriptionEn: e.target.value },
              }))
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t(lang, 'الكلمات المفتاحية (مفصولة بفاصلة)', 'Keywords (comma-separated)')}
          </label>
          <input
            type="text"
            value={book.marketing.keywords.join(', ')}
            onChange={(e) =>
              onUpdateBook((prev) => ({
                ...prev,
                marketing: {
                  ...prev.marketing,
                  keywords: e.target.value
                    .split(',')
                    .map((k) => k.trim())
                    .filter(Boolean),
                },
              }))
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'إعداد عينة القراءة المستقلة (Read Sample)', 'Independent Read Sample Scope')}
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <label className="text-slate-600 dark:text-slate-400">
              {t(lang, 'عدد صفحات العينة:', 'Sample pages:')}
            </label>
            <input
              type="number"
              min={2}
              max={Math.max(2, pages.length)}
              value={book.marketing.samplePageLimit}
              onChange={(e) =>
                onUpdateBook((prev) => ({
                  ...prev,
                  marketing: {
                    ...prev.marketing,
                    samplePageLimit: Math.max(2, Number(e.target.value) || 2),
                  },
                }))
              }
              className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t(
            lang,
            `تشمل العينة حالياً أول ${samplePages.length} صفحة من أصل ${pages.length} صفحة، مفصولة تماماً عن أصول A+ وحزمة النسخ الاحتياطي الخاصة.`,
            `Sample currently selects the first ${samplePages.length} of ${pages.length} pages, strictly separated from A+ assets and private backups.`,
          )}
        </p>
      </section>
    </div>
  );
};
