import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { Layout } from '@/components/common/layout';
import { ROUTES } from '@/routes/constants';
import { LabelCard } from '@/components/common/label-card';
import { useProjects } from '@/context/ProjectContext';
import NoDataFound from '@/assets/no-data-found.svg';
import styles from './styles.module.css';

const getInitials = (title = '') => {
  const words = String(title).trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const ManualLabel = () => {
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [_page, setPage] = useState(1);
  const navigate = useNavigate();
  const { projects } = useProjects();

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.project_title
      .toLowerCase()
      .includes(search.toLowerCase());
    return matchesSearch;
  });

  const taggedProjectsCount = projects.filter((p) => {
    if (Array.isArray(p.tags)) return p.tags.length > 0;
    return Boolean(String(p.tags || '').trim());
  }).length;

  return (
    <Layout pageTitle="Manual Annotation Studio">
      <div className={styles.container}>
        {/* Hero Section */}
        <PageHero
          eyebrow="Annotation Workspace"
          // title="Manual Annotation Studio"
          description="Manually annotate, refine bounding boxes, and manage label classes across your computer vision projects."
          actions={
            <Button
              variant="primary"
              icon="fi-rr-picture"
              onClick={() =>
                navigate(
                  `${ROUTES.MANUAL_ANNOTATION}?projectId=demo&batchId=general&total=0&done=0`
                )
              }
            >
              Open Annotation Canvas
            </Button>
          }
        />

        {/* Summary KPI Strip */}
        <section className={styles.kpiGrid} aria-label="Manual labeling summary">
          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Available Projects</span>
              <span className={styles.kpiValue}>{projects.length}</span>
              <span className={styles.kpiSubtext}>Ready for manual annotation</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiAccent}`}>
              <i className="fi fi-rr-edit" />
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
            <div className={`${styles.kpiIcon} ${styles.kpiPrimary}`}>
              <i className="fi fi-rr-folder" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Tagged Projects</span>
              <span className={styles.kpiValue}>{taggedProjectsCount}</span>
              <span className={styles.kpiSubtext}>Organized with label tags</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiSuccess}`}>
              <i className="fi fi-rr-tags" />
            </div>
          </div>
        </section>

        {/* Projects Workspace Card */}
        <section className={styles.workspaceCard}>
          <div className={styles.workspaceHeader}>
            <div className={styles.titleGroup}>
              <div className={styles.sectionIcon}>
                <i className="fi fi-rr-edit" />
              </div>
              <div>
                <h3 className={styles.sectionTitle}>Manual Labeling Projects</h3>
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
                alt="No projects available"
                className={styles.emptyStateimg}
              />
              <div className={styles.emptyTitle}>No projects available</div>
              <div className={styles.emptySubtitle}>
                {search.trim()
                  ? 'Try adjusting your search query to find a project.'
                  : 'Create a project in Projects Hub to begin manual annotation.'}
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className={styles.workspaceBody}>
              <div className={styles.projectsList}>
                {filteredProjects.map((project) => (
                  <LabelCard
                    key={project.id}
                    project={project}
                    tone="purple"
                    onRun={() =>
                      navigate(
                        `/manual_annotation/${project.project_title}/${project.id}`
                      )
                    }
                    buttonText="Run Manual Labeling"
                    buttonIcon="fi-rr-edit"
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
                            icon="fi-rr-edit"
                            onClick={() =>
                              navigate(
                                `/manual_annotation/${project.project_title}/${project.id}`
                              )
                            }
                          >
                            Run Manual Labeling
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
      </div>
    </Layout>
  );
};

export default ManualLabel;
