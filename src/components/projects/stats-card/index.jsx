import styles from './styles.module.css';

const TONES = ['blue', 'indigo', 'emerald'];

const StatsCard = ({ stats }) => {
  return (
    <div className={styles.statsStrip}>
      {stats.map((stat, idx) => {
        const tone = TONES[idx % TONES.length];
        return (
          <div key={idx} className={`${styles.statCell} ${styles[tone]}`}>
            <div className={styles.statTop}>
              <span className={styles.statLabel}>{stat.label}</span>
              <div className={`${styles.statIcon} ${styles[`icon_${tone}`]}`}>
                <i className={`fi ${stat.icon}`}></i>
              </div>
            </div>
            <div className={styles.statValue}>{stat.value}</div>
          </div>
        );
      })}
    </div>
  );
};

export { StatsCard };
