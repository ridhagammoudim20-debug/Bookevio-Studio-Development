import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Library,
  Megaphone,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import {
  AppPreferences,
  BlobRecord,
  BookProject,
  KnowledgeItem,
  NavSection,
  StorageStatus,
  StudioState,
} from './core/types';
import { createInitialStudioState } from './core/seedData';
import {
  exportBookevioJson,
  exportPortableBookFile,
  loadPreferences,
  loadStudioState,
  parseWorkspaceBackupEnvelope,
  registerBlobReference,
  savePreferences,
  saveStudioState,
} from './core/storage';
import { recoverInterruptedJobs } from './core/jobRunner';
import { t } from './core/i18n';
import { DashboardView } from './components/DashboardView';
import { ProjectsFactoryView } from './components/ProjectsFactoryView';
import { BookSetupView } from './components/BookSetupView';
import { KnowledgeHubView } from './components/KnowledgeHubView';
import { ProductionStagesView } from './components/ProductionStagesView';
import { MarketingPublishingView } from './components/MarketingPublishingView';
import { BlueprintTraceabilityView } from './components/BlueprintTraceabilityView';

export function App() {
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [state, setState] = useState<StudioState>(() => createInitialStudioState());
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [hydrated, setHydrated] = useState(false);
  const [restoreNotice, setRestoreNotice] = useState<string>('');
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    mode: 'indexeddb',
    messageAr: 'جارٍ فحص قاعدة البيانات المحلية...',
    messageEn: 'Checking local IndexedDB storage...',
    lastSavedAt: new Date().toISOString(),
  });

  // Sync HTML dir, lang, and Tailwind v4 dark class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = prefs.language;
    root.dir = prefs.language === 'ar' ? 'rtl' : 'ltr';
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(prefs);
  }, [prefs]);

  // Hydrate from IndexedDB once on boot + recover interrupted jobs (JOB-007)
  useEffect(() => {
    let active = true;
    loadStudioState().then(({ state: loaded, mode, error }) => {
      if (!active) return;
      if (loaded && loaded.books && loaded.books.length > 0) {
        setState({
          ...loaded,
          blobs: loaded.blobs ?? {},
          jobs: recoverInterruptedJobs(loaded.jobs ?? []),
        });
      }
      setStorageStatus({
        mode,
        error,
        messageAr:
          mode === 'indexeddb'
            ? 'الحفظ التلقائي المحلي نشط داخل المتصفح'
            : 'IndexedDB غير متاح — استخدم التصدير اليدوي لحفظ عملك',
        messageEn:
          mode === 'indexeddb'
            ? 'Local browser autosave active'
            : 'IndexedDB unavailable — use manual export to save',
        lastSavedAt: loaded?.lastSavedAt ?? new Date().toISOString(),
      });
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes to IndexedDB after hydration
  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const timestamp = new Date().toISOString();
    saveStudioState({ ...state, lastSavedAt: timestamp }).then((res) => {
      if (!active) return;
      setStorageStatus({
        mode: res.mode,
        error: res.error,
        messageAr: res.ok
          ? 'تم الحفظ التلقائي محلياً'
          : `تعذر الحفظ المحلي (${res.error ?? 'unknown'}) — صدّر ملفك يدوياً`,
        messageEn: res.ok
          ? 'Autosaved locally'
          : `Local save unavailable (${res.error ?? 'unknown'}) — export manually`,
        lastSavedAt: timestamp,
      });
    });
    return () => {
      active = false;
    };
  }, [state, hydrated]);

  const activeBook =
    state.books.find((b) => b.id === state.activeBookId) ?? state.books[0];

  const handleUpdateActiveBook = (updater: (prev: BookProject) => BookProject) => {
    setState((prev) => {
      let nextBlobs = prev.blobs ?? {};
      const updatedBooks = prev.books.map((b) => {
        if (b.id !== activeBook.id) return b;
        const nextBook = { ...updater(b), updatedAt: new Date().toISOString() };
        // Register any newly imported SVG content into content-addressed blobs store
        const normalizedScenes = nextBook.scenes.map((scene) => ({
          ...scene,
          assets: scene.assets.map((asset) => {
            if (asset.svgContent && !asset.blobHash) {
              const registered = registerBlobReference(
                nextBlobs,
                asset.svgContent,
                'image/svg+xml',
                asset.id,
              );
              nextBlobs = registered.blobs;
              return { ...asset, blobHash: registered.hash };
            }
            return asset;
          }),
        }));
        return { ...nextBook, scenes: normalizedScenes };
      });
      return { ...prev, books: updatedBooks, blobs: nextBlobs };
    });
  };

  const handleSelectBook = (bookId: string) => {
    setState((prev) => ({ ...prev, activeBookId: bookId }));
  };

  const handleCreateBooksBatch = (newBooks: BookProject[]) => {
    setState((prev) => ({
      ...prev,
      activeBookId: newBooks[0]?.id ?? prev.activeBookId,
      books: [...newBooks, ...prev.books],
    }));
  };

  const handleImportBook = (book: BookProject, incomingBlobs: Record<string, BlobRecord>) => {
    setState((prev) => {
      const exists = prev.books.some((b) => b.id === book.id);
      const nextBooks = exists
        ? prev.books.map((b) => (b.id === book.id ? book : b))
        : [book, ...prev.books];
      const mergedBlobs: Record<string, BlobRecord> = { ...(prev.blobs ?? {}) };
      for (const [hash, blob] of Object.entries(incomingBlobs)) {
        const existing = mergedBlobs[hash];
        if (existing) {
          const refs = Array.from(new Set([...existing.references, ...blob.references]));
          mergedBlobs[hash] = { ...existing, references: refs };
        } else {
          mergedBlobs[hash] = blob;
        }
      }
      return {
        ...prev,
        activeBookId: book.id,
        books: nextBooks,
        blobs: mergedBlobs,
      };
    });
  };

  const handleAddKnowledge = (item: KnowledgeItem) => {
    setState((prev) => ({
      ...prev,
      knowledge: [item, ...prev.knowledge],
    }));
  };

  const handleImportKnowledge = (incoming: KnowledgeItem[]) => {
    const existingIds = new Set(state.knowledge.map((k) => k.id));
    const uniqueNew = incoming.filter((k) => !existingIds.has(k.id));
    if (uniqueNew.length > 0) {
      setState((prev) => ({
        ...prev,
        knowledge: [...uniqueNew, ...prev.knowledge],
      }));
    }
    return { added: uniqueNew.length, skipped: incoming.length - uniqueNew.length };
  };

  const handleRestoreWorkspaceBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const restored = parseWorkspaceBackupEnvelope(String(reader.result ?? ''));
        setState(restored);
        setRestoreNotice(
          t(
            prefs.language,
            `تمت استعادة النسخة الاحتياطية بنجاح (${restored.books.length} كتب).`,
            `Workspace backup restored successfully (${restored.books.length} books).`,
          ),
        );
      } catch (err) {
        setRestoreNotice(
          t(
            prefs.language,
            `رفض استعادة النسخة الاحتياطية: ${err instanceof Error ? err.message : 'ملف غير صالح'}`,
            `Backup restore rejected: ${err instanceof Error ? err.message : 'Invalid file'}`,
          ),
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const lang = prefs.language;

  const generalNav: Array<{
    id: NavSection;
    ar: string;
    en: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', ar: 'لوحة القيادة', en: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', ar: 'المشاريع ومصنع الكتب', en: 'Projects & Factory', icon: FolderKanban },
    { id: 'setup', ar: 'تخصيص الكتاب', en: 'Book Setup', icon: Settings2 },
    { id: 'knowledge', ar: 'مركز المعرفة', en: 'Knowledge Hub', icon: Library },
    { id: 'marketing', ar: 'التسويق والنشر', en: 'Marketing & Publish', icon: Megaphone },
    { id: 'blueprint', ar: 'مصفوفة R02 (159)', en: 'R02 Blueprint (159)', icon: FileSpreadsheet },
  ];

  const stageNav: Array<{
    id: NavSection;
    num: string;
    ar: string;
    en: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'stage_1', num: '01', ar: 'الهوية والعالم', en: 'Identity & World', icon: Palette },
    { id: 'stage_2', num: '02', ar: 'تخطيط المحتوى', en: 'Content Plan', icon: BookOpen },
    { id: 'stage_3', num: '03', ar: 'الرسومات والموجهات', en: 'Artwork & Prompts', icon: Sparkles },
    { id: 'stage_4', num: '04', ar: 'تصميم الصفحات', en: 'Page Assembly', icon: ClipboardCheck },
    { id: 'stage_5', num: '05', ar: 'الغلاف الكامل', en: 'Cover Studio', icon: BookOpen },
    { id: 'stage_6', num: '06', ar: 'الجودة والإطلاق', en: 'Final QA Gate', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside
        className={`${
          prefs.sidebarCollapsed ? 'w-16' : 'w-64'
        } shrink-0 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-all duration-150`}
      >
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          {!prefs.sidebarCollapsed && (
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
              Bookevio Studio
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              setPrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }))
            }
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t(lang, 'طي القائمة الجانبية', 'Toggle sidebar')}
          >
            {prefs.sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-5">
          <div className="space-y-1">
            {!prefs.sidebarCollapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t(lang, 'الاستوديو والإدارة', 'Studio Workspace')}
              </p>
            )}
            {generalNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  title={lang === 'ar' ? item.ar : item.en}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!prefs.sidebarCollapsed && (
                    <span className="truncate">{lang === 'ar' ? item.ar : item.en}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
            {!prefs.sidebarCollapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t(lang, 'مراحل الإنتاج (1–6)', 'Production Stages (1–6)')}
              </p>
            )}
            {stageNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  title={`${item.num}. ${lang === 'ar' ? item.ar : item.en}`}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!prefs.sidebarCollapsed && (
                    <span className="truncate">
                      <span className="font-mono text-[11px] opacity-70 me-1.5">{item.num}</span>
                      {lang === 'ar' ? item.ar : item.en}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
            <span className="font-mono text-slate-400 shrink-0">{activeBook.id}</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {lang === 'ar' ? activeBook.titleAr : activeBook.titleEn}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setPrefs((p) => ({ ...p, language: p.language === 'ar' ? 'en' : 'ar' }))
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'العربية'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
              }
              className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
              aria-label={t(lang, 'تبديل المظهر الفاتح/الداكن', 'Toggle light/dark theme')}
            >
              {prefs.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span>{t(lang, 'استعادة', 'Restore')}</span>
              <input
                type="file"
                accept=".json"
                onChange={handleRestoreWorkspaceBackup}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => exportBookevioJson(state)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t(lang, 'نسخة احتياطية', 'Export Backup')}</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            {restoreNotice && (
              <div className="mb-6 flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 rounded-lg">
                <span>{restoreNotice}</span>
                <button
                  type="button"
                  onClick={() => setRestoreNotice('')}
                  className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {t(lang, 'إغلاق', 'Dismiss')}
                </button>
              </div>
            )}

            {activeNav === 'dashboard' && (
              <DashboardView
                lang={lang}
                state={state}
                activeBook={activeBook}
                storageStatus={storageStatus}
                onNavigate={setActiveNav}
                onSelectBook={handleSelectBook}
              />
            )}

            {activeNav === 'projects' && (
              <ProjectsFactoryView
                lang={lang}
                books={state.books}
                series={state.series}
                activeBookId={activeBook.id}
                onSelectBook={handleSelectBook}
                onCreateBooksBatch={handleCreateBooksBatch}
                onExportBook={(book) => exportPortableBookFile(book, state.blobs)}
                onImportBook={handleImportBook}
              />
            )}

            {activeNav === 'setup' && (
              <BookSetupView
                lang={lang}
                book={activeBook}
                onUpdateBook={handleUpdateActiveBook}
              />
            )}

            {activeNav === 'knowledge' && (
              <KnowledgeHubView
                lang={lang}
                items={state.knowledge}
                onAddItem={handleAddKnowledge}
                onImportItems={handleImportKnowledge}
              />
            )}

            {(activeNav === 'stage_1' ||
              activeNav === 'stage_2' ||
              activeNav === 'stage_3' ||
              activeNav === 'stage_4' ||
              activeNav === 'stage_5' ||
              activeNav === 'stage_6') && (
              <ProductionStagesView
                stage={activeNav}
                lang={lang}
                book={activeBook}
                onUpdateBook={handleUpdateActiveBook}
                onExportPortable={() => exportBookevioJson(state)}
              />
            )}

            {activeNav === 'marketing' && (
              <MarketingPublishingView
                lang={lang}
                book={activeBook}
                onUpdateBook={handleUpdateActiveBook}
              />
            )}

            {activeNav === 'blueprint' && <BlueprintTraceabilityView lang={lang} />}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
