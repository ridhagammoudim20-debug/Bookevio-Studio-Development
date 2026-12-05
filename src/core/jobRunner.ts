import { JobRecord, JobState } from './types';

export interface EnqueueJobInput {
  kind: JobRecord['kind'];
  bookId: string;
  targetId: string;
  inputFingerprint: string;
  idempotencyKey: string;
}

const VALID_TRANSITIONS: Record<JobState, JobState[]> = {
  QUEUED: ['RUNNING', 'CANCELLED', 'STALE', 'BLOCKED'],
  RUNNING: ['SUCCEEDED', 'FAILED', 'PAUSED', 'CANCEL_REQUESTED', 'INTERRUPTED', 'STALE'],
  PAUSED: ['QUEUED', 'RUNNING', 'CANCELLED', 'STALE'],
  CANCEL_REQUESTED: ['CANCELLED', 'SUCCEEDED', 'FAILED'],
  CANCELLED: [],
  FAILED: ['QUEUED'],
  INTERRUPTED: ['QUEUED'],
  SUCCEEDED: ['STALE'],
  STALE: ['QUEUED'],
  BLOCKED: ['QUEUED', 'CANCELLED'],
};

export function enqueueJob(jobs: JobRecord[], input: EnqueueJobInput): {
  jobs: JobRecord[];
  job: JobRecord;
  deduplicated: boolean;
} {
  const existing = jobs.find(
    (j) =>
      j.idempotencyKey === input.idempotencyKey &&
      (j.state === 'QUEUED' || j.state === 'RUNNING' || j.state === 'SUCCEEDED'),
  );
  if (existing) {
    return { jobs, job: existing, deduplicated: true };
  }

  const now = new Date().toISOString();
  const job: JobRecord = {
    jobId: `JOB-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    bookId: input.bookId,
    targetId: input.targetId,
    inputFingerprint: input.inputFingerprint,
    idempotencyKey: input.idempotencyKey,
    state: 'QUEUED',
    attempts: 0,
    createdAt: now,
    updatedAt: now,
  };

  return { jobs: [job, ...jobs], job, deduplicated: false };
}

export function transitionJobState(
  jobs: JobRecord[],
  jobId: string,
  nextState: JobState,
  error?: string,
): JobRecord[] {
  return jobs.map((job) => {
    if (job.jobId !== jobId) return job;
    const allowed = VALID_TRANSITIONS[job.state];
    if (!allowed.includes(nextState)) {
      throw new Error(`Invalid job state transition: ${job.state} -> ${nextState}`);
    }
    return {
      ...job,
      state: nextState,
      attempts: nextState === 'RUNNING' ? job.attempts + 1 : job.attempts,
      error: error ?? (nextState === 'SUCCEEDED' ? undefined : job.error),
      updatedAt: new Date().toISOString(),
    };
  });
}

export function invalidateStaleJobs(
  jobs: JobRecord[],
  bookId: string,
  targetId: string,
  newFingerprint: string,
): JobRecord[] {
  const now = new Date().toISOString();
  return jobs.map((job) => {
    if (
      job.bookId === bookId &&
      job.targetId === targetId &&
      job.inputFingerprint !== newFingerprint &&
      (job.state === 'QUEUED' || job.state === 'RUNNING' || job.state === 'SUCCEEDED')
    ) {
      return { ...job, state: 'STALE', updatedAt: now };
    }
    return job;
  });
}

export function recoverInterruptedJobs(jobs: JobRecord[]): JobRecord[] {
  const now = new Date().toISOString();
  return jobs.map((job) =>
    job.state === 'RUNNING' ? { ...job, state: 'INTERRUPTED', updatedAt: now } : job,
  );
}
