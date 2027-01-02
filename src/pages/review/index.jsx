import { useEffect, useState } from "react";
import { PageHero } from "@/components/common/page-hero";
import { Layout } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { reviewImageStatusApi, approveAllImagesApi } from "@/networking/review/reviewapi";
import { useTeamMembers } from '@/context/TeamMembers';
import { ProjectSelector } from '@/components/common/project-selector';
import { useProjects } from '@/context/ProjectContext';
import { useToast } from '@/hooks/use-toast';
import { useAnnotationImages } from "@/context/AnnotationImagesContext";
import styles from "./styles.module.css";

const Review = () => {
  const {
    canvasRef,
    imageRef,
    images,
    selectedImage,
    currentImageIndex,
    inputIndex,
    imageLoaded,
    boundingBoxes,
    selectedAnnotator,
    selectedReviewer,
    status,
    setStatus,
    setSelectedReviewer,
    setSelectedAnnotator,
    setInputIndex,
    setImageLoaded,
    setSelectedImage,
    next,
    prev,
    handleIndexChange
  } = useAnnotationImages();

  const { reviewers, annotators } = useTeamMembers();
  const { projects, selectedProject, setSelectedProject } = useProjects();
  const { showSuccess, showError } = useToast();
  const [zoom, _setZoom] = useState(1);

  const handleReviewAction = async (action) => {
    if (!selectedImage || !selectedReviewer) return;

    try {
      const comment =
        action === "reject"
          ? prompt("Enter rejection reason") || ""
          : "";

      await reviewImageStatusApi({
        project_id: selectedProject.id,
        image_id: selectedImage.id,
        reviewer_id: selectedReviewer,
        action: action,
        comment: comment
      });

      // update UI instantly
      setSelectedImage(prev => ({
        ...prev,
        status: action,
        rejection_comment: comment
      }));
    } catch (err) {
      console.error("Review failed", err);
    }
  };

  const handleApproveAll = async () => {
    if (!selectedReviewer || !selectedProject?.id) return;

    try {
      await approveAllImagesApi({
        project_id: selectedProject.id,
        reviewer_id: selectedReviewer
      });

      showSuccess("All images approved successfully");

      setSelectedImage(prev => ({
        ...prev,
        status: "approved"
      }));
    } catch (error) {
      showError(error.detail);
    }
  };

  /* ---------------- draw image + boxes ---------------- */
  useEffect(() => {
    if (!imageLoaded || !selectedImage) return;

    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    boundingBoxes.forEach(box => {
      ctx.strokeStyle = box.color || "red";
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.width, box.height);
    });
  }, [boundingBoxes, imageLoaded, selectedImage]);

  const statusClass = selectedImage?.status
    ? styles[selectedImage.status.toLowerCase()] || ""
    : "";

  return (
    <Layout pageTitle="Reviewer Panel">
      <div className={styles.container}>
        {/* Hero Section */}
        <PageHero
          eyebrow="Quality & Review"
          // title="Reviewer Panel"
          description="Inspect annotated images, filter by reviewer or annotator, and approve or reject labeling quality."
          actions={
            <Button
              variant="primary"
              icon="fi-rr-check-double"
              disabled={!selectedReviewer || images.length === 0}
              onClick={handleApproveAll}
            >
              Approve All
            </Button>
          }
        />

        {/* Review Filters Toolbar */}
        <section className={styles.filtersCard} aria-label="Review filters">
          <div className={styles.filtersGrid}>
            <div className={styles.filterField}>
              <ProjectSelector
                projects={projects}
                label="Choose The Project To Review"
                value={selectedProject}
                onChange={setSelectedProject}
              />
            </div>

            <div className={styles.filterField}>
              <label className={styles.filterLabel} htmlFor="review-reviewer">
                Reviewer
              </label>
              <select
                id="review-reviewer"
                className={styles.select}
                value={selectedReviewer}
                onChange={(e) => setSelectedReviewer(e.target.value)}
              >
                <option value="">Select Reviewer</option>
                {reviewers.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterField}>
              <label className={styles.filterLabel} htmlFor="review-annotator">
                Annotator
              </label>
              <select
                id="review-annotator"
                className={styles.select}
                value={selectedAnnotator}
                onChange={(e) => setSelectedAnnotator(e.target.value)}
              >
                <option value="">Select Annotator</option>
                {annotators.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterField}>
              <label className={styles.filterLabel} htmlFor="review-status">
                Status
              </label>
              <select
                id="review-status"
                className={styles.select}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All Status</option>
                <option value="labeled">Labeled</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
                <option value="approved">Approved</option>
              </select>
            </div>
          </div>
        </section>

        {/* Main Review Workspace */}
        <section className={styles.workspaceCard}>
          {/* Metadata Header */}
          <div className={styles.workspaceHeader}>
            <div className={styles.metaChips}>
              <span className={styles.chip}>
                <i className="fi fi-rr-picture" />
                <span>{selectedImage?.filename || "No image selected"}</span>
              </span>

              {selectedImage?.annotator_name && (
                <span className={styles.chip}>
                  <i className="fi fi-rr-user" />
                  <span>{selectedImage.annotator_name}</span>
                </span>
              )}

              {selectedImage?.status && (
                <span className={`${styles.statusChip} ${statusClass}`}>
                  <span className={styles.statusDot} />
                  {selectedImage.status.toUpperCase()}
                </span>
              )}
            </div>

            <span className={styles.headerMetaRight}>
              {boundingBoxes.length} bounding box{boundingBoxes.length === 1 ? "" : "es"}
            </span>
          </div>

          {/* Canvas Area */}
          <div className={styles.canvas}>
            <div className={styles.canvasWrapper}>
              <img
                ref={imageRef}
                src={selectedImage?.url}
                onLoad={() => setImageLoaded(true)}
                style={{ display: "none" }}
                alt=""
              />

              <div
                className={styles.canvasStage}
                style={{ transform: `scale(${zoom})` }}
              >
                <canvas ref={canvasRef} className={styles.annotationCanvas} />
              </div>

              {!imageLoaded && (
                <div className={styles.imageLoader}>
                  <div className={styles.loaderIcon}>
                    <i className="fi fi-rr-picture" />
                  </div>
                  <p className={styles.loaderTitle}>
                    {selectedImage ? "Loading image..." : "No image available to review"}
                  </p>
                  <p className={styles.loaderSubtitle}>
                    {selectedImage
                      ? "Preparing canvas and bounding box overlays."
                      : "Select a project, reviewer, and status filter above."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Rejection Reason Banner */}
          {selectedImage?.status === "rejected" &&
            selectedImage?.rejection_comment?.trim() && (
              <div className={styles.rejectionBanner}>
                <i className="fi fi-rr-exclamation" />
                <div>
                  <span className={styles.rejectionLabel}>Rejection Reason:</span>
                  <span>{selectedImage.rejection_comment}</span>
                </div>
              </div>
            )}

          {/* Navigation & Actions Footer */}
          <div className={styles.navigation}>
            <div className={styles.centerNav}>
              <Button
                variant="secondary"
                icon="fi-rr-angle-left"
                onClick={prev}
                disabled={currentImageIndex === 0}
              >
                Previous
              </Button>

              {images.length > 0 && (
                <div className={styles.imageCounter}>
                  <input
                    type="number"
                    min={1}
                    max={images.length}
                    value={inputIndex}
                    onChange={(e) => setInputIndex(e.target.value)}
                    onBlur={handleIndexChange}
                    onKeyDown={(e) => e.key === "Enter" && handleIndexChange()}
                    className={styles.indexInput}
                  />
                  <span>/ {images.length}</span>
                </div>
              )}

              <Button
                variant="secondary"
                icon="fi-rr-angle-right"
                onClick={next}
                disabled={currentImageIndex === images.length - 1}
              >
                Next
              </Button>
            </div>

            <div className={styles.reviewActions}>
              <Button
                variant="danger"
                icon="fi-rr-cross-circle"
                disabled={!selectedReviewer}
                onClick={() => handleReviewAction("reject")}
              >
                Reject
              </Button>

              <Button
                variant="primary"
                icon="fi-rr-check-circle"
                disabled={!selectedReviewer}
                onClick={() => handleReviewAction("approve")}
              >
                Approve
              </Button>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default Review;
