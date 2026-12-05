import 'fake-indexeddb/auto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { createInitialStudioState } from '../src/core/seedData';
import {
  IndexedDBStorageAdapter,
  MemoryStorageAdapter,
  StudioRepository,
  calculateStorageFootprint,
  createPortableBookEnvelope,
  createPortableKnowledgeEnvelope,
  createWorkspaceBackupEnvelope,
  parsePortableBookEnvelope,
  parsePortableKnowledgeEnvelope,
  parseWorkspaceBackupEnvelope,
  registerBlobReference,
  removeBlobReference,
} from '../src/core/storage';
import {
  computeContextFingerprint,
  inspectSvgMarkup,
  renderDeterministicPrompt,
  sanitizeSvgForPreview,
} from '../src/core/promptEngine';
import {
  enqueueJob,
  invalidateStaleJobs,
  recoverInterruptedJobs,
  transitionJobState,
} from '../src/core/jobRunner';
import {
  buildCanonicalPagePlan,
  calculateSpineWidthInches,
  evaluateBookQA,
} from '../src/core/qaEngine';
import { BookProject } from '../src/core/types';

describe('Task 1: R02 Requirements Baseline Integrity', () => {
  it('reconciles all 159 requirements across traceability, test matrix, and merge map', () => {
    const reqJson = JSON.parse(readFileSync(resolve('REQUIREMENTS_TRACEABILITY.json'), 'utf8'));
    const testJson = JSON.parse(readFileSync(resolve('ACCEPTANCE_TEST_MATRIX.json'), 'utf8'));
    const mergeJson = JSON.parse(readFileSync(resolve('MERGE_MAP_R02.json'), 'utf8'));

    expect(reqJson.total).toBe(159);
    expect(reqJson.items).toHaveLength(159);
    expect(reqJson.legacyCount + reqJson.baselineConsolidatedCount + reqJson.r02ExtensionCount).toBe(159);
    expect(testJson.tests).toHaveLength(159);
    expect(mergeJson.groups).toHaveLength(7);

    const uniqueIds = new Set(reqJson.items.map((i: { id: string }) => i.id));
    expect(uniqueIds.size).toBe(159);
  });
});

describe('Task 4: Storage Architecture, Persistence, Failure & Backup/Restore', () => {
  it('persists and reloads state cleanly using real IndexedDB object stores', async () => {
    const dbName = `bookevio_test_${Date.now()}`;
    const adapter = new IndexedDBStorageAdapter(dbName);
    const repo = new StudioRepository(adapter);
    const initial = createInitialStudioState();

    const commitRes = await repo.commit(initial);
    expect(commitRes.ok).toBe(true);
    expect(commitRes.mode).toBe('indexeddb');

    const repo2 = new StudioRepository(new IndexedDBStorageAdapter(dbName));
    const loaded = await repo2.load();
    expect(loaded.mode).toBe('indexeddb');
    expect(loaded.state?.books).toHaveLength(initial.books.length);
    expect(loaded.state?.activeBookId).toBe(initial.activeBookId);
    expect(Object.keys(loaded.state?.blobs ?? {})).toHaveLength(Object.keys(initial.blobs).length);

    await adapter.clear();
  });

  it('handles storage write failures explicitly without fake success and keeps last-known-good state', async () => {
    const mem = new MemoryStorageAdapter();
    const repo = new StudioRepository(mem);
    const state1 = createInitialStudioState();

    const firstCommit = await repo.commit(state1);
    expect(firstCommit.ok).toBe(true);

    mem.injectWriteFailure('QuotaExceededError: simulated disk full');
    const state2 = {
      ...state1,
      activeBookId: 'BK-MND-002',
    };
    const failedCommit = await repo.commit(state2);
    expect(failedCommit.ok).toBe(false);
    expect(failedCommit.mode).toBe('memory_fallback');
    expect(failedCommit.error).toContain('QuotaExceededError');

    const recovered = repo.getLastKnownGood();
    expect(recovered?.activeBookId).toBe(state1.activeBookId);
  });

  it('round-trips workspace backups, portable projects, and knowledge libraries while rejecting tampered or future schemas', () => {
    const state = createInitialStudioState();

    // Workspace backup round-trip
    const backup = createWorkspaceBackupEnvelope(state);
    const restored = parseWorkspaceBackupEnvelope(JSON.stringify(backup));
    expect(restored.books).toHaveLength(state.books.length);

    // Tampered checksum rejection
    const tampered = { ...backup, data: { ...backup.data, activeBookId: 'TAMPERED' } };
    expect(() => parseWorkspaceBackupEnvelope(JSON.stringify(tampered))).toThrow(/checksum mismatch/i);

    // Unsupported future schemaVersion rejection
    const futureBackup = { ...backup, schemaVersion: 99 };
    expect(() => parseWorkspaceBackupEnvelope(JSON.stringify(futureBackup))).toThrow(/Unsupported future schemaVersion/i);

    // Portable single-book export/import
    const bookEnvelope = createPortableBookEnvelope(state.books[0], state.blobs);
    const importedBook = parsePortableBookEnvelope(JSON.stringify(bookEnvelope));
    expect(importedBook.book.id).toBe(state.books[0].id);
    expect(Object.keys(importedBook.blobs).length).toBeGreaterThanOrEqual(1);

    // Portable knowledge library export/import
    const khEnvelope = createPortableKnowledgeEnvelope(state.knowledge);
    const importedKh = parsePortableKnowledgeEnvelope(JSON.stringify(khEnvelope));
    expect(importedKh).toHaveLength(state.knowledge.length);
  });

  it('deduplicates identical asset bytes without merging asset identities or auto-deleting shared blobs', () => {
    const svg = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>';
    const first = registerBlobReference({}, svg, 'image/svg+xml', 'AST-BOOK1-R1');
    const second = registerBlobReference(first.blobs, svg, 'image/svg+xml', 'AST-BOOK2-R1');

    expect(first.hash).toBe(second.hash);
    expect(Object.keys(second.blobs)).toHaveLength(1);
    expect(second.blobs[first.hash].references).toEqual(['AST-BOOK1-R1', 'AST-BOOK2-R1']);

    const afterRemoveOne = removeBlobReference(second.blobs, first.hash, 'AST-BOOK1-R1');
    expect(afterRemoveOne[first.hash].references).toEqual(['AST-BOOK2-R1']);
    expect(afterRemoveOne[first.hash].content).toBe(svg);

    const footprint = calculateStorageFootprint({
      ...createInitialStudioState(),
      blobs: afterRemoveOne,
    });
    expect(footprint.blobCount).toBe(1);
    expect(footprint.uniqueBlobBytes).toBeGreaterThan(0);
  });
});

describe('Task 5 & 6: Project Isolation, Prompt Sync, SVG Security, QA & JobRunner', () => {
  it('isolates Cat and Puppy books completely during prompt rendering and updates', () => {
    const state = createInitialStudioState();
    const catBook = state.books[0];
    const puppyBook: BookProject = {
      ...structuredClone(catBook),
      id: 'BK-PUPPY-003',
      titleAr: 'يوميات الجرو اللطيف',
      titleEn: 'Cozy Puppy Everyday',
      characters: [
        {
          id: 'CHR-PUPPY',
          nameAr: 'بوبي الجرو',
          nameEn: 'Poppy the Puppy',
          species: 'Puppy',
          role: 'hero',
          features: 'Floppy ears, left-eye patch, round paws',
          outfit: 'Blue collar',
          sheetMode: '2x2',
          approved: true,
        },
      ],
      scenes: [
        {
          ...structuredClone(catBook.scenes[0]),
          id: 'SCN-PUP-01',
          characterIds: ['CHR-PUPPY'],
        },
      ],
    };

    const catPromptEn = renderDeterministicPrompt(catBook, catBook.scenes[0], 'en', 'svg');
    const puppyPromptEn = renderDeterministicPrompt(puppyBook, puppyBook.scenes[0], 'en', 'svg');
    const catPromptAr = renderDeterministicPrompt(catBook, catBook.scenes[0], 'ar', 'svg');
    const catPromptRaster = renderDeterministicPrompt(catBook, catBook.scenes[0], 'en', 'raster');

    expect(catPromptEn).toContain('Luna the Cat');
    expect(catPromptEn).not.toContain('Poppy the Puppy');
    expect(puppyPromptEn).toContain('Poppy the Puppy');
    expect(puppyPromptEn).not.toContain('Luna the Cat');
    expect(catPromptAr).toContain('لونا القطة');
    expect(catPromptEn).toContain('Native pure SVG');
    expect(catPromptRaster).toContain('300 DPI');
    expect(catPromptRaster).toContain('Luna the Cat');

    const fpSvg = computeContextFingerprint(catBook, catBook.scenes[0], 'svg');
    const fpRaster = computeContextFingerprint(catBook, catBook.scenes[0], 'raster');
    expect(fpSvg).not.toBe(fpRaster);
  });

  it('detects native pure SVG vs embedded raster SVG and strips active script payloads', () => {
    const pureSvg = '<svg viewBox="0 0 100 100"><path d="M10 10 L90 90"/></svg>';
    const fakeSvg = '<svg viewBox="0 0 100 100"><image href="data:image/png;base64,AAAA"/></svg>';
    const unsafeSvg = '<svg viewBox="0 0 100 100" onload="alert(1)"><script>evil()</script><circle cx="50" cy="50" r="20"/></svg>';

    expect(inspectSvgMarkup(pureSvg).actualType).toBe('native_svg');
    expect(inspectSvgMarkup(pureSvg).hasEmbeddedImage).toBe(false);

    const fakeInspect = inspectSvgMarkup(fakeSvg);
    expect(fakeInspect.actualType).toBe('embedded_raster_svg');
    expect(fakeInspect.hasEmbeddedImage).toBe(true);

    const unsafeInspect = inspectSvgMarkup(unsafeSvg);
    expect(unsafeInspect.warnings.some((w) => w.includes('V6-FND-06'))).toBe(true);
    const cleaned = sanitizeSvgForPreview(unsafeSvg);
    expect(cleaned).not.toContain('<script>');
    expect(cleaned).not.toContain('onload=');
  });

  it('enforces QA Go/No-Go gate, canonical page counts, and live spine calculation', () => {
    const state = createInitialStudioState();
    const cozy = state.books[0];

    const pagesSingle = buildCanonicalPagePlan(cozy);
    expect(pagesSingle.some((p) => p.kind === 'blank_back')).toBe(true);
    expect(calculateSpineWidthInches(100, 'white_55lb')).toBeCloseTo(0.2252, 4);

    // Cozy starts with cover.approved = false -> NO_GO
    expect(evaluateBookQA(cozy).gateDecision).toBe('NO_GO');

    // Approving cover clears blocking items -> GO (while keeping physical proof HUMAN_REVIEW)
    const approvedCozy: BookProject = { ...cozy, cover: { ...cozy.cover, approved: true } };
    const qaApproved = evaluateBookQA(approvedCozy);
    expect(qaApproved.gateDecision).toBe('GO');
    expect(qaApproved.checks.find((c) => c.id === 'QA-PHYSICAL-PROOF')?.status).toBe('HUMAN_REVIEW');
  });

  it('validates JobRunner idempotency, state transitions, stale invalidation, and crash recovery', () => {
    const first = enqueueJob([], {
      kind: 'svg_inspect',
      bookId: 'BK-1',
      targetId: 'SCN-1',
      inputFingerprint: 'fp_v1',
      idempotencyKey: 'inspect:BK-1:SCN-1:fp_v1',
    });
    expect(first.deduplicated).toBe(false);

    const dup = enqueueJob(first.jobs, {
      kind: 'svg_inspect',
      bookId: 'BK-1',
      targetId: 'SCN-1',
      inputFingerprint: 'fp_v1',
      idempotencyKey: 'inspect:BK-1:SCN-1:fp_v1',
    });
    expect(dup.deduplicated).toBe(true);

    const running = transitionJobState(first.jobs, first.job.jobId, 'RUNNING');
    expect(running[0].attempts).toBe(1);

    // Crash recovery turns RUNNING -> INTERRUPTED
    const recovered = recoverInterruptedJobs(running);
    expect(recovered[0].state).toBe('INTERRUPTED');

    // Stale invalidation marks mismatched fingerprints STALE
    const requeued = transitionJobState(recovered, first.job.jobId, 'QUEUED');
    const staled = invalidateStaleJobs(requeued, 'BK-1', 'SCN-1', 'fp_v2');
    expect(staled[0].state).toBe('STALE');
  });
});

describe('Task 3 & 6: Portable Build Static Audit & Headless DOM file:// Execution', () => {
  it('verifies dist-portable/index.html has zero ESM, zero external CDNs/fonts, zero cloud/AI deps, and boots in jsdom under a Unicode file:// URL', async () => {
    const portablePath = resolve('dist-portable/index.html');
    expect(existsSync(portablePath)).toBe(true);

    const html = readFileSync(portablePath, 'utf8');
    expect(html).not.toMatch(/<script[^>]+type=["']module["']/i);
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).not.toMatch(/<link[^>]+rel=["']stylesheet["']/i);
    expect(html).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/i);
    expect(html).not.toMatch(/cdn\.tailwindcss\.com|unpkg\.com|jsdelivr\.net/i);
    expect(html).not.toMatch(/@google\/genai|firebase|googleapis\.com/i);

    const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'));
    const allDeps = Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) });
    expect(allDeps).not.toContain('@google/genai');
    expect(allDeps).not.toContain('firebase');

    // Boot the actual self-contained dist-portable/index.html inside JSDOM under a Unicode file:// URL
    const unicodeFileUrl = 'file:///C:/Users/%D9%85%D8%B3%D8%AA%D8%AE%D8%AF%D9%85/Bookevio%20Studio/dist-portable/index.html';
    const dom = new JSDOM(html, {
      url: unicodeFileUrl,
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });

    // Wait briefly for React root mount + effects
    await new Promise((r) => setTimeout(r, 100));

    const rootHtml = dom.window.document.getElementById('root')?.innerHTML ?? '';
    expect(rootHtml).toContain('Bookevio Studio');
    expect(dom.window.document.documentElement.dir).toBe('rtl');
    expect(dom.window.document.documentElement.lang).toBe('ar');

    // Click language switch button (AR -> EN) and verify LTR toggle works inside portable build
    const buttons = Array.from(dom.window.document.querySelectorAll('button'));
    const langBtn = buttons.find((b) => b.textContent?.includes('EN'));
    expect(langBtn).toBeDefined();
    langBtn?.click();
    await new Promise((r) => setTimeout(r, 50));

    expect(dom.window.document.documentElement.dir).toBe('ltr');
    expect(dom.window.document.documentElement.lang).toBe('en');

    dom.window.close();
  });
});
