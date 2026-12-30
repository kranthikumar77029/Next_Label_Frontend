import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext.jsx";
import { snrLogo } from '@/resources/index.jsx';
import { ROUTES } from '@/routes/constants.js';
import { Button } from '@/components/ui/button/index.jsx';
import styles from './styles.module.css';

const Sidebar = ({ collapsed, setCollapsed }) => {

  const navigate = useNavigate();

  const { logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const navGroups = [
    {
      title: 'WORKSPACE',
      items: [
        { path: ROUTES.HOME, icon: 'fi-rr-home', label: 'Projects Hub' },
        {
          path: ROUTES.UPLOAD,
          icon: 'fi-rr-cloud-upload',
          label: 'Upload & Manage Data',
        },
      ],
    },
    {
      title: 'ANNOTATION',
      items: [
        {
          path: ROUTES.AUTO_LABEL,
          icon: 'fi-rr-magic-wand',
          label: 'Auto Labeling Studio',
        },
        {
          path: ROUTES.MANUAL_LABEL,
          icon: 'fi-rr-edit',
          label: 'Manual Annotation Studio',
        },
        {
          path: ROUTES.ANNOTATE,
          icon: 'fi-rr-picture',
          label: 'Annotation Viewer',
        },
      ],
    },
    {
      title: 'QUALITY & REVIEW',
      items: [
        {
          path: ROUTES.REVIEW,
          icon: 'fi-rr-briefcase',
          label: 'Reviewer Panel',
        },
        {
          path: ROUTES.ANALYTICS,
          icon: 'fi-rr-stats',
          label: 'Analytics',
        },
      ],
    },
    {
      title: 'TEAM MANAGEMENT',
      items: [
        {
          path: ROUTES.TEAM_DASHBOARD,
          icon: 'fi-rr-users',
          label: 'Team Dashboard',
        },
        {
          path: ROUTES.ACTIVITY,
          icon: 'fi-rr-bell',
          label: 'Activity Tracking',
        },
      ],
    },
    {
      title: 'DELIVERY',
      items: [
        { path: ROUTES.EXPORT, icon: 'fi-rr-download', label: 'Export Center' },
      ],
    },
  ];

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN, { replace: true });
    setShowLogoutModal(false);
  };

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""}`}>
      <div className={styles.topBar}>
        {!collapsed && (
          <div className={styles.logoInline}>
            <img src={snrLogo} alt="SNR Logo" className={styles.logoImage} />
            <div className={styles.logoTextContainer}>
              <div className={styles.logoTitle}>Vision AI</div>
              <div className={styles.logoSubtitle}>
                Enterprise Annotation
              </div>
            </div>
          </div>
        )}
        <button
          className={styles.menuToggle}
          onClick={() => setCollapsed((prev) => !prev)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <i
            className={`fi ${
              collapsed ? "fi-rr-angle-double-right" : "fi-rr-angle-double-left"
            }`}
          ></i>
        </button>
      </div>

      <nav className={styles.nav} aria-label="Main navigation">
        {navGroups.map((group) => (
          <div key={group.title} className={styles.navGroup}>
            {!collapsed && (
              <div className={styles.navGroupTitle}>{group.title}</div>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `${styles.navItem} ${isActive ? styles.active : ''}`
                }
              >
                <i className={`fi ${item.icon} ${styles.navIcon}`}></i>
                <span className={styles.navLabel}>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <button
          className={styles.logoutButton}
          onClick={() => setShowLogoutModal(true)}
          title={collapsed ? "Logout" : undefined}
        >
          <i className={`fi fi-rr-sign-out-alt ${styles.logoutIcon}`}></i>
          <span className={styles.navLabel}>Logout</span>
        </button>
      </div>

      {/* <div className={styles.footer}>
        <div className={styles.footerText}>© 2025 NexLabel Craft</div>
      </div> */}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className={styles.modal} onClick={() => setShowLogoutModal(false)}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div className={styles.modalIcon}>
                <i className="fi fi-rr-sign-out-alt"></i>
              </div>
              <h2 className={styles.modalTitle}>Confirm Logout</h2>
            </div>

            <p className={styles.modalMessage}>
              Are you sure you want to logout? You'll need to sign in again to
              access your account.
            </p>

            <div className={styles.modalActions}>
              <Button
                variant="secondary"
                type="button"
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                type="button"
                onClick={handleLogout}
                icon="fi-rr-sign-out-alt"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export { Sidebar };
