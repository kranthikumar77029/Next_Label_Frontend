import styles from './styles.module.css';
import ProgressBar from '@/components/ui/progress-bar';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const UserCard = ({ user }) => {
  const { assigned = 0, labeled = 0, name, role } = user;
  const pending = Math.max(0, assigned - labeled);
  const pct = assigned ? Math.round((labeled / assigned) * 100) : 0;

  const normalizedRole = String(role || '').toLowerCase();
  const isReviewer = normalizedRole === 'reviewer';
  const isAdmin = normalizedRole === 'admin';

  const avatarClass = `${styles.avatar} ${
    isReviewer ? styles.avatarReviewer : isAdmin ? styles.avatarAdmin : ''
  }`;
  const roleClass = `${styles.roleBadge} ${
    isReviewer ? styles.roleReviewer : isAdmin ? styles.roleAdmin : ''
  }`;
  const pctClass = `${styles.pctBadge} ${
    pct >= 100 ? styles.pctDone : pct > 0 ? styles.pctActive : styles.pctIdle
  }`;

  const stats = [
    { icon: 'fi fi-rr-clipboard-list', label: 'Assigned', value: assigned, color: 'assigned' },
    { icon: 'fi fi-rr-check', label: 'Labeled', value: labeled, color: 'labeled' },
    { icon: 'fi fi-rr-clock', label: 'Pending', value: pending, color: 'pending' },
  ];

  return (
    <article className={styles.card}>
      {/* Header */}
      <div className={styles.cardHeader}>
        <div className={styles.identity}>
          <div className={avatarClass} aria-hidden="true">
            {getInitials(name)}
          </div>
          <div className={styles.titleBlock}>
            <div className={styles.userName} title={name}>
              {name}
            </div>
            <span className={roleClass}>{role || 'Member'}</span>
          </div>
        </div>
        <span className={pctClass}>{pct}%</span>
      </div>

      {/* Metrics */}
      <div className={styles.statsGrid}>
        {stats.map((item) => (
          <div key={item.label} className={styles.statTile}>
            <div className={styles.statTop}>
              <div className={`${styles.icon} ${styles[item.color]}`}>
                <i className={item.icon} />
              </div>
              <span className={styles.statLabel}>{item.label}</span>
            </div>
            <span className={styles.statValue}>{item.value}</span>
          </div>
        ))}
      </div>

      {/* Progress */}
      <div className={styles.progressWrap}>
        <div className={styles.progressMeta}>
          <span>Completion progress</span>
          <strong>
            {labeled} / {assigned}
          </strong>
        </div>
        <ProgressBar percent={pct} />
      </div>
    </article>
  );
};

export default UserCard;
