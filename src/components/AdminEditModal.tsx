import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/portfolioStore';
import type { ProfileData } from '../data/profile';
import type { SkillCategory } from '../data/skills';
import type { ProjectItem } from '../data/projects';
import { optimizePortfolioImage } from '../utils/imageOptimizer';

export type EditTarget =
  | { section: 'hero' }
  | { section: 'about' }
  | { section: 'skills' }
  | { section: 'background' }
  | { section: 'contact' }
  | { section: 'project'; slug: string };

interface AdminEditModalProps {
  target: EditTarget | null;
  onClose: () => void;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-white/10 bg-[#09090b] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-400 focus:outline-none';
const LABEL_CLASS = 'block text-xs font-medium text-zinc-300';

export function AdminEditModal({ target, onClose }: AdminEditModalProps) {
  if (!target) return null;
  const key =
    target.section === 'project'
      ? `project-${target.slug}`
      : target.section;
  return <AdminEditModalInner key={key} target={target} onClose={onClose} />;
}

function AdminEditModalInner({
  target,
  onClose,
}: {
  target: EditTarget;
  onClose: () => void;
}) {
  const {
    profile,
    skills,
    projects,
    saveProfile,
    saveSkills,
    saveProjects,
    uploadThumbnail,
    removeThumbnail,
    uploadScreenshot,
    removeScreenshot,
    uploadResume,
    removeResume,
  } = usePortfolio();

  const [draftProfile, setDraftProfile] = useState<ProfileData>(() =>
    structuredClone(profile)
  );
  const [draftSkills, setDraftSkills] = useState<SkillCategory[]>(() =>
    structuredClone(skills)
  );
  const [draftProject, setDraftProject] = useState<ProjectItem | null>(() => {
    if (target.section !== 'project') return null;
    const found = projects.find((p) => p.slug === target.slug);
    return found ? structuredClone(found) : null;
  });

  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const titleMap: Record<EditTarget['section'], string> = {
    hero: 'Edit Hero Section',
    about: 'Edit About & Target Roles',
    skills: 'Edit Technical Skills',
    background: 'Edit Education, Experience & Certifications',
    contact: 'Edit Contact Links & Resume PDF',
    project: `Edit Project: ${draftProject?.title ?? ''}`,
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (
        target.section === 'hero' ||
        target.section === 'about' ||
        target.section === 'background' ||
        target.section === 'contact'
      ) {
        await saveProfile(draftProfile);
      } else if (target.section === 'skills') {
        await saveSkills(draftSkills);
      } else if (target.section === 'project' && draftProject) {
        const nextProjects = projects.map((p) =>
          p.slug === draftProject.slug ? draftProject : p
        );
        await saveProjects(nextProjects);
      }
      setStatusMsg('Saved changes to database.');
      setTimeout(() => onClose(), 350);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleThumbnailUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !draftProject) return;
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const optimized = await optimizePortfolioImage(file, 1280);
      const url = await uploadThumbnail(draftProject.slug, optimized.file);
      setDraftProject((prev) => (prev ? { ...prev, thumbnailUrl: url } : prev));
      const origKb = Math.round(optimized.originalBytes / 1024);
      const optKb = Math.round(optimized.optimizedBytes / 1024);
      setStatusMsg(
        `Thumbnail uploaded (${origKb} KB → ${optKb} KB${optimized.wasResized ? ', resized' : ''}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Thumbnail upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleRemoveThumbnail = async () => {
    if (!draftProject) return;
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await removeThumbnail(draftProject.slug);
      setDraftProject((prev) => {
        if (!prev) return prev;
        const copy = { ...prev };
        delete copy.thumbnailUrl;
        return copy;
      });
      setStatusMsg('Thumbnail removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove thumbnail.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleScreenshotUpload = async (
    slotIdx: number,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !draftProject) return;
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const optimized = await optimizePortfolioImage(file, 1440);
      const url = await uploadScreenshot(
        draftProject.slug,
        slotIdx,
        optimized.file
      );
      setDraftProject((prev) => {
        if (!prev) return prev;
        const nextShots = prev.screenshots.map((s, idx) =>
          idx === slotIdx ? { ...s, imageUrl: url } : s
        );
        return { ...prev, screenshots: nextShots };
      });
      setStatusMsg(`Screenshot #${slotIdx + 1} updated.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Screenshot upload failed.'
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleRemoveScreenshot = async (slotIdx: number) => {
    if (!draftProject) return;
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await removeScreenshot(draftProject.slug, slotIdx);
      setDraftProject((prev) => {
        if (!prev) return prev;
        const nextShots = prev.screenshots.map((s, idx) => {
          if (idx !== slotIdx) return s;
          const copy = { ...s };
          delete copy.imageUrl;
          return copy;
        });
        return { ...prev, screenshots: nextShots };
      });
      setStatusMsg(`Screenshot #${slotIdx + 1} removed.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to remove screenshot.'
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setErrorMsg('Please select a valid PDF file.');
      return;
    }
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const resumePath = await uploadResume(file);
      setDraftProfile((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          resumePath,
          resumeIsPlaceholder: false,
        },
      }));
      setStatusMsg('Resume PDF uploaded and active on public portfolio.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Resume upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleRemoveResume = async () => {
    setUploadingMedia(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await removeResume();
      setDraftProfile((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          resumePath: '/Aditya_Barakoti_Resume.pdf',
          resumeIsPlaceholder: true,
        },
      }));
      setStatusMsg('Uploaded resume PDF removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove resume.');
    } finally {
      setUploadingMedia(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111115] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2 id="admin-edit-title" className="text-base font-semibold text-zinc-100">
            {titleMap[target.section]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {statusMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* HERO EDITOR */}
            {target.section === 'hero' && (
              <>
                <div>
                  <label className={LABEL_CLASS}>Availability Badge</label>
                  <input
                    type="text"
                    value={draftProfile.availabilityBadge}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        availabilityBadge: e.target.value,
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Main Heading</label>
                  <input
                    type="text"
                    value={draftProfile.hero.heading}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        hero: { ...draftProfile.hero, heading: e.target.value },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Professional Tagline</label>
                  <input
                    type="text"
                    value={draftProfile.hero.tagline}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        hero: { ...draftProfile.hero, tagline: e.target.value },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Supporting Text</label>
                  <textarea
                    rows={3}
                    value={draftProfile.hero.supportingText}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        hero: {
                          ...draftProfile.hero,
                          supportingText: e.target.value,
                        },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </>
            )}

            {/* ABOUT EDITOR */}
            {target.section === 'about' && (
              <>
                <div>
                  <label className={LABEL_CLASS}>About Headline</label>
                  <input
                    type="text"
                    value={draftProfile.about.headline}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        about: { ...draftProfile.about, headline: e.target.value },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Paragraphs (separate paragraphs with a blank line)
                  </label>
                  <textarea
                    rows={7}
                    value={draftProfile.about.paragraphs.join('\n\n')}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        about: {
                          ...draftProfile.about,
                          paragraphs: e.target.value
                            .split(/\n\s*\n/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>
                    Target Roles (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={draftProfile.about.targetRoles.join('\n')}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        about: {
                          ...draftProfile.about,
                          targetRoles: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </>
            )}

            {/* SKILLS EDITOR */}
            {target.section === 'skills' && (
              <div className="space-y-4">
                {draftSkills.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={LABEL_CLASS}>Category Title</label>
                        <input
                          type="text"
                          value={cat.title}
                          onChange={(e) => {
                            const next = [...draftSkills];
                            next[idx] = { ...cat, title: e.target.value };
                            setDraftSkills(next);
                          }}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>Subtitle</label>
                        <input
                          type="text"
                          value={cat.subtitle}
                          onChange={(e) => {
                            const next = [...draftSkills];
                            next[idx] = { ...cat, subtitle: e.target.value };
                            setDraftSkills(next);
                          }}
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>
                        Skills (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={cat.skills.join(', ')}
                        onChange={(e) => {
                          const next = [...draftSkills];
                          next[idx] = {
                            ...cat,
                            skills: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          setDraftSkills(next);
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* EDUCATION, EXPERIENCE & CERTIFICATIONS */}
            {target.section === 'background' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Education
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile({
                          ...draftProfile,
                          education: [
                            ...draftProfile.education,
                            {
                              id: `edu-${Date.now()}`,
                              degree: '',
                              institution: '',
                              year: '',
                              highlights: [],
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {draftProfile.education.map((edu, idx) => (
                    <div
                      key={edu.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          placeholder="Degree"
                          value={edu.degree}
                          onChange={(e) => {
                            const next = [...draftProfile.education];
                            next[idx] = { ...edu, degree: e.target.value };
                            setDraftProfile({ ...draftProfile, education: next });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Institution"
                          value={edu.institution}
                          onChange={(e) => {
                            const next = [...draftProfile.education];
                            next[idx] = { ...edu, institution: e.target.value };
                            setDraftProfile({ ...draftProfile, education: next });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Year"
                          value={edu.year}
                          onChange={(e) => {
                            const next = [...draftProfile.education];
                            next[idx] = { ...edu, year: e.target.value };
                            setDraftProfile({ ...draftProfile, education: next });
                          }}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Highlights (one per line)"
                        value={edu.highlights.join('\n')}
                        onChange={(e) => {
                          const next = [...draftProfile.education];
                          next[idx] = {
                            ...edu,
                            highlights: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          setDraftProfile({ ...draftProfile, education: next });
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Experience
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile({
                          ...draftProfile,
                          experience: [
                            ...draftProfile.experience,
                            {
                              id: `exp-${Date.now()}`,
                              company: '',
                              role: '',
                              period: '',
                              highlights: [],
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {draftProfile.experience.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          placeholder="Company"
                          value={exp.company}
                          onChange={(e) => {
                            const next = [...draftProfile.experience];
                            next[idx] = { ...exp, company: e.target.value };
                            setDraftProfile({ ...draftProfile, experience: next });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Role"
                          value={exp.role}
                          onChange={(e) => {
                            const next = [...draftProfile.experience];
                            next[idx] = { ...exp, role: e.target.value };
                            setDraftProfile({ ...draftProfile, experience: next });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Period"
                          value={exp.period}
                          onChange={(e) => {
                            const next = [...draftProfile.experience];
                            next[idx] = { ...exp, period: e.target.value };
                            setDraftProfile({ ...draftProfile, experience: next });
                          }}
                          className={INPUT_CLASS}
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Responsibilities (one per line)"
                        value={exp.highlights.join('\n')}
                        onChange={(e) => {
                          const next = [...draftProfile.experience];
                          next[idx] = {
                            ...exp,
                            highlights: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          };
                          setDraftProfile({ ...draftProfile, experience: next });
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      Certifications
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftProfile({
                          ...draftProfile,
                          certifications: [
                            ...draftProfile.certifications,
                            {
                              id: `cert-${Date.now()}`,
                              title: '',
                              issuer: '',
                              status: 'verified',
                              note: '',
                              certificateUrl: '',
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                  {draftProfile.certifications.map((cert, idx) => (
                    <div
                      key={cert.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input
                          type="text"
                          placeholder="Title"
                          value={cert.title}
                          onChange={(e) => {
                            const next = [...draftProfile.certifications];
                            next[idx] = { ...cert, title: e.target.value };
                            setDraftProfile({
                              ...draftProfile,
                              certifications: next,
                            });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          placeholder="Issuer & Year"
                          value={cert.issuer}
                          onChange={(e) => {
                            const next = [...draftProfile.certifications];
                            next[idx] = { ...cert, issuer: e.target.value };
                            setDraftProfile({
                              ...draftProfile,
                              certifications: next,
                            });
                          }}
                          className={INPUT_CLASS}
                        />
                        <select
                          value={cert.status}
                          onChange={(e) => {
                            const next = [...draftProfile.certifications];
                            next[idx] = {
                              ...cert,
                              status: e.target.value as 'verified' | 'placeholder',
                            };
                            setDraftProfile({
                              ...draftProfile,
                              certifications: next,
                            });
                          }}
                          className={INPUT_CLASS}
                        >
                          <option value="verified">Verified</option>
                          <option value="placeholder">Placeholder</option>
                        </select>
                      </div>
                      <input
                        type="url"
                        placeholder="Certificate URL (optional)"
                        value={cert.certificateUrl ?? ''}
                        onChange={(e) => {
                          const next = [...draftProfile.certifications];
                          next[idx] = {
                            ...cert,
                            certificateUrl: e.target.value,
                          };
                          setDraftProfile({
                            ...draftProfile,
                            certifications: next,
                          });
                        }}
                        className={INPUT_CLASS}
                      />
                      <input
                        type="text"
                        placeholder="Note"
                        value={cert.note}
                        onChange={(e) => {
                          const next = [...draftProfile.certifications];
                          next[idx] = { ...cert, note: e.target.value };
                          setDraftProfile({
                            ...draftProfile,
                            certifications: next,
                          });
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CONTACT & RESUME EDITOR */}
            {target.section === 'contact' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Contact Email</label>
                    <input
                      type="email"
                      value={draftProfile.contact.email}
                      onChange={(e) =>
                        setDraftProfile({
                          ...draftProfile,
                          contact: {
                            ...draftProfile.contact,
                            email: e.target.value,
                          },
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Email Helper Note</label>
                    <input
                      type="text"
                      value={draftProfile.contact.emailNote}
                      onChange={(e) =>
                        setDraftProfile({
                          ...draftProfile,
                          contact: {
                            ...draftProfile.contact,
                            emailNote: e.target.value,
                          },
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>GitHub URL</label>
                    <input
                      type="url"
                      value={draftProfile.contact.githubUrl}
                      onChange={(e) =>
                        setDraftProfile({
                          ...draftProfile,
                          contact: {
                            ...draftProfile.contact,
                            githubUrl: e.target.value,
                          },
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>GitHub Handle</label>
                    <input
                      type="text"
                      value={draftProfile.contact.githubHandle}
                      onChange={(e) =>
                        setDraftProfile({
                          ...draftProfile,
                          contact: {
                            ...draftProfile.contact,
                            githubHandle: e.target.value,
                          },
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4 space-y-2.5">
                  <label className={LABEL_CLASS}>LinkedIn URL</label>
                  <input
                    type="url"
                    value={draftProfile.contact.linkedinUrl}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        contact: {
                          ...draftProfile.contact,
                          linkedinUrl: e.target.value,
                        },
                      })
                    }
                    className={INPUT_CLASS}
                  />
                  <label className="flex items-center gap-2 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={!draftProfile.contact.linkedinIsPlaceholder}
                      onChange={(e) =>
                        setDraftProfile({
                          ...draftProfile,
                          contact: {
                            ...draftProfile.contact,
                            linkedinIsPlaceholder: !e.target.checked,
                          },
                        })
                      }
                      className="rounded border-white/20 bg-zinc-900"
                    />
                    Mark LinkedIn link as verified (uncheck if still placeholder)
                  </label>
                </div>

                {/* Resume PDF Uploader */}
                <div className="rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-indigo-400" />
                      <span className="text-sm font-semibold text-zinc-100">
                        Resume PDF
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      {draftProfile.contact.resumeIsPlaceholder
                        ? 'Using Printable Summary Fallback'
                        : draftProfile.contact.resumePath}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white">
                      <Upload className="h-3.5 w-3.5" />
                      {draftProfile.contact.resumeIsPlaceholder
                        ? 'Upload Resume PDF'
                        : 'Replace Resume PDF'}
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) => void handleResumeUpload(e)}
                        className="sr-only"
                        disabled={uploadingMedia}
                      />
                    </label>

                    {!draftProfile.contact.resumeIsPlaceholder && (
                      <>
                        <a
                          href={draftProfile.contact.resumePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
                        >
                          Preview PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleRemoveResume()}
                          disabled={uploadingMedia}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove PDF
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* PROJECT & THUMBNAIL EDITOR */}
            {target.section === 'project' && draftProject && (
              <div className="space-y-5">
                {/* Thumbnail Management */}
                <div className="rounded-xl border border-indigo-500/25 bg-[#0b0b0f] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-indigo-400" />
                      <h3 className="text-sm font-semibold text-zinc-100">
                        Project Thumbnail (JPG / PNG / WebP)
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">
                      16:9 aspect · Auto-optimized
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
                    <div className="aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#09090b] sm:col-span-5">
                      {draftProject.thumbnailUrl ? (
                        <img
                          src={draftProject.thumbnailUrl}
                          alt={`${draftProject.title} thumbnail preview`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center p-3 text-center text-xs text-zinc-500">
                          <ImageIcon className="h-6 w-6 text-zinc-600" />
                          <span className="mt-1">No thumbnail uploaded</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5 sm:col-span-7">
                      <p className="text-xs text-zinc-400">
                        Uploads are validated for JPG, PNG, or WebP and
                        automatically resized (max 1280px wide) before saving.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white">
                          {uploadingMedia ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {draftProject.thumbnailUrl
                            ? 'Replace Thumbnail'
                            : 'Upload Thumbnail'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            onChange={(e) => void handleThumbnailUpload(e)}
                            className="sr-only"
                            disabled={uploadingMedia}
                          />
                        </label>

                        {draftProject.thumbnailUrl && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveThumbnail()}
                            disabled={uploadingMedia}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Basic Metadata */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Project Title</label>
                    <input
                      type="text"
                      value={draftProject.title}
                      onChange={(e) =>
                        setDraftProject({ ...draftProject, title: e.target.value })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Category Badge</label>
                    <input
                      type="text"
                      value={draftProject.categoryBadge}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          categoryBadge: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Subtitle</label>
                  <input
                    type="text"
                    value={draftProject.subtitle}
                    onChange={(e) =>
                      setDraftProject({ ...draftProject, subtitle: e.target.value })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Highlight Stat Pill</label>
                    <input
                      type="text"
                      value={draftProject.highlightStat}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          highlightStat: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Role Summary</label>
                    <input
                      type="text"
                      value={draftProject.roleSummary}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          roleSummary: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Short Description</label>
                  <textarea
                    rows={3}
                    value={draftProject.shortDescription}
                    onChange={(e) =>
                      setDraftProject({
                        ...draftProject,
                        shortDescription: e.target.value,
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Problem Statement</label>
                    <textarea
                      rows={3}
                      value={draftProject.problemStatement}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          problemStatement: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Engineered Solution</label>
                    <textarea
                      rows={3}
                      value={draftProject.solution}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          solution: e.target.value,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Tech Stack (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={draftProject.techStack.join(', ')}
                    onChange={(e) =>
                      setDraftProject({
                        ...draftProject,
                        techStack: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Technical Contributions (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={draftProject.contributions.join('\n')}
                    onChange={(e) =>
                      setDraftProject({
                        ...draftProject,
                        contributions: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Key Implementation Details (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={draftProject.implementationDetails.join('\n')}
                    onChange={(e) =>
                      setDraftProject({
                        ...draftProject,
                        implementationDetails: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>GitHub Repository URL</label>
                    <input
                      type="url"
                      placeholder="https://github.com/..."
                      value={draftProject.githubUrl ?? ''}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          githubUrl: e.target.value.trim() || undefined,
                          githubPlaceholderNote: e.target.value.trim()
                            ? undefined
                            : draftProject.githubPlaceholderNote,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Live Demo URL</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={draftProject.liveDemoUrl ?? ''}
                      onChange={(e) =>
                        setDraftProject({
                          ...draftProject,
                          liveDemoUrl: e.target.value.trim() || undefined,
                        })
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Case Study Screenshot Slots */}
                <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0b0b0f] p-4">
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Case Study Screenshots
                  </h3>
                  {draftProject.screenshots.map((shot, idx) => (
                    <div
                      key={`${draftProject.slug}-shot-${idx}`}
                      className="grid grid-cols-1 gap-3 rounded-lg border border-white/[0.06] bg-[#09090b] p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="aspect-video overflow-hidden rounded-md border border-white/10 bg-zinc-950 sm:col-span-4">
                        {shot.imageUrl ? (
                          <img
                            src={shot.imageUrl}
                            alt={shot.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[11px] text-zinc-500">
                            Placeholder
                          </div>
                        )}
                      </div>
                      <div className="space-y-2 sm:col-span-8">
                        <input
                          type="text"
                          value={shot.title}
                          onChange={(e) => {
                            const next = [...draftProject.screenshots];
                            next[idx] = { ...shot, title: e.target.value };
                            setDraftProject({
                              ...draftProject,
                              screenshots: next,
                            });
                          }}
                          className={INPUT_CLASS}
                        />
                        <input
                          type="text"
                          value={shot.caption}
                          onChange={(e) => {
                            const next = [...draftProject.screenshots];
                            next[idx] = { ...shot, caption: e.target.value };
                            setDraftProject({
                              ...draftProject,
                              screenshots: next,
                            });
                          }}
                          className={INPUT_CLASS}
                        />
                        <div className="flex flex-wrap gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-white/30">
                            <Upload className="h-3 w-3" />
                            {shot.imageUrl ? 'Replace Image' : 'Upload Image'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                              onChange={(e) => void handleScreenshotUpload(idx, e)}
                              className="sr-only"
                              disabled={uploadingMedia}
                            />
                          </label>
                          {shot.imageUrl && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveScreenshot(idx)}
                              disabled={uploadingMedia}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" /> Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingMedia}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
