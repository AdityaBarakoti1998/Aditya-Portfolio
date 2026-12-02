import { createContext, useContext } from 'react';
import type { ProfileData } from '../data/profile';
import type { SkillCategory } from '../data/skills';
import type { ProjectItem } from '../data/projects';

export interface PortfolioContextValue {
  profile: ProfileData;
  skills: SkillCategory[];
  projects: ProjectItem[];
  loading: boolean;
  backendAvailable: boolean;
  isAdmin: boolean;
  adminEmail: string | null;
  authConfigured: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshPortfolio: () => Promise<void>;
  saveProfile: (next: ProfileData) => Promise<void>;
  saveSkills: (next: SkillCategory[]) => Promise<void>;
  saveProjects: (next: ProjectItem[]) => Promise<void>;
  uploadThumbnail: (slug: string, file: File) => Promise<string>;
  removeThumbnail: (slug: string) => Promise<void>;
  uploadScreenshot: (slug: string, slotIndex: number, file: File) => Promise<string>;
  removeScreenshot: (slug: string, slotIndex: number) => Promise<void>;
  uploadResume: (file: File) => Promise<string>;
  removeResume: () => Promise<void>;
}

export const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
