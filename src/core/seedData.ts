import { BlobRecord, BookProject, StudioState } from './types';
import { computeContextFingerprint, inspectSvgMarkup } from './promptEngine';
import { CURRENT_SCHEMA_VERSION, registerBlobReference } from './storage';

const SAMPLE_COZY_CAT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <rect x="28" y="28" width="744" height="744" rx="24" fill="#FFFFFF" stroke="#111827" stroke-width="6"/>
  <path d="M120 620 L680 620" stroke="#111827" stroke-width="5" stroke-linecap="round"/>
  <rect x="470" y="340" width="160" height="280" rx="14" fill="#FFFFFF" stroke="#111827" stroke-width="5"/>
  <line x1="550" y1="340" x2="550" y2="620" stroke="#111827" stroke-width="4"/>
  <line x1="470" y1="480" x2="630" y2="480" stroke="#111827" stroke-width="4"/>
  <circle cx="310" cy="405" r="88" fill="#FFFFFF" stroke="#111827" stroke-width="6"/>
  <path d="M242 350 L232 272 L292 322 Z" fill="#FFFFFF" stroke="#111827" stroke-width="6" stroke-linejoin="round"/>
  <path d="M378 350 L388 272 L328 322 Z" fill="#FFFFFF" stroke="#111827" stroke-width="6" stroke-linejoin="round"/>
  <circle cx="280" cy="396" r="10" fill="#111827"/>
  <circle cx="340" cy="396" r="10" fill="#111827"/>
  <path d="M300 420 Q310 432 320 420" fill="none" stroke="#111827" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="310" cy="548" rx="92" ry="72" fill="#FFFFFF" stroke="#111827" stroke-width="6"/>
  <path d="M188 570 Q150 510 198 478" fill="none" stroke="#111827" stroke-width="6" stroke-linecap="round"/>
  <rect x="274" y="538" width="72" height="58" rx="12" fill="#FFFFFF" stroke="#111827" stroke-width="5"/>
  <path d="M346 550 C372 550 372 584 346 584" fill="none" stroke="#111827" stroke-width="5"/>
  <path d="M294 520 Q300 500 294 484 M314 520 Q320 500 314 484" fill="none" stroke="#111827" stroke-width="4" stroke-linecap="round"/>
</svg>`;

const SAMPLE_MANDALA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <rect x="24" y="24" width="752" height="752" fill="#FFFFFF" stroke="#111827" stroke-width="4"/>
  <circle cx="400" cy="400" r="290" fill="none" stroke="#111827" stroke-width="5"/>
  <circle cx="400" cy="400" r="220" fill="none" stroke="#111827" stroke-width="4"/>
  <circle cx="400" cy="400" r="145" fill="none" stroke="#111827" stroke-width="4"/>
  <circle cx="400" cy="400" r="68" fill="none" stroke="#111827" stroke-width="5"/>
  <circle cx="400" cy="400" r="22" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M400 110 C455 210 455 290 400 332 C345 290 345 210 400 110 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M400 690 C455 590 455 510 400 468 C345 510 345 590 400 690 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M110 400 C210 345 290 345 332 400 C290 455 210 455 110 400 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M690 400 C590 345 510 345 468 400 C510 455 590 455 690 400 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M195 195 C280 225 325 270 352 352 C270 325 225 280 195 195 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M605 195 C520 225 475 270 448 352 C530 325 575 280 605 195 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M195 605 C280 575 325 530 352 448 C270 475 225 520 195 605 Z" fill="none" stroke="#111827" stroke-width="4"/>
  <path d="M605 605 C520 575 475 530 448 448 C530 475 575 520 605 605 Z" fill="none" stroke="#111827" stroke-width="4"/>
</svg>`;

export function createInitialStudioState(): StudioState {
  const now = new Date().toISOString();
  let blobs: Record<string, BlobRecord> = {};

  const catBlob = registerBlobReference(blobs, SAMPLE_COZY_CAT_SVG, 'image/svg+xml', 'AST-001-R1');
  blobs = catBlob.blobs;
  const mandalaBlob = registerBlobReference(blobs, SAMPLE_MANDALA_SVG, 'image/svg+xml', 'AST-M01-R1');
  blobs = mandalaBlob.blobs;

  const cozyBook: BookProject = {
    id: 'BK-COZY-001',
    seriesId: 'SER-COZY-01',
    titleAr: 'زوايا القطة لونا الدافئة',
    titleEn: 'Luna the Cat: Cozy Corners',
    category: 'cozy',
    audience: 'Kids & Teens (6-14) / Cozy Coloring Fans',
    artStyle: 'Bold & Easy / Cozy Hygge',
    lineStyle: 'monoline',
    complexity: 'L2',
    defaultOutputMode: 'svg',
    printProfile: {
      trimWidthIn: 8.5,
      trimHeightIn: 8.5,
      bleedIn: 0,
      paperType: 'white_55lb',
      inkType: 'black_white',
      singleSided: true,
      rulesSource: 'KDP Official Paperback Specs (Local Snapshot)',
      rulesDate: '2026-12-01',
    },
    characters: [
      {
        id: 'CHR-LUNA',
        nameAr: 'لونا القطة',
        nameEn: 'Luna the Cat',
        species: 'Cat',
        role: 'hero',
        features: 'Round cheeks, big expressive eyes, small heart nose, fluffy tail',
        outfit: 'Oversized knitted cardigan and small knit scarf',
        sheetMode: '2x2',
        approved: true,
      },
      {
        id: 'CHR-MILO',
        nameAr: 'ميلو الطائر الصغير',
        nameEn: 'Milo the Little Robin',
        species: 'Bird',
        role: 'companion',
        features: 'Plump round body, tiny crest feathers, cheerful eyes',
        outfit: 'Tiny woven bow',
        sheetMode: 'single',
        approved: true,
      },
    ],
    environments: [
      {
        id: 'ENV-TEA-CORNER',
        nameAr: 'ركن الشاي والنافذة الممطرة',
        nameEn: 'Rainy Window Tea Corner',
        setting: 'Warm cottage bay window with plush cushions and wooden shelf',
        fixedProps: ['Window mullions', 'Steaming ceramic mug', 'Potted monstera', 'Open sketchbook'],
        mood: 'Calm, cozy, inviting',
        approved: true,
      },
      {
        id: 'ENV-BAKERY',
        nameAr: 'مخبز الكرواسون الصباحي',
        nameEn: 'Morning Croissant Bakery',
        setting: 'Small artisan bakery counter with bread baskets and chalkboard menu',
        fixedProps: ['Wicker bread basket', 'Cake dome', 'Hanging pennant'],
        mood: 'Warm, joyful, fragrant',
        approved: true,
      },
    ],
    scenes: [
      {
        id: 'SCN-001',
        order: 1,
        titleAr: 'شاي دافئ بجانب النافذة',
        titleEn: 'Warm Tea by the Window',
        actionAr: 'لونا تحتسي كوب كاكاو دافئاً وتراقب المطر الهادئ من النافذة',
        actionEn: 'Luna holds a steaming cocoa mug while watching gentle rain outside the window',
        characterIds: ['CHR-LUNA'],
        environmentId: 'ENV-TEA-CORNER',
        outputMode: 'svg',
        composition: {
          framing: 'framed_margin',
          perspective: 'eye_level',
          density: 'balanced',
          subjectScale: 0.65,
        },
        prompts: [],
        assets: [
          {
            id: 'AST-001-R1',
            revision: 1,
            blobHash: catBlob.hash,
            outputMode: 'svg',
            svgContent: SAMPLE_COZY_CAT_SVG,
            fileName: 'scn-001-luna-window.svg',
            inspection: inspectSvgMarkup(SAMPLE_COZY_CAT_SVG),
            rightsStatus: 'VERIFIED',
            rightsNotes: 'Original Bookevio starter vector artwork',
            approved: true,
            createdAt: now,
          },
        ],
        qaStatus: 'PASS',
      },
      {
        id: 'SCN-002',
        order: 2,
        titleAr: 'تحضير الكعك في المخبز',
        titleEn: 'Baking Pastries in the Bakery',
        actionAr: 'لونا وميلو يرتبان الكرواسون الطازج داخل السلال الخشبية',
        actionEn: 'Luna and Milo arrange freshly baked croissants inside wicker baskets',
        characterIds: ['CHR-LUNA', 'CHR-MILO'],
        environmentId: 'ENV-BAKERY',
        outputMode: 'svg',
        composition: {
          framing: 'framed_margin',
          perspective: 'three_quarter',
          density: 'balanced',
          subjectScale: 0.6,
        },
        prompts: [],
        assets: [],
        qaStatus: 'NOT_RUN',
      },
    ],
    frontMatter: {
      includeTitle: true,
      includeCopyright: true,
      includeBelongsTo: true,
      includeWelcome: true,
      includeCertificate: true,
    },
    cover: {
      mode: 'full_wrap',
      subtitleAr: '40 مشهداً مريحاً بخطوط سميكة سهلة التلوين',
      subtitleEn: '40 Bold & Easy Relaxing Coloring Scenes',
      authorName: 'Bookevio Press',
      backBlurbAr: 'استمتع بساعات من الهدوء والإبداع مع القطة لونا في زواياها الدافئة. صفحات مفردة الوجه بخطوط واضحة.',
      backBlurbEn: 'Unwind with Luna the Cat across 40 cozy corners. Crisp bold outlines printed single-sided to prevent bleed-through.',
      showGuides: true,
      primaryColor: '#3730A3',
      approved: false,
    },
    marketing: {
      descriptionAr: 'كتاب تلوين مريح بأسلوب Bold & Easy يضم مشاهد يومية دافئة للقطة لونا.',
      descriptionEn: 'A relaxing Bold & Easy coloring book featuring Luna the Cat in cozy everyday corners.',
      keywords: ['cozy coloring book', 'bold and easy', 'cute cat coloring', 'stress relief'],
      samplePageLimit: 10,
    },
    updatedAt: now,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  cozyBook.scenes[0].prompts.push({
    id: 'PRM-001-R1',
    revision: 1,
    language: 'ar',
    outputMode: 'svg',
    renderedText:
      '[Bookevio Prompt | BK-COZY-001 / SCN-001]\nالكتاب: زوايا القطة لونا الدافئة | الأسلوب: Bold & Easy / Cozy Hygge | التعقيد: L2\nالمشهد: شاي دافئ بجانب النافذة — لونا تحتسي كوب كاكاو دافئاً وتراقب المطر الهادئ من النافذة\nصيغة المخرج: رسم متجهي SVG أصلي خالص (مسارات نظيفة، viewBox صريح، بلا صور نقطية مضمنة).',
    contextFingerprint: computeContextFingerprint(cozyBook, cozyBook.scenes[0], 'svg'),
    createdAt: now,
  });

  const mandalaBook: BookProject = {
    id: 'BK-MND-002',
    seriesId: 'SER-MND-01',
    titleAr: 'هندسة الماندالا الهادئة',
    titleEn: 'Botanical Mandala Symmetry',
    category: 'mandala',
    audience: 'Adults & Mindfulness Coloring',
    artStyle: 'Mandala / Geometric Symmetry',
    lineStyle: 'monoline',
    complexity: 'L5',
    defaultOutputMode: 'svg',
    printProfile: {
      trimWidthIn: 8.5,
      trimHeightIn: 11,
      bleedIn: 0,
      paperType: 'white_55lb',
      inkType: 'black_white',
      singleSided: true,
      rulesSource: 'KDP Official Paperback Specs (Local Snapshot)',
      rulesDate: '2026-12-01',
    },
    characters: [],
    environments: [],
    scenes: [
      {
        id: 'SCN-M01',
        order: 1,
        titleAr: 'ماندالا اللوتس الثمانية',
        titleEn: 'Eight-Petal Lotus Mandala',
        actionAr: 'تكوين دائري متناظر بثماني بتلات ومركز هندسي متدرج',
        actionEn: 'Symmetric radial eight-petal lotus pattern with layered geometric rings',
        characterIds: [],
        outputMode: 'svg',
        composition: {
          framing: 'centered_vignette',
          perspective: 'top_down',
          density: 'intricate',
          subjectScale: 0.78,
        },
        prompts: [],
        assets: [
          {
            id: 'AST-M01-R1',
            revision: 1,
            blobHash: mandalaBlob.hash,
            outputMode: 'svg',
            svgContent: SAMPLE_MANDALA_SVG,
            fileName: 'scn-m01-lotus-mandala.svg',
            inspection: inspectSvgMarkup(SAMPLE_MANDALA_SVG),
            rightsStatus: 'VERIFIED',
            rightsNotes: 'Original Bookevio geometric SVG vector',
            approved: true,
            createdAt: now,
          },
        ],
        qaStatus: 'PASS',
      },
    ],
    frontMatter: {
      includeTitle: true,
      includeCopyright: true,
      includeBelongsTo: true,
      includeWelcome: false,
      includeCertificate: false,
    },
    cover: {
      mode: 'full_wrap',
      subtitleAr: 'تصاميم متناظرة متجهية للهدوء والتركيز',
      subtitleEn: 'Crisp Vector Mandalas for Calm & Focus',
      authorName: 'Bookevio Press',
      backBlurbAr: 'مجموعة هندسية دقيقة مصممة كمسارات SVG أصلية لطباعة فائقة الوضوح.',
      backBlurbEn: 'Precision geometric mandalas authored as pure native SVG paths for razor-sharp print clarity.',
      showGuides: true,
      primaryColor: '#0F766E',
      approved: true,
    },
    marketing: {
      descriptionAr: 'كتاب تلوين ماندالا للبالغين بخطوط متجهية دقيقة.',
      descriptionEn: 'Adult mandala coloring book built with pure vector symmetry.',
      keywords: ['mandala coloring', 'mindfulness', 'adult coloring book', 'geometric'],
      samplePageLimit: 8,
    },
    updatedAt: now,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    activeBookId: cozyBook.id,
    series: [
      {
        id: 'SER-COZY-01',
        nameAr: 'سلسلة الزوايا الدافئة (Bold & Easy)',
        nameEn: 'Cozy Corners Series (Bold & Easy)',
        publisherName: 'Bookevio Press',
        defaultCategory: 'cozy',
        defaultStyle: 'Bold & Easy / Cozy Hygge',
        defaultLineStyle: 'monoline',
        defaultComplexity: 'L2',
        defaultPrintProfile: cozyBook.printProfile,
        revision: 1,
      },
      {
        id: 'SER-MND-01',
        nameAr: 'سلسلة الماندالا التأملية',
        nameEn: 'Mindful Mandala Series',
        publisherName: 'Bookevio Press',
        defaultCategory: 'mandala',
        defaultStyle: 'Mandala / Geometric Symmetry',
        defaultLineStyle: 'monoline',
        defaultComplexity: 'L5',
        defaultPrintProfile: mandalaBook.printProfile,
        revision: 1,
      },
    ],
    books: [cozyBook, mandalaBook],
    knowledge: [
      {
        id: 'KH-STY-01',
        kind: 'style',
        titleAr: 'Bold & Easy (خطوط سميكة ومريحة)',
        titleEn: 'Bold & Easy',
        category: 'Art Styles',
        summaryAr: 'مساحات تلوين واسعة وخطوط خارجية متساوية السمك (3.5–5pt) مناسبة للأقلام الكحولية.',
        summaryEn: 'Generous coloring regions with clean uniform 3.5–5pt outlines tailored for alcohol markers.',
        tags: ['cozy', 'markers', 'L1-L3'],
        revision: 1,
      },
      {
        id: 'KH-STY-02',
        kind: 'style',
        titleAr: 'Mandala & Zentangle',
        titleEn: 'Mandala & Zentangle',
        category: 'Art Styles',
        summaryAr: 'تكرار هندسي دائري متناظر من المركز إلى الأطراف بدون شخصيات أو قصة.',
        summaryEn: 'Symmetric radial geometry expanding outward with no hero or story requirements.',
        tags: ['mandala', 'adults', 'L4-L6'],
        revision: 1,
      },
      {
        id: 'KH-STY-03',
        kind: 'style',
        titleAr: 'Kawaii / Chibi',
        titleEn: 'Kawaii / Chibi',
        category: 'Art Styles',
        summaryAr: 'نسب لطيفة برأس كبير وعيون لامعة وملامح مبسطة محببة للأطفال واليافعين.',
        summaryEn: 'Playful proportions with expressive eyes and simplified charming forms.',
        tags: ['kids', 'cute', 'L2-L3'],
        revision: 1,
      },
      {
        id: 'KH-CHR-01',
        kind: 'character_trait',
        titleAr: 'عيون كاواي مستديرة بلمعة مزدوجة',
        titleEn: 'Round Kawaii Eyes with Double Highlight',
        category: 'Character Features',
        summaryAr: 'تمنح الشخصية تعبيراً دافئاً وودوداً يحافظ على الثبات عبر أوراق المرجع 2×2.',
        summaryEn: 'Creates warm approachable expressions that hold consistency across 2x2 character sheets.',
        tags: ['eyes', 'hero', 'consistent'],
        revision: 1,
      },
      {
        id: 'KH-ENV-01',
        kind: 'environment',
        titleAr: 'ركن مقهى خشبي دافئ',
        titleEn: 'Warm Wooden Cafe Nook',
        category: 'Environments',
        summaryAr: 'طاولة مستديرة ونافذة مقوسة ومصباح معلق ورفوف كتب ثابتة عبر المشاهد.',
        summaryEn: 'Round table, arched window, pendant lamp, and fixed bookshelves across scenes.',
        tags: ['cozy', 'indoor', 'hygge'],
        revision: 1,
      },
      {
        id: 'KH-EVT-01',
        kind: 'event',
        titleAr: 'نزهة قطف التفاح الخريفية',
        titleEn: 'Autumn Apple Picking Picnic',
        category: 'Story Events',
        summaryAr: 'حدث موسمي مبهج يتيح إكسسوارات السلال والأوشحة وأوراق الخريف.',
        summaryEn: 'Seasonal outdoor scene supporting wicker baskets, scarves, and autumn foliage.',
        tags: ['autumn', 'outdoor', 'story'],
        revision: 1,
      },
      {
        id: 'KH-PRT-01',
        kind: 'print_rule',
        titleAr: 'قاعدة KDP لمقاس 8.5×8.5 إنش (مربع)',
        titleEn: 'KDP 8.5x8.5 in Square Trim Spec',
        category: 'Print Rules',
        summaryAr: 'مقاس شائع لكتب Cozy & Bold؛ الحد الأدنى للورقي 24 صفحة، سماكة الورق الأبيض 0.002252 إنش/صفحة.',
        summaryEn: 'Popular Bold & Easy trim; 24-page paperback minimum, white paper bulk 0.002252 in/page.',
        tags: ['kdp', '8.5x8.5', 'paperback'],
        revision: 1,
      },
    ],
    blobs,
    jobs: [],
    lastSavedAt: now,
  };
}
