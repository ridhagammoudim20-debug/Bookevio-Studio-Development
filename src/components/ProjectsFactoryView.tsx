import React, { useState } from 'react';
import { CopyPlus, Download, FolderPlus, Layers, Upload } from 'lucide-react';
import { BlobRecord, BookCategory, BookProject, Language, SeriesTemplate } from '../core/types';
import { parsePortableBookEnvelope } from '../core/storage';
import { t } from '../core/i18n';

interface ProjectsFactoryViewProps {
  lang: Language;
  books: BookProject[];
  series: SeriesTemplate[];
  activeBookId: string;
  onSelectBook: (bookId: string) => void;
  onCreateBooksBatch: (newBooks: BookProject[]) => void;
  onExportBook: (book: BookProject) => void;
  onImportBook: (book: BookProject, blobs: Record<string, BlobRecord>) => void;
}

export const ProjectsFactoryView: React.FC<ProjectsFactoryViewProps> = ({
  lang,
  books,
  series,
  activeBookId,
  onSelectBook,
  onCreateBooksBatch,
  onExportBook,
  onImportBook,
}) => {
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(series[0]?.id ?? '');
  const [batchTitles, setBatchTitles] = useState<string>(
    lang === 'ar'
      ? 'مغامرة لونا في الحديقة\nأمسية الشتاء الدافئة'
      : 'Luna in the Garden\nCozy Winter Evening',
  );
  const [overrideCategory, setOverrideCategory] = useState<BookCategory | 'inherit'>('inherit');
  const [sceneTemplateCount, setSceneTemplateCount] = useState<number>(6);
  const [feedback, setFeedback] = useState<string>('');

  const activeSeries = series.find((s) => s.id === selectedSeriesId) ?? series[0];

  const handleBatchGenerate = () => {
    const lines = batchTitles
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0 || !activeSeries) {
      setFeedback(t(lang, 'أدخل عنواناً واحداً على الأقل.', 'Enter at least one book title.'));
      return;
    }

    const existingTitles = new Set(books.map((b) => b.titleEn.toLowerCase()));
    const created: BookProject[] = [];
    let skipped = 0;

    lines.forEach((title, idx) => {
      if (existingTitles.has(title.toLowerCase())) {
        skipped += 1;
        return;
      }
      const id = `BK-BFT-${Date.now().toString().slice(-4)}-${idx + 1}`;
      const category = overrideCategory === 'inherit' ? activeSeries.defaultCategory : overrideCategory;
      const now = new Date().toISOString();
      const generatedScenes = Array.from({ length: Math.max(1, Math.min(40, sceneTemplateCount)) }, (_, sIdx) => ({
        id: `SCN-${id.slice(-4)}-${String(sIdx + 1).padStart(2, '0')}`,
        order: sIdx + 1,
        titleAr: `مشهد ${sIdx + 1} — ${title}`,
        titleEn: `Scene ${sIdx + 1} — ${title}`,
        actionAr: 'وصف الحدث والتكوين المبدئي قابل للتخصيص في المرحلة 2',
        actionEn: 'Initial scene description ready for customization in Stage 2',
        characterIds: [],
        outputMode: 'svg' as const,
        composition: {
          framing: 'framed_margin' as const,
          perspective: 'eye_level' as const,
          density: 'balanced' as const,
          subjectScale: 0.65,
        },
        prompts: [],
        assets: [],
        qaStatus: 'NOT_RUN' as const,
      }));

      created.push({
        id,
        seriesId: activeSeries.id,
        titleAr: title,
        titleEn: title,
        category,
        audience: category === 'mandala' ? 'Adults Mindfulness' : 'Kids & Cozy Fans',
        artStyle: activeSeries.defaultStyle,
        lineStyle: activeSeries.defaultLineStyle,
        complexity: activeSeries.defaultComplexity,
        defaultOutputMode: 'svg',
        printProfile: { ...activeSeries.defaultPrintProfile },
        characters: [],
        environments: [],
        scenes: generatedScenes,
        frontMatter: {
          includeTitle: true,
          includeCopyright: true,
          includeBelongsTo: true,
          includeWelcome: category !== 'mandala',
          includeCertificate: category !== 'mandala',
        },
        cover: {
          mode: 'full_wrap',
          subtitleAr: 'طبعة سلسلة Bookevio المتجهية',
          subtitleEn: 'Bookevio Vector Series Edition',
          authorName: activeSeries.publisherName,
          backBlurbAr: 'وصف الغلاف الخلفي لهذا الإصدار.',
          backBlurbEn: 'Back cover blurb for this edition.',
          showGuides: true,
          primaryColor: '#3730A3',
          approved: false,
        },
        marketing: {
          descriptionAr: '',
          descriptionEn: '',
          keywords: [category, 'coloring book'],
          samplePageLimit: 10,
        },
        updatedAt: now,
        schemaVersion: 1,
      });
    });

    if (created.length > 0) {
      onCreateBooksBatch(created);
      setFeedback(
        t(
          lang,
          `تم إنشاء ${created.length} كتب مستقلة من قالب السلسلة (${skipped} مكرر متخطى). لا توريث لتقارير QA أو الأصول المعتمدة.`,
          `Created ${created.length} isolated books from series template (${skipped} duplicate skipped). Zero QA or asset leakage.`,
        ),
      );
    } else {
      setFeedback(t(lang, 'جميع العناوين موجودة مسبقاً.', 'All entered titles already exist.'));
    }
  };

  const handleImportProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const { book, blobs } = parsePortableBookEnvelope(String(reader.result ?? ''));
        onImportBook(book, blobs);
        setFeedback(
          t(
            lang,
            `تم استيراد المشروع المحمول ${book.id} بنجاح بعد التحقق من البصمة والإصدار.`,
            `Imported portable project ${book.id} after checksum and schema verification.`,
          ),
        );
      } catch (err) {
        setFeedback(
          t(
            lang,
            `رفض استيراد المشروع: ${err instanceof Error ? err.message : 'ملف تالف'}`,
            `Project import rejected: ${err instanceof Error ? err.message : 'Corrupted file'}`,
          ),
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'إدارة المشاريع ومصنع الكتب (Series Factory)', 'Projects & Series Book Factory')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t(
              lang,
              'توسعة BFT (NEW-01): توريث انتقائي من قوالب السلاسل مع overrides صريحة وعزل كامل لكل كتاب دون نسخ حالات QA.',
              'R02 BFT extension: selective inheritance from pinned series templates with explicit overrides and strict per-book isolation.',
            )}
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{t(lang, 'استيراد مشروع .bookevio.json', 'Import .bookevio.json')}</span>
          <input type="file" accept=".json" onChange={handleImportProject} className="hidden" />
        </label>
      </div>

      {/* Series Templates */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {series.map((s) => {
          const isSelected = s.id === activeSeries?.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSeriesId(s.id)}
              className={`text-start p-5 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-500'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">
                  {s.id} · rev {s.revision}
                </span>
                <span>{s.publisherName}</span>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? s.nameAr : s.nameEn}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {s.defaultCategory} · {s.defaultStyle} · {s.defaultComplexity} ·{' '}
                <span className="font-mono tabular-nums">
                  {s.defaultPrintProfile.trimWidthIn}×{s.defaultPrintProfile.trimHeightIn}"
                </span>
              </p>
            </button>
          );
        })}
      </section>

      {/* Batch Creation Studio */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <CopyPlus className="w-5 h-5 text-indigo-700 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'إنشاء دفعة كتب من قالب السلسلة المحدد', 'Batch Create Books from Selected Series')}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'عناوين الكتب (عنوان في كل سطر)', 'Book Titles (one per line)')}
            </label>
            <textarea
              value={batchTitles}
              onChange={(e) => setBatchTitles(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t(lang, 'تجاوز نوع الكتاب (Override)', 'Category Override')}
              </label>
              <select
                value={overrideCategory}
                onChange={(e) => setOverrideCategory(e.target.value as BookCategory | 'inherit')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="inherit">
                  {t(lang, 'توريث من السلسلة', 'Inherit from Series')}
                </option>
                <option value="cozy">Cozy / Bold & Easy</option>
                <option value="mandala">Mandala (No Hero/Story)</option>
                <option value="educational">Educational</option>
                <option value="story">Story Coloring</option>
                <option value="realistic">Realistic</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t(lang, 'عدد المشاهد المبدئية لكل كتاب (1–40)', 'Initial Scenes per Book (1–40)')}
              </label>
              <input
                type="number"
                min={1}
                max={40}
                value={sceneTemplateCount}
                onChange={(e) => setSceneTemplateCount(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={handleBatchGenerate}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{t(lang, 'إنشاء الدفعة الآن', 'Generate Book Batch')}</span>
            </button>
          </div>
        </div>

        {feedback && (
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            {feedback}
          </p>
        )}
      </section>

      {/* Books Directory */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t(lang, `جميع الكتب (${books.length})`, `All Books (${books.length})`)}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {books.map((book) => {
            const isActive = book.id === activeBookId;
            return (
              <div
                key={book.id}
                className={`p-5 rounded-xl border bg-white dark:bg-slate-900 flex flex-col justify-between gap-4 ${
                  isActive
                    ? 'border-indigo-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{book.id}</span>
                    <span>
                      {book.category} · {book.defaultOutputMode.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {lang === 'ar' ? book.titleAr : book.titleEn}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {book.artStyle} · {book.scenes.length} {t(lang, 'مشاهد', 'scenes')} ·{' '}
                    <span className="font-mono tabular-nums">
                      {book.printProfile.trimWidthIn}×{book.printProfile.trimHeightIn}"
                    </span>
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onExportBook(book)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t(lang, 'تصدير محمول', 'Export Portable')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBook(book.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {isActive
                        ? t(lang, 'الكتاب النشط حالياً', 'Currently Active')
                        : t(lang, 'فتح في الاستوديو', 'Open in Studio')}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
