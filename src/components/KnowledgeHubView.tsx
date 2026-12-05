import React, { useState } from 'react';
import { Download, Plus, Search, Upload } from 'lucide-react';
import { KnowledgeItem, Language } from '../core/types';
import {
  exportPortableKnowledgeFile,
  parsePortableKnowledgeEnvelope,
} from '../core/storage';
import { t } from '../core/i18n';

interface KnowledgeHubViewProps {
  lang: Language;
  items: KnowledgeItem[];
  onAddItem: (item: KnowledgeItem) => void;
  onImportItems: (items: KnowledgeItem[]) => { added: number; skipped: number };
}

const KINDS: Array<{ id: KnowledgeItem['kind'] | 'all'; ar: string; en: string }> = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'style', ar: 'الأساليب', en: 'Styles' },
  { id: 'character_trait', ar: 'ملامح الشخصيات', en: 'Character Traits' },
  { id: 'environment', ar: 'البيئات', en: 'Environments' },
  { id: 'event', ar: 'الأحداث', en: 'Events' },
  { id: 'print_rule', ar: 'قواعد الطباعة', en: 'Print Rules' },
];

export const KnowledgeHubView: React.FC<KnowledgeHubViewProps> = ({
  lang,
  items,
  onAddItem,
  onImportItems,
}) => {
  const [kindFilter, setKindFilter] = useState<KnowledgeItem['kind'] | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newKind, setNewKind] = useState<KnowledgeItem['kind']>('style');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [summaryAr, setSummaryAr] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [importNotice, setImportNotice] = useState<string>('');

  const filtered = items.filter((item) => {
    if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.titleAr.toLowerCase().includes(q) ||
      item.titleEn.toLowerCase().includes(q) ||
      item.summaryAr.toLowerCase().includes(q) ||
      item.summaryEn.toLowerCase().includes(q) ||
      item.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() && !titleEn.trim()) return;
    onAddItem({
      id: `KH-${newKind.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      kind: newKind,
      titleAr: titleAr.trim() || titleEn.trim(),
      titleEn: titleEn.trim() || titleAr.trim(),
      category: newKind,
      summaryAr: summaryAr.trim() || summaryEn.trim(),
      summaryEn: summaryEn.trim() || summaryAr.trim(),
      tags: [newKind, 'custom'],
      revision: 1,
    });
    setTitleAr('');
    setTitleEn('');
    setSummaryAr('');
    setSummaryEn('');
    setShowAdd(false);
  };

  const handleExportJson = () => {
    exportPortableKnowledgeFile(filtered, kindFilter);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parsePortableKnowledgeEnvelope(String(reader.result ?? ''));
        const result = onImportItems(parsed);
        setImportNotice(
          t(
            lang,
            `تم استيراد المكتبة بنجاح: أضيف ${result.added} سجل وتخطي ${result.skipped} مكرر.`,
            `Library imported: ${result.added} added, ${result.skipped} duplicate(s) skipped.`,
          ),
        );
      } catch (err) {
        setImportNotice(
          t(
            lang,
            `رفض الاستيراد: ${err instanceof Error ? err.message : 'ملف غير صالح'}`,
            `Import rejected: ${err instanceof Error ? err.message : 'Invalid file'}`,
          ),
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'مركز المعرفة المستقل (Knowledge Hub)', 'Independent Knowledge Hub')}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t(
              lang,
              'مكتبة محلية بإصدارات ثابتة للأساليب والملامح والبيئات والأحداث وقواعد الطباعة؛ تعديل السجل العام لا يغير الكتب المعتمدة سابقاً.',
              'Local versioned library for styles, traits, environments, events, and print rules; edits never mutate approved book snapshots.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>{t(lang, 'استيراد .bookevlib.json', 'Import .bookevlib.json')}</span>
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t(lang, 'تصدير .bookevlib.json', 'Export .bookevlib.json')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t(lang, 'إضافة سجل معرفة', 'Add Knowledge Record')}</span>
          </button>
        </div>
      </div>

      {importNotice && (
        <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 rounded-lg px-3.5 py-2.5">
          {importNotice}
        </p>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKindFilter(k.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                kindFilter === k.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang === 'ar' ? k.ar : k.en}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'ابحث في السجلات والوسوم...', 'Search records & tags...')}
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-800 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t(lang, 'سجل جديد في المكتبة العامة', 'New Global Library Record')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as KnowledgeItem['kind'])}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="style">{t(lang, 'أسلوب فني', 'Art Style')}</option>
              <option value="character_trait">{t(lang, 'ملامح شخصية', 'Character Trait')}</option>
              <option value="environment">{t(lang, 'بيئة ومكان', 'Environment')}</option>
              <option value="event">{t(lang, 'حدث قصصي', 'Story Event')}</option>
              <option value="print_rule">{t(lang, 'قاعدة طباعة', 'Print Rule')}</option>
            </select>
            <input
              type="text"
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
              placeholder={t(lang, 'الاسم بالعربية', 'Arabic Name')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={t(lang, 'الاسم بالإنجليزية', 'English Name')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={summaryAr}
              onChange={(e) => setSummaryAr(e.target.value)}
              placeholder={t(lang, 'وصف مختصر بالعربية', 'Arabic Summary')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={summaryEn}
              onChange={(e) => setSummaryEn(e.target.value)}
              placeholder={t(lang, 'وصف مختصر بالإنجليزية', 'English Summary')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
            >
              {t(lang, 'إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
            >
              {t(lang, 'حفظ السجل', 'Save Record')}
            </button>
          </div>
        </form>
      )}

      {/* Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {item.id} · rev {item.revision}
              </span>
              <span>{item.category}</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'ar' ? item.titleAr : item.titleEn}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lang === 'ar' ? item.summaryAr : item.summaryEn}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-500 pt-1">
              {item.tags.join(' · ')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
