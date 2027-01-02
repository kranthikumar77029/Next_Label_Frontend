import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "@/components/common/sidebar/index.jsx";
import { useAuth } from "@/context/AuthContext.jsx";
import { ROUTES } from "@/routes/constants.js";
import styles from "./styles.module.css";

const SIDEBAR_STORAGE_KEY = "sidebar_collapsed";

const Layout = ({ children, pageTitle }) => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <div className={styles.layout}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <main
        className={`${styles.main} ${collapsed ? styles.mainCollapsed : ""}`}
      >
        {/* Top Header: App Name + Page Title (Left) + User Profile (Right) */}
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.breadcrumb}>
              <span className={styles.breadcrumbBrand}>Label Sphere</span>
              {pageTitle && (
                <>
                  <i
                    className={`fi fi-rr-angle-small-right ${styles.breadcrumbSep}`}
                  />
                  <h1 className={styles.pageTitle}>{pageTitle}</h1>
                </>
              )}
            </div>
          </div>

          <div className={styles.headerRight} ref={profileRef}>
            <button
              type="button"
              className={styles.profileTrigger}
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <div className={styles.avatar}>U</div>
              <div className={styles.profileMeta}>
                <span className={styles.profileName}>User</span>
                <span className={styles.profileRole}>Workspace Admin</span>
              </div>
              <i
                className={`fi fi-rr-angle-small-down ${styles.profileCaret} ${profileOpen ? styles.profileCaretOpen : ""
                  }`}
              />
            </button>

            {profileOpen && (
              <div className={styles.profileDropdown} role="menu">
                <div className={styles.dropdownHeader}>
                  <div className={styles.dropdownAvatar}>U</div>
                  <div className={styles.dropdownUserInfo}>
                    <div className={styles.dropdownUserName}>User</div>
                    <div className={styles.dropdownUserRole}>
                      Workspace Admin • Label Sphere
                    </div>
                  </div>
                </div>

                <div className={styles.dropdownDivider} />

                <button
                  type="button"
                  className={styles.dropdownLogout}
                  onClick={handleLogout}
                  role="menuitem"
                >
                  <i className="fi fi-rr-sign-out-alt" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
};

export { Layout };
