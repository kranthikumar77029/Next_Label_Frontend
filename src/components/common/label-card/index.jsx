import { useState } from 'react';
import styles from './styles.module.css';

const getInitials = (title = '') => {
  const words = String(title).trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const parseTags = (tags) => {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  return String(tags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
};

const LabelCard = ({
  project,
  onRun,
  onOpenImages,
  buttonText = 'Run Auto Labeling',
  buttonIcon = 'fi-rr-magic-wand',
  tone = 'blue',
}) => {
  const [expanded, setExpanded] = useState(false);

  const description = project?.description || 'No description provided.';
  const isLong = description.length > 115;
  const tagList = parseTags(project?.tags);
  const formattedDate = project?.created_at
    ? new Date(project.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '—';

  const isPurple = tone === 'purple';

  return (
    <article className={styles.projectCard}>
      <div className={`${styles.accentBar} ${isPurple ? styles.accentPurple : ''}`} />

      <div className={styles.cardBody}>
        {/* Header */}
        <div className={styles.cardHeader}>
          <div className={styles.titleGroup}>
            <div
              className={`${styles.avatar} ${isPurple ? styles.avatarPurple : ''}`}
              aria-hidden="true"
            >
              {getInitials(project?.project_title)}
            </div>
            <div className={styles.titleText}>
              <h3 className={styles.projectTitle} title={project?.project_title}>
                {project?.project_title}
              </h3>
              <span className={styles.createdDate}>
                <i className="fi fi-rr-clock" />
                {formattedDate}
              </span>
            </div>
          </div>

          <button
            type="button"
            className={styles.imagesBtn}
            onClick={(e) => {
              e.stopPropagation();
              onOpenImages();
            }}
            title="Open Project Images"
            aria-label="Open Project Images"
          >
            <i className="fi fi-rr-images" />
          </button>
        </div>

        {/* Description */}
        <p className={styles.description}>
          {expanded || !isLong ? description : `${description.slice(0, 115)}...`}
          {isLong && (
            <span
              className={styles.readMore}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((prev) => !prev);
              }}
            >
              {expanded ? ' Show less' : ' Read more'}
            </span>
          )}
        </p>

        {/* Tags */}
        {tagList.length > 0 && (
          <div className={styles.tagsRow}>
            {tagList.slice(0, 3).map((tag) => (
              <span key={tag} className={styles.tagChip} title={tag}>
                <i className="fi fi-rr-tag" />
                {tag}
              </span>
            ))}
            {tagList.length > 3 && (
              <span className={styles.tagChip}>+{tagList.length - 3}</span>
            )}
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className={styles.cardFooter}>
        <button
          type="button"
          className={`${styles.actionBtn} ${isPurple ? styles.actionBtnPurple : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onRun();
          }}
        >
          <span className={styles.actionBtnLeft}>
            <i className={`fi ${buttonIcon}`} />
            <span>{buttonText}</span>
          </span>
          <i className={`fi fi-rr-angle-small-right ${styles.actionArrow}`} />
        </button>
      </div>
    </article>
  );
};

export { LabelCard };
