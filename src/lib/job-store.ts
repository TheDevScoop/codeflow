import { randomUUID } from "crypto";

export interface Job<TInput = unknown, TResult = unknown> {
  id: string;
  status: "queued" | "processing" | "complete" | "failed";
  createdAt: string;
  updatedAt: string;
  error: string | null;
  input: TInput;
  idempotencyKey: string | null;
  result: TResult | null;
}

export interface CreateJobOptions {
  idempotencyKey?: string;
}

export class JobStore<TInput = unknown, TResult = unknown> {
  private jobs = new Map<string, Job<TInput, TResult>>();
  private idempotencyIndex = new Map<string, string>();

  create(payload: TInput, options: CreateJobOptions = {}): Job<TInput, TResult> {
    const idempotencyKey = options.idempotencyKey
      ? String(options.idempotencyKey)
      : "";

    if (idempotencyKey) {
      const existingId = this.idempotencyIndex.get(idempotencyKey);
      if (existingId) {
        const existing = this.jobs.get(existingId);
        if (existing) return existing;
      }
    }

    const id = randomUUID();
    const now = new Date().toISOString();

    const job: Job<TInput, TResult> = {
      id,
      status: "queued",
      createdAt: now,
      updatedAt: now,
      error: null,
      input: payload,
      idempotencyKey: idempotencyKey || null,
      result: null,
    };

    this.jobs.set(id, job);

    if (idempotencyKey) {
      this.idempotencyIndex.set(idempotencyKey, id);
    }

    return job;
  }

  get(id: string): Job<TInput, TResult> | null {
    return this.jobs.get(id) || null;
  }

  update(
    id: string,
    patch: Partial<Omit<Job<TInput, TResult>, "id" | "createdAt">>
  ): Job<TInput, TResult> | null {
    const existing = this.jobs.get(id);
    if (!existing) return null;

    const updated: Job<TInput, TResult> = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(id, updated);
    return updated;
  }

  list(): Job<TInput, TResult>[] {
    return Array.from(this.jobs.values());
  }

  delete(id: string): boolean {
    const job = this.jobs.get(id);
    if (!job) return false;

    if (job.idempotencyKey) {
      this.idempotencyIndex.delete(job.idempotencyKey);
    }

    return this.jobs.delete(id);
  }
}

// Singleton instance for the app
export const jobStore = new JobStore();
