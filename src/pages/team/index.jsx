import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Dropdown } from "@/components/ui/dropdown";
import { PageHero } from '@/components/common/page-hero';
import { Layout } from '@/components/common/layout';
import { Modal } from '@/components/common/modal';
import { Form } from '@/components/common/form';
import { useProjects } from '@/context/ProjectContext';
import { useEffect, useState, useMemo } from 'react';
import {
  createMemberApi, listMembersApi, assignTaskApi,
  listTasksApi, editMemberApi, deleteMemberApi, getAssignedRecordsByPersonApi,
  getUnassignedRecordsApi
} from "@/networking/team_dashboard/teamapi";
import { useProjectImages } from '@/context/ProjectImagesContext';
import styles from './styles.module.css';
import { useToast } from '@/hooks/use-toast';

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const getRoleBadgeClass = (role = "") => {
  const normalized = String(role).toLowerCase();
  if (normalized === "annotator") return styles.roleAnnotator;
  if (normalized === "reviewer") return styles.roleReviewer;
  if (normalized === "admin") return styles.roleAdmin;
  return styles.roleDefault;
};

const getAvatarRoleClass = (role = "") => {
  const normalized = String(role).toLowerCase();
  if (normalized === "reviewer") return styles.avatarReviewer;
  if (normalized === "admin") return styles.avatarAdmin;
  return "";
};

const Team = () => {
  const { projects } = useProjects();
  const { assignmentStatsByProject, fetchAssignmentStats } = useProjectImages();
  const [tasksData, setTasksData] = useState([]);
  const [unAssignedData, setUnAssignedData] = useState([]);
  const [_editedTasks, setEditedTasks] = useState([]);
  const [assign, setAssign] = useState({
    project_id: '',
    annotator_id: "",
    reviewer_id: "",
    image_range: '',
  });
  const stats = assignmentStatsByProject[assign.project_id];
  const noImagesAvailable = !stats || stats.next_start_index === null;

  const [members, setMembers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [filters, setFilters] = useState({
    project: "all",
    role: "all",
    status: "all",
  });
  const [expandedMemberIds, setExpandedMemberIds] = useState(() => new Set());
  const { showSuccess, showError } = useToast();

  // Form data for editing
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    image_range: '',
    edited_count: '',
    unassigned_count: ''
  });

  // Modal states
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selected, setSelected] = useState(null);

  const getRangeCount = (range) => {
    if (!range) return 0;

    return range.split(",").reduce((total, part) => {
      const [start, end] = part.trim().split("-").map(Number);

      if (isNaN(start) || isNaN(end)) return total;

      return total + (end - start + 1);
    }, 0);
  };

  // Preserve original per-assignment rows (used for filtering and per-assignment actions)
  const tableMembers = useMemo(() => {
    const rows = [];

    members.forEach(member => {
      const memberTasks = assignments.filter(
        a => String(a.member_id) === String(member.id)
      );

      if (memberTasks.length === 0) {
        rows.push({
          id: member.id,
          member_id: member.id,
          name: member.name,
          role: member.role,
          project_title: "Unassigned",
          project_id: null,
          image_range: null,
          assigned: 0,
          completed: 0,
          status: member.status ?? "Active"
        });
      } else {
        memberTasks.forEach(task => {
          rows.push({
            id: task.id,
            member_id: member.id,
            name: member.name,
            role: member.role,
            project_title: task.project_title,
            project_id: task.project_id,
            image_range: task.image_range ?? null,
            assigned: getRangeCount(task.image_range),
            completed: 0,
            status: member.status ?? "Active"
          });
        });
      }
    });

    return rows;
  }, [members, assignments]);

  useEffect(() => {
    if (assign.project_id) {
      fetchAssignmentStats(assign.project_id);
    }
  }, [assign.project_id]);

  // Apply existing filters to assignment rows
  const filteredMembers = useMemo(() => {
    return tableMembers.filter((m) => {
      const projectFilter = filters.project?.toLowerCase() ?? "all";
      const roleFilter = filters.role?.toLowerCase() ?? "all";
      const statusFilter = filters.status?.toLowerCase() ?? "all";

      const projectMatch =
        projectFilter === "all" ||
        (m.project_title ?? "").trim().toLowerCase() === projectFilter;

      const roleMatch =
        roleFilter === "all" ||
        (m.role ?? "").trim().toLowerCase() === roleFilter;

      const statusMatch =
        statusFilter === "all" ||
        (m.status ?? "Active").trim().toLowerCase() === statusFilter;

      return projectMatch && roleMatch && statusMatch;
    });
  }, [tableMembers, filters]);

  // Presentation-level grouping: each team member appears once in the main table
  const groupedMembers = useMemo(() => {
    const map = new Map();

    filteredMembers.forEach((row) => {
      const key = String(row.member_id);
      if (!map.has(key)) {
        map.set(key, {
          member_id: row.member_id,
          name: row.name,
          role: row.role,
          status: row.status ?? "Active",
          assignments: [],
          projects: [],
          totalAssignedImages: 0,
          totalCompletedImages: 0,
          fallbackRow: null,
        });
      }

      const group = map.get(key);
      if (row.project_id) {
        group.assignments.push(row);
        if (row.project_title && !group.projects.includes(row.project_title)) {
          group.projects.push(row.project_title);
        }
        group.totalAssignedImages += Number(row.assigned) || 0;
        group.totalCompletedImages += Number(row.completed) || 0;
      } else {
        group.fallbackRow = row;
      }
    });

    return Array.from(map.values());
  }, [filteredMembers]);

  // Summary metrics derived directly from existing backend state
  const summaryStats = useMemo(() => {
    const uniqueProjectIds = new Set(
      assignments
        .map((a) => a.project_id)
        .filter((id) => id !== null && id !== undefined && id !== "")
    );
    const activeMembers = members.filter(
      (m) => (m.status ?? "active").toLowerCase() === "active"
    ).length;

    return {
      totalMembers: members.length,
      totalAssignedProjects: uniqueProjectIds.size,
      totalAssignments: assignments.length,
      activeMembers,
    };
  }, [members, assignments]);

  const projectOptions = [
    "all",
    ...new Set(
      projects
        .map((p) => p.project_title)
        .filter(Boolean)
    ),
  ];

  const roles = [
    "all",
    ...new Set(members.map((m) => m.role).filter(Boolean)),
  ];

  const statuses = ["all", "active", "inactive"];

  const hasActiveFilters =
    filters.project !== "all" ||
    filters.role !== "all" ||
    filters.status !== "all";

  const toggleMemberExpand = (memberId) => {
    const key = String(memberId);
    setExpandedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // New member
  const [newMember, setNewMember] = useState({
    role: '',
    name: '',
    email: '',
    password: '',
  });

  // Add new member
  const addMember = async () => {
    if (!newMember.name || !newMember.password) return;

    try {
      const payload = {
        name: newMember.name,
        password: newMember.password,
        role: newMember.role,
      };

      const res = await createMemberApi(payload);

      if (res.status === 200 || res.status === 201) {
        showSuccess("Member Created Successfully");

        const member_id = res.data.member_id;

        setMembers(prev => [
          ...prev,
          {
            id: member_id,
            name: newMember.name,
            role: newMember.role.toLowerCase(),
          }
        ]);

        setNewMember({
          name: "",
          password: "",
          role: "Annotator",
        });
      }
    } catch (err) {
      console.error("Create member failed:", err);
    }
  };

  // Fetch Members
  const fetchMembers = async () => {
    try {
      const res = await listMembersApi();

      const membersData =
        res?.data?.data ||
        res?.data?.members ||
        res?.data ||
        [];

      setMembers(Array.isArray(membersData) ? membersData : []);
    } catch (err) {
      console.error("Error fetching members:", err);
      setMembers([]);
    }
  };

  // Fetch tasks
  const fetchTasks = async () => {
    try {
      const res = await listTasksApi();
      const taskData = res?.data ?? [];

      setAssignments(prev => {
        const map = new Map();

        [...prev, ...taskData].forEach(a => {
          map.set(a.id, a);
        });

        return Array.from(map.values());
      });

      return taskData;
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
      return [];
    }
  };

  useEffect(() => {
    fetchMembers();
    fetchTasks();
  }, []);

  // Delete member
  const removeMember = async () => {
    if (!selected?.member_id) return;

    try {
      const response = await deleteMemberApi({
        member_id: selected.member_id,
        name: selected.name,
        id: selected.id,
      });

      if (response.status === 200) {
        setMembers(prev =>
          prev.filter(m => m.id !== selected.id)
        );

        setAssignments(prev =>
          prev.filter(a => a.id !== selected.id)
        );

        showSuccess("Member Deleted Successfully");
        setShowDelete(false);
        setSelected(null);
      }
    } catch (err) {
      showError(err?.response?.data?.message || "Delete member failed");
    }
  };

  // Assign Tasks
  const applyAssignment = async () => {
    const { project_id, annotator_id, reviewer_id, image_range } = assign;

    if (!project_id || !image_range || (!annotator_id && !reviewer_id)) {
      showError("Please select project, range and at least one role");
      return;
    }

    try {
      const latestAssignments = await fetchTasks();

      const assignToMember = async (memberId) => {
        const newCount = getRangeCount(image_range);

        const existing = latestAssignments.find(
          (task) =>
            String(task.member_id) === String(memberId) &&
            String(task.project_id) === String(project_id)
        );

        if (existing) {
          const mergedRange = mergeRanges(existing.image_range, image_range);

          await assignTaskApi({
            project_id,
            member_id: memberId,
            image_range: mergedRange,
            total_images: getRangeCount(mergedRange),
          });
        } else {
          await assignTaskApi({
            project_id,
            member_id: memberId,
            image_range,
            total_images: newCount,
          });
        }
      };

      if (annotator_id) {
        await assignToMember(annotator_id);
      }

      if (reviewer_id) {
        await assignToMember(reviewer_id);
      }

      showSuccess("Tasks Assigned Successfully");

      await fetchTasks();
      await fetchAssignmentStats(project_id);

      setAssign({
        project_id: "",
        annotator_id: "",
        reviewer_id: "",
        image_range: "",
        max: null,
      });
    } catch (err) {
      showError(err?.response?.data?.message || "Task assignment failed");
    }
  };

  const mergeRanges = (oldRange, newRange) => {
    const parse = r => {
      const [start, end] = r.split("-").map(Number);
      return { start, end };
    };

    const a = parse(oldRange);
    const b = parse(newRange);

    const start = Math.min(a.start, b.start);
    const end = Math.max(a.end, b.end);

    return `${start}-${end}`;
  };

  const handleEditClick = async (m) => {
    if (!m) return;

    setSelected(m);

    setFormData({
      name: m.name ?? "",
      role: m.role ?? "",
      edited_count: "",
      image_range: 0,
      unassigned_count: 0,
    });

    setShowEdit(true);

    if (!m.project_id) {
      setTasksData([]);
      setUnAssignedData([]);
      return;
    }

    try {
      const assignedRes = await getAssignedRecordsByPersonApi(m.member_id, m.project_id);
      const assignedImages = assignedRes?.data?.images || [];
      setTasksData(assignedImages);

      const unassignedRes = await getUnassignedRecordsApi(m.project_id);
      const unassignedImages = unassignedRes?.data?.images || [];
      setUnAssignedData(unassignedImages);

      setFormData(prev => ({
        ...prev,
        image_range: assignedImages.length,
        unassigned_count: unassignedImages.length,
      }));
    } catch (err) {
      console.error("API Error:", err);
    }
  };

  const handleApplyEditCount = async (e) => {
    e.preventDefault();

    const requested = Number(formData.edited_count) || 0;
    const currentAssigned = tasksData.length;

    if (requested < 0) return;

    let finalTasks = [];

    if (requested > currentAssigned) {
      const needed = requested - currentAssigned;
      const safeCount = Math.min(needed, unAssignedData.length);
      const newImages = unAssignedData.slice(0, safeCount);
      finalTasks = [...tasksData, ...newImages];
    } else if (requested < currentAssigned) {
      finalTasks = tasksData.slice(0, requested);
    } else {
      finalTasks = tasksData;
    }

    setEditedTasks(finalTasks);

    try {
      const payload = {
        member_id: selected.member_id,
        project_id: selected.project_id,
        name: formData.name,
        role: formData.role,
        requested_count: requested,
        tasks: finalTasks,
      };

      await editMemberApi(payload);
      await fetchTasks();
      await fetchMembers();

      setShowEdit(false);
    } catch (err) {
      console.error("API error:", err);
    }
  };

  const totalVisibleAssignments = useMemo(
    () => groupedMembers.reduce((sum, g) => sum + g.assignments.length, 0),
    [groupedMembers]
  );

  return (
    <Layout pageTitle="Team Labelling">
      <div className={styles.container}>
        {/* Hero Section */}
        <div className={styles.heroWrap}>
          <PageHero
            eyebrow="Team Workspace"
            // title="Team Management"
            description="Create team members, coordinate project assignments, and monitor annotation workload across your Vision AI projects."
          />
        </div>

        {/* Summary KPI Cards */}
        <section className={styles.kpiGrid} aria-label="Team summary metrics">
          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Total Team Members</span>
              <span className={styles.kpiValue}>{summaryStats.totalMembers}</span>
              <span className={styles.kpiSubtext}>Registered collaborators</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiPrimary}`}>
              <i className="fi fi-rr-users" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Assigned Projects</span>
              <span className={styles.kpiValue}>{summaryStats.totalAssignedProjects}</span>
              <span className={styles.kpiSubtext}>Projects with active batches</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiAccent}`}>
              <i className="fi fi-rr-folder" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Total Assignments</span>
              <span className={styles.kpiValue}>{summaryStats.totalAssignments}</span>
              <span className={styles.kpiSubtext}>Individual batch records</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiWarning}`}>
              <i className="fi fi-rr-list-check" />
            </div>
          </div>

          <div className={styles.kpiCard}>
            <div className={styles.kpiContent}>
              <span className={styles.kpiLabel}>Active Members</span>
              <span className={styles.kpiValue}>{summaryStats.activeMembers}</span>
              <span className={styles.kpiSubtext}>Available for labeling</span>
            </div>
            <div className={`${styles.kpiIcon} ${styles.kpiSuccess}`}>
              <i className="fi fi-rr-user-check" />
            </div>
          </div>
        </section>

        {/* Member Creation & Task Assignment Workspaces */}
        <div className={styles.topRow}>
          {/* Create Team Member */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <div className={`${styles.cardIconBadge} ${styles.badgeBlue}`}>
                  <i className="fi fi-rr-user-add" />
                </div>
                <div>
                  <h3 className={styles.cardTitle}>Create Team Member</h3>
                  <p className={styles.cardSubtitle}>
                    Add annotators, reviewers, or admins to your workspace.
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.formBody}>
              <Input
                label="Member Name"
                name="name"
                placeholder="Enter full member name"
                required
                value={newMember.name}
                onChange={(e) =>
                  setNewMember({ ...newMember, name: e.target.value })
                }
              />

              <div className={styles.formRowTwo}>
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="Set account password"
                  required
                  value={newMember.password}
                  onChange={(e) =>
                    setNewMember({ ...newMember, password: e.target.value })
                  }
                />

                <Dropdown
                  label="Role"
                  required
                  placeholder="Select Role"
                  value={newMember.role}
                  options={[
                    { label: "Annotator", value: "Annotator" },
                    { label: "Reviewer", value: "Reviewer" },
                    { label: "Admin", value: "Admin" }
                  ]}
                  onChange={(value) =>
                    setNewMember({ ...newMember, role: value })
                  }
                />
              </div>
            </div>

            <div className={styles.cardFooter}>
              <span className={styles.footerHint}>
                Name, password, and role are required.
              </span>
              <Button
                type="button"
                variant="primary"
                icon="fi-rr-user-add"
                onClick={addMember}
              >
                Create Member
              </Button>
            </div>
          </section>

          {/* Assign Tasks */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <div className={`${styles.cardIconBadge} ${styles.badgePurple}`}>
                  <i className="fi fi-rr-share" />
                </div>
                <div>
                  <h3 className={styles.cardTitle}>Assign Tasks</h3>
                  <p className={styles.cardSubtitle}>
                    Allocate image batches to annotators and reviewers by project.
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.formBody}>
              <Dropdown
                label="Project"
                required
                placeholder="Select Project"
                value={assign.project_id || ''}
                options={projects.map((p) => ({
                  label: p.project_title,
                  value: p.id,
                }))}
                onChange={(value) =>
                  setAssign((prev) => ({ ...prev, project_id: value }))
                }
              />

              <div className={styles.formRowTwo}>
                <Dropdown
                  label="Annotator"
                  placeholder="Select Annotator"
                  value={String(assign.annotator_id || "")}
                  options={members
                    .filter(m => m.role?.toLowerCase() === "annotator")
                    .map(m => ({
                      label: m.name,
                      value: m.id,
                    }))
                  }
                  onChange={(value) => {
                    setAssign(prev => ({
                      ...prev,
                      annotator_id: String(value),
                    }));
                  }}
                />

                <Dropdown
                  label="Reviewer"
                  placeholder="Select Reviewer"
                  value={String(assign.reviewer_id || "")}
                  options={members
                    .filter(m => m.role?.toLowerCase() === "reviewer")
                    .map(m => ({
                      label: m.name,
                      value: m.id,
                    }))
                  }
                  onChange={(value) => {
                    setAssign(prev => ({
                      ...prev,
                      reviewer_id: String(value),
                    }));
                  }}
                />
              </div>

              {/* Image Range Slider */}
              <div className={styles.rangeContainer}>
                <div className={styles.rangeHeader}>
                  <label className={styles.rangeLabel}>Images to label</label>
                  {stats?.next_start_index && (
                    <span className={styles.rangeBadge}>
                      Range: {stats.next_start_index} – {assign.max ?? stats.next_start_index}
                    </span>
                  )}
                </div>

                <input
                  type="range"
                  min={stats?.next_start_index ?? 1}
                  max={stats?.total_images ?? 1}
                  value={assign.max ?? stats?.next_start_index ?? 1}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const start = stats?.next_start_index ?? 1;

                    setAssign(prev => ({
                      ...prev,
                      max: val,
                      image_range: `${start}-${val}`
                    }));
                  }}
                  className={styles.rangeSlider}
                  disabled={noImagesAvailable}
                />

                <div className={styles.rangeValue}>
                  {!stats ? (
                    <span>Select a project to view available image batches.</span>
                  ) : stats.next_start_index ? (
                    <>
                      <span className={styles.rangeStat}>
                        Selected:
                        <b>
                          {stats.next_start_index} – {assign.max ?? stats.next_start_index}
                        </b>
                      </span>

                      <span className={styles.rangeStat}>
                        Balance:
                        <b>{stats.total_images - stats.total_assigned}</b>
                      </span>
                    </>
                  ) : (
                    <span className={styles.rangeWarning}>
                      <i className="fi fi-rr-info" />
                      No images available — all are assigned
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.cardFooter}>
              <span className={styles.footerHint}>
                Select a project, range, and at least one role.
              </span>
              <Button
                variant="primary"
                icon="fi-rr-share"
                disabled={
                  !assign.project_id ||
                  !assign.image_range ||
                  (!assign.annotator_id && !assign.reviewer_id)
                }
                onClick={applyAssignment}
              >
                Assign Tasks
              </Button>
            </div>
          </section>
        </div>

        {/* Grouped Team Members & Assignment Records Table */}
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <div className={`${styles.cardIconBadge} ${styles.badgeGreen}`}>
                <i className="fi fi-rr-users-alt" />
              </div>
              <div>
                <h3 className={styles.cardTitle}>Team Members & Assignments</h3>
                <p className={styles.cardSubtitle}>
                  Showing {groupedMembers.length} member{groupedMembers.length === 1 ? "" : "s"}
                  {" • "}
                  {totalVisibleAssignments} assignment{totalVisibleAssignments === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {/* Table Filters */}
            <div className={styles.toolbar}>
              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Role</span>
                <select
                  className={styles.filterSelect}
                  value={filters.role}
                  onChange={(e) =>
                    setFilters({ ...filters, role: e.target.value })
                  }
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r === "all" ? "All" : r}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Project</span>
                <select
                  className={styles.filterSelect}
                  value={filters.project}
                  onChange={(e) =>
                    setFilters({ ...filters, project: e.target.value })
                  }
                >
                  {projectOptions.map((p) => (
                    <option key={p} value={p}>
                      {p === "all" ? "All" : p}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.filterGroup}>
                <span className={styles.filterLabel}>Status</span>
                <select
                  className={styles.filterSelect}
                  value={filters.status}
                  onChange={(e) =>
                    setFilters({ ...filters, status: e.target.value })
                  }
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className={styles.clearFiltersBtn}
                  onClick={() =>
                    setFilters({ project: "all", role: "all", status: "all" })
                  }
                >
                  <i className="fi fi-rr-cross-small" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Role</th>
                  <th>Assigned Projects</th>
                  <th>Total Assignments</th>
                  <th>Status</th>
                  <th className={styles.alignRight}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {groupedMembers.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIconWrap}>
                          <i className="fi fi-rr-users" />
                        </div>
                        <div className={styles.emptyTitle}>No team members found</div>
                        <div className={styles.emptySubtitle}>
                          {hasActiveFilters
                            ? "Try adjusting or clearing your active filters to view team records."
                            : "Create a team member above to start assigning annotation tasks."}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  groupedMembers.map((group) => {
                    const isExpanded = expandedMemberIds.has(String(group.member_id));
                    const visibleProjects = group.projects.slice(0, 3);
                    const remainingProjects = group.projects.length - visibleProjects.length;
                    const statusKey = (group.status ?? "active").toLowerCase();

                    return (
                      <GroupedMemberRow
                        key={group.member_id}
                        group={group}
                        isExpanded={isExpanded}
                        visibleProjects={visibleProjects}
                        remainingProjects={remainingProjects}
                        statusKey={statusKey}
                        onToggle={() => toggleMemberExpand(group.member_id)}
                        onEdit={handleEditClick}
                        onDelete={(record) => {
                          setSelected(record);
                          setShowDelete(true);
                        }}
                      />
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title="Edit Member"
          onClose={() => setShowEdit(false)}
        >
          <Form
            mode="member"
            formData={formData}
            setFormData={setFormData}
            submitLabel="Edit Member"
            onSubmit={handleApplyEditCount}
            onCancel={() => setShowEdit(false)}
          />
        </Modal>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Modal
          title="Delete Member"
          onClose={() => setShowDelete(false)}
        >
          <p className={styles.deleteText}>
            Are you sure you want to delete{' '}
            <strong>{selected?.name}</strong>
            {selected?.project_title && selected.project_title !== "Unassigned"
              ? ` from "${selected.project_title}"`
              : ""}
            ?
          </p>

          <div className={styles.actionsRow}>
            <Button variant="secondary" onClick={() => setShowDelete(false)}>
              Cancel
            </Button>

            <Button variant="danger" icon="fi-rr-trash" onClick={removeMember}>
              Delete
            </Button>
          </div>
        </Modal>
      )}
    </Layout>
  );
};

const GroupedMemberRow = ({
  group,
  isExpanded,
  visibleProjects,
  remainingProjects,
  statusKey,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const assignmentCount = group.assignments.length;

  return (
    <>
      <tr
        className={`${styles.memberRow} ${isExpanded ? styles.memberRowExpanded : ""}`}
      >
        {/* Member */}
        <td>
          <div className={styles.memberCell}>
            <div
              className={`${styles.avatar} ${getAvatarRoleClass(group.role)}`}
              aria-hidden="true"
            >
              {getInitials(group.name)}
            </div>
            <div className={styles.memberInfo}>
              <span className={styles.memberName}>{group.name}</span>
              <span className={styles.memberId}>ID: {group.member_id}</span>
            </div>
          </div>
        </td>

        {/* Role */}
        <td>
          <span className={`${styles.roleBadge} ${getRoleBadgeClass(group.role)}`}>
            {group.role || "Member"}
          </span>
        </td>

        {/* Assigned Projects */}
        <td>
          {group.projects.length === 0 ? (
            <span className={styles.unassignedChip}>
              <i className="fi fi-rr-minus-circle" />
              Unassigned
            </span>
          ) : (
            <div className={styles.projectChips}>
              {visibleProjects.map((projectTitle) => (
                <span
                  key={projectTitle}
                  className={styles.projectChip}
                  title={projectTitle}
                >
                  {projectTitle}
                </span>
              ))}
              {remainingProjects > 0 && (
                <span
                  className={styles.projectChipMore}
                  title={group.projects.slice(3).join(", ")}
                >
                  +{remainingProjects} more
                </span>
              )}
            </div>
          )}
        </td>

        {/* Total Assignments */}
        <td>
          <div className={styles.countCell}>
            <span
              className={`${styles.countBadge} ${assignmentCount === 0 ? styles.countZero : ""
                }`}
            >
              {assignmentCount}
            </span>
            <span className={styles.countSubtext}>
              {group.totalAssignedImages} image{group.totalAssignedImages === 1 ? "" : "s"}
            </span>
          </div>
        </td>

        {/* Status */}
        <td>
          <span
            className={`${styles.status} ${styles[statusKey] || styles.active}`}
          >
            <span className={styles.statusDot} />
            {group.status ?? "Active"}
          </span>
        </td>

        {/* Actions */}
        <td className={styles.alignRight}>
          <button
            type="button"
            className={`${styles.expandBtn} ${isExpanded ? styles.expandBtnActive : ""
              }`}
            onClick={onToggle}
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? "Hide Details" : "View Details"}</span>
            <i
              className={`fi fi-rr-angle-small-down ${styles.expandChevron} ${isExpanded ? styles.expandChevronOpen : ""
                }`}
            />
          </button>
        </td>
      </tr>

      {/* Expanded Assignment Details */}
      {isExpanded && (
        <tr className={styles.expandedRow}>
          <td colSpan="6">
            <div className={styles.detailPanel}>
              <div className={styles.detailHeader}>
                <span className={styles.detailTitle}>
                  <i className="fi fi-rr-folder-open" />
                  Project Assignments for {group.name}
                </span>
                <span className={styles.detailMeta}>
                  {assignmentCount} assignment{assignmentCount === 1 ? "" : "s"}
                  {" • "}
                  {group.totalAssignedImages} total assigned images
                </span>
              </div>

              {assignmentCount === 0 && group.fallbackRow ? (
                <div className={styles.unassignedDetail}>
                  <div className={styles.unassignedDetailText}>
                    <i className="fi fi-rr-info" />
                    <span>
                      This member has no project assignments yet. Use the Assign Tasks panel above to allocate a batch.
                    </span>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title="Edit Member"
                      onClick={() => onEdit(group.fallbackRow)}
                    >
                      <i className="fi fi-rr-pencil" />
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtnDanger}
                      title="Delete Member"
                      onClick={() => onDelete(group.fallbackRow)}
                    >
                      <i className="fi fi-rr-trash" />
                    </button>
                  </div>
                </div>
              ) : (
                <table className={styles.detailTable}>
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Image Range</th>
                      <th>Assigned</th>
                      <th>Completed</th>
                      <th>Status</th>
                      <th className={styles.alignRight}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.assignments.map((task) => {
                      const taskStatusKey = (task.status ?? "active").toLowerCase();
                      return (
                        <tr key={task.id}>
                          <td>
                            <span className={styles.detailProjectName}>
                              <i className="fi fi-rr-folder" />
                              {task.project_title ?? "—"}
                            </span>
                          </td>
                          <td>
                            <span className={styles.rangePill}>
                              {task.image_range ?? "—"}
                            </span>
                          </td>
                          <td>{task.assigned}</td>
                          <td>{task.completed ?? 0}</td>
                          <td>
                            <span
                              className={`${styles.status} ${styles[taskStatusKey] || styles.active
                                }`}
                            >
                              <span className={styles.statusDot} />
                              {task.status ?? "Active"}
                            </span>
                          </td>
                          <td className={styles.alignRight}>
                            <div className={styles.rowActions}>
                              <button
                                type="button"
                                className={styles.iconBtn}
                                title="Edit Assignment"
                                onClick={() => onEdit(task)}
                              >
                                <i className="fi fi-rr-pencil" />
                              </button>
                              <button
                                type="button"
                                className={styles.iconBtnDanger}
                                title="Delete Assignment"
                                onClick={() => onDelete(task)}
                              >
                                <i className="fi fi-rr-trash" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default Team;
