import React from 'react';
import { ArrowUpRight, BookOpen, CheckCircle2, Layers, ShieldAlert, Sparkles } from 'lucide-react';
import { BookProject, Language, NavSection, StorageStatus, StudioState } from '../core/types';
import { buildCanonicalPagePlan, evaluateBookQA } from '../core/qaEngine';
import { t } from '../core/i18n';

interface DashboardViewProps {
  lang: Language;
  state: StudioState;
  activeBook: BookProject;
  storageStatus: StorageStatus;
  onNavigate: (section: NavSection) => void;
  onSelectBook: (bookId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  state,
  activeBook,
  storageStatus,
  onNavigate,
  onSelectBook,
}) => {
  const pages = buildCanonicalPagePlan(activeBook);
  const qa = evaluateBookQA(activeBook);
  const approvedAssetsCount = activeBook.scenes.filter((s) =>
    s.assets.some((a) => a.approved),
  ).length;

  const stages: Array<{
    id: NavSection;
    num: string;
    ar: string;
    en: string;
    statusAr: string;
    statusEn: string;
  }> = [
    {
      id: 'stage_1',
      num: '01',
      ar: 'الهوية البصرية والعالم',
      en: 'Visual Identity & World',
      statusAr:
        activeBook.category === 'mandala'
          ? 'تخطي مبرر (Mandala)'
          : `${activeBook.characters.length} شخصيات · ${activeBook.environments.length} بيئات`,
      statusEn:
        activeBook.category === 'mandala'
          ? 'Justified skip (Mandala)'
          : `${activeBook.characters.length} characters · ${activeBook.environments.length} environments`,
    },
    {
      id: 'stage_2',
      num: '02',
      ar: 'تخطيط المحتوى والمشاهد',
      en: 'Content & Scene Planning',
      statusAr: `${activeBook.scenes.length} مشاهد مخططة`,
      statusEn: `${activeBook.scenes.length} planned scenes`,
    },
    {
      id: 'stage_3',
      num: '03',
      ar: 'إنتاج الرسومات ومختبر الموجهات',
      en: 'Artwork & Prompt Lab',
      statusAr: `${approvedAssetsCount}/${activeBook.scenes.length} أصول معتمدة · افتراضي ${activeBook.defaultOutputMode.toUpperCase()}`,
      statusEn: `${approvedAssetsCount}/${activeBook.scenes.length} approved assets · default ${activeBook.defaultOutputMode.toUpperCase()}`,
    },
    {
      id: 'stage_4',
      num: '04',
      ar: 'تصميم وتجميع الصفحات',
      en: 'Page Design & Assembly',
      statusAr: `${pages.length} صفحة نهائية (${activeBook.printProfile.trimWidthIn}×${activeBook.printProfile.trimHeightIn}")`,
      statusEn: `${pages.length} canonical pages (${activeBook.printProfile.trimWidthIn}x${activeBook.printProfile.trimHeightIn}")`,
    },
    {
      id: 'stage_5',
      num: '05',
      ar: 'الغلاف الكامل (Full Wrap)',
      en: 'Cover Studio (Full Wrap)',
      statusAr: activeBook.cover.approved ? 'غلاف معتمد' : 'بانتظار الاعتماد',
      statusEn: activeBook.cover.approved ? 'Cover approved' : 'Pending approval',
    },
    {
      id: 'stage_6',
      num: '06',
      ar: 'الاعتماد النهائي وبوابة الجودة',
      en: 'Final QA & Release Gate',
      statusAr: qa.gateDecision === 'GO' ? 'بوابة GO جاهزة' : 'بوابة NO_GO — يتطلب معالجة',
      statusEn: qa.gateDecision === 'GO' ? 'Release gate GO' : 'Release gate NO_GO — action required',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
            {t(
              lang,
              'Bookevio Studio v1.0 · الإصدار المحمول الاحترافي (R02)',
              'Bookevio Studio v1.0 · Portable Professional Edition (R02)',
            )}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {lang === 'ar' ? activeBook.titleAr : activeBook.titleEn}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {activeBook.artStyle} · {activeBook.lineStyle} · {activeBook.complexity} ·{' '}
            <span className="font-mono tabular-nums">
              {activeBook.printProfile.trimWidthIn}×{activeBook.printProfile.trimHeightIn} in
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('stage_3')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t(lang, 'فتح مختبر الموجهات والرسومات', 'Open Artwork & Prompt Lab')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('blueprint')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t(lang, 'مصفوفة المتطلبات (159)', 'Requirements Matrix (159)')}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'الكتب النشطة / السلاسل', 'Active Books / Series')}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {state.books.length} / {state.series.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'معزولة الهوية وبلا توريث صامت', 'Isolated DNA · zero silent inheritance')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'خطة الصفحات للكتاب النشط', 'Canonical Page Plan')}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {pages.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {activeBook.printProfile.singleSided
              ? t(lang, 'طباعة وجه واحد مع ظهر فارغ', 'Single-sided with bleed-guard backs')
              : t(lang, 'طباعة على الوجهين', 'Double-sided print layout')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'بوابة الجودة الحالية', 'Current Release Gate')}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {qa.gateDecision === 'GO' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            )}
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {qa.gateDecision}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t(
              lang,
              `${qa.checks.filter((c) => c.status === 'PASS').length} ناجح من ${qa.checks.length} فحوصات`,
              `${qa.checks.filter((c) => c.status === 'PASS').length} passed of ${qa.checks.length} checks`,
            )}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'التخزين المحلي الفعلي', 'Local Persistence Engine')}
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-50">
            {storageStatus.mode === 'indexeddb'
              ? t(lang, 'IndexedDB محلي نشط', 'IndexedDB Active')
              : t(lang, 'وضع الذاكرة المؤقت', 'Memory Fallback Mode')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? storageStatus.messageAr : storageStatus.messageEn}
          </p>
        </div>
      </div>

      {/* Six Adaptive Production Stages */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'مراحل الإنتاج الست التكيفية', 'Six Adaptive Production Stages')}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'قرار WORKFLOW-01 · SVG أصلي افتراضياً', 'WORKFLOW-01 · SVG-first default')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {stages.map((stage) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => onNavigate(stage.id)}
              className="text-start bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-5 transition-colors group cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums font-medium">{stage.num}</span>
                <ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? stage.ar : stage.en}
              </h3>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {lang === 'ar' ? stage.statusAr : stage.statusEn}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Active Books Table */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'مشاريع الكتب في مساحة العمل', 'Books in Workspace')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {t(lang, 'إدارة السلاسل ومصنع الكتب', 'Open Series & Book Factory')}
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4 text-start font-medium">{t(lang, 'المعرف', 'Book ID')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t(lang, 'العنوان', 'Title')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t(lang, 'النوع والأسلوب', 'Category & Style')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t(lang, 'المشاهد', 'Scenes')}</th>
                  <th className="py-3 px-4 text-start font-medium">{t(lang, 'المقاس', 'Trim')}</th>
                  <th className="py-3 px-4 text-end font-medium">{t(lang, 'إجراء', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {state.books.map((book) => {
                  const isCurrent = book.id === activeBook.id;
                  return (
                    <tr
                      key={book.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                        {book.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{lang === 'ar' ? book.titleAr : book.titleEn}</span>
                          {isCurrent && (
                            <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
                              · {t(lang, 'نشط', 'Active')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                        {book.category} · {book.artStyle}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {book.scenes.length}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {book.printProfile.trimWidthIn}×{book.printProfile.trimHeightIn}"
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          type="button"
                          onClick={() => onSelectBook(book.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>
                            {isCurrent
                              ? t(lang, 'مفتوح الآن', 'Selected')
                              : t(lang, 'تفعيل الكتاب', 'Switch to Book')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
