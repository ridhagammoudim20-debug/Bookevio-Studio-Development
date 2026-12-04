import { BookProject, PagePlanItem, QACheckItem } from './types';

export function buildCanonicalPagePlan(book: BookProject): PagePlanItem[] {
  const pages: PagePlanItem[] = [];
  let pageNumber = 1;

  const pushPage = (item: Omit<PagePlanItem, 'id' | 'pageNumber'>) => {
    pages.push({
      ...item,
      id: `pg_${pageNumber}_${item.kind}`,
      pageNumber,
    });
    pageNumber += 1;
  };

  if (book.frontMatter.includeTitle) {
    pushPage({
      kind: 'title',
      labelAr: 'صفحة العنوان',
      labelEn: 'Title Page',
      included: true,
    });
  }
  if (book.frontMatter.includeCopyright) {
    pushPage({
      kind: 'copyright',
      labelAr: 'حقوق النشر والطبعة',
      labelEn: 'Copyright & Edition',
      included: true,
    });
  }
  if (book.frontMatter.includeBelongsTo) {
    pushPage({
      kind: 'belongs_to',
      labelAr: 'هذا الكتاب يخص...',
      labelEn: 'This Book Belongs To',
      included: true,
    });
  }
  if (book.frontMatter.includeWelcome && book.category !== 'mandala') {
    pushPage({
      kind: 'welcome',
      labelAr: 'رسالة الترحيب بالبطل',
      labelEn: 'Hero Welcome Page',
      included: true,
    });
  }

  const orderedScenes = [...book.scenes].sort((a, b) => a.order - b.order);
  for (const scene of orderedScenes) {
    pushPage({
      kind: 'scene',
      labelAr: `المشهد ${scene.order}: ${scene.titleAr}`,
      labelEn: `Scene ${scene.order}: ${scene.titleEn}`,
      sceneId: scene.id,
      included: true,
    });
    if (book.printProfile.singleSided) {
      pushPage({
        kind: 'blank_back',
        labelAr: `ظهر فارغ للحماية من تسرب الحبر (المشهد ${scene.order})`,
        labelEn: `Blank Bleed-Guard Reverse (Scene ${scene.order})`,
        sceneId: scene.id,
        included: true,
      });
    }
  }

  if (book.frontMatter.includeCertificate) {
    pushPage({
      kind: 'certificate',
      labelAr: 'شهادة إتمام التلوين',
      labelEn: 'Completion Certificate',
      included: true,
    });
  }

  return pages;
}

export function calculateSpineWidthInches(pageCount: number, paperType: BookProject['printProfile']['paperType']): number {
  const thicknessPerPage =
    paperType === 'white_55lb' ? 0.002252 : paperType === 'cream_55lb' ? 0.0025 : 0.002347;
  return Number((pageCount * thicknessPerPage).toFixed(4));
}

export function evaluateBookQA(book: BookProject): {
  checks: QACheckItem[];
  gateDecision: 'GO' | 'NO_GO';
} {
  const pages = buildCanonicalPagePlan(book);
  const checks: QACheckItem[] = [];

  // 1. Page count bounds (KDP minimum 24 pages for paperback)
  const pageCountOk = pages.length >= 24;
  checks.push({
    id: 'QA-PRINT-PAGES',
    scope: 'print',
    titleAr: 'الحد الأدنى لعدد صفحات الطباعة (24 صفحة)',
    titleEn: 'Minimum Paperback Page Count (24 pages)',
    status: pageCountOk ? 'PASS' : 'WARNING',
    detailAr: `العدد الفعلي المخطط: ${pages.length} صفحة (${book.printProfile.singleSided ? 'طباعة وجه واحد مع ظهر فارغ' : 'وجهين'}). يتطلب KDP عادة 24 صفحة على الأقل للورقي.`,
    detailEn: `Actual canonical count: ${pages.length} pages (${book.printProfile.singleSided ? 'single-sided with blank backs' : 'double-sided'}). KDP paperback requires >= 24 pages.`,
    blocking: false,
  });

  // 2. Identity check (adaptive: skipped for Mandala)
  if (book.category !== 'mandala') {
    const approvedHeroes = book.characters.filter((c) => c.approved).length;
    checks.push({
      id: 'QA-IDENTITY-HERO',
      scope: 'identity',
      titleAr: 'اعتماد مرجع الشخصية الرئيسية (Character DNA)',
      titleEn: 'Approved Character DNA Reference',
      status: approvedHeroes > 0 ? 'PASS' : 'FAIL',
      detailAr:
        approvedHeroes > 0
          ? `تم اعتماد ${approvedHeroes} شخصية في الهوية البصرية.`
          : 'لا توجد شخصية معتمدة بعد في المرحلة 1.',
      detailEn:
        approvedHeroes > 0
          ? `${approvedHeroes} character reference(s) approved in Stage 1.`
          : 'No approved character reference in Stage 1.',
      blocking: approvedHeroes === 0,
    });
  } else {
    checks.push({
      id: 'QA-IDENTITY-MANDALA',
      scope: 'identity',
      titleAr: 'تكييف نمط Mandala (تخطي البطل والقصة مبرر)',
      titleEn: 'Mandala Adaptive Rule (Hero/Story Justifiably Skipped)',
      status: 'PASS',
      detailAr: 'مشروع Mandala يعطل متطلب البطل تلقائياً وفق قاعدة WORKFLOW-01.',
      detailEn: 'Mandala profile automatically exempts character/story requirements per WORKFLOW-01.',
      blocking: false,
    });
  }

  // 3. Vector Purity & Asset Coverage
  const scenesWithAssets = book.scenes.filter((s) => s.assets.length > 0);
  const embeddedRasterViolations = book.scenes.filter((s) => {
    const latest = s.assets[s.assets.length - 1];
    return latest && latest.outputMode === 'svg' && latest.inspection.hasEmbeddedImage;
  });

  checks.push({
    id: 'QA-VEC-PURITY',
    scope: 'vector',
    titleAr: 'نقاء SVG الأصلي (منع raster مضمن في الوضع المتجهي)',
    titleEn: 'Native SVG Purity (No Embedded Raster in Vector Mode)',
    status:
      embeddedRasterViolations.length > 0
        ? 'FAIL'
        : scenesWithAssets.length === 0
          ? 'NOT_RUN'
          : 'PASS',
    detailAr:
      embeddedRasterViolations.length > 0
        ? `تم اكتشاف ${embeddedRasterViolations.length} أصل SVG يحوي صورة نقطية مضمنة.`
        : `تم فحص ${scenesWithAssets.length} من أصل ${book.scenes.length} مشاهد؛ لا توجد مخالفات SVG مزيفة.`,
    detailEn:
      embeddedRasterViolations.length > 0
        ? `${embeddedRasterViolations.length} SVG asset(s) contain embedded raster <image> nodes.`
        : `Inspected ${scenesWithAssets.length}/${book.scenes.length} scenes; zero fake SVG violations.`,
    blocking: embeddedRasterViolations.length > 0,
  });

  // 4. Rights Record Governance (UNKNOWN is NOT clearance per DATA_CONTRACTS_R02)
  const unverifiedRights = book.scenes.filter((s) => {
    const latest = s.assets[s.assets.length - 1];
    return latest && latest.rightsStatus !== 'VERIFIED';
  });
  checks.push({
    id: 'QA-RIGHTS-CLEARANCE',
    scope: 'rights',
    titleAr: 'تخليص حقوق الأصول (UNKNOWN لا يعد تصريحاً)',
    titleEn: 'Asset Rights Clearance (UNKNOWN is not clearance)',
    status:
      scenesWithAssets.length === 0
        ? 'NOT_RUN'
        : unverifiedRights.length > 0
          ? 'FAIL'
          : 'PASS',
    detailAr:
      unverifiedRights.length > 0
        ? `${unverifiedRights.length} أصل بحالة حقوق غير موثقة (UNKNOWN/RESTRICTED).`
        : 'جميع الأصول المرفقة موثقة الحقوق.',
    detailEn:
      unverifiedRights.length > 0
        ? `${unverifiedRights.length} asset(s) have unverified or restricted rights.`
        : 'All attached assets carry verified rights clearance.',
    blocking: unverifiedRights.length > 0,
  });

  // 5. Cover Approval & Spine Calculation
  const spineIn = calculateSpineWidthInches(pages.length, book.printProfile.paperType);
  checks.push({
    id: 'QA-COVER-WRAP',
    scope: 'cover',
    titleAr: 'اعتماد الغلاف وحساب الكعب من العدد الفعلي',
    titleEn: 'Cover Approval & Live Spine Calculation',
    status: book.cover.approved ? 'PASS' : 'HUMAN_REVIEW',
    detailAr: `سماكة الكعب المحسوبة: ${spineIn} إنش (${pages.length} صفحة). الحالة: ${book.cover.approved ? 'معتمد' : 'بانتظار مراجعة واعتماد المصمم'}.`,
    detailEn: `Calculated spine width: ${spineIn} in (${pages.length} pages). Status: ${book.cover.approved ? 'Approved' : 'Awaiting designer approval'}.`,
    blocking: !book.cover.approved,
  });

  // 6. Visual Aesthetic & Physical Print Proof (Always explicit HUMAN_REVIEW per blueprint)
  checks.push({
    id: 'QA-PHYSICAL-PROOF',
    scope: 'print',
    titleAr: 'المراجعة الفنية البشرية والنسخة الورقية المطبوعة',
    titleEn: 'Human Artistic Review & Physical Proof Copy',
    status: 'HUMAN_REVIEW',
    detailAr: 'التقييم الفني وجودة الورق الفعلي لا تحسم آلياً وتبقى مراجعة بشرية صريحة (V6-QA-02).',
    detailEn: 'Artistic quality and physical print proof cannot be automated and require explicit human sign-off (V6-QA-02).',
    blocking: false,
  });

  const hasBlocking = checks.some(
    (c) => c.blocking || c.status === 'FAIL' || c.status === 'BLOCKED',
  );
  return {
    checks,
    gateDecision: hasBlocking ? 'NO_GO' : 'GO',
  };
}
