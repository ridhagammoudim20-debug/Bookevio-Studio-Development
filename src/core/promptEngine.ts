import { AssetInspection, BookProject, Language, OutputMode, SceneItem } from './types';

export function computeContextFingerprint(book: BookProject, scene: SceneItem, mode: OutputMode): string {
  const raw = [
    book.id,
    book.artStyle,
    book.lineStyle,
    book.complexity,
    `${book.printProfile.trimWidthIn}x${book.printProfile.trimHeightIn}`,
    scene.id,
    scene.titleEn,
    scene.characterIds.join(','),
    scene.environmentId ?? 'none',
    mode,
    scene.composition.framing,
    scene.composition.density,
  ].join('|');

  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fp_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function renderDeterministicPrompt(
  book: BookProject,
  scene: SceneItem,
  lang: Language,
  mode: OutputMode,
): string {
  const characters = book.characters.filter((c) => scene.characterIds.includes(c.id));
  const env = book.environments.find((e) => e.id === scene.environmentId);

  const outputBlockAr =
    mode === 'svg'
      ? 'صيغة المخرج: رسم متجهي SVG أصلي خالص (مسارات نظيفة مغلقة ومفتوحة مقصودة، viewBox صريح، بلا صور نقطية <image> مضمنة، خلفية بيضاء صافية، خطوط سوداء فقط للتلوين).'
      : mode === 'raster'
        ? 'صيغة المخرج: صورة نقطية عالية الدقة 300 DPI بالأبيض والأسود الخالص (بلا تدرجات رمادية أو ظلال، جاهزة للطباعة حسب مقاس القص).'
        : 'صيغة المخرج: تركيب هجين مصرح به (طبقة خطوط متجهية أساسية + عنصر زخرفي نقطي منفصل بوضوح).';

  const outputBlockEn =
    mode === 'svg'
      ? 'Output Format: Native pure SVG vector artwork (clean vector paths, explicit viewBox, zero embedded <image> raster nodes, pure white background, crisp black coloring outlines only).'
      : mode === 'raster'
        ? 'Output Format: High-resolution 300 DPI pure black-and-white line art raster (no grayscale shading, print-ready for target trim size).'
        : 'Output Format: Declared Hybrid composition (primary vector line-art layer + explicitly separated decorative raster accent).';

  if (lang === 'ar') {
    const lines: string[] = [
      `[Bookevio Prompt | ${book.id} / ${scene.id}]`,
      `الكتاب: ${book.titleAr} | الأسلوب: ${book.artStyle} | نوع الخط: ${book.lineStyle} | التعقيد: ${book.complexity}`,
      `مقاس الطباعة: ${book.printProfile.trimWidthIn}×${book.printProfile.trimHeightIn} إنش (${book.printProfile.bleedIn > 0 ? 'مع Bleed' : 'بلا Bleed'})`,
      `المشهد: ${scene.titleAr} — ${scene.actionAr}`,
    ];

    if (book.category !== 'mandala' && characters.length > 0) {
      const charText = characters
        .map((c) => `${c.nameAr} (${c.species} — ${c.features}؛ الملابس: ${c.outfit})`)
        .join(' + ');
      lines.push(`الشخصيات المعتمدة: ${charText}`);
    }

    if (env) {
      lines.push(
        `البيئة الثابتة: ${env.nameAr} (${env.setting}) | عناصر ثابتة: ${env.fixedProps.join('، ')} | المزاج: ${env.mood}`,
      );
    }

    lines.push(
      `التكوين: إطار ${scene.composition.framing}، منظور ${scene.composition.perspective}، كثافة ${scene.composition.density}، مقياس الموضوع ${Math.round(scene.composition.subjectScale * 100)}%.`,
    );
    lines.push(outputBlockAr);
    return lines.join('\n');
  }

  const linesEn: string[] = [
    `[Bookevio Prompt | ${book.id} / ${scene.id}]`,
    `Book: ${book.titleEn} | Art Style: ${book.artStyle} | Line Style: ${book.lineStyle} | Complexity: ${book.complexity}`,
    `Print Trim: ${book.printProfile.trimWidthIn}x${book.printProfile.trimHeightIn} in (${book.printProfile.bleedIn > 0 ? 'With Bleed' : 'No Bleed'})`,
    `Scene: ${scene.titleEn} — ${scene.actionEn}`,
  ];

  if (book.category !== 'mandala' && characters.length > 0) {
    const charText = characters
      .map((c) => `${c.nameEn} (${c.species} — ${c.features}; Outfit: ${c.outfit})`)
      .join(' + ');
    linesEn.push(`Approved Characters: ${charText}`);
  }

  if (env) {
    linesEn.push(
      `Fixed Environment: ${env.nameEn} (${env.setting}) | Fixed Props: ${env.fixedProps.join(', ')} | Mood: ${env.mood}`,
    );
  }

  linesEn.push(
    `Composition: framing=${scene.composition.framing}, perspective=${scene.composition.perspective}, density=${scene.composition.density}, subjectScale=${Math.round(scene.composition.subjectScale * 100)}%.`,
  );
  linesEn.push(outputBlockEn);
  return linesEn.join('\n');
}

export function inspectSvgMarkup(svgMarkup: string): AssetInspection {
  const warnings: string[] = [];
  const trimmed = svgMarkup.trim();

  if (!trimmed.startsWith('<svg')) {
    return {
      actualType: 'unknown',
      pathCount: 0,
      hasEmbeddedImage: false,
      hasViewBox: false,
      warnings: ['Content does not begin with an <svg> root element.'],
    };
  }

  // Security sanitization check (V6-FND-06)
  if (/<script[\s>]/i.test(trimmed) || /on\w+\s*=/i.test(trimmed) || /javascript:/i.test(trimmed)) {
    warnings.push('Active script or event handler detected and blocked for security (V6-FND-06).');
  }

  const hasEmbeddedImage = /<image[\s>]/i.test(trimmed) || /data:image\/(png|jpeg|webp)/i.test(trimmed);
  const hasViewBox = /viewBox\s*=\s*["'][^"']+["']/i.test(trimmed);
  const primitiveMatches = trimmed.match(/<(path|circle|rect|ellipse|polygon|polyline|line)\b/gi);
  const pathCount = primitiveMatches ? primitiveMatches.length : 0;

  if (!hasViewBox) {
    warnings.push('Missing explicit viewBox attribute required for deterministic print scaling.');
  }
  if (hasEmbeddedImage) {
    warnings.push('Embedded raster <image> detected: cannot be certified as Native Pure SVG (V6-VEC-03).');
  }
  if (pathCount === 0) {
    warnings.push('No vector geometry primitives found in SVG.');
  }

  return {
    actualType: hasEmbeddedImage ? 'embedded_raster_svg' : 'native_svg',
    pathCount,
    hasEmbeddedImage,
    hasViewBox,
    warnings,
  };
}

export function sanitizeSvgForPreview(svgMarkup: string): string {
  return svgMarkup
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
}
