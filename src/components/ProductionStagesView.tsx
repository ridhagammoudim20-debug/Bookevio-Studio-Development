import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  RefreshCw,
  ShieldAlert,
  Upload,
  ZoomIn,
} from 'lucide-react';
import {
  BookProject,
  Language,
  OutputMode,
  RightsStatus,
  SceneItem,
} from '../core/types';
import {
  computeContextFingerprint,
  inspectSvgMarkup,
  renderDeterministicPrompt,
  sanitizeSvgForPreview,
} from '../core/promptEngine';
import {
  buildCanonicalPagePlan,
  calculateSpineWidthInches,
  evaluateBookQA,
} from '../core/qaEngine';
import { t } from '../core/i18n';

interface ProductionStagesViewProps {
  stage: 'stage_1' | 'stage_2' | 'stage_3' | 'stage_4' | 'stage_5' | 'stage_6';
  lang: Language;
  book: BookProject;
  onUpdateBook: (updater: (prev: BookProject) => BookProject) => void;
  onExportPortable: () => void;
}

export const ProductionStagesView: React.FC<ProductionStagesViewProps> = ({
  stage,
  lang,
  book,
  onUpdateBook,
  onExportPortable,
}) => {
  // Stage 1 state
  const [newCharName, setNewCharName] = useState('');
  const [newCharSpecies, setNewCharSpecies] = useState('Cat');
  const [newCharFeatures, setNewCharFeatures] = useState('');

  // Stage 2 state
  const [newSceneTitle, setNewSceneTitle] = useState('');
  const [newSceneAction, setNewSceneAction] = useState('');

  // Stage 3 state
  const [selectedSceneId, setSelectedSceneId] = useState<string>(book.scenes[0]?.id ?? '');
  const [promptLang, setPromptLang] = useState<Language>(lang);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string>('');

  const activeScene: SceneItem | undefined = useMemo(
    () => book.scenes.find((s) => s.id === selectedSceneId) ?? book.scenes[0],
    [book.scenes, selectedSceneId],
  );

  const canonicalPages = useMemo(() => buildCanonicalPagePlan(book), [book]);
  const spineWidthIn = useMemo(
    () => calculateSpineWidthInches(canonicalPages.length, book.printProfile.paperType),
    [canonicalPages.length, book.printProfile.paperType],
  );
  const qaSummary = useMemo(() => evaluateBookQA(book), [book]);

  // STAGE 1: Visual Identity & World
  if (stage === 'stage_1') {
    const handleAddCharacter = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCharName.trim()) return;
      onUpdateBook((prev) => ({
        ...prev,
        characters: [
          ...prev.characters,
          {
            id: `CHR-${Date.now().toString().slice(-4)}`,
            nameAr: newCharName.trim(),
            nameEn: newCharName.trim(),
            species: newCharSpecies.trim() || 'Character',
            role: prev.characters.length === 0 ? 'hero' : 'companion',
            features: newCharFeatures.trim() || 'Clean expressive outlines',
            outfit: 'Signature cozy outfit',
            sheetMode: '2x2',
            approved: false,
          },
        ],
      }));
      setNewCharName('');
      setNewCharFeatures('');
    };

    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
          <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
            {t(lang, 'المرحلة 1 من 6', 'Stage 1 of 6')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'الهوية البصرية والعالم (Character & Environment DNA)', 'Visual Identity & World')}
          </h1>
        </div>

        {book.category === 'mandala' ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t(lang, 'تخطٍ تكيفي مبرر لمشروع Mandala', 'Adaptive Skip Active for Mandala Project')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t(
                lang,
                'وفق قرار WORKFLOW-01، مشاريع الماندالا لا تتطلب بطلاً أو قصة أو بيئة ثابتة. يمكنك الانتقال مباشرة إلى المرحلة 2 (تخطيط الصفحات والأنماط الهندسية).',
                'Per WORKFLOW-01, Mandala projects do not require a hero character or story world. Proceed directly to Stage 2 (Pattern & Scene Planning).',
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Characters */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t(lang, 'الشخصيات المعتمدة (Character DNA)', 'Approved Characters (Character DNA)')}
              </h2>

              <div className="space-y-3">
                {book.characters.map((char) => (
                  <div
                    key={char.id}
                    className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {char.id} · {char.role} · {char.species} · Sheet {char.sheetMode}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {lang === 'ar' ? char.nameAr : char.nameEn}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBook((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === char.id ? { ...c, approved: !c.approved } : c,
                            ),
                          }))
                        }
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          char.approved
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {char.approved
                          ? t(lang, 'مرجع معتمد', 'Approved')
                          : t(lang, 'اعتماد المرجع', 'Approve')}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{char.features}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCharacter} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newCharName}
                    onChange={(e) => setNewCharName(e.target.value)}
                    placeholder={t(lang, 'اسم الشخصية الجديدة', 'New Character Name')}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    value={newCharSpecies}
                    onChange={(e) => setNewCharSpecies(e.target.value)}
                    placeholder={t(lang, 'النوع (قط، أرنب، دب...)', 'Species (Cat, Bunny, Bear...)')}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <input
                  type="text"
                  value={newCharFeatures}
                  onChange={(e) => setNewCharFeatures(e.target.value)}
                  placeholder={t(lang, 'الملامح الثابتة والملابس...', 'Fixed visual traits & outfit...')}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t(lang, 'إضافة شخصية إلى الهوية', 'Add Character DNA')}</span>
                </button>
              </form>
            </div>

            {/* Environments */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t(lang, 'البيئات والعناصر الثابتة (Environment DNA)', 'Environments & Fixed Props')}
              </h2>
              <div className="space-y-3">
                {book.environments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t(lang, 'لا توجد بيئات مسجلة بعد لهذا الكتاب.', 'No environments registered yet.')}
                  </p>
                ) : (
                  book.environments.map((env) => (
                    <div
                      key={env.id}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {env.id} · {env.mood}
                        </span>
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {env.approved ? t(lang, 'معتمد', 'Approved') : t(lang, 'مسودة', 'Draft')}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {lang === 'ar' ? env.nameAr : env.nameEn}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{env.setting}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t(lang, 'العناصر الثابتة: ', 'Fixed Props: ')}
                        {env.fixedProps.join(' · ')}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // STAGE 2: Content & Scene Planning
  if (stage === 'stage_2') {
    const orderedScenes = [...book.scenes].sort((a, b) => a.order - b.order);

    const handleAddScene = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newSceneTitle.trim()) return;
      const nextOrder = orderedScenes.length + 1;
      const newScene: SceneItem = {
        id: `SCN-${String(nextOrder).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        order: nextOrder,
        titleAr: newSceneTitle.trim(),
        titleEn: newSceneTitle.trim(),
        actionAr: newSceneAction.trim() || 'مشهد تلوين جديد جاهز لتوليد الموجه',
        actionEn: newSceneAction.trim() || 'New coloring scene ready for prompt generation',
        characterIds: book.characters[0] ? [book.characters[0].id] : [],
        environmentId: book.environments[0]?.id,
        outputMode: book.defaultOutputMode,
        composition: {
          framing: 'framed_margin',
          perspective: 'eye_level',
          density: 'balanced',
          subjectScale: 0.65,
        },
        prompts: [],
        assets: [],
        qaStatus: 'NOT_RUN',
      };
      onUpdateBook((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
      setNewSceneTitle('');
      setNewSceneAction('');
    };

    const moveScene = (sceneId: string, direction: -1 | 1) => {
      const idx = orderedScenes.findIndex((s) => s.id === sceneId);
      const swapIdx = idx + direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= orderedScenes.length) return;
      const copy = [...orderedScenes];
      const temp = copy[idx];
      copy[idx] = copy[swapIdx];
      copy[swapIdx] = temp;
      const normalized = copy.map((s, i) => ({ ...s, order: i + 1 }));
      onUpdateBook((prev) => ({ ...prev, scenes: normalized }));
    };

    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
          <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
            {t(lang, 'المرحلة 2 من 6', 'Stage 2 of 6')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'تخطيط المحتوى والمشاهد والتكوين (Content & Composition)', 'Content, Scenes & Composition Plan')}
          </h1>
        </div>

        <form
          onSubmit={handleAddScene}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
        >
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'عنوان المشهد الجديد', 'New Scene Title')}
            </label>
            <input
              type="text"
              value={newSceneTitle}
              onChange={(e) => setNewSceneTitle(e.target.value)}
              placeholder={t(lang, 'مثال: ركن القراءة الصباحي', 'e.g. Morning Reading Nook')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t(lang, 'وصف الحدث', 'Scene Action')}
            </label>
            <input
              type="text"
              value={newSceneAction}
              onChange={(e) => setNewSceneAction(e.target.value)}
              placeholder={t(lang, 'ماذا يحدث في المشهد؟', 'What happens in this scene?')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'إضافة مشهد إلى الخطة', 'Add Scene to Plan')}</span>
          </button>
        </form>

        <div className="space-y-3">
          {orderedScenes.map((scene, idx) => (
            <div
              key={scene.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  #{scene.order} · {scene.id} · {scene.outputMode.toUpperCase()} · QA: {scene.qaStatus}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'ar' ? scene.titleAr : scene.titleEn}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {lang === 'ar' ? scene.actionAr : scene.actionEn}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={scene.composition.framing}
                  onChange={(e) =>
                    onUpdateBook((prev) => ({
                      ...prev,
                      scenes: prev.scenes.map((s) =>
                        s.id === scene.id
                          ? {
                              ...s,
                              composition: {
                                ...s.composition,
                                framing: e.target.value as SceneItem['composition']['framing'],
                              },
                            }
                          : s,
                      ),
                    }))
                  }
                  className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
                >
                  <option value="framed_margin">Framed Margin</option>
                  <option value="full_bleed">Full Bleed</option>
                  <option value="centered_vignette">Centered Vignette</option>
                </select>

                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveScene(scene.id, -1)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Move scene up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === orderedScenes.length - 1}
                  onClick={() => moveScene(scene.id, 1)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Move scene down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // STAGE 3: Artwork & Prompt Lab (SVG-first + 800% Zoom + Rights)
  if (stage === 'stage_3') {
    if (!activeScene) {
      return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t(lang, 'أضف مشهداً في المرحلة 2 أولاً لبدء الإنتاج.', 'Add a scene in Stage 2 first to start production.')}
          </p>
        </div>
      );
    }

    const renderedPrompt = renderDeterministicPrompt(book, activeScene, promptLang, activeScene.outputMode);
    const currentFingerprint = computeContextFingerprint(book, activeScene, activeScene.outputMode);
    const latestAsset = activeScene.assets[activeScene.assets.length - 1];

    const handleCopyPrompt = async () => {
      try {
        await navigator.clipboard.writeText(renderedPrompt);
        setCopiedId(activeScene.id);
        setTimeout(() => setCopiedId(null), 1800);
      } catch {
        setCopiedId(null);
      }
    };

    const handleSavePromptRevision = () => {
      onUpdateBook((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === activeScene.id
            ? {
                ...s,
                prompts: [
                  ...s.prompts,
                  {
                    id: `PRM-${s.id}-${s.prompts.length + 1}`,
                    revision: s.prompts.length + 1,
                    language: promptLang,
                    outputMode: s.outputMode,
                    renderedText: renderedPrompt,
                    contextFingerprint: currentFingerprint,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : s,
        ),
      }));
    };

    const handleSvgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        const inspection = inspectSvgMarkup(text);
        const sanitized = sanitizeSvgForPreview(text);
        const nextRev = activeScene.assets.length + 1;
        onUpdateBook((prev) => ({
          ...prev,
          scenes: prev.scenes.map((s) =>
            s.id === activeScene.id
              ? {
                  ...s,
                  qaStatus: inspection.hasEmbeddedImage ? 'FAIL' : 'HUMAN_REVIEW',
                  assets: [
                    ...s.assets,
                    {
                      id: `AST-${s.id}-R${nextRev}`,
                      revision: nextRev,
                      outputMode: s.outputMode,
                      svgContent: sanitized,
                      fileName: file.name,
                      inspection,
                      rightsStatus: 'UNKNOWN',
                      rightsNotes: 'Uploaded locally — verify rights before release',
                      approved: false,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : s,
          ),
        }));
        setUploadNotice(
          inspection.hasEmbeddedImage
            ? t(
                lang,
                'تحذير V6-VEC-03: يحتوي الملف على صورة نقطية <image> مضمنة ولا يقبل كـ Native Pure SVG.',
                'V6-VEC-03 Alert: File contains embedded raster <image> and cannot pass as Native Pure SVG.',
              )
            : t(
                lang,
                `تم فحص واستيراد SVG أصلي (${inspection.pathCount} عنصر مسار). يرجى توثيق الحقوق قبل الاعتماد.`,
                `Native SVG inspected and imported (${inspection.pathCount} vector primitives). Verify rights before approval.`,
              ),
        );
      };
      reader.readAsText(file);
    };

    const handleUpdateRights = (status: RightsStatus) => {
      if (!latestAsset) return;
      onUpdateBook((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === activeScene.id
            ? {
                ...s,
                assets: s.assets.map((a) =>
                  a.id === latestAsset.id ? { ...a, rightsStatus: status } : a,
                ),
              }
            : s,
        ),
      }));
    };

    const handleToggleAssetApproval = () => {
      if (!latestAsset) return;
      onUpdateBook((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === activeScene.id
            ? {
                ...s,
                qaStatus: !latestAsset.approved ? 'PASS' : 'HUMAN_REVIEW',
                assets: s.assets.map((a) =>
                  a.id === latestAsset.id ? { ...a, approved: !a.approved } : a,
                ),
              }
            : s,
        ),
      }));
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
              {t(lang, 'المرحلة 3 من 6 · مختبر الموجهات (PLB) وSVG-First', 'Stage 3 of 6 · Prompt Lab (PLB) & SVG-First')}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {t(lang, 'إنتاج الرسومات والفحص المتجهي عند 800%', 'Artwork Production & 800% Vector Inspection')}
            </h1>
          </div>

          <select
            value={activeScene.id}
            onChange={(e) => setSelectedSceneId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
          >
            {book.scenes.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.order} — {lang === 'ar' ? s.titleAr : s.titleEn}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Contextual Prompt Card */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t(lang, 'بطاقة الموجه السياقي (AI اليدوي)', 'Contextual Prompt Card (Manual AI)')}
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {currentFingerprint}
              </span>
            </div>

            {/* Output Mode & Language */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                {(['svg', 'raster', 'hybrid'] as OutputMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onUpdateBook((prev) => ({
                        ...prev,
                        scenes: prev.scenes.map((s) =>
                          s.id === activeScene.id ? { ...s, outputMode: mode } : s,
                        ),
                      }))
                    }
                    className={`px-2.5 py-1 text-xs font-medium uppercase rounded-md cursor-pointer ${
                      activeScene.outputMode === mode
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                {(['ar', 'en'] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setPromptLang(l)}
                    className={`px-2.5 py-1 text-xs font-medium uppercase rounded-md cursor-pointer ${
                      promptLang === l
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <pre className="whitespace-pre-wrap text-xs leading-relaxed font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 text-slate-800 dark:text-slate-200 max-h-64 overflow-y-auto">
              {renderedPrompt}
            </pre>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
              >
                {copiedId === activeScene.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedId === activeScene.id
                    ? t(lang, 'تم النسخ', 'Copied')
                    : t(lang, 'نسخ الموجه', 'Copy Prompt')}
                </span>
              </button>
              <button
                type="button"
                onClick={handleSavePromptRevision}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {t(lang, `حفظ إصدار (${activeScene.prompts.length})`, `Save Revision (${activeScene.prompts.length})`)}
                </span>
              </button>
            </div>
          </div>

          {/* SVG Inspector & 800% Zoom Viewport */}
          <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t(lang, 'عارض وفاحص الأصول المتجهية', 'Vector Asset Preview & Inspector')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {latestAsset
                    ? `${latestAsset.fileName} · ${latestAsset.inspection.actualType} · ${latestAsset.inspection.pathCount} paths`
                    : t(lang, 'لا يوجد أصل مرفق بعد لهذا المشهد', 'No artwork asset attached yet')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
                  <ZoomIn className="w-3.5 h-3.5 text-slate-500 mx-1" />
                  {[100, 200, 400, 800].map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZoomPercent(z)}
                      className={`px-2 py-1 text-xs font-mono tabular-nums rounded cursor-pointer ${
                        zoomPercent === z
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t(lang, 'رفع ملف SVG', 'Import SVG')}</span>
                  <input type="file" accept=".svg,image/svg+xml" onChange={handleSvgUpload} className="hidden" />
                </label>
              </div>
            </div>

            {uploadNotice && (
              <p className="text-xs text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 rounded-lg px-3 py-2">
                {uploadNotice}
              </p>
            )}

            {/* Preview Canvas */}
            <div className="h-80 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex items-center justify-center p-4">
              {latestAsset?.svgContent ? (
                <div
                  style={{
                    width: `${zoomPercent}%`,
                    maxWidth: zoomPercent === 100 ? '280px' : 'none',
                    transition: 'width 150ms ease',
                  }}
                  className="bg-white shadow-sm rounded p-2 shrink-0"
                  dangerouslySetInnerHTML={{ __html: latestAsset.svgContent }}
                />
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t(
                    lang,
                    'انسخ الموجه أعلاه وأنشئ الرسم خارجياً ثم ارفع ملف SVG هنا للفحص والاعتماد.',
                    'Copy the prompt, generate artwork externally, then import the SVG here for vector inspection.',
                  )}
                </p>
              )}
            </div>

            {/* Rights & Approval Controls */}
            {latestAsset && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {t(lang, 'حقوق الأصل (RightsRecord):', 'Asset Rights:')}
                  </span>
                  <select
                    value={latestAsset.rightsStatus}
                    onChange={(e) => handleUpdateRights(e.target.value as RightsStatus)}
                    className="text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-slate-900 dark:text-slate-100"
                  >
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="UNKNOWN">UNKNOWN (Blocks Release)</option>
                    <option value="RESTRICTED">RESTRICTED</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAssetApproval}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    latestAsset.approved
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-indigo-700 text-white hover:bg-indigo-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {latestAsset.approved
                      ? t(lang, 'الأصل معتمد للطباعة', 'Asset Approved')
                      : t(lang, 'اعتماد هذا الإصدار', 'Approve Revision')}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STAGE 4: Page Design & Assembly
  if (stage === 'stage_4') {
    const toggleFrontMatter = (key: keyof BookProject['frontMatter']) => {
      onUpdateBook((prev) => ({
        ...prev,
        frontMatter: { ...prev.frontMatter, [key]: !prev.frontMatter[key] },
      }));
    };

    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
          <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
            {t(lang, 'المرحلة 4 من 6 · خطة الصفحات الموحدة (V6-TPL-04)', 'Stage 4 of 6 · Canonical Page Plan (V6-TPL-04)')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'تصميم وتجميع الصفحات الداخلية', 'Interior Page Design & Assembly')}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t(lang, 'الصفحات التمهيدية والختامية', 'Front & Back Matter')}
            </h2>
            <div className="space-y-2.5 text-sm">
              {(
                [
                  ['includeTitle', 'صفحة العنوان', 'Title Page'],
                  ['includeCopyright', 'حقوق النشر والطبعة', 'Copyright Page'],
                  ['includeBelongsTo', 'صفحة الملكية (Belongs To)', 'This Book Belongs To'],
                  ['includeWelcome', 'ترحيب البطل (مخفي في Mandala)', 'Hero Welcome (Skipped in Mandala)'],
                  ['includeCertificate', 'شهادة إتمام التلوين', 'Completion Certificate'],
                ] as Array<[keyof BookProject['frontMatter'], string, string]>
              ).map(([key, ar, en]) => (
                <label key={key} className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={book.frontMatter[key]}
                    onChange={() => toggleFrontMatter(key)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>{t(lang, ar, en)}</span>
                </label>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p>
                {t(lang, 'إجمالي الصفحات الفعلي: ', 'Total Canonical Pages: ')}
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {canonicalPages.length}
                </span>
              </p>
              <p>
                {t(lang, 'قاعدة V6-TPL-04: لا يُدرج غلاف الطباعة داخل PDF الداخلي أبداً.', 'V6-TPL-04: Print cover is strictly excluded from interior PDF.')}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t(lang, 'ترتيب الصفحات الفعلي للطباعة', 'Canonical Print Sequence')}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {book.printProfile.trimWidthIn}×{book.printProfile.trimHeightIn}" · {canonicalPages.length} pp
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[28rem] overflow-y-auto">
              {canonicalPages.map((pg) => (
                <div key={pg.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 w-8">
                      p.{pg.pageNumber}
                    </span>
                    <span className="text-slate-900 dark:text-slate-100">
                      {lang === 'ar' ? pg.labelAr : pg.labelEn}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {pg.kind}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STAGE 5: Cover Studio (Full Wrap Calculator & Preview)
  if (stage === 'stage_5') {
    const totalWrapWidth = Number(
      (book.printProfile.trimWidthIn * 2 + spineWidthIn + 0.25).toFixed(3),
    );
    const totalWrapHeight = Number((book.printProfile.trimHeightIn + 0.25).toFixed(3));

    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
          <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
            {t(lang, 'المرحلة 5 من 6 · الغلاف الكامل (V6-COV)', 'Stage 5 of 6 · Full-Wrap Cover Studio (V6-COV)')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'تصميم الغلاف وحساب الكعب التلقائي', 'Full-Wrap Cover & Live Spine Calculator')}
          </h1>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
              <div>
                <p className="text-slate-500">{t(lang, 'عرض الغلاف الكامل', 'Full Wrap Width')}</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{totalWrapWidth}"</p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'سماكة الكعب', 'Calculated Spine')}</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {spineWidthIn}" ({canonicalPages.length} pp)
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t(lang, 'العنوان الفرعي', 'Cover Subtitle')}
              </label>
              <input
                type="text"
                value={lang === 'ar' ? book.cover.subtitleAr : book.cover.subtitleEn}
                onChange={(e) =>
                  onUpdateBook((prev) => ({
                    ...prev,
                    cover:
                      lang === 'ar'
                        ? { ...prev.cover, subtitleAr: e.target.value }
                        : { ...prev.cover, subtitleEn: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {t(lang, 'اسم الناشر / المؤلف', 'Publisher / Author')}
              </label>
              <input
                type="text"
                value={book.cover.authorName}
                onChange={(e) =>
                  onUpdateBook((prev) => ({
                    ...prev,
                    cover: { ...prev.cover, authorName: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={book.cover.showGuides}
                  onChange={(e) =>
                    onUpdateBook((prev) => ({
                      ...prev,
                      cover: { ...prev.cover, showGuides: e.target.checked },
                    }))
                  }
                />
                <span>{t(lang, 'إظهار خطوط القص والباركود الإرشادية', 'Show Trim & Barcode Guides')}</span>
              </label>

              <input
                type="color"
                value={book.cover.primaryColor}
                onChange={(e) =>
                  onUpdateBook((prev) => ({
                    ...prev,
                    cover: { ...prev.cover, primaryColor: e.target.value },
                  }))
                }
                aria-label="Cover base color"
                className="w-8 h-8 rounded cursor-pointer border border-slate-300"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateBook((prev) => ({
                  ...prev,
                  cover: { ...prev.cover, approved: !prev.cover.approved },
                }))
              }
              className={`w-full py-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                book.cover.approved
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-indigo-700 text-white hover:bg-indigo-800'
              }`}
            >
              {book.cover.approved
                ? t(lang, 'الغلاف معتمد (اضغط لإلغاء الاعتماد)', 'Cover Approved (Click to Unapprove)')
                : t(lang, 'اعتماد الغلاف للطباعة', 'Approve Full-Wrap Cover')}
            </button>
          </div>

          {/* Live Full Wrap SVG Preview */}
          <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t(lang, 'معاينة الغلاف الكامل (خلفي + كعب + أمامي)', 'Full-Wrap Preview (Back + Spine + Front)')}</span>
              <span className="font-mono tabular-nums">
                {totalWrapWidth}" × {totalWrapHeight}"
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-6 flex items-center justify-center">
              <svg viewBox="0 0 840 420" className="w-full max-w-2xl rounded shadow-md">
                <rect x="0" y="0" width="840" height="420" fill={book.cover.primaryColor} />
                {/* Spine Band */}
                <rect x="404" y="0" width="32" height="420" fill="#0F172A" fillOpacity="0.28" />
                {/* Front Panel (Right in LTR cover wrap) */}
                <rect x="456" y="34" width="350" height="352" rx="14" fill="#FFFFFF" fillOpacity="0.96" />
                <text x="631" y="135" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0F172A">
                  {lang === 'ar' ? book.titleAr : book.titleEn}
                </text>
                <text x="631" y="170" textAnchor="middle" fontSize="13" fill="#475569">
                  {lang === 'ar' ? book.cover.subtitleAr : book.cover.subtitleEn}
                </text>
                <rect x="556" y="205" width="150" height="100" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
                <text x="631" y="260" textAnchor="middle" fontSize="11" fill="#64748B">
                  {book.artStyle}
                </text>
                <text x="631" y="355" textAnchor="middle" fontSize="12" fontWeight="600" fill="#334155">
                  {book.cover.authorName}
                </text>

                {/* Back Panel */}
                <rect x="34" y="34" width="350" height="352" rx="14" fill="#FFFFFF" fillOpacity="0.12" />
                <text x="209" y="120" textAnchor="middle" fontSize="14" fontWeight="600" fill="#FFFFFF">
                  {book.cover.authorName}
                </text>
                <text x="209" y="160" textAnchor="middle" fontSize="11" fill="#E2E8F0">
                  {(lang === 'ar' ? book.cover.backBlurbAr : book.cover.backBlurbEn).slice(0, 58)}
                </text>

                {/* KDP Barcode Safe Box */}
                <rect x="244" y="310" width="120" height="60" fill="#FFFFFF" rx="4" />
                <text x="304" y="344" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#0F172A">
                  KDP ISBN BARCODE
                </text>

                {/* Guides (Non-printing overlay) */}
                {book.cover.showGuides && (
                  <g stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="6 4" fill="none">
                    <rect x="14" y="14" width="812" height="392" />
                    <line x1="404" y1="0" x2="404" y2="420" />
                    <line x1="436" y1="0" x2="436" y2="420" />
                  </g>
                )}
              </svg>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                lang,
                'قاعدة V6-COV-02: الخطوط الإرشادية الصفراء للمعاينة فقط ولا تُضمّن في ملف الطباعة النهائي.',
                'V6-COV-02: Amber trim/spine guide lines are preview-only and excluded from print export.',
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // STAGE 6: Final QA & Release Gate
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-mono text-indigo-700 dark:text-indigo-400">
            {t(lang, 'المرحلة 6 من 6 · بوابة القبول النهائي (V6-QA)', 'Stage 6 of 6 · Final QA & Release Gate (V6-QA)')}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {t(lang, 'تقرير الجودة وقرار الإطلاق (Go / No-Go)', 'Quality Report & Release Gate (Go / No-Go)')}
          </h1>
        </div>

        <button
          type="button"
          onClick={onExportPortable}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t(lang, 'تصدير حزمة المشروع المحمولة', 'Export Portable Project Bundle')}</span>
        </button>
      </div>

      {/* Gate Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {qaSummary.gateDecision === 'GO' ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50 font-mono">
              GATE: {qaSummary.gateDecision}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {qaSummary.gateDecision === 'GO'
                ? t(
                    lang,
                    'لا توجد أخطاء مانعة للإطلاق التقني. تبقى مراجعة النسخة الورقية المطبوعة خطوة بشرية خارجية.',
                    'Zero blocking technical failures. Physical proof copy remains an explicit human sign-off.',
                  )
                : t(
                    lang,
                    'توجد عناصر حرجة أو غير معتمدة تمنع قرار GO وفق قاعدة V6-QA-03.',
                    'Blocking failures or unapproved items prevent GO release per V6-QA-03.',
                  )}
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Checks Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {qaSummary.checks.map((chk) => {
            const statusColor =
              chk.status === 'PASS'
                ? 'text-emerald-700 dark:text-emerald-400'
                : chk.status === 'FAIL' || chk.status === 'BLOCKED'
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-amber-700 dark:text-amber-400';

            return (
              <div key={chk.id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                    <span>{chk.id}</span>
                    <span>·</span>
                    <span>{chk.scope}</span>
                    {chk.blocking && (
                      <>
                        <span>·</span>
                        <span className="text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          BLOCKING
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {lang === 'ar' ? chk.titleAr : chk.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {lang === 'ar' ? chk.detailAr : chk.detailEn}
                  </p>
                </div>
                <span className={`font-mono text-xs font-semibold shrink-0 ${statusColor}`}>
                  {chk.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
