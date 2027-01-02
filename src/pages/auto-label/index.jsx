import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { Layout } from '@/components/common/layout';
import { useProjects } from '@/context/ProjectContext';
import { useProjectImages } from '@/context/ProjectImagesContext';
import NoDataFound from '@/assets/no-data-found.svg';
import AutoLabelModal from '@/components/common/auto-label-modal';
import { LabelCard } from '@/components/common/label-card';
import { useAutoLabel } from '@/context/AutoLabelContext';
import { useToast } from '@/hooks/use-toast';
import styles from './styles.module.css';

const getInitials = (title = '') => {
  const words = String(title).trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const AutoLabel = () => {
  const { projects, selectedProject, setSelectedProject } = useProjects();
  const { totalImagesByProject, fetchImagesByProject } = useProjectImages();
  const { runAutoLabel: runAutoLabelContext } = useAutoLabel();
  const { showError, showSuccess } = useToast();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [_page, setPage] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.project_title
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesSearch;
  });

  const totalLoadedImages = Object.values(totalImagesByProject || {}).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );

  // Handle progress simulation
  const runAutoLabel = async (formData) => {
    if (!selectedProject?.id) return;

    if (formData.modelType === 'custom' && !formData.customModel?.trim()) {
      showError('Please enter custom model name');
      return;
    }

    setProcessing(true);
    setProgress(0);
    setLogs([]);

    try {
      await runAutoLabelContext(formData, selectedProject);
      showSuccess('Autolabelling Successful');
      await simulateProgress(formData);
    } catch (error) {
      setProcessing(false);
      showError(
        error?.response?.data?.detail ||
        error?.message ||
        'Auto Labelling failed'
      );
    }
  };

  const simulateProgress = (formData) => {
    const imageCount = totalImagesByProject?.[selectedProject?.id] ?? 0;
    const classList = Array.isArray(formData.classes)
      ? formData.classes
      : typeof formData.classes === 'string'
        ? formData.classes
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
        : [];
    const totalSteps = classList.length + 2;
    let step = 0;

    const interval = setInterval(() => {
      setLogs((prev) => {
        const newLogs = [...prev];
        if (step === 0) {
          newLogs.push('✓ Model loaded successfully');
        } else if (step <= classList.length) {
          newLogs.push(
            imageCount === 0
              ? `No images to detect for "${classList[step - 1]}"`
              : `✓ Detecting "${classList[step - 1]}"`
          );
        } else {
          newLogs.push(
            imageCount === 0
              ? ' Auto labeling skipped due to no images'
              : '✓ Auto labeling completed'
          );
        }

        return newLogs;
      });

      setProgress(Math.round(((step + 1) / totalSteps) * 100));
      step++;

      if (step >= totalSteps) {
        clearInterval(interval);
        setProcessing(false);
        setTimeout(() => setShowModal(false), 3000);
      }
    }, 800);
  };

  const handleOpenProject = (project) => {
    setSelectedProject(project);
    fetchImagesByProject(project.id, project.project_title);
    setShowModal(true);
  };

  return (
    <Layout pageTitle="Auto Labeling Studio">
      <div className={styles.container}>
        {/* Hero Section */}
        <PageHero
          eyebrow="Annotation Workspace"
          // title="Auto Labeling Studio"
          description="Select a project to run AI-powered automatic pre-labeling, configure confidence thresholds, and review predictions."
        />

        {/* Summary KPI Strip */}
        <section className={styles.kpiGrid} aria-label="Auto labeling summary">
          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Available Projects</span>
              <span className={styles.kpiValue}>{projects.length}</span>
              <span className={styles.kpiSubtext}>Ready for AI inference</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiPrimary}`}>
              <i className="fi fi-rr-folder" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Matching Results</span>
              <span className={styles.kpiValue}>{filteredProjects.length}</span>
              <span className={styles.kpiSubtext}>
                {search.trim() ? `Filtered by "${search.trim()}"` : 'Showing all projects'}
              </span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiAccent}`}>
              <i className="fi fi-rr-magic-wand" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Loaded Images</span>
              <span className={styles.kpiValue}>{totalLoadedImages}</span>
              <span className={styles.kpiSubtext}>Across cached project datasets</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiSuccess}`}>
              <i className="fi fi-rr-picture" />
            </div>
          </div>
        </section>

        {/* Projects Workspace Card */}
        <section className={styles.workspaceCard}>
          <div className={styles.workspaceHeader}>
            <div className={styles.titleGroup}>
              <div className={styles.sectionIcon}>
                <i className="fi fi-rr-magic-wand" />
              </div>
              <div>
                <h3 className={styles.sectionTitle}>AI Pre-Labeling Projects</h3>
                <p className={styles.sectionSubtitle}>
                  Showing {filteredProjects.length} of {projects.length} project
                  {projects.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className={styles.toolbar}>
              <div className={styles.searchBox}>
                <i className="fi-rr-search" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {search && (
                  <button
                    type="button"
                    className={styles.clearSearch}
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    aria-label="Clear search"
                  >
                    <i className="fi fi-rr-cross-small" />
                  </button>
                )}
              </div>

              <div className={styles.viewToggle} role="group" aria-label="View mode">
                <button
                  type="button"
                  className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''
                    }`}
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                >
                  <i className="fi fi-rr-grid" />
                </button>
                <button
                  type="button"
                  className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''
                    }`}
                  onClick={() => setViewMode('list')}
                  title="List view"
                >
                  <i className="fi fi-rr-list" />
                </button>
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className={styles.emptyState}>
              <img
                src={NoDataFound}
                alt="No projects found"
                className={styles.emptyStateimg}
              />
              <div className={styles.emptyTitle}>No projects found</div>
              <div className={styles.emptySubtitle}>
                {search.trim()
                  ? 'Try adjusting your search query to find a project.'
                  : 'Create a project in Projects Hub to begin auto labeling.'}
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className={styles.workspaceBody}>
              <div className={styles.projectsList}>
                {filteredProjects.map((project) => (
                  <LabelCard
                    key={project.id}
                    project={project}
                    tone="blue"
                    onRun={() => handleOpenProject(project)}
                    buttonText="Run Auto Labeling"
                    buttonIcon="fi-rr-magic-wand"
                    onOpenImages={() =>
                      navigate(
                        `/project-images/${project.project_title}/${project.id}`
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Tags</th>
                    <th>Created</th>
                    <th className={styles.alignRight}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((project) => (
                    <tr key={project.id}>
                      <td>
                        <div className={styles.projectCell}>
                          <div className={styles.avatar}>
                            {getInitials(project.project_title)}
                          </div>
                          <div>
                            <div className={styles.projectName}>
                              {project.project_title}
                            </div>
                            <div className={styles.projectDesc}>
                              {project.description || 'No description provided.'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {project.tags ? (
                          <span className={styles.tagChip}>
                            {Array.isArray(project.tags)
                              ? project.tags.join(', ')
                              : project.tags}
                          </span>
                        ) : (
                          <span className={styles.mutedText}>—</span>
                        )}
                      </td>
                      <td>
                        <span className={styles.mutedText}>
                          {project.created_at
                            ? new Date(project.created_at).toLocaleDateString(
                              undefined,
                              {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              }
                            )
                            : '—'}
                        </span>
                      </td>
                      <td className={styles.alignRight}>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            title="Open Project Images"
                            onClick={() =>
                              navigate(
                                `/project-images/${project.project_title}/${project.id}`
                              )
                            }
                          >
                            <i className="fi fi-rr-images" />
                          </button>
                          <Button
                            variant="primary"
                            icon="fi-rr-magic-wand"
                            onClick={() => handleOpenProject(project)}
                          >
                            Run Auto Labeling
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showModal && (
          <AutoLabelModal
            onClose={() => !processing && setShowModal(false)}
            onStart={runAutoLabel}
            processing={processing}
            progress={progress}
            logs={logs}
          />
        )}
      </div>
    </Layout>
  );
};

export default AutoLabel;
