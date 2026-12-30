import styles from './styles.module.css';

const PageHero = ({ eyebrow, title, description, actions }) => {
  return (
    <section className={styles.heroBanner}>
      <div className={styles.heroText}>
        {eyebrow && (
          <div className={styles.heroEyebrow}>
            <span className={styles.heroDot} />
            <span>{eyebrow}</span>
          </div>
        )}
        <h2 className={styles.heroTitle}>{title}</h2>
        {description && <p className={styles.heroSubtitle}>{description}</p>}
      </div>

      {actions && <div className={styles.heroActions}>{actions}</div>}
    </section>
  );
};

export { PageHero };

