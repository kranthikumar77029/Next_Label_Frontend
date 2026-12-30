import { useRef, useState } from 'react';
import { Button } from '../../components/ui/button';
import { PageHero } from '../../components/common/page-hero';
import { Layout } from '../../components/common/layout';
import { uploadImagesApi } from '@/networking/upload/uploadapi';
import { useToast } from '@/hooks/use-toast';
import styles from './styles.module.css';
import { ProjectSelector } from '@/components/common/project-selector';
import { useProjects } from '@/context/ProjectContext';
import { useProjectImages } from '@/context/ProjectImagesContext';

const Upload = () => {
  const { projects, selectedProject, setSelectedProject } = useProjects();
  const { showSuccess, showError, showInfo } = useToast();
  const { uploadedImages: images, setUploadedImages: setImages } =
    useProjectImages();

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [backendUploading, setBackendUploading] = useState(false);
  const [backendProgress, setBackendProgress] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  // =================================================================================
  // CLEAR ALL IMAGES + RESET EVERYTHING
  // =================================================================================
  const clearImages = () => {
    setImages([]);
    setProgress(0);
    setBackendProgress(0);
    setUploading(false);
    setBackendUploading(false);
    setSearchQuery('');

    if (fileInputRef.current) fileInputRef.current.value = '';
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  // =================================================================================
  // DRAG EVENTS
  // =================================================================================
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
  };

  // =================================================================================
  // FILE HANDLING
  // =================================================================================
  const handleFiles = (files) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    setProgress(0);

    const validFiles = Array.from(files).filter(
      (file) =>
        file.type.startsWith('image/') ||
        file.name.match(/\.(jpg|jpeg|png)$/i)
    );

    if (validFiles.length === 0) {
      setUploading(false);
      return;
    }

    const newImages = [];
    let loaded = 0;

    validFiles.forEach((file, index) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        newImages.push({
          id: `${Date.now()}-${index}-${file.name}`,
          name: file.name,
          size: `${(file.size / 1024).toFixed(1)} KB`,
          url: e.target.result,
          path: file.webkitRelativePath || file.name,
          selected: false,
          originalFile: file,
          isFromBackend: false,
        });

        loaded++;
        setProgress(Math.round((loaded / validFiles.length) * 100));

        if (loaded === validFiles.length) {
          setImages((prev) => [...prev, ...newImages]);

          setTimeout(() => {
            setUploading(false);
            setProgress(0);

            if (fileInputRef.current) fileInputRef.current.value = '';
          }, 400);
        }
      };

      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = () => fileInputRef.current?.click();
  const handleFolderSelect = () => {
    if (folderInputRef.current) folderInputRef.current.value = '';
    folderInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = '';
  };

  // =================================================================================
  // FILTER IMAGES
  // =================================================================================
  const filteredImages = images.filter(
    (img) =>
      img.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      img.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // =================================================================================
  // SELECTION & DELETION
  // =================================================================================
  const toggleImageSelection = (id) => {
    setImages((prev) =>
      prev.map((img) =>
        img.id === id ? { ...img, selected: !img.selected } : img
      )
    );
  };

  const deleteSingleImage = (e, id) => {
    e.stopPropagation();
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const deleteSelected = () =>
    setImages((prev) => prev.filter((img) => !img.selected));

  const selectAll = () => {
    setImages((prev) =>
      prev.map((img) =>
        filteredImages.includes(img) ? { ...img, selected: true } : img
      )
    );
  };

  const deselectAll = () => {
    setImages((prev) =>
      prev.map((img) =>
        filteredImages.includes(img) ? { ...img, selected: false } : img
      )
    );
  };

  const selectedCount = filteredImages.filter((img) => img.selected).length;

  const selectedImages = images
    .filter((img) => img.selected && !img.isFromBackend)
    .map((img) => img.originalFile);

  // =================================================================================
  // UPLOAD TO BACKEND
  // =================================================================================
  const uploadToBackend = async () => {
    if (!selectedProject?.project_title || !selectedProject?.id) {
      showInfo('Please select a project to Upload Images');
      return;
    }

    if (selectedImages.length === 0) {
      showError('No NEW images selected');
      return;
    }

    const formData = new FormData();
    formData.append('project_title', selectedProject.project_title);
    formData.append('project_id', selectedProject.id);

    selectedImages.forEach((file) => {
      formData.append('files', file);
    });

    try {
      setBackendUploading(true);

      const res = await uploadImagesApi(formData);
      console.log('Upload success:', res.data);

      showSuccess('Images uploaded successfully!');
      clearImages();
    } catch (err) {
      showError(err?.response?.data?.message || 'Upload failed!');
    } finally {
      setBackendUploading(false);
    }
  };

  // =================================================================================
  // UI
  // =================================================================================
  return (
    <Layout pageTitle="Upload & Manage Data">
      <div className={styles.container}>
        {/* Page Introduction */}
        <PageHero
          eyebrow="Dataset Preparation"
          // title="Upload & Manage Data"
          description="Upload, organize, and prepare image datasets for your AI projects."
          actions={
            <div className={styles.introStats}>
              <div className={styles.statChip}>
                <i className="fi fi-rr-picture" />
                <span>
                  <strong>{images.length}</strong> Staged
                </span>
              </div>
              <div className={styles.statChip}>
                <i className="fi fi-rr-checkbox" />
                <span>
                  <strong>{selectedCount}</strong> Selected
                </span>
              </div>
            </div>
          }
        />

        {/* Image Upload Workspace */}
        <section
          className={`${styles.uploadZone} ${dragActive ? styles.dragActive : ''
            }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className={styles.uploadIconBadge}>
            <i className={`fi fi-rr-cloud-upload ${styles.uploadIcon}`} />
          </div>
          <h3 className={styles.uploadTitle}>
            {dragActive ? 'Drop images here' : 'Drag & drop your dataset images'}
          </h3>
          <p className={styles.uploadText}>
            Select individual image files or an entire folder from your computer.
          </p>
          <div className={styles.formatPills}>
            <span className={styles.formatPill}>JPG</span>
            <span className={styles.formatPill}>JPEG</span>
            <span className={styles.formatPill}>PNG</span>
          </div>

          <div className={styles.uploadButtons}>
            <Button
              variant="primary"
              icon="fi-rr-file"
              onClick={handleFileSelect}
            >
              Browse Files
            </Button>
            <Button
              variant="secondary"
              icon="fi-rr-folder"
              onClick={handleFolderSelect}
            >
              Select Folder
            </Button>
          </div>

          {uploading && (
            <div className={styles.progressContainer}>
              <div className={styles.progressMeta}>
                <span>Reading files...</span>
                <span>{progress}%</span>
              </div>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {backendUploading && (
            <div className={styles.progressContainer}>
              <div className={styles.progressMeta}>
                <span>Uploading dataset to project...</span>
                <span>{backendProgress}%</span>
              </div>
              <div className={styles.progressBar}>
                <div
                  className={`${styles.progressFill} ${styles.progressSuccess}`}
                  style={{ width: `${backendProgress}%` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Hidden Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          hidden
          onChange={handleFileChange}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          hidden
          onChange={handleFileChange}
          webkitdirectory=""
          directory=""
        />

        {/* Project Assignment & Dataset Saving + Image Gallery */}
        {images.length > 0 && (
          <>
            <section className={styles.assignmentBar}>
              <div className={styles.assignmentInfo}>
                <div className={styles.assignmentIcon}>
                  <i className="fi fi-rr-folder" />
                </div>
                <div style={{ minWidth: '240px' }}>
                  {/* <div className={styles.assignmentLabel}>Target Project</div> */}
                  <ProjectSelector
                    projects={projects}
                    label="Choose Project for Uploading Dataset"
                    value={selectedProject}
                    onChange={setSelectedProject}
                  />
                </div>
              </div>

              <div className={styles.assignmentActions}>
                <span className={styles.selectionSummary}>
                  {selectedCount === 0
                    ? 'Select images below to save'
                    : `${selectedCount} of ${images.length} selected`}
                </span>
                <Button
                  variant="primary"
                  icon="fi-rr-disk"
                  disabled={backendUploading}
                  onClick={uploadToBackend}
                >
                  {backendUploading ? 'Saving Dataset...' : 'Save Dataset'}
                </Button>
              </div>
            </section>

            <section className={styles.gallerySection}>
              <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                  <i className="fi fi-rr-search" />
                  <input
                    type="text"
                    placeholder="Search images by name or path..."
                    className={styles.searchInput}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className={styles.clearSearchBtn}
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                    >
                      <i className="fi fi-rr-cross-small" />
                    </button>
                  )}
                </div>

                <div className={styles.toolbarActions}>
                  {selectedCount !== filteredImages.length &&
                    filteredImages.length > 0 && (
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={selectAll}
                      >
                        Select All
                      </Button>
                    )}
                  {selectedCount > 0 &&
                    selectedCount === filteredImages.length && (
                      <Button
                        size="small"
                        variant="secondary"
                        onClick={deselectAll}
                      >
                        Deselect All
                      </Button>
                    )}
                  {selectedCount > 0 && (
                    <Button
                      size="small"
                      variant="danger"
                      icon="fi-rr-trash"
                      onClick={deleteSelected}
                    >
                      Delete ({selectedCount})
                    </Button>
                  )}
                </div>
              </div>

              {filteredImages.length > 0 ? (
                <div className={styles.imageGrid}>
                  {filteredImages.map((image) => (
                    <div
                      key={image.id}
                      className={`${styles.imageCard} ${image.selected ? styles.selected : ''
                        }`}
                      onClick={() => toggleImageSelection(image.id)}
                    >
                      <div className={styles.imageWrapper}>
                        <input
                          type="checkbox"
                          className={styles.checkbox}
                          checked={image.selected}
                          onChange={() => toggleImageSelection(image.id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${image.name}`}
                        />

                        <button
                          type="button"
                          className={styles.deleteCardBtn}
                          title="Remove image"
                          aria-label={`Remove ${image.name}`}
                          onClick={(e) => deleteSingleImage(e, image.id)}
                        >
                          <i className="fi fi-rr-trash" />
                        </button>

                        <img
                          src={image.url}
                          alt={image.name}
                          className={styles.image}
                        />
                      </div>

                      <div className={styles.imageInfo}>
                        <div className={styles.imageName} title={image.path}>
                          {image.path}
                        </div>
                        <div className={styles.imageMetaRow}>
                          <span className={styles.imageSize}>{image.size}</span>
                          {image.isFromBackend && (
                            <span className={styles.backendTag}>Backend</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptySearchState}>
                  <i className="fi fi-rr-search" />
                  <p>No images match &ldquo;{searchQuery}&rdquo;</p>
                </div>
              )}
            </section>
          </>
        )}

        {/* Empty State */}
        {images.length === 0 && !uploading && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIconWrapper}>
              <i className={`fi fi-rr-picture ${styles.emptyIcon}`} />
            </div>
            <h3 className={styles.emptyTitle}>No images uploaded yet</h3>
            <p className={styles.emptySubtitle}>
              Drag and drop images above or click Browse Files to start building
              your dataset.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Upload;
