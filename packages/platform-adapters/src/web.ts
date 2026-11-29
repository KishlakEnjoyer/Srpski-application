import Dexie, { type Table } from "dexie";
import { emptyBackup, snapshotSchema, type Backup } from "@srpski/types";
import {
  type LearningRepository,
  RevisionConflict,
  serializeBackup,
} from "./repository";

type Meta = Pick<Backup, "profile" | "settings"> & {
  id: "current";
  version: 1 | 2;
  revision: number;
};

export class WebRepository extends Dexie implements LearningRepository {
  private readonly meta!: Table<Meta, string>;
  private readonly progress!: Table<Backup["progress"][number], string>;
  private readonly attempts!: Table<Backup["attempts"][number], string>;
  private readonly cards!: Table<Backup["cards"][number], string>;
  private readonly reviews!: Table<Backup["reviews"][number], string>;

  constructor(name = "srpski-learner") {
    super(name);
    this.version(1).stores({
      meta: "id",
      progress: "lessonId",
      attempts: "id, lessonId, at",
      cards: "wordId",
      reviews: "id, wordId, at",
    });
  }

  async load() {
    return this.transaction("rw", this.tables, async () => {
      let meta = await this.meta.get("current");
      if (!meta) {
        const { version, profile, settings } = emptyBackup(Date.now());
        meta = { id: "current", revision: 0, version, profile, settings };
        await this.meta.add(meta);
      }
      const [progress, attempts, cards, reviews] = await Promise.all([
        this.progress.toArray(),
        this.attempts.toArray(),
        this.cards.toArray(),
        this.reviews.toArray(),
      ]);
      const { revision, version, profile, settings } = meta;
      return snapshotSchema.parse({
        revision,
        data: {
          version,
          profile,
          settings,
          progress,
          attempts,
          cards,
          reviews,
        },
      });
    });
  }

  async commit(expectedRevision: number, data: Backup) {
    serializeBackup(data);
    await this.transaction("rw", this.tables, async () => {
      const meta = await this.meta.get("current");
      if (meta?.revision !== expectedRevision) throw new RevisionConflict();
      const { version, profile, settings, progress, attempts, cards, reviews } =
        data;
      await Promise.all([
        this.progress.clear(),
        this.attempts.clear(),
        this.cards.clear(),
        this.reviews.clear(),
      ]);
      await Promise.all([
        this.meta.put({
          id: "current",
          revision: expectedRevision + 1,
          version,
          profile,
          settings,
        }),
        this.progress.bulkPut(progress),
        this.attempts.bulkPut(attempts),
        this.cards.bulkPut(cards),
        this.reviews.bulkPut(reviews),
      ]);
    });
  }
}
