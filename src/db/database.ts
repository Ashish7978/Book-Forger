import Dexie, { type Table } from 'dexie'
import type { Project } from '../types'

export interface ProjectRecord {
  id: string
  name: string
  data: Project
  updatedAt: number
  createdAt: number
}

class BookForgeDB extends Dexie {
  projects!: Table<ProjectRecord, string>

  constructor() {
    super('bookforge-db')
    this.version(1).stores({
      projects: 'id, name, updatedAt, createdAt',
    })
  }
}

export const db = new BookForgeDB()

export async function saveProject(project: Project): Promise<void> {
  const record: ProjectRecord = {
    id: project.id,
    name: project.meta.title || 'Untitled Project',
    data: project,
    updatedAt: Date.now(),
    createdAt: project.createdAt,
  }
  await db.projects.put(record)
}

export async function loadProject(id: string): Promise<Project | undefined> {
  const record = await db.projects.get(id)
  return record?.data
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray()
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id)
}

export async function duplicateProject(id: string): Promise<Project | undefined> {
  const record = await db.projects.get(id)
  if (!record) return undefined
  const newId = crypto.randomUUID()
  const newProject: Project = {
    ...record.data,
    id: newId,
    meta: { ...record.data.meta, title: record.data.meta.title + ' (Copy)' },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await saveProject(newProject)
  return newProject
}

export async function renameProject(id: string, newTitle: string): Promise<void> {
  const record = await db.projects.get(id)
  if (!record) return
  record.data.meta.title = newTitle
  record.name = newTitle
  record.updatedAt = Date.now()
  await db.projects.put(record)
}
