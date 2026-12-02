import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { PROFILE, type ProfileData } from '../data/profile';
import { SKILL_CATEGORIES, type SkillCategory } from '../data/skills';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { PortfolioContext } from './portfolioStore';

async function fetchCsrfToken(): Promise<string> {
  const res = await fetch('/api/auth/csrf', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Could not obtain security token from server.');
  }
  const data = (await res.json()) as { csrfToken: string };
  return data.csrfToken;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    return body.error || fallback;
  } catch {
    return fallback;
  }
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<ProfileData>(PROFILE);
  const [skills, setSkills] = useState<SkillCategory[]>(SKILL_CATEGORIES);
  const [projects, setProjects] = useState<ProjectItem[]>(PROJECTS);
  const [loading, setLoading] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [authConfigured, setAuthConfigured] = useState(true);

  const refreshPortfolio = useCallback(async () => {
    try {
      const [portfolioRes, authRes] = await Promise.all([
        fetch('/api/portfolio', { credentials: 'include' }),
        fetch('/api/auth/me', { credentials: 'include' }),
      ]);

      if (portfolioRes.ok) {
        const data = (await portfolioRes.json()) as {
          profile?: ProfileData;
          skills?: SkillCategory[];
          projects?: ProjectItem[];
        };
        if (data.profile) setProfile(data.profile);
        if (data.skills) setSkills(data.skills);
        if (data.projects) setProjects(data.projects);
        setBackendAvailable(true);
      }

      if (authRes.ok) {
        const session = (await authRes.json()) as {
          authenticated: boolean;
          configured?: boolean;
          email?: string;
        };
        setIsAdmin(Boolean(session.authenticated));
        setAdminEmail(session.email ?? null);
        setAuthConfigured(session.configured ?? true);
      }
    } catch {
      setBackendAvailable(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [portfolioRes, authRes] = await Promise.all([
          fetch('/api/portfolio', { credentials: 'include' }),
          fetch('/api/auth/me', { credentials: 'include' }),
        ]);

        if (!active) return;

        if (portfolioRes.ok) {
          const data = (await portfolioRes.json()) as {
            profile?: ProfileData;
            skills?: SkillCategory[];
            projects?: ProjectItem[];
          };
          if (data.profile) setProfile(data.profile);
          if (data.skills) setSkills(data.skills);
          if (data.projects) setProjects(data.projects);
          setBackendAvailable(true);
        }

        if (authRes.ok) {
          const session = (await authRes.json()) as {
            authenticated: boolean;
            configured?: boolean;
            email?: string;
          };
          setIsAdmin(Boolean(session.authenticated));
          setAdminEmail(session.email ?? null);
          setAuthConfigured(session.configured ?? true);
        }
      } catch {
        if (active) setBackendAvailable(false);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const csrfToken = await fetchCsrfToken();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Login failed.'));
    }
    const data = (await res.json()) as { authenticated: boolean; email?: string };
    setIsAdmin(Boolean(data.authenticated));
    setAdminEmail(data.email ?? null);
    setBackendAvailable(true);
  }, []);

  const logout = useCallback(async () => {
    const csrfToken = await fetchCsrfToken();
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    setIsAdmin(false);
    setAdminEmail(null);
  }, []);

  const saveSection = useCallback(
    async <T,>(section: 'profile' | 'skills' | 'projects', data: T) => {
      const csrfToken = await fetchCsrfToken();
      const res = await fetch(`/api/portfolio/${section}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        throw new Error(await parseError(res, `Failed to save ${section}.`));
      }
      const result = (await res.json()) as { data: T };
      return result.data;
    },
    []
  );

  const saveProfile = useCallback(
    async (next: ProfileData) => {
      const saved = await saveSection('profile', next);
      setProfile(saved);
    },
    [saveSection]
  );

  const saveSkills = useCallback(
    async (next: SkillCategory[]) => {
      const saved = await saveSection('skills', next);
      setSkills(saved);
    },
    [saveSection]
  );

  const saveProjects = useCallback(
    async (next: ProjectItem[]) => {
      const saved = await saveSection('projects', next);
      setProjects(saved);
    },
    [saveSection]
  );

  const uploadThumbnail = useCallback(async (slug: string, file: File) => {
    const csrfToken = await fetchCsrfToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`/api/upload/thumbnail/${encodeURIComponent(slug)}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
      body: form,
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Thumbnail upload failed.'));
    }
    const data = (await res.json()) as {
      thumbnailUrl: string;
      projects: ProjectItem[];
    };
    setProjects(data.projects);
    return data.thumbnailUrl;
  }, []);

  const removeThumbnail = useCallback(async (slug: string) => {
    const csrfToken = await fetchCsrfToken();
    const res = await fetch(`/api/upload/thumbnail/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Failed to remove thumbnail.'));
    }
    const data = (await res.json()) as { projects: ProjectItem[] };
    setProjects(data.projects);
  }, []);

  const uploadScreenshot = useCallback(
    async (slug: string, slotIndex: number, file: File) => {
      const csrfToken = await fetchCsrfToken();
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(
        `/api/upload/screenshot/${encodeURIComponent(slug)}/${slotIndex}`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'X-CSRF-Token': csrfToken },
          body: form,
        }
      );
      if (!res.ok) {
        throw new Error(await parseError(res, 'Screenshot upload failed.'));
      }
      const data = (await res.json()) as {
        imageUrl: string;
        projects: ProjectItem[];
      };
      setProjects(data.projects);
      return data.imageUrl;
    },
    []
  );

  const removeScreenshot = useCallback(
    async (slug: string, slotIndex: number) => {
      const csrfToken = await fetchCsrfToken();
      const res = await fetch(
        `/api/upload/screenshot/${encodeURIComponent(slug)}/${slotIndex}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: { 'X-CSRF-Token': csrfToken },
        }
      );
      if (!res.ok) {
        throw new Error(await parseError(res, 'Failed to remove screenshot.'));
      }
      const data = (await res.json()) as { projects: ProjectItem[] };
      setProjects(data.projects);
    },
    []
  );

  const uploadResume = useCallback(async (file: File) => {
    const csrfToken = await fetchCsrfToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload/resume', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
      body: form,
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Resume PDF upload failed.'));
    }
    const data = (await res.json()) as {
      resumePath: string;
      profile: ProfileData;
    };
    setProfile(data.profile);
    return data.resumePath;
  }, []);

  const removeResume = useCallback(async () => {
    const csrfToken = await fetchCsrfToken();
    const res = await fetch('/api/upload/resume', {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (!res.ok) {
      throw new Error(await parseError(res, 'Failed to remove resume PDF.'));
    }
    const data = (await res.json()) as { profile: ProfileData };
    setProfile(data.profile);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        profile,
        skills,
        projects,
        loading,
        backendAvailable,
        isAdmin,
        adminEmail,
        authConfigured,
        login,
        logout,
        refreshPortfolio,
        saveProfile,
        saveSkills,
        saveProjects,
        uploadThumbnail,
        removeThumbnail,
        uploadScreenshot,
        removeScreenshot,
        uploadResume,
        removeResume,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}
