# عقود البيانات والخدمات — R02

هذه مواصفات سلوكية للتصميم، ليست schema نهائياً أو شفرة منفذة. يثبت المطور المخططات الفعلية وmigrations واختباراتها في D00/D01؛ يمكن تعديل أسماء الحقول لا معناها. كل سجل معرف ثابت ونطاق صريح وschemaVersion/revision/timestamps؛ تحقق العلاقات والأنواع، لا قيم مختلقة عند غياب بيانات.

| الكيان | الحقول المحورية | invariant |
|---|---|---|
| Book / SeriesTemplateRevision | bookId, seriesId, templateRevisionId, overrides, approvedSnapshot | عزل الكتاب؛ لا توريث صامت؛ لا نسخ QA |
| CompositionProfileRevision | id, type, normalizedBounds, framing, perspective, density, locks, scope | نسب 0–1 بإحداثيات موثقة؛ منفصل عن PageLayout |
| PromptRevision | id, bookId, targetId, contextSnapshot, templateVersion, providerProfileRevisionId, renderedText, manualEdits, language, outputMode | النص الفعلي immutable؛ تحديث جديد لا يمحو السابق |
| PromptEvaluation | promptRevisionId, assetRevisionIds, metrics, humanNotes, evidence | unknown وNOT_RUN عند غياب نتيجة |
| ProviderProfileRevision | id, providerLabel, modelLabel?, declaredCapabilities, instructions, evidence? | لا مفتاح API، لا قدرات مزعومة |
| AssetRevision | id, assetId, bookId?, blobHash, actualType, parentIds, promptRevisionId?, provenance | الأصل immutable؛ مشتق يشير لمصدره؛ تمييز SVG/Raster/Hybrid |
| ColorVariant | id, sourceAssetRevisionId, resultAssetRevisionId, paletteRevisionId, editHistory, outputMode | لا تعديل الأصل ولا إدراج ملون في PDF خطي بصمت |
| RightsRecord | assetRevisionId, source, license, scope, restrictions, proofRef, disclosure, reviewStatus, reviewer, reviewedAt | UNKNOWN ليس تصريحاً، جميع الآباء محفوظون |
| BlobRecord / ReferenceIndex | hash, byteLength, mediaType, references, storageLocation | dedup للبايتات لا الحقوق؛ لا حذف عند وجود مرجع مباشر أو تاريخي |
| JobRecord / Checkpoint | jobId, kind, bookId, targetId, inputFingerprint, idempotencyKey, dependencies, state, attempts, checkpoint, outputs, error | commit قابل للتعافي، stale لا يعتمد، حالة حقيقية لا تقدم مصطنع |
| QAResult / ExportManifest | inputFingerprints, rulesVersion, testStatus, evidence, outputHashes, releaseType | تغيير مدخل يبطل نتائج التبعية؛ لا نشر خارجي |

## خدمات واحدة لكل قدرة
Repository.transaction، AssetStore.put/get، FilePort.import/export، SeriesService.preview/create/update، PromptEngine.render/revise، ContentPlanner، ArtworkEngine.inspect/derive/color، PdfEngine.export/inspect، JobRunner.enqueue/pause/cancel/recover، QualityGate.evaluate. الواجهة تستدعي الخدمات؛ لا DOM أو تخزين مباشر داخل قواعد المجال. محول ذاكرة للاختبار فقط؛ محول local فعلي. لا محولات مستقبلية وهمية.

## التسلسل عند استيراد رسم
تحقق نوع وأمان وحجم ← تخزين مرحلي ببصمة ← إنشاء AssetRevision مع الحقوق والموجه ← commit رابط المشهد والأصل ← فحص تلقائي عبر JOB ← معاينة حالة صريحة. عند خطأ: احتفظ بالمصدر والمشروع، تراجع أو سجل recovery؛ لا نصف سجل معتمد. تصحيح أو تلوين ينشئ مشتقاً؛ الاعتماد يبدل reference مقصوداً لا الملف الأصلي.

## انتقالات المهام
QUEUED→RUNNING→SUCCEEDED/FAILED/PAUSED/INTERRUPTED/CANCELLED/STALE/BLOCKED؛ CANCEL_REQUESTED وسيط، توقف عند حد آمن؛ retry من FAILED/INTERRUPTED أو PAUSED إذا تطابق fingerprint، وإلا إنشاء مهمة جديدة. تحقق المفتاح idempotency قبل commit. افحص lease عند فتح تبويب ثانٍ. لا نجاح إذا فشل حفظ الناتج أو الميتاداتا. عند تعذر storage، صرّح بالوضع المؤقت ولا تعد باستئناف دائم.

## الاختبارات والتوافق
اختبر IDs المجهولة، مراجع محذوفة، Unicode، schemaVersion أحدث، بصمة غير مطابقة، مكرر، أصول مشتركة، rights متعارضة، crash قبل وبعد commit. المشروع المحمول يجب أن يكون ذاتي الاكتفاء حتى عند تخزين blob مشترك في التطبيق. لا تضمّن بيانات خاصة في حزمة النشر إلا اختياراً صريحاً.
