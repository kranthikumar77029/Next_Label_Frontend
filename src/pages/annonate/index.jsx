import { Button } from '@/components/ui/button';
import { Layout } from '@/components/common/layout';
import { Dropdown } from '@/components/ui/dropdown';
import { PageHero } from '@/components/common/page-hero';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  saveAnnotationApi,
  currentImageIndexApi,
  listSpecifiedImageApi,
  list_assigned_with_labelsApi,
} from '@/networking/annotations/annotationsapi';
import { deleteImageWithLabelApi } from '@/networking/upload/uploadapi';
import styles from './styles.module.css';
import {
  getMousePos as getMousePosUtil,
  getResizeHandle as getResizeHandleUtil,
} from '@/utils/annotation';
import { useProjectImages } from '@/context/ProjectImagesContext';
import { ProjectSelector } from '@/components/common/project-selector';
import { useProjects } from '@/context/ProjectContext';
import { useToast } from '@/hooks/use-toast';
import { useTeamMembers } from '@/context/TeamMembers';
import { useParams } from 'react-router-dom';

const Annotate = () => {
  // const [searchParams] = useSearchParams();
  const { projectId } = useParams();
  const { annotators } = useTeamMembers();
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedAnnotator, setSelectedAnnotator] = useState('');

  // const [isEdit, setIsEdit] = useState(false); //For if any edit is there automatically save triggered
  const [zoom, setZoom] = useState(1);

  const scaleRef = useRef(1);
  const [labelPoints, setLabelPoints] = useState();
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState(null);
  // const [editMode, setEditMode] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  // const [selectedClass, setSelectedClass] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showDeleteClassModal, setShowDeleteClassModal] = useState(false);
  const [boundingBoxes, setBoundingBoxes] = useState([]);
  const [selectedBoxes, setSelectedBoxes] = useState(new Set());
  const [selectedBox, setSelectedBox] = useState(null); // For single box operations
  const [isDrawing, setIsDrawing] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [ctrlPressed, setCtrlPressed] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const { showSuccess, showError } = useToast();
  const { selectedProject, setSelectedProject, projects } = useProjects();
  // History for undo/redo
  const [_history, setHistory] = useState([]);
  const [_redoStack, setRedoStack] = useState([]);
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const deleteButtonRef = useRef(null); // { index, x, y, size } or null
  const [imageLoaded, setImageLoaded] = useState(false);
  const { images, setImages } = useProjectImages();
  const [inputIndex, setInputIndex] = useState(1);
  useEffect(() => {
    console.log('Current Image Index:', currentImageIndex);
  }, [currentImageIndex]);

  useEffect(() => {
    setInputIndex(currentImageIndex + 1);
  }, [currentImageIndex]);

  const updateIndex = async () => {
    if (!images.length) return; // prevent early call

    const payload = {
      member_id: selectedAnnotator,
      project_id: selectedProject?.id,
      current_index: currentImageIndex + 1, // convert to 1-based
    };

    try {
      await currentImageIndexApi(payload);
    } catch (err) {
      console.error('API Error:', err);
    }
  };

  useEffect(() => {
    if (!selectedAnnotator || !selectedProject?.id || !images.length) return;
    updateIndex();
  }, [currentImageIndex]);

  const classes = useMemo(() => {
    return (
      selectedProject?.classes.map((cls) => ({
        id: cls.id,
        name: cls.class_name,
        color: cls.color,
      })) || []
    );
  }, [selectedProject?.id]);

  const selectedClassData =
    classes.find((c) => c.id === selectedClassId) || classes[0];

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return false;

    const formattedLabels = boundingBoxes
      .map((box) => {
        const points = boxToPoints(box);
        const normalized = normalizePoints(points, canvas.width, canvas.height);

        const classObj =
          classes.find((c) => c.id === box.classId) ||
          classes.find((c) => c.name === box.className);

        if (!classObj) return null;

        return {
          id: classObj.id,
          name: classObj.name,
          color: classObj.color,
          coordinates: [
            normalized[0].x,
            normalized[0].y,
            normalized[1].x,
            normalized[1].y,
            normalized[2].x,
            normalized[2].y,
            normalized[3].x,
            normalized[3].y,
          ],
        };
      })
      .filter(Boolean);

    const payload = {
      project_id: selectedProject.id,
      member_id: selectedAnnotator?.id || selectedAnnotator,
      image_id: selectedImage.id || selectedImage.image_id,
      image_name: selectedImage.filename || selectedImage.image_name,
      image_url: selectedImage.image_url,
      labels: formattedLabels,
    };

    try {
      const response = await saveAnnotationApi(payload);

      if (response?.status === 200) {
        showSuccess('Annotations Saved Successfully');
        setLabelPoints(formattedLabels);
        setHistory([boundingBoxes.map((b) => ({ ...b }))]);
        setRedoStack([]);
        // setIsEdit(false);

        return true;
      } else {
        return false;
      }
    } catch (err) {
      showError(err.detail);
      return false;
    }
  };

  // useEffect(() => {
  //   setIsEdit(false);
  // }, [selectedImage]);

  const handleDelete = async () => {
    const confirmDelete = confirm(
      'Are you sure you want to delete this image?'
    );
    if (!confirmDelete) return;

    const payload = {
      filename: selectedImage.filename,
      project_title: selectedProject,
      project_id: selectedProject?.id,
    };

    try {
      await deleteImageWithLabelApi(payload);
      showSuccess('Image deleted successfully');
      setSelectedImage(null);
    } catch (error) {
      showError(error?.response?.data?.message || 'Failed to delete image');
    }
  };
  const setupCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const wrapper = canvas.parentElement;

    // Fit image inside container
    const scaleX = wrapper.clientWidth / img.naturalWidth;
    const scaleY = wrapper.clientHeight / img.naturalHeight;
    const baseScale = Math.min(scaleX, scaleY);

    // Apply zoom multiplier
    const finalScale = baseScale * zoom;

    scaleRef.current = finalScale;

    // Canvas internal resolution (actual drawing pixels)
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;

    // Display size (visual zoomed size)
    canvas.style.width = `${img.naturalWidth * finalScale}px`;
    canvas.style.height = `${img.naturalHeight * finalScale}px`;

    drawCanvas();
  };

  const zoomIn = () => setZoom((z) => Math.min(z + 0.1, 5));
  const zoomOut = () => setZoom((z) => Math.max(z - 0.1, 0.2));
  const resetZoom = () => {
    setZoom(1);
  };

  // -------------------------
  // History helpers
  // -------------------------
  const pushSnapshot = useCallback(() => {
    // push a deep-ish copy of current boundingBoxes to history and clear redo
    setHistory((prev) => [...prev, boundingBoxes.map((b) => ({ ...b }))]);
    setRedoStack([]);
  }, [boundingBoxes]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;

      const previous = h[h.length - 1];

      setRedoStack((r) => [boundingBoxes.map((b) => ({ ...b })), ...r]);

      setBoundingBoxes(previous.map((b) => ({ ...b })));
      setSelectedBoxes(new Set());
      setSelectedBox(null);

      return h.slice(0, -1);
    });
  }, [boundingBoxes, setRedoStack, setBoundingBoxes]);

  const redo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;

      const next = r[0];

      setHistory((h) => [...h, boundingBoxes.map((b) => ({ ...b }))]);

      setBoundingBoxes(next.map((b) => ({ ...b })));
      setSelectedBoxes(new Set());
      setSelectedBox(null);

      return r.slice(1);
    });
  }, [boundingBoxes, setHistory, setBoundingBoxes]);

  const boxToPoints = (box) => {
    return [
      { x: box.x, y: box.y }, // TL
      { x: box.x + box.width, y: box.y }, // TR
      { x: box.x + box.width, y: box.y + box.height }, // BR
      { x: box.x, y: box.y + box.height }, // BL
    ];
  };
  const normalizePoints = (points, canvasWidth, canvasHeight) =>
    points.map((p) => ({
      x: p.x / canvasWidth,
      y: p.y / canvasHeight,
    }));

  //get the project based on params
  useEffect(() => {
    if (!projectId || selectedProject?.id === projectId) return;

    const found = projects?.find((p) => String(p.id) === String(projectId));

    if (found) {
      setSelectedProject(found);
    }
  }, [projectId, projects]);

  //reset Annotator and Status filters whenever the Project changes, Annotator -> All, Status -> Reset
  useEffect(() => {
    if (!selectedProject?.id) return;

    // reset filters
    setSelectedAnnotator('all');
    setSelectedStatus('');

    // reset viewer state
    setImages([]);
    setSelectedImage(null);
    setCurrentImageIndex(0);
    setInputIndex(0);
    setBoundingBoxes([]);
    setLabelPoints([]);
  }, [selectedProject?.id]);

  //Automatically select a default class when the project changes.
  useEffect(() => {
    if (classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [selectedProject?.id]);
  //Whenever the project or image changes, reset the canvas state and load annotations for the new image.
  useEffect(() => {
    if (!selectedProject?.id || !selectedImage) return;

    setBoundingBoxes([]);
    setSelectedBoxes(new Set());
    setSelectedBox(null);
    // fetchAnnotations(selectedImage);
  }, [selectedImage?.filename || selectedImage?.image_id, selectedProject?.id]);

  const fetchFilteredImages = async () => {
    if (!selectedProject?.id || !selectedAnnotator) return;

    try {
      const res = await list_assigned_with_labelsApi(
        selectedProject.id,
        selectedAnnotator || 'all',
        selectedStatus || null,
        currentImageIndex // send current index
      );

      if (res.status === 200) {
        const data = res.data;

        const imgs = data.images || [];
        const activeIndex = data.active_index ?? 0;

        if (!imgs.length) {
          showError('No images found for the selected filter');
          setImages([]);
          setSelectedImage(null);
          setBoundingBoxes([]);
          setLabelPoints([]);
          return;
        }

        //  update images list
        setImages(imgs);

        //  sync index with backend
        setCurrentImageIndex(activeIndex);

        //  get correct image
        const activeImage = imgs[activeIndex];

        setSelectedImage(activeImage);

        // IMPORTANT: labels come from image
        setLabelPoints(activeImage.labels || []);

        setBoundingBoxes([]);

        //  sync input (1-based UI)
        setInputIndex(activeIndex + 1);
      }
    } catch (err) {
      console.log('ERROR URL:', err?.config?.url);
      showError(err?.response?.data?.detail || 'Failed to fetch images');
    }
  };
  useEffect(() => {
    if (!selectedProject?.id || !selectedAnnotator) return;

    fetchFilteredImages();
  }, [
    selectedProject?.id,
    selectedAnnotator,
    selectedStatus,
    currentImageIndex,
  ]);

  // -------------------------
  // Effects: redraw when boxes or mode changes
  // -------------------------
  useEffect(() => {
    if (imageLoaded && selectedImage) {
      setupCanvas();
    }
  }, [boundingBoxes, imageLoaded, selectedBoxes, selectedBox, drawMode, zoom]);

  // Handle Ctrl key pressed (for multi-select and draw)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement.tagName;

      // Ignore typing in input fields
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      /* ---------------- CTRL / CMD ---------------- */
      if (e.key === 'Control' || e.key === 'Meta') {
        setCtrlPressed(true);
      }

      /* ---------------- SHIFT → TOGGLE DRAW MODE ---------------- */
      if (e.key === 'Shift' && !e.repeat) {
        setDrawMode((prev) => !prev);
        return;
      }

      /* ---------------- UNDO ---------------- */
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
        return;
      }

      /* ---------------- REDO ---------------- */
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' ||
          (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        e.preventDefault();
        redo();
        return;
      }

      /* ---------------- DELETE ---------------- */
      if (
        e.key === 'Delete' &&
        !drawMode &&
        (selectedBoxes.size > 0 || selectedBox !== null)
      ) {
        e.preventDefault();
        pushSnapshot();
        deleteSelectedBoxes();
        return;
      }

      /* ---------------- NUMBER KEYS → SELECT CLASS ---------------- */
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (/^[1-9]$/.test(e.key)) {
          const index = Number(e.key) - 1;

          if (index < classes.length) {
            setSelectedClassId(classes[index].id);
          }
        }
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'Control' || e.key === 'Meta') {
        setCtrlPressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [classes, drawMode, selectedBoxes, selectedBox, undo, redo, pushSnapshot]);
  //Convert annotations from the backend format into drawable bounding boxes once the image is ready.
  useEffect(() => {
    if (!imageLoaded || !labelPoints?.length) return;

    const img = imageRef.current;
    if (!img) return;

    const boxes = labelPoints.map((label) =>
      labelToBox(label, img.naturalWidth, img.naturalHeight, classes)
    );

    setBoundingBoxes(boxes);
  }, [labelPoints, imageLoaded, classes]);

  //clear canvas when image deleted
  useEffect(() => {
    if (!selectedImage && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      setImageLoaded(false);
      deleteButtonRef.current = null;
    }
  }, [selectedImage]);
  //auto-selecting the first image when images load
  useEffect(() => {
    if (images.length > 0 && !selectedImage) {
      setCurrentImageIndex(0);
      setSelectedImage(images[0]);
    }
  }, [images]);

  //for Shift key functionality
  // useEffect(() => {
  //   const handleKeyDown = (e) => {
  //     if (e.key === 'Shift' && !e.repeat) {
  //       setDrawMode((prev) => !prev); //  toggle
  //       // setEditMode(false);
  //     }
  //   };

  //   document.addEventListener('keydown', handleKeyDown);

  //   return () => {
  //     document.removeEventListener('keydown', handleKeyDown);
  //   };
  // }, []);

  const labelToBox = (label, imgWidth, imgHeight) => {
    const coords = label.coordinates; //use coordinates directly

    const xs = [];
    const ys = [];

    for (let i = 0; i < coords.length; i += 2) {
      xs.push(coords[i] * imgWidth);
      ys.push(coords[i + 1] * imgHeight);
    }

    const xMin = Math.min(...xs);
    const yMin = Math.min(...ys);
    const xMax = Math.max(...xs);
    const yMax = Math.max(...ys);

    // const cls =
    //   classes.find(c => c.id === label.id || c.name === label.name) ||
    //   classes[0];

    return {
      x: xMin,
      y: yMin,
      width: xMax - xMin,
      height: yMax - yMin,
      classId: label.id,
      className: label.name,
      color: label.color,
      // confidence: 100
    };
  };

  // -------------------------
  // drawCanvas - renders image + boxes + delete button
  // -------------------------
  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;

    if (!canvas || !img || !imageLoaded) return;

    const ctx = canvas.getContext('2d');

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    deleteButtonRef.current = null;

    boundingBoxes.forEach((box, index) => {
      const classData =
        classes.find((c) => c.name === box.className) || classes[0];

      const isSelected = selectedBoxes.has(index) || selectedBox === index;
      const isMultiSelected =
        selectedBoxes.size > 1 && selectedBoxes.has(index);

      // Box
      ctx.strokeStyle = box.color || classData.color;
      ctx.fillStyle = box.color || classData.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([]);

      if (isMultiSelected) {
        ctx.fillStyle = 'rgba(6, 182, 212, 0.1)';
        ctx.fillRect(box.x - 2, box.y - 2, box.width + 4, box.height + 4);
      }

      ctx.strokeRect(box.x, box.y, box.width, box.height);

      // Label
      // ctx.fillStyle = classData.color;
      // ctx.fillRect(
      //   box.x,
      //   box.y - 20,
      //   Math.min(140, box.width),
      //   20
      // );

      ctx.fillStyle = '#fff';
      ctx.font = '12px Inter';
      // ctx.fillText(
      //   `${box.className} ${box.confidence ?? 0}%`,
      //   box.x + 5,
      //   box.y - 5
      // );

      // Resize handles
      if (
        isSelected &&
        !drawMode &&
        (selectedBoxes.size <= 1 || index === [...selectedBoxes][0])
      ) {
        ctx.fillStyle = classData.color;

        [
          [box.x, box.y],
          [box.x + box.width, box.y],
          [box.x, box.y + box.height],
          [box.x + box.width, box.y + box.height],
        ].forEach(([x, y]) => {
          ctx.fillRect(x - 4, y - 4, 8, 8);
        });
      }

      // Delete button (single selected box)
      if (isSelected && selectedBoxes.size <= 1 && !drawMode) {
        const btnSize = 20;
        const btnX = box.x + box.width + 8;
        const btnY = box.y - btnSize - 8;

        ctx.beginPath();
        ctx.fillStyle = '#f3e4e4';
        ctx.arc(
          btnX + btnSize / 2,
          btnY + btnSize / 2,
          btnSize / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = '#111';
        ctx.font = 'bold 12px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', btnX + btnSize / 2, btnY + btnSize / 2);

        deleteButtonRef.current = {
          index,
          x: btnX,
          y: btnY,
          width: btnSize,
          height: btnSize,
        };
      }
    });

    // Drawing preview
    if (isDrawing && dragStart) {
      const x = Math.min(dragStart.startX, dragStart.currentX);
      const y = Math.min(dragStart.startY, dragStart.currentY);
      const w = Math.abs(dragStart.currentX - dragStart.startX);
      const h = Math.abs(dragStart.currentY - dragStart.startY);

      ctx.strokeStyle = selectedClassData.color;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
    }
  };

  const getMousePos = (e) => getMousePosUtil(canvasRef.current, e);
  const getResizeHandle = (x, y, box) => getResizeHandleUtil(x, y, box);

  // -------------------------
  // Mouse handlersf
  // -------------------------
  const handleMouseDown = (e) => {
    if (!imageLoaded) return;
    const pos = getMousePos(e);

    /* ---------- DELETE BUTTON ---------- */
    if (deleteButtonRef.current) {
      const d = deleteButtonRef.current;
      if (
        pos.x >= d.x &&
        pos.x <= d.x + d.width &&
        pos.y >= d.y &&
        pos.y <= d.y + d.height
      ) {
        pushSnapshot();
        deleteSelectedBoxes();
        drawCanvas();
        return;
      }
    }

    /* ---------- DRAW MODE ---------- */
    if (drawMode) {
      if (!selectedClassData) {
        showError('No class selected');
        return;
      }

      pushSnapshot();
      setIsDrawing(true);

      setDragStart({
        startX: pos.x,
        startY: pos.y,
        currentX: pos.x,
        currentY: pos.y,
        classId: selectedClassData.id,
        className: selectedClassData.name,
        color: selectedClassData.color,
      });

      return;
    }

    /* ---------- SELECTION / EDIT MODE (AUTO) ---------- */

    // check resize handle
    if (selectedBoxes.size === 1 && selectedBox !== null) {
      const selectedIndex = Array.from(selectedBoxes)[0];
      const box = boundingBoxes[selectedIndex];
      const handle = getResizeHandle(pos.x, pos.y, box);

      if (handle) {
        pushSnapshot();
        setResizeHandle(handle);

        setDragStart({
          startX: pos.x,
          startY: pos.y,
          boxX: box.x,
          boxY: box.y,
          boxWidth: box.width,
          boxHeight: box.height,
        });

        return;
      }
    }

    // click existing box (topmost first)
    for (let i = boundingBoxes.length - 1; i >= 0; i--) {
      const box = boundingBoxes[i];

      if (
        pos.x >= box.x &&
        pos.x <= box.x + box.width &&
        pos.y >= box.y &&
        pos.y <= box.y + box.height
      ) {
        if (ctrlPressed) {
          const newSelected = new Set(selectedBoxes);

          if (newSelected.has(i)) newSelected.delete(i);
          else newSelected.add(i);

          setSelectedBoxes(newSelected);
          setSelectedBox(newSelected.size === 1 ? [...newSelected][0] : null);
        } else {
          setSelectedBoxes(new Set([i]));
          setSelectedBox(i);
        }

        const selectedIndex = ctrlPressed ? [...selectedBoxes][0] : i;

        const selectedBoxObj = boundingBoxes[selectedIndex];

        setDragStart({
          startX: pos.x,
          startY: pos.y,
          boxX: selectedBoxObj.x,
          boxY: selectedBoxObj.y,
          selectedBoxes: new Set([selectedIndex]),
        });

        return;
      }
    }

    // clicked empty space → deselect
    setSelectedBoxes(new Set());
    setSelectedBox(null);
  };

  const handleMouseMove = (e) => {
    if (!imageLoaded) return;
    const pos = getMousePos(e);

    /* ---------- DRAWING ---------- */
    if (isDrawing && dragStart) {
      setDragStart((prev) => ({
        ...prev,
        currentX: pos.x,
        currentY: pos.y,
      }));
      drawCanvas();
      return;
    }

    /* ---------- RESIZE ---------- */
    if (resizeHandle && dragStart && selectedBoxes.size === 1) {
      const selectedIndex = [...selectedBoxes][0];
      const box = boundingBoxes[selectedIndex];

      const deltaX = pos.x - dragStart.startX;
      const deltaY = pos.y - dragStart.startY;

      let newBox = { ...box };

      switch (resizeHandle) {
        case 'tl':
          newBox.x = Math.min(
            dragStart.boxX + dragStart.boxWidth,
            dragStart.boxX + deltaX
          );
          newBox.y = Math.min(
            dragStart.boxY + dragStart.boxHeight,
            dragStart.boxY + deltaY
          );
          newBox.width = dragStart.boxWidth - deltaX;
          newBox.height = dragStart.boxHeight - deltaY;
          break;

        case 'tr':
          newBox.y = Math.min(
            dragStart.boxY + dragStart.boxHeight,
            dragStart.boxY + deltaY
          );
          newBox.width = dragStart.boxWidth + deltaX;
          newBox.height = dragStart.boxHeight - deltaY;
          break;

        case 'bl':
          newBox.x = Math.min(
            dragStart.boxX + dragStart.boxWidth,
            dragStart.boxX + deltaX
          );
          newBox.width = dragStart.boxWidth - deltaX;
          newBox.height = dragStart.boxHeight + deltaY;
          break;

        case 'br':
          newBox.width = dragStart.boxWidth + deltaX;
          newBox.height = dragStart.boxHeight + deltaY;
          break;
      }

      if (newBox.width > 10 && newBox.height > 10) {
        const updated = [...boundingBoxes];
        updated[selectedIndex] = newBox;
        setBoundingBoxes(updated);
        // setIsEdit(true);
      }
      return;
    }

    /* ---------- MOVE MULTIPLE ---------- */
    if (dragStart && selectedBoxes.size > 0 && !resizeHandle) {
      const deltaX = pos.x - dragStart.startX;
      const deltaY = pos.y - dragStart.startY;

      const updated = [...boundingBoxes];
      const firstIndex = [...selectedBoxes][0];
      const firstBox = boundingBoxes[firstIndex];

      selectedBoxes.forEach((index) => {
        const box = boundingBoxes[index];

        updated[index] = {
          ...box,
          x: Math.max(
            0,
            Math.min(
              dragStart.boxX + deltaX + (box.x - firstBox.x),
              canvasRef.current.width - box.width
            )
          ),
          y: Math.max(
            0,
            Math.min(
              dragStart.boxY + deltaY + (box.y - firstBox.y),
              canvasRef.current.height - box.height
            )
          ),
        };
      });

      setBoundingBoxes(updated);
      // setIsEdit(true);
    }
  };

  const handleMouseUp = (e) => {
    const pos = getMousePos(e);

    /* ---------- FINISH DRAW ---------- */
    if (isDrawing && dragStart) {
      const startX = dragStart.startX;
      const startY = dragStart.startY;

      const x = Math.min(startX, pos.x);
      const y = Math.min(startY, pos.y);
      const width = Math.abs(pos.x - startX);
      const height = Math.abs(pos.y - startY);

      if (width > 10 && height > 10) {
        const newBox = {
          x,
          y,
          width,
          height,
          classId: dragStart.classId,
          className: dragStart.className,
          color: dragStart.color,
        };

        setBoundingBoxes((prev) => [...prev, newBox]);
        // setIsEdit(true)
      }

      // allow continuous drawing with CTRL
      if (!ctrlPressed) {
        setIsDrawing(false);
      }
    }

    /* ---------- FINISH EDIT / MOVE / RESIZE ---------- */
    setResizeHandle(null);
    setDragStart(null);
  };

  const handleIndexChange = async () => {
    let num = Number(inputIndex);

    if (isNaN(num) || images.length === 0) return;

    const clamped = Math.min(images.length, Math.max(1, num));
    console.log('clamped', clamped);
    const newIndex = clamped - 1;
    console.log('num', num);
    console.log('index', newIndex);
    // prevent unnecessary API call
    if (newIndex === currentImageIndex) return;

    // if (isEdit) {
    const saved = await handleSave();
    if (!saved) return;
    // }

    try {
      setImageLoaded(false);

      const res = await listSpecifiedImageApi(
        selectedAnnotator || 'all',
        selectedProject.id,
        newIndex + 1
      );

      const data = res.data;

      // update list
      setImages(data.images);

      // backend index (safe fallback)

      setCurrentImageIndex(newIndex);

      const selected = data.images[newIndex] || data.images[0];

      setSelectedImage(selected);
      setInputIndex(newIndex + 1);
    } catch (err) {
      console.error('Index fetch failed', err);
    }
  };

  // -------------------------
  // Delete helpers
  // -------------------------
  const deleteSelectedBoxes = useCallback(() => {
    if (selectedBoxes.size > 0) {
      // Delete multiple boxes
      const indicesToDelete = Array.from(selectedBoxes);
      const updatedBoxes = boundingBoxes.filter(
        (_, i) => !indicesToDelete.includes(i)
      );
      setBoundingBoxes(updatedBoxes);
      // setIsEdit(true);
      setSelectedBoxes(new Set());
      setSelectedBox(null);
    } else if (selectedBox !== null) {
      // Delete single box
      const updatedBoxes = boundingBoxes.filter((_, i) => i !== selectedBox);
      setBoundingBoxes(updatedBoxes);
      // setIsEdit(true);
      setSelectedBox(null);
    }
  }, [boundingBoxes, selectedBoxes, selectedBox]);

  const handleDeleteClass = (className) => {
    setSelectedClass(className);
    setShowDeleteClassModal(true);
  };

  const confirmDeleteClass = () => {
    pushSnapshot();
    setBoundingBoxes(
      boundingBoxes.filter((box) => box.className !== selectedClass)
    );
    setShowDeleteClassModal(false);
    setSelectedClass(null);
  };
  const handleNextImage = () => {
    if (currentImageIndex < images.length - 1) {
      setImageLoaded(false);
      setCurrentImageIndex((prev) => prev + 1); // ✅ only this
    }
  };

  const handlePrevImage = () => {
    if (currentImageIndex > 0) {
      setImageLoaded(false);
      setCurrentImageIndex((prev) => prev - 1); // ✅ only this
    }
  };

  const handleNextClick = async () => {
    // if (isEdit) {
    const saved = await handleSave();
    if (!saved) return;
    // }

    handleNextImage();
  };

  const handlePrevClick = async () => {
    // if (isEdit) {
    const saved = await handleSave();
    if (!saved) return;
    // }

    handlePrevImage();
  };
  const isLastImage = currentImageIndex === images.length - 1;

  return (
    <Layout pageTitle="Annotation Viewer">
      <div className={styles.page}>
        <PageHero
          eyebrow="Annotation Workspace"
          // title="Annotation Viewer"
          description="Inspect, draw, and refine bounding box annotations across your project images."
          actions={
            <div className={styles.heroActions}>
              <div className={styles.selectorWrap}>
                <ProjectSelector
                  projects={projects}
                  label="Choose The Project To Annotate The Images "
                  value={selectedProject}
                  onChange={setSelectedProject}
                />
              </div>
              <Button
                variant={drawMode ? 'primary' : 'secondary'}
                icon="fi-rr-pencil"
              >
                {drawMode ? 'Drawing (Shift Held)' : 'Hold Shift to Draw'}
              </Button>
            </div>
          }
        />

        <div className={styles.container}>
          {/* Left Inspector Sidebar */}
          <aside className={styles.sidebar}>
            <div className={styles.sidebarScroll}>
              {/* Filters */}
              <div className={styles.sidebarSection}>
                <h3 className={styles.sidebarTitle}>Filters</h3>
                <div className={styles.filtersStack}>
                  <Dropdown
                    label="Annotator"
                    placeholder="Select Annotator"
                    value={selectedAnnotator ?? 'all'}
                    options={[
                      { label: 'All', value: 'all' },
                      ...annotators.map((a) => ({
                        label: a.name,
                        value: a.id,
                      })),
                    ]}
                    onChange={(value) => {
                      console.log('Selected Annotator ID:', value);
                      setSelectedAnnotator(value);
                    }}
                  />

                  <Dropdown
                    label="Filter by Status"
                    placeholder="Select Status"
                    value={selectedStatus}
                    options={[
                      { label: 'Pending', value: 'pending' },
                      { label: 'Rejected', value: 'rejected' },
                      { label: 'Approved', value: 'approved' },
                      { label: 'Labeled', value: 'labeled' },
                    ]}
                    onChange={setSelectedStatus}
                  />
                </div>
              </div>

              {/* Classes */}
              <div className={styles.sidebarSection}>
                <div className={styles.sidebarHeaderRow}>
                  <h3 className={styles.sidebarTitle}>Classes</h3>
                  <span className={styles.sectionCount}>{classes.length}</span>
                </div>
                {classes.length === 0 ? (
                  <div className={styles.emptyClasses}>No classes available</div>
                ) : (
                  <div className={styles.classSelector}>
                    {classes.map((cls) => {
                      const isActive = selectedClassId === cls.id;

                      return (
                        <div
                          key={cls.id}
                          className={`${styles.classItem} ${isActive ? styles.classItemActive : ''
                            }`}
                          onClick={() => setSelectedClassId(cls.id)}
                          style={{ borderLeftColor: cls.color }}
                        >
                          <div
                            className={styles.classColor}
                            style={{ backgroundColor: cls.color }}
                          />

                          <span className={styles.className} title={cls.name}>
                            {cls.name}
                          </span>

                          <button
                            type="button"
                            className={styles.deleteClassButton}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClass(cls.id);
                            }}
                            title="Delete class"
                          >
                            <i className="fi fi-rr-trash"></i>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Image Info */}
              <div className={styles.sidebarSection}>
                <h3 className={styles.sidebarTitle}>Image Info</h3>
                <div className={styles.infoList}>
                  {selectedImage && (
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>Filename</span>
                      <span
                        className={styles.infoValue}
                        title={selectedImage.filename || selectedImage.image_name}
                      >
                        {selectedImage.filename || selectedImage.image_name}
                      </span>
                    </div>
                  )}

                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Objects</span>
                    <span className={styles.infoValue}>{boundingBoxes.length}</span>
                  </div>
                </div>
              </div>

              {/* Multi-Select */}
              {selectedBoxes.size > 1 && (
                <div className={styles.sidebarSection}>
                  <div className={styles.multiSelectInfo}>
                    <i className="fi fi-rr-check-circle"></i>
                    <span>{selectedBoxes.size} boxes selected</span>
                    <Button
                      variant="danger"
                      size="small"
                      icon="fi-rr-trash"
                      onClick={() => {
                        pushSnapshot();
                        deleteSelectedBoxes();
                      }}
                    >
                      Delete Selected
                    </Button>
                  </div>
                </div>
              )}

              {/* Tools & Shortcuts */}
              <div className={styles.sidebarSection}>
                <h3 className={styles.sidebarTitle}>Shortcuts</h3>
                <div className={styles.toolInfo}>
                  <div className={styles.toolRow}>
                    <span>Draw box</span>
                    <span className={styles.keyBadge}>Shift + Drag</span>
                  </div>
                  <div className={styles.toolRow}>
                    <span>Continuous draw</span>
                    <span className={styles.keyBadge}>Ctrl + Draw</span>
                  </div>
                  <div className={styles.toolRow}>
                    <span>Multi-select</span>
                    <span className={styles.keyBadge}>Ctrl + Click</span>
                  </div>
                  <div className={styles.toolRow}>
                    <span>Delete selected</span>
                    <span className={styles.keyBadge}>Delete</span>
                  </div>
                  <div className={styles.toolRow}>
                    <span>Undo / Redo</span>
                    <span className={styles.keyBadge}>Ctrl+Z / Y</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Footer */}
            <div className={styles.sidebarFooter}>
              <Button
                variant="danger"
                icon="fi-rr-trash"
                onClick={handleDelete}
                fullWidth
              >
                Delete Image
              </Button>
            </div>
          </aside>

          {/* Right Canvas Workspace */}
          <section className={styles.mainContent}>
            <div className={styles.canvasHeader}>
              <div className={styles.metaChips}>
                <span className={styles.chip}>
                  <i className="fi fi-rr-picture" />
                  <span>
                    {selectedImage?.filename ||
                      selectedImage?.image_name ||
                      'No image selected'}
                  </span>
                </span>
                <span className={styles.chip}>
                  <i className="fi fi-rr-vector" />
                  <span>
                    {boundingBoxes.length} object
                    {boundingBoxes.length === 1 ? '' : 's'}
                  </span>
                </span>
              </div>

              <span
                className={`${styles.modeBadge} ${drawMode ? styles.modeBadgeActive : ''
                  }`}
              >
                <span className={styles.modeDot} />
                {drawMode ? 'Draw Mode' : 'View / Edit Mode'}
              </span>
            </div>

            <div className={styles.canvas}>
              <div className={styles.canvasWrapper}>
                <img
                  ref={imageRef}
                  src={selectedImage?.url || selectedImage?.image_url}
                  crossOrigin="anonymous"
                  onLoad={() => setImageLoaded(true)}
                  style={{ display: 'none' }}
                  alt=""
                />

                <div className={styles.canvasStage}>
                  <canvas
                    ref={canvasRef}
                    className={styles.annotationCanvas}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                  />
                  <div className={styles.zoomControls}>
                    <button type="button" onClick={zoomIn} title="Zoom in">
                      +
                    </button>
                    <button type="button" onClick={zoomOut} title="Zoom out">
                      −
                    </button>
                    <button type="button" onClick={resetZoom} title="Reset zoom">
                      <i className="fi fi-rr-refresh"></i>
                    </button>
                  </div>
                </div>

                {!imageLoaded && (
                  <div className={styles.imageLoader}>
                    <div className={styles.loaderIcon}>
                      <i className="fi fi-rr-picture"></i>
                    </div>
                    <p className={styles.loaderTitle}>
                      {selectedImage ? 'Loading image...' : 'No image loaded'}
                    </p>
                    <p className={styles.loaderSubtitle}>
                      {selectedImage
                        ? 'Preparing annotation canvas and overlays.'
                        : 'Select a project and status filter to begin.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className={styles.navigation}>
              <Button
                variant="secondary"
                icon="fi-rr-angle-left"
                onClick={handlePrevClick}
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
                    onKeyDown={(e) => e.key === 'Enter' && handleIndexChange()}
                    className={styles.indexInput}
                  />
                  <span>/ {images.length}</span>
                </div>
              )}

              <Button
                variant="secondary"
                icon="fi-rr-angle-right"
                onClick={handleNextClick}
                disabled={currentImageIndex === images.length - 1}
              >
                Next
              </Button>

              {currentImageIndex === images.length - 1 && (
                <Button variant="primary" icon="fi-rr-disk" onClick={handleSave}>
                  Save
                </Button>
              )}
            </div>
          </section>
        </div>
      </div>

      {showDeleteClassModal && (
        <div
          className={styles.modal}
          onClick={() => setShowDeleteClassModal(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Delete Class</h2>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setShowDeleteClassModal(false)}
              >
                <i className="fi fi-rr-cross"></i>
              </button>
            </div>

            <p className={styles.deleteMessage}>
              Are you sure you want to delete the class{' '}
              <strong>{selectedClass}</strong>? This will remove all annotations
              with this class.
            </p>

            <div className={styles.modalActions}>
              <Button
                variant="secondary"
                type="button"
                onClick={() => setShowDeleteClassModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                type="button"
                onClick={confirmDeleteClass}
                icon="fi-rr-trash"
              >
                Delete Class
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Annotate;
