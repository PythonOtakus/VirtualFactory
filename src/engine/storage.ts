import Dexie, { type EntityTable } from "dexie";
import type { ProjectDocument } from "@/types/project";

export interface StoredProject {
  id: string;
  name: string;
  updatedAt: number;
  document: ProjectDocument;
}

class VirtualFactoryDB extends Dexie {
  projects!: EntityTable<StoredProject, "id">;

  constructor() {
    super("virtual-factory");
    this.version(1).stores({
      projects: "id, name, updatedAt",
    });
  }
}

export const db = new VirtualFactoryDB();

export async function listProjects(): Promise<StoredProject[]> {
  return db.projects.orderBy("updatedAt").reverse().toArray();
}

export async function saveProject(doc: ProjectDocument, id?: string): Promise<string> {
  const projectId = id ?? crypto.randomUUID();
  await db.projects.put({
    id: projectId,
    name: doc.name,
    updatedAt: Date.now(),
    document: doc,
  });
  return projectId;
}

export async function loadProject(id: string): Promise<StoredProject | undefined> {
  return db.projects.get(id);
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
}
