import { snrLogo } from "@/resources";
import styles from "./styles.module.css";

const AuthLayout = ({ title, subTitle, children, onSubmit }) => {
  const sampleImageUrl =
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=1920&q=80";

  return (
    <div className={styles.loginContainer}>
      {/* Left Half: Brand Showcase */}
      <div className={styles.brandPanel}>
        <div
          className={styles.backgroundImage}
          style={{ backgroundImage: `url(${sampleImageUrl})` }}
        ></div>
        <div className={styles.backgroundOverlay}></div>
        <div className={styles.gridPattern}></div>

        <div className={styles.brandContent}>
          <div className={styles.brandBadge}>
            <span className={styles.badgeDot}></span>
            <span>Vision AI Platform</span>
          </div>

          <h1 className={styles.brandHeading}>
            Accelerate Data Labeling with{" "}
            <span className={styles.brandAccent}>AI Precision</span>
          </h1>

          <p className={styles.brandDescription}>
            Combine automated AI pre-labeling with collaborative manual
            annotation, quality review, and analytics in one unified workspace.
          </p>

          <div className={styles.featureList}>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <i className="fi fi-rr-magic-wand"></i>
              </div>
              <div>
                <div className={styles.featureTitle}>Auto Labeling Studio</div>
                <div className={styles.featureDesc}>
                  Run AI models with configurable confidence thresholds
                </div>
              </div>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <i className="fi fi-rr-edit"></i>
              </div>
              <div>
                <div className={styles.featureTitle}>Manual Annotation</div>
                <div className={styles.featureDesc}>
                  Precision bounding boxes, editing, and class management
                </div>
              </div>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <i className="fi fi-rr-shield-check"></i>
              </div>
              <div>
                <div className={styles.featureTitle}>Review & Analytics</div>
                <div className={styles.featureDesc}>
                  Track quality, team throughput, and dataset exports
                </div>
              </div>
            </div>
          </div>

          <div className={styles.brandFooter}>
            <span>YOLO & Custom Models</span>
            <span className={styles.footerSep}>•</span>
            <span>Team Workflows</span>
            <span className={styles.footerSep}>•</span>
            <span>Real-time QA</span>
          </div>
        </div>
      </div>

      {/* Right Half: Form Section */}
      <div className={styles.loginSection}>
        <div className={styles.loginPanel}>
          <div className={styles.panelAccent}></div>

          <div className={styles.logoSpace}>
            <img src={snrLogo} alt="SNR Logo" className={styles.logoImage} />
          </div>

          <div className={styles.loginHeader}>
            <h2 className={styles.loginTitle}>{title}</h2>
            <p className={styles.loginSubtitle}>{subTitle}</p>
          </div>

          <form className={styles.loginForm} onSubmit={onSubmit}>
            {children}
          </form>
        </div>

        <p className={styles.securityNote}>
          <i className="fi fi-rr-lock"></i>
          <span>Secured enterprise workspace</span>
        </p>
      </div>
    </div>
  );
};

export { AuthLayout };
