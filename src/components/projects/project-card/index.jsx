import styles from "./styles.module.css";
import { useState, useEffect } from "react";
import { useProjectImages } from "@/context/ProjectImagesContext";

const getInitials = (title = "") => {
  const words = title.trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return "PR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const ProjectCard = ({ project, onEdit, onDelete, onViewClasses }) => {
  const {
    totalImagesByProject,
    loadingByProject,
    fetchImagesByProject,
  } = useProjectImages();

  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (project?.id && project?.title) {
      fetchImagesByProject(project.id, project.title);
    }
  }, [project?.id, project?.title]);

  const imageCount = totalImagesByProject?.[project?.id] ?? 0;
  const isLoadingImages = loadingByProject?.[project?.id];
  const description = project?.description || "No description provided.";
  const initials = getInitials(project?.title);

  return (
    <article className={styles.projectCard}>
      {/* Top accent strip on hover */}
      <div className={styles.accentBar} />

      <div className={styles.cardBody}>
        {/* Header Row: Monogram + Title/Date + Quick Actions */}
        <div className={styles.cardHeader}>
          <div className={styles.titleGroup}>
            <div className={styles.avatar} aria-hidden="true">
              {initials}
            </div>
            <div className={styles.titleMeta}>
              <h3 className={styles.projectTitle}>{project?.title}</h3>
              {project?.date && (
                <div className={styles.projectDate}>
                  <i className="fi fi-rr-calendar" />
                  <span>{project.date}</span>
                </div>
              )}
            </div>
          </div>

          <div className={styles.iconActions}>
            <button
              type="button"
              className={styles.iconBtn}
              title="Edit project"
              aria-label={`Edit ${project?.title}`}
              onClick={() => onEdit(project)}
            >
              <i className="fi fi-rr-edit" />
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
              title="Delete project"
              aria-label={`Delete ${project?.title}`}
              onClick={() => onDelete(project)}
            >
              <i className="fi fi-rr-trash" />
            </button>
          </div>
        </div>

        {/* Description */}
        <p className={styles.projectDescription}>
          {expanded
            ? description
            : `${description.slice(0, 120)}${
                description.length > 120 ? "..." : ""
              }`}
          {description.length > 120 && (
            <button
              type="button"
              className={styles.readMore}
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </p>

        {/* Compact Inline Metrics */}
        <div className={styles.metricsRow}>
          <div className={styles.metricPill}>
            <i className="fi fi-rr-picture" />
            <span className={styles.metricValue}>
              {isLoadingImages ? "—" : imageCount}
            </span>
            <span className={styles.metricLabel}>Images</span>
          </div>

          <div className={styles.metricPill}>
            <i className="fi fi-rr-palette" />
            <span className={styles.metricValue}>
              {project?.classesCount ?? 0}
            </span>
            <span className={styles.metricLabel}>Classes</span>
          </div>
        </div>
      </div>

      {/* Card Footer CTA */}
      <div className={styles.cardFooter}>
        <button
          type="button"
          className={styles.classManagerBtn}
          onClick={() => onViewClasses(project)}
        >
          <span>Open Class Manager</span>
          <i className="fi fi-rr-arrow-right" />
        </button>
      </div>
    </article>
  );
};

export { ProjectCard };
