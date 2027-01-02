import { useEffect, useMemo, useState } from 'react';
import { PageHero } from '@/components/common/page-hero';
import { Layout } from '@/components/common/layout';
import UserCard from '@/components/activity/user-card';
import { ProjectSelector } from '@/components/common/project-selector';
import { useProjects } from '@/context/ProjectContext';
import { getTrackingStatsApi } from '@/networking/activity/activityapi';
import styles from './styles.module.css';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const Activity = () => {
  const { projects, selectedProject, setSelectedProject } = useProjects();
  const [activityData, setActivityData] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const fetchActivity = async () => {
    if (!selectedProject?.id) return;
    try {
      const res = await getTrackingStatsApi(selectedProject.id);

      if (res.status === 200) {
        setActivityData(res.data);
      }
    } catch (err) {
      console.error("Activity fetch failed", err);
    }
  };

  useEffect(() => {
    if (!selectedProject?.id) return;

    setActivityData(null); // reset
    fetchActivity();
  }, [selectedProject?.id]);

  const rows = useMemo(
    () => activityData?.individual_stats || [],
    [activityData]
  );
  const overall = activityData?.project_overall || {};

  const totalImages = overall.total_images || 0;
  const totalLabeled = overall.total_labeled || 0;
  const totalPending = overall.total_left || 0;
  const completionPct = totalImages
    ? Math.round((totalLabeled / totalImages) * 100)
    : 0;

  const roleOptions = useMemo(() => {
    return ['all', ...new Set(rows.map((r) => r.role).filter(Boolean))];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const role = roleFilter.toLowerCase();

    return rows.filter((user) => {
      const matchesSearch =
        !query ||
        (user.member_name || '').toLowerCase().includes(query) ||
        (user.role || '').toLowerCase().includes(query);
      const matchesRole =
        role === 'all' || (user.role || '').toLowerCase() === role;
      return matchesSearch && matchesRole;
    });
  }, [rows, search, roleFilter]);

  const hasActiveFilters = search.trim() !== '' || roleFilter !== 'all';

  return (
    <Layout pageTitle="Task Activity">
      <div className={styles.container}>
        {/* Hero Section */}
        <PageHero
          eyebrow="Team Workspace"
          // title="Activity Tracking"
          description="Monitor team progress, individual annotation throughput, and overall project completion across your Vision AI datasets."
          actions={
            <div className={styles.heroActions}>
              <div className={styles.selectorWrap}>
                <ProjectSelector
                  projects={projects}
                  label="Choose The Project To Track The Activity"
                  value={selectedProject}
                  onChange={setSelectedProject}
                />
              </div>
            </div>
          }
        />

        {/* Summary KPI Strip */}
        <section className={styles.kpiGrid} aria-label="Project activity metrics">
          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Total Images</span>
              <span className={styles.kpiValue}>{totalImages}</span>
              <span className={styles.kpiSubtext}>Images in selected project</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiPrimary}`}>
              <i className="fi fi-rr-clipboard-list" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Total Labeled</span>
              <span className={styles.kpiValue}>{totalLabeled}</span>
              <span className={styles.kpiSubtext}>Completed annotations</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiSuccess}`}>
              <i className="fi fi-rr-check" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Total Pending</span>
              <span className={styles.kpiValue}>{totalPending}</span>
              <span className={styles.kpiSubtext}>Remaining to label</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiWarning}`}>
              <i className="fi fi-rr-clock" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Completion Rate</span>
              <span className={styles.kpiValue}>{completionPct}%</span>
              <span className={styles.kpiSubtext}>
                {rows.length} contributor{rows.length === 1 ? '' : 's'} tracked
              </span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiAccent}`}>
              <i className="fi fi-rr-chart-pie-alt" />
            </div>
          </div>
        </section>

        {/* Overall Progress Overview */}
        {selectedProject?.id && (
          <section className={styles.progressCard}>
            <div className={styles.progressHeader}>
              <div className={styles.progressTitleGroup}>
                <h3 className={styles.progressTitle}>
                  Overall Project Progress
                </h3>
                <p className={styles.progressSubtitle}>
                  {selectedProject.project_title || 'Selected project'}
                  {' • '}
                  {totalLabeled} of {totalImages} images labeled
                </p>
              </div>
              <span className={styles.progressPercent}>{completionPct}%</span>
            </div>

            <div className={styles.progressTrack} aria-label="Overall progress">
              <div
                className={styles.progressFill}
                style={{ width: `${Math.min(100, Math.max(0, completionPct))}%` }}
              />
            </div>

            <div className={styles.progressLegend}>
              <div className={styles.legendItems}>
                <span className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.dotLabeled}`} />
                  Labeled: <strong>{totalLabeled}</strong>
                </span>
                <span className={styles.legendItem}>
                  <span className={`${styles.legendDot} ${styles.dotPending}`} />
                  Pending: <strong>{totalPending}</strong>
                </span>
              </div>
              <span>
                Active contributors: <strong>{rows.length}</strong>
              </span>
            </div>
          </section>
        )}

        {/* Member Activity Section */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitleGroup}>
              <div className={styles.sectionIcon}>
                <i className="fi fi-rr-users-alt" />
              </div>
              <div>
                <h3 className={styles.sectionTitle}>Member Activity</h3>
                <p className={styles.sectionSubtitle}>
                  Showing {filteredRows.length} of {rows.length} contributor
                  {rows.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className={styles.toolbar}>
              <div className={styles.searchBox}>
                <i className="fi fi-rr-search" />
                <input
                  type="text"
                  placeholder="Search member..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Role</span>
                <select
                  className={styles.filterSelect}
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {r === 'all' ? 'All' : r}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => {
                    setSearch('');
                    setRoleFilter('all');
                  }}
                >
                  <i className="fi fi-rr-cross-small" />
                  Clear
                </button>
              )}

              <div className={styles.viewToggle} role="group" aria-label="View mode">
                <button
                  type="button"
                  className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''
                    }`}
                  onClick={() => setViewMode('grid')}
                  title="Card view"
                >
                  <i className="fi fi-rr-grid" />
                </button>
                <button
                  type="button"
                  className={`${styles.viewBtn} ${viewMode === 'table' ? styles.viewBtnActive : ''
                    }`}
                  onClick={() => setViewMode('table')}
                  title="Table view"
                >
                  <i className="fi fi-rr-list" />
                </button>
              </div>
            </div>
          </div>

          {!selectedProject?.id ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconWrap}>
                <i className="fi fi-rr-folder-open" />
              </div>
              <div className={styles.emptyTitle}>Select a project to track</div>
              <div className={styles.emptySubtitle}>
                Choose a project from the selector above to view overall progress and individual member statistics.
              </div>
            </div>
          ) : filteredRows.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconWrap}>
                <i className="fi fi-rr-users" />
              </div>
              <div className={styles.emptyTitle}>
                {hasActiveFilters
                  ? 'No matching contributors'
                  : 'No activity records yet'}
              </div>
              <div className={styles.emptySubtitle}>
                {hasActiveFilters
                  ? 'Try adjusting your search or role filter to view other team members.'
                  : 'Once team members are assigned batches on this project, their activity will appear here.'}
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className={styles.sectionBody}>
              <div className={styles.cardsGrid}>
                {filteredRows.map((user) => (
                  <UserCard
                    key={user.member_id}
                    user={{
                      id: user.member_id,
                      role: user.role,
                      name: user.member_name,
                      assigned: user.assigned,
                      labeled: user.labeled,
                      pending: user.pending,
                      progress: user.progress,
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Team Member</th>
                    <th>Role</th>
                    <th>Assigned</th>
                    <th>Labeled</th>
                    <th>Pending</th>
                    <th>Progress</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((user) => {
                    const assigned = user.assigned ?? 0;
                    const labeled = user.labeled ?? 0;
                    const pending = Math.max(0, assigned - labeled);
                    const pct = assigned
                      ? Math.round((labeled / assigned) * 100)
                      : 0;
                    const roleKey = String(user.role || '').toLowerCase();
                    const isReviewer = roleKey === 'reviewer';
                    const isAdmin = roleKey === 'admin';
                    const statusClass =
                      pct >= 100
                        ? styles.statusDone
                        : pct > 0
                          ? styles.statusActive
                          : styles.statusIdle;
                    const statusText =
                      pct >= 100
                        ? 'Completed'
                        : pct > 0
                          ? 'In Progress'
                          : 'Not Started';

                    return (
                      <tr key={user.member_id}>
                        <td>
                          <div className={styles.memberCell}>
                            <div
                              className={`${styles.avatar} ${isReviewer
                                  ? styles.avatarReviewer
                                  : isAdmin
                                    ? styles.avatarAdmin
                                    : ''
                                }`}
                            >
                              {getInitials(user.member_name)}
                            </div>
                            <span className={styles.memberName}>
                              {user.member_name}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`${styles.roleBadge} ${isReviewer
                                ? styles.roleReviewer
                                : isAdmin
                                  ? styles.roleAdmin
                                  : ''
                              }`}
                          >
                            {user.role || 'Member'}
                          </span>
                        </td>
                        <td className={styles.numCell}>{assigned}</td>
                        <td className={styles.numCell}>{labeled}</td>
                        <td className={styles.numCell}>{pending}</td>
                        <td>
                          <div className={styles.tableProgress}>
                            <div className={styles.tableProgressTrack}>
                              <div
                                className={`${styles.tableProgressFill} ${pct >= 100 ? styles.tableProgressDone : ''
                                  }`}
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>
                            <span className={styles.tableProgressText}>
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`${styles.statusBadge} ${statusClass}`}>
                            <span className={styles.statusDot} />
                            {statusText}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Activity;
