import {
  BACKUP_LIMIT,
  backupSchema,
  type Backup,
  type Snapshot,
} from "@srpski/types";

export interface LearningRepository {
  load(): Promise<Snapshot>;
  commit(expectedRevision: number, data: Backup): Promise<void>;
}

export class RevisionConflict extends Error {
  constructor() {
    super("conflict");
  }
}

export function serializeBackup(data: Backup): string {
  const payload = JSON.stringify(backupSchema.parse(data));
  if (new TextEncoder().encode(payload).length > BACKUP_LIMIT)
    throw new Error("size");
  return payload;
}

export async function readBackupFile(file: File): Promise<Backup> {
  if (file.size > BACKUP_LIMIT) throw new Error("size");
  const data: unknown = JSON.parse(await file.text());
  return backupSchema.parse(data);
}
