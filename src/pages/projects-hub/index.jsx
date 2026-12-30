import { PageHero } from '@/components/common/page-hero';
import { Layout } from '@/components/common/layout';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { StatsCard } from '@/components/projects/stats-card';
import { ProjectCard } from '@/components/projects/project-card';
import { Modal } from '@/components/common/modal';
import { Form } from '@/components/common/form';
import { useToast } from '@/hooks/use-toast';
import { listClassesApi, createClassApi, updateClassApi, deleteClassApi } from '@/networking/class_manager/classapi';
import NoDataFound from '@/assets/no-data-found.svg';

import {
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
} from '@/networking/project_hub/projectapi';
import styles from './styles.module.css';
import { useProjects } from '@/context/ProjectContext';

const ProjectsHub = () => {
  const { fetchProjects, projects, setProjects, totalProjects, setTotalProjects } = useProjects();
  const [showModal, setShowModal] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);

  // const [loadingClasses, setLoadingClasses] = useState(false);

  const [formData, setFormData] = useState({
    project_title: '',
    description: '',
    tags: '',
    name: '',
    color: '#06b6d4',
    // description: '',
    project: '',
    // project_title:''
  });
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  // const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, _setTotalPages] = useState(1);

  const { showSuccess, showError } = useToast();
  const stats = [
    { label: 'Total Projects', value: totalProjects, icon: 'fi-rr-folder' },
    { label: 'Images Labeled', value: '0', icon: 'fi-rr-picture' },
    { label: 'Active Projects', value: '1', icon: 'fi-rr-chart-line-up' },
    // { label: 'Models Trained', value: '8', icon: 'fi-rr-brain' },
  ];

  const filteredProjects = projects.filter((project) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (project.project_title || '').toLowerCase().includes(q) ||
      (project.description || '').toLowerCase().includes(q) ||
      (Array.isArray(project.tags)
        ? project.tags.join(' ')
        : project.tags || ''
      )
        .toLowerCase()
        .includes(q)
    );
  });

  // 🆕 Create Project
  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      const response = await createProjectApi(formData);
      console.log('kjhffj', response);
      // const { status, statusText } = response;
      if (response.status == 200) {
        fetchProjects();
        showSuccess('Project created successfully');
        setShowModal(null);
        setFormData({ project_title: '', description: '', tags: '' });
      }
    } catch (err) {
      showError(err?.response?.data?.detail || "Failed to create project");
    }
  };

  // 🆕 Edit Project
  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!selectedProject) return;

    try {
      const response = await updateProjectApi(selectedProject.id, formData); // send id + updated data
      if (response.status === 200) {
        showSuccess('Project updated successfully');
        setProjects((prev) =>
          prev.map((p) =>
            p.id === selectedProject.id ? { ...p, ...formData } : p
          )
        );
      }
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to update project');
    }

    setShowModal(null);
    setSelectedProject(null);
    setFormData({ project_title: '', description: '', tags: '' });
  };

  // Delete Project
  const confirmDelete = async () => {
    try {
      const data = {
        project_id: selectedProject?.id,
        project_title: selectedProject?.project_title,
      };
      const response = await deleteProjectApi(data);
      if (response.status === 200) {
        setProjects((prev) =>
          prev.filter((p) => p.id !== selectedProject.id)
        );
        setTotalProjects(prev => Math.max(prev - 1, 0));

        showSuccess('Project deleted successfully');

        // fetchProjects();
        setShowModal(null);
        setSelectedProject(null);
      }
    } catch (error) {
      showError(error?.response?.data?.detail || "Failed to delete project");
    }
  };
  //fetch Classes
  const fetchClasses = async (projectId) => {
    console.log("Fetching classes with projectId:", projectId);

    if (!projectId) return;

    try {
      // Pass projectId directly, NOT inside {}
      const response = await listClassesApi(projectId);
      // console.log("Classes API response:", response.data);
      if (response.status === 200) {

        setClasses(
          (response.data || []).map((item) => ({
            id: item.id,
            name: item.class_name,
            color: item.color,
            project_title: selectedProject?.project_title || "",
            description: item.description,
          }))
        );
      }
    } catch (error) {
      console.error("Fetch classes error:", error);
      showError(
        error?.response?.data?.detail ||
        error?.message ||
        "Failed to fetch classes"
      );
    }
  };
  //Add Class
  const handleSubmit = async () => {
    // e.preventDefault();

    const payload = {
      class_name: formData.name,
      color: formData.color,
      project_id: formData.project,
      project_title: formData.project_title,

      description: formData.description,
    };

    console.log("Submitting payload:", payload);

    try {
      const response = await createClassApi(payload);
      if (response.status === 200) {
        showSuccess("Class created successfully:", response.data);
        setClasses((prev) => [...prev, response.data]);
        await fetchProjects();
        //   setProjects((prevProjects) =>
        //   prevProjects.map((project) =>
        //     project.id === selectedProject.id
        //       ? {
        //           ...project,
        //           classes: [...(project.classes || []), newClass],
        //         }
        //       : project
        //   )
        // );

        fetchClasses(selectedProject.id);


        // Reset form & close modal
        setFormData({
          name: "",
          color: "#06b6d4",
          description: "",
          project: "",
        });
        setShowModal(false);
      }

    } catch (error) {

      showError(error.detail);

      showError(
        error.detail || "Failed to create class"
      );

    }
  };
  //Edit Class
  const handleEdit = (cls) => {
    setSelectedClass(cls);
    setFormData({
      name: cls.name,
      color: cls.color,
      description: cls.description,
      // project: cls.project,
    });
    setShowModal('edit-Class');
  };

  const handleClassEditSubmit = async (e) => {
    e.preventDefault();

    if (!selectedClass) return;

    try {
      const updates = {
        new_class_name: formData.name,
        color: formData.color
      };

      const response = await updateClassApi({
        id: selectedClass.id,
        name: selectedClass.name,
        updates
      });
      if (response.status === 200) {
        showSuccess("Class updated successfully")
        // console.log("Class updated successfully:", response.data);

        // Update local state/UI
        setClasses((prev) =>
          prev.map((c) =>
            c.id === selectedClass.id
              ? { ...c, name: formData.name, color: formData.color, description: formData.description }
              : c
          )
        );

        setShowModal(false);
        setSelectedClass(null);
        setFormData({ name: '', color: '#06b6d4', description: '', project: '' });
      }
    } catch (error) {
      showError("Failed to update class:", error?.response?.data || error.message);
    }
  };

  //Delete Class
  const handleDelete = (cls) => {
    setSelectedClass(cls);
    setShowModal('delete-Class');
  };

  const confirmClassDelete = async () => {
    if (!selectedClass) return;

    try {
      const response = await deleteClassApi({
        id: selectedClass.id
        // OR class_name: selectedClass.name
      });
      if (response.status === 200) {
        showSuccess("Class deleted successfully");


        setClasses((prev) =>
          prev.filter((c) => c.id !== selectedClass.id)
        );
        await fetchProjects();
        setShowModal(false);
        setSelectedClass(null);
      }
    } catch (error) {
      showError(
        "Failed to delete class:",
        error?.response?.data || error.message
      );
    }
  };

  return (
    <Layout
      pageTitle="Projects Hub"
      showProjectSelector={false}
    // headerActions={
    //   <Button
    //     icon="fi-rr-plus"
    //     onClick={() => {
    //       // setSelectedProject(null); // important
    //       setFormData({
    //         project_title: '',
    //         description: '',
    //         tags: '',
    //       });
    //       setShowModal('create');
    //     }}
    //   >
    //     Create New Project
    //   </Button>
    // }
    >
      <div className={styles.container}>
        {/* Workspace Hero Banner */}
        <PageHero
          eyebrow="Vision AI • Project Management"
          // title="Projects Hub"
          description="Manage your computer vision projects in one place. Organize datasets, configure label classes, and streamline your AI model annotation workflows with ease."
          actions={
            <Button
              icon="fi-rr-plus"
              onClick={() => {
                setFormData({
                  project_title: '',
                  description: '',
                  tags: '',
                });
                setShowModal('create');
              }}
            >
              Create New Project
            </Button>
          }
        />

        {/* Connected KPI Overview Strip */}
        <StatsCard stats={stats} />

        {/* Project Workspace Toolbar */}
        <div className={styles.workspaceHeader}>
          <div className={styles.workspaceTitleGroup}>
            <h3 className={styles.workspaceTitle}>All Projects</h3>
            <span className={styles.countBadge}>
              {filteredProjects.length}{' '}
              {filteredProjects.length === 1 ? 'project' : 'projects'}
            </span>
          </div>

          <div className={styles.toolbarRight}>
            <div className={styles.searchBox}>
              <i className="fi fi-rr-search" />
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
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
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
                title="Grid view"
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
              >
                <i className="fi fi-rr-apps" />
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''
                  }`}
                title="List view"
                aria-label="List view"
                onClick={() => setViewMode('list')}
              >
                <i className="fi fi-rr-list" />
              </button>
            </div>
          </div>
        </div>

        {/* Projects Grid / List */}
        <div
          className={
            viewMode === 'list' ? styles.projectsList : styles.projectsGrid
          }
        >
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={{
                id: project.id,
                title: project.project_title,
                description: project.description,
                date: project.created_at,
                tags: project.tags,
                images: 0,
                classes: project.classes || [],
                classesCount: project.classes?.length || 0,
                status: 'Pending',
              }}
              onViewClasses={(project) => {
                setSelectedProject(project);
                setShowModal('classes');
                fetchClasses(project.id);
              }}
              onEdit={(p) => {
                setSelectedProject(p);
                setFormData({
                  project_title: p.title,
                  description: p.description,
                  tags: p.tags,
                });
                setShowModal('edit');
              }}
              onDelete={(project) => {
                setSelectedProject(project);
                setShowModal('delete');
              }}
            />
          ))}

          {/* Empty state */}
          {filteredProjects.length === 0 && (
            <div className={styles.emptyState}>
              <img
                src={NoDataFound}
                alt="No results"
                className={styles.emptyStateimg}
              />
              <h4 className={styles.emptyTitle}>
                {search ? 'No matching projects' : 'No projects yet'}
              </h4>
              <p className={styles.emptySubtitle}>
                {search
                  ? `No projects match "${search}". Try a different keyword.`
                  : 'Create your first computer vision project to get started.'}
              </p>
            </div>
          )}
        </div>
        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.pagination}>
            <Button
              variant="secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Prev
            </Button>

            <span className={styles.pageInfo}>
              Page {page} of {totalPages}
            </span>

            <Button
              variant="secondary"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Create Project Drawer */}
      {showModal === 'create' && (
        <Modal
          title="Create New Project"
          side="right"
          onClose={() => setShowModal(null)}
        >
          <Form
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleCreate}
            onCancel={() => setShowModal(null)}
            submitLabel="Create Project"
          />
        </Modal>
      )}

      {/* Edit Project Drawer */}
      {showModal === 'edit' && (
        <Modal
          title="Edit Project"
          side="right"
          onClose={() => setShowModal(null)}
        >
          <Form
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleEditSubmit}
            onCancel={() => setShowModal(null)}
            submitLabel="Update Project"
          />
        </Modal>
      )}

      {/* Delete Project Modal */}
      {showModal === 'delete' && (
        <Modal title="Delete Project" onClose={() => setShowModal(null)}>
          <div className={styles.deleteConfirmBody}>
            <div className={styles.deleteIconWrapper}>
              <i className="fi fi-rr-triangle-warning" />
            </div>
            <p className={styles.deleteMessage}>
              Are you sure you want to delete{' '}
              <strong>{selectedProject?.title}</strong>? This action cannot be
              undone.
            </p>
          </div>
          <div className={styles.modalActions}>
            <Button variant="secondary" onClick={() => setShowModal(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              icon="fi-rr-trash"
              onClick={() => {
                confirmDelete();
              }}
            >
              Delete Project
            </Button>
          </div>
        </Modal>
      )}

      {/*Class Manager Drawer*/}
      {showModal === 'classes' && (
        <Modal
          title={
            selectedProject?.title
              ? `Class Manager — ${selectedProject.title}`
              : 'Class Manager'
          }
          side="right"
          onClose={() => setShowModal(false)}
        >
          <div className={styles.drawerMetaBar}>
            <span className={styles.drawerCount}>
              {classes.length} {classes.length === 1 ? 'class' : 'classes'} configured
            </span>
          </div>

          <div className={styles.classCardList}>
            {classes.length === 0 && (
              <div className={styles.drawerEmpty}>
                <div className={styles.drawerEmptyIcon}>
                  <i className="fi fi-rr-palette" />
                </div>
                <p className={styles.drawerEmptyTitle}>No classes yet</p>
                <p className={styles.drawerEmptySub}>
                  Add a label class below to start annotating this project.
                </p>
              </div>
            )}

            {classes.map((cls) => (
              <div key={cls.id} className={styles.classRowCard}>
                <div
                  className={styles.classColorSwatch}
                  style={{ background: cls.color }}
                />
                <div className={styles.classRowInfo}>
                  <div className={styles.classRowTop}>
                    <span className={styles.className}>{cls.name}</span>
                    <span className={styles.colorHexBadge}>{cls.color}</span>
                  </div>
                  {cls.description && (
                    <p className={styles.classRowDesc}>{cls.description}</p>
                  )}
                </div>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.actionButton}
                    title="Edit class"
                    onClick={() => handleEdit(cls)}
                  >
                    <i className="fi fi-rr-edit" />
                  </button>
                  <button
                    type="button"
                    className={`${styles.actionButton} ${styles.delete}`}
                    title="Delete class"
                    onClick={() => handleDelete(cls)}
                  >
                    <i className="fi fi-rr-trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.modalFooter}>
            <Button
              variant="primary"
              icon="fi-rr-plus"
              fullWidth
              onClick={() => {
                setFormData({
                  name: "",
                  color: "#3157D5",
                  description: "",
                  project: selectedProject.id,
                  project_title: selectedProject.title,
                });
                setShowModal('Add class');
              }}
            >
              Add Class
            </Button>
          </div>
        </Modal>
      )}

      {/*Add Class Modal*/}
      {showModal === 'Add class' && (
        <Modal title="Add New Class" onClose={() => setShowModal(false)}>
          <Form
            mode="class"
            formData={formData}
            setFormData={setFormData}
            submitLabel="Add Class"
            onSubmit={handleSubmit}
            onCancel={() => setShowModal(false)}
          />
        </Modal>
      )}
      {/*Edit class Modal*/}
      {showModal === 'edit-Class' && (
        <Modal title="Edit Class" onClose={() => setShowModal(false)}>
          <Form
            mode="class"
            formData={formData}
            setFormData={setFormData}
            submitLabel="Update Class"
            onSubmit={handleClassEditSubmit}
            onCancel={() => setShowModal(false)}
          />
        </Modal>
      )}
      {/*Delete Class Modal*/}
      {showModal === 'delete-Class' && (
        <Modal title="Delete Class" onClose={() => setShowModal(false)}>
          <p className={styles.deleteMessage}>
            Are you sure you want to delete <strong>{selectedClass?.name}</strong>?
          </p>
          <div className={styles.modalActions}>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button variant="danger" icon="fi-rr-trash" onClick={confirmClassDelete}>
              Delete Class
            </Button>
          </div>
        </Modal>
      )}

    </Layout>
  );
};

export default ProjectsHub;
