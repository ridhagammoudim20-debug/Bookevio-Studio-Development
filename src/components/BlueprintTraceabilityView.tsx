import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import developmentState from '../../DEVELOPMENT_STATE.json';
import requirementsData from '../../REQUIREMENTS_TRACEABILITY.json';
import mergeMapData from '../../MERGE_MAP_R02.json';
import { Language } from '../core/types';
import { t } from '../core/i18n';

interface BlueprintTraceabilityViewProps {
  lang: Language;
}

interface TraceabilityItem {
  id: string;
  phase?: string;
  group?: string;
  requirement: string;
  acceptance: string;
  status: string;
  auditStatus?: string;
  newWorkstream?: string;
  implementationOwner?: string;
  batch?: string;
  startBatch?: string;
  gateBatch?: string;
  testIds: string[];
}

export const BlueprintTraceabilityView: React.FC<BlueprintTraceabilityViewProps> = ({ lang }) => {
  const [query, setQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('ALL');

  const items = requirementsData.items as TraceabilityItem[];

  const getBatch = (item: TraceabilityItem) => item.batch ?? item.gateBatch ?? 'R02';
  const getWorkstream = (item: TraceabilityItem) =>
    item.newWorkstream ?? item.group ?? item.implementationOwner ?? '—';

  const batches = useMemo(() => {
    const set = new Set<string>(items.map((i) => i.batch ?? i.gateBatch ?? 'R02'));
    return ['ALL', ...Array.from(set).sort()];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const batch = item.batch ?? item.gateBatch ?? 'R02';
      const workstream = item.newWorkstream ?? item.group ?? item.implementationOwner ?? '';
      if (batchFilter !== 'ALL' && batch !== batchFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.requirement.toLowerCase().includes(q) ||
        workstream.toLowerCase().includes(q) ||
        batch.toLowerCase().includes(q) ||
        (item.auditStatus ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, batchFilter, query]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
          {developmentState.target} · {developmentState.blueprintRevision} · Batch {developmentState.currentBatch}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {t(
            lang,
            'مصفوفة تتبع المتطلبات والدمج (159 متطلباً من ملفات المستودع)',
            'R02 Requirements Traceability & Merge Map (159 Live Records)',
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {t(
            lang,
            'تُقرأ البيانات مباشرة من ملفات JSON الحاكمة في المستودع دون اختلاق حالات نجاح (جميع اختبارات القبول الرسمية NOT_RUN حتى التنفيذ الموثق).',
            'Loaded directly from the governing repository JSON files with honest status reporting (zero invented passes).',
          )}
        </p>
      </div>

      {/* Blueprint Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'إجمالي المتطلبات', 'Total Requirements')}
          </p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {requirementsData.total}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {requirementsData.legacyCount} + {requirementsData.baselineConsolidatedCount} +{' '}
            {requirementsData.r02ExtensionCount}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'حالة التطوير المعلنة', 'Blueprint State')}
          </p>
          <p className="mt-1 text-lg font-semibold font-mono text-slate-900 dark:text-slate-50">
            {developmentState.status}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Gate: {developmentState.releaseGate}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'توسعات R02 المدمجة', 'R02 Merged Extensions')}
          </p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {mergeMapData.groups.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            BFT · PLB · CMP · CLR · RGT · JOB · STR
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t(lang, 'المؤجل خارج v1.0', 'Deferred Scope')}
          </p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {developmentState.deferred.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {developmentState.deferred.slice(0, 3).join(' · ')}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
          {batches.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBatchFilter(b)}
              className={`px-2.5 py-1 text-xs font-mono rounded-md cursor-pointer ${
                batchFilter === b
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'ابحث بالمعرف أو المتطلب أو المسار...', 'Search ID, requirement, or workstream...')}
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>
            {t(lang, `عرض ${filtered.length} من ${items.length} متطلباً`, `Showing ${filtered.length} of ${items.length} requirements`)}
          </span>
          <span className="font-mono">REQUIREMENTS_TRACEABILITY.json</span>
        </div>
        <div className="overflow-x-auto max-h-[30rem] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4 text-start font-medium">ID</th>
                <th className="py-2.5 px-4 text-start font-medium">{t(lang, 'الدفعة', 'Batch')}</th>
                <th className="py-2.5 px-4 text-start font-medium">{t(lang, 'المسار', 'Workstream')}</th>
                <th className="py-2.5 px-4 text-start font-medium">{t(lang, 'المتطلب', 'Requirement')}</th>
                <th className="py-2.5 px-4 text-end font-medium">{t(lang, 'الحالة', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs font-medium text-indigo-700 dark:text-indigo-400 whitespace-nowrap align-top">
                    {item.id}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap align-top">
                    {getBatch(item)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap align-top">
                    {getWorkstream(item)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-800 dark:text-slate-200 leading-relaxed align-top">
                    <p>{item.requirement}</p>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {t(lang, 'القبول: ', 'Acceptance: ')}
                      {item.acceptance}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-end whitespace-nowrap align-top">
                    <div className="text-amber-700 dark:text-amber-400">{item.status}</div>
                    {item.auditStatus && (
                      <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.auditStatus}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
