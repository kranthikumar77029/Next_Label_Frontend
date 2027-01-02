import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trash2 } from "lucide-react";
import { deleteImageApi, deleteAllImagesApi } from '@/networking/upload/uploadapi';
import { useToast } from "@/hooks/use-toast";
import { ROUTES } from '../../routes/constants';
import { Button } from '@/components/ui/button';
import { useProjectImages } from '@/context/ProjectImagesContext';
import styles from "./styles.module.css";

const getInitials = (title = '') => {
  const words = String(title).trim().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const ProjectImages = () => {
  const navigate = useNavigate();
  const { selectedProject, projectId } = useParams();
  const { showSuccess, showError } = useToast();

  const {
    images,
    totalImages,
    loading,
    fetchImagesByProject,
    setImages,
    setTotalImages,
  } = useProjectImages();

  const [previewImage, setPreviewImage] = useState(null);
  const [search, setSearch] = useState('');

  // Fetch images on load
  useEffect(() => {
    fetchImagesByProject(projectId, selectedProject);
  }, [projectId, selectedProject]);

  const filteredImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return images;
    return images.filter((img) =>
      (img.filename || '').toLowerCase().includes(q)
    );
  }, [images, search]);

  // Delete image
  const handleDelete = async (img) => {
    const confirmDelete = confirm("Are you sure you want to delete this image?");
    if (!confirmDelete) return;

    const payload = {
      filename: img.filename,
      project_title: selectedProject,
      project_id: projectId,
    };

    try {
      await deleteImageApi(payload);
      showSuccess("Images deleted successfully");
      setImages(prev => prev.filter(item => item.id !== img.id));
      setTotalImages(prev => Math.max(prev - 1, 0));
    } catch (error) {
      showError(
        error?.response?.data?.message || "Failed to delete image"
      );
    }
  };

  const handleDeleteAll = async () => {
    const confirmDelete = confirm("Are you sure you want to delete All images?");
    if (!confirmDelete) return;

    const payload = {
      project_title: selectedProject,
      project_id: projectId,
    };

    try {
      await deleteAllImagesApi(payload);
      showSuccess("Image deleted successfully");
      setImages([]);
      setTotalImages(0);
    } catch (error) {
      showError(
        error?.response?.data?.message || "Failed to delete image"
      );
    }
  };

  return (
    <div className={styles.page}>
      {/* Sticky Enterprise Header */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => navigate(ROUTES.AUTO_LABEL)}
            title="Back to Auto Labeling Studio"
            aria-label="Back to Auto Labeling Studio"
          >
            <i className="fi fi-rr-angle-left" />
          </button>

          <div className={styles.projectBadge} aria-hidden="true">
            {getInitials(selectedProject)}
          </div>

          <div className={styles.titleBlock}>
            <span className={styles.eyebrow}>Project Dataset</span>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{selectedProject}</h1>
              <span className={styles.countPill}>
                {totalImages} image{totalImages === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.searchBox}>
            <i className="fi fi-rr-search" />
            <input
              type="text"
              placeholder="Search filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <i className="fi fi-rr-cross-small" />
              </button>
            )}
          </div>

          <Button
            variant="danger"
            icon="fi-rr-trash"
            disabled={totalImages === 0}
            onClick={handleDeleteAll}
          >
            Delete All
          </Button>

          <Button
            variant="primary"
            icon="fi-rr-arrow-right"
            disabled={totalImages === 0}
            onClick={() => navigate(ROUTES.ANNOTATE)}
          >
            View Annotations
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className={styles.content}>
        {loading ? (
          <div className={styles.stateCard}>
            <div className={styles.spinner} />
            <h3 className={styles.stateTitle}>Loading project images...</h3>
            <p className={styles.stateSubtitle}>
              Fetching dataset files for {selectedProject}.
            </p>
          </div>
        ) : totalImages === 0 ? (
          <div className={styles.stateCard}>
            <div className={styles.stateIcon}>
              <i className="fi fi-rr-images" />
            </div>
            <h3 className={styles.stateTitle}>No images found</h3>
            <p className={styles.stateSubtitle}>
              This project doesn&apos;t have any uploaded images yet. Upload images to begin labeling.
            </p>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className={styles.stateCard}>
            <div className={styles.stateIcon}>
              <i className="fi fi-rr-search" />
            </div>
            <h3 className={styles.stateTitle}>No matching images</h3>
            <p className={styles.stateSubtitle}>
              No filenames match &ldquo;{search.trim()}&rdquo;. Try a different search term.
            </p>
          </div>
        ) : (
          <>
            <div className={styles.galleryMeta}>
              <span>
                Showing {filteredImages.length} of {totalImages} image
                {totalImages === 1 ? '' : 's'}
              </span>
              <span>Click any image to preview</span>
            </div>

            <div className={styles.grid}>
              {filteredImages.map((img) => (
                <article key={img.id || img.filename} className={styles.card}>
                  <div
                    className={styles.imageWrapper}
                    onClick={() => setPreviewImage(img)}
                  >
                    <button
                      type="button"
                      className={styles.deleteBtn}
                      title="Delete image"
                      aria-label={`Delete ${img.filename}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(img);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>

                    <img
                      className={styles.image}
                      src={encodeURI(img.url)}
                      alt={img.filename}
                      loading="lazy"
                    />
                  </div>

                  <div className={styles.cardFooter}>
                    <span className={styles.filename} title={img.filename}>
                      {img.filename}
                    </span>
                    <span className={styles.previewChip}>
                      <i className="fi fi-rr-expand" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Preview Lightbox Modal */}
      {previewImage && (
        <div
          className={styles.previewOverlay}
          onClick={() => setPreviewImage(null)}
        >
          <div
            className={styles.previewModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.previewHeader}>
              <p className={styles.previewName} title={previewImage.filename}>
                {previewImage.filename}
              </p>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setPreviewImage(null)}
                aria-label="Close preview"
              >
                <i className="fi fi-rr-cross-small" />
              </button>
            </div>
            <div className={styles.previewBody}>
              <img
                src={encodeURI(previewImage.url)}
                alt={previewImage.filename}
                className={styles.previewImage}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectImages;
