import { useEffect, useState } from "react";
import { Layout } from "@/components/common/layout";
import { ProjectSelector } from "@/components/common/project-selector";
import { PageHero } from '@/components/common/page-hero';
import { Modal } from '@/components/common/modal';
import { Button } from "@/components/ui/button";
import { Form } from '@/components/common/form';
import { useProjects } from "@/context/ProjectContext";
import { useToast } from "@/hooks/use-toast";
import { get_pseudo_labels_analysisApi, compare_modalsApi } from "@/networking/psuedo_labels/psuedo_labelsapi";
import ConfidenceChart from "@/components/graphs/ConfidenceChart";
import BoxAreaChart from "@/components/graphs/BoxAreaChart";
import DetectionsPerImageChart from "@/components/graphs/DetectionsPerImageChart";
import ThresholdChart from "@/components/graphs/ThresholdChart";
import HeatmapChart from "@/components/graphs/HeatMapChart";
import ConfVsAreaChart from "@/components/graphs/ConfVSAreaChart";
import DetectionDensityChart from "@/components/graphs/DetectionDensityChart";
import ConfidenceOverlapChart from "@/components/graphs/ConfidenceOverlapChart";
import IoUAgreementChart from "@/components/graphs/IouAgreementChart";
import DMSDistributionChart from "@/components/graphs/DMSDistributionChart";
import styles from './styles.module.css';

const PSEUDO_GRAPHS = [
  {
    id: "confidence",
    label: "Confidence Dist.",
    title: "Confidence Distribution",
    description: "Frequency of predicted bounding boxes across confidence score buckets.",
    icon: "fi-rr-badge-percent",
  },
  {
    id: "boxarea",
    label: "Box Area Dist.",
    title: "Box Area Distribution",
    description: "Distribution of bounding box sizes relative to total image area.",
    icon: "fi-rr-resize",
  },
  {
    id: "detections",
    label: "Det. per Image",
    title: "Detections per Image",
    description: "Number of detected objects counted across images in the dataset.",
    icon: "fi-rr-picture",
  },
  {
    id: "threshold",
    label: "Threshold Curve",
    title: "Confidence Threshold Curve",
    description: "Retained detection volume across different confidence cutoffs.",
    icon: "fi-rr-chart-line-up",
  },
  {
    id: "heatmap",
    label: "Spatial Heatmap",
    title: "Spatial Heatmap",
    description: "Where object detections are most frequently concentrated in frames.",
    icon: "fi-rr-apps",
  },
  {
    id: "confarea",
    label: "Conf vs Area",
    title: "Confidence vs Box Area",
    description: "Relationship between detection confidence and object bounding box size.",
    icon: "fi-rr-chart-scatter",
  },
];

const COMPARE_GRAPHS = [
  {
    id: "density",
    label: "Detection Density",
    title: "Detection Density",
    description: "Side-by-side distribution of detection counts per image across both models.",
    icon: "fi-rr-chart-histogram",
  },
  {
    id: "overlap",
    label: "Confidence Overlap",
    title: "Confidence Overlap",
    description: "Comparison of confidence score distributions between Model A and Model B.",
    icon: "fi-rr-layers",
  },
  {
    id: "iou",
    label: "IoU Agreement",
    title: "IoU Agreement",
    description: "Intersection over Union alignment across matched bounding boxes.",
    icon: "fi-rr-vector",
  },
  {
    id: "dms",
    label: "DMS Distribution",
    title: "DMS Distribution",
    description: "Detection Matching Score distribution between the two compared models.",
    icon: "fi-rr-chart-scatter",
  },
];

const KPI_TONES = [
  styles.kpiPrimary,
  styles.kpiAccent,
  styles.kpiWarning,
  styles.kpiSuccess,
];

const AnnotationInsights = () => {
  const [viewMode, setViewMode] = useState("pseudo");
  const [activeGraph, setActiveGraph] = useState("confidence");
  const [chartLayout, setChartLayout] = useState("single");
  const [compareResult, setCompareResult] = useState(null);
  const [showModal, setShowModal] = useState(null);
  const { projects, selectedProject, setSelectedProject } = useProjects();
  const { showSuccess, showError } = useToast();
  const [autoLabelResult, setAutoLabelResult] = useState(null);
  const [formData, setFormData] = useState({
    project_id: "",
    project_title: "",
    modelA: "",
    modelB: "",
    confidence: "",
    max_images: 50
  });

  const kpiItems =
    viewMode === "compare"
      ? [
        {
          icon: "fi-rr-search-alt",
          value: compareResult?.model_a?.total_detections ?? "—",
          label: `Model A (${compareResult?.model_a?.name}) Detections`,
          subtext: "Total predicted boxes",
        },
        {
          icon: "fi-rr-search",
          value: compareResult?.model_b?.total_detections ?? "—",
          label: `Model B (${compareResult?.model_b?.name}) Detections`,
          subtext: "Total predicted boxes",
        },
        {
          icon: "fi-rr-vector",
          value: compareResult?.mean_iou_agreement
            ? compareResult.mean_iou_agreement.toFixed(3)
            : "—",
          label: "Mean IoU Agreement",
          subtext: "Spatial overlap score",
        },
        {
          icon: "fi-rr-chart-scatter",
          value: compareResult?.mean_matching_score_dms
            ? compareResult.mean_matching_score_dms.toFixed(3)
            : "—",
          label: "Matching Score (DMS)",
          subtext: "Combined match quality",
        },
      ]
      : [
        {
          icon: "fi-rr-picture",
          value: autoLabelResult?.data?.total_images ?? "—",
          label: "Total Images",
          subtext: "Analyzed dataset frames",
        },
        {
          icon: "fi-rr-search-alt",
          value: autoLabelResult?.data?.total_detections ?? "—",
          label: "Total Detections",
          subtext: "Pseudo-label bounding boxes",
        },
        {
          icon: "fi-rr-chart-histogram",
          value:
            autoLabelResult?.data?.avg_detections_per_image?.toFixed(2) ?? "—",
          label: "Avg Detections / Image",
          subtext: "Object density average",
        },
        {
          icon: "fi-rr-badge-percent",
          value: autoLabelResult?.data?.avg_confidence
            ? (autoLabelResult.data.avg_confidence * 100).toFixed(1) + "%"
            : "—",
          label: "Avg Confidence",
          subtext: "Mean prediction certainty",
        },
      ];

  const fetch_psuedo_labels_analysis = async () => {
    try {
      const response = await get_pseudo_labels_analysisApi(
        selectedProject?.id,
        selectedProject?.project_title
      );

      if (response?.status === 200) {
        setAutoLabelResult(
          response.data.pseudo_label_analysis
        );
      }
    } catch (error) {
      console.error("Pseudo Label Analysis Error:", error);
    }
  };

  useEffect(() => {
    if (!selectedProject?.id) return;

    fetch_psuedo_labels_analysis(
      selectedProject.id,
      selectedProject.project_title
    );
  }, [selectedProject]);

  const handleCompareSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      project_id: formData.project_id,
      project_title: formData.project_title,
      model_a:
        formData.modelA === "custom"
          ? formData.customModelA
          : formData.modelA,
      model_b:
        formData.modelB === "custom"
          ? formData.customModelB
          : formData.modelB,
      conf_threshold: formData.confidence,
      max_images: formData.max_images
    };

    try {
      const response = await compare_modalsApi(payload);

      if (response?.status === 200) {
        setShowModal(null);
        setCompareResult(response.data.summary);
        setActiveGraph("density");
        setViewMode("compare");
        showSuccess("Compare Models Successfully");
      }
    } catch (error) {
      showError(error.detail);
      console.error("Compare Models Error:", error);
    }
  };

  const graphTabs = viewMode === "compare" ? COMPARE_GRAPHS : PSEUDO_GRAPHS;
  const activeGraphMeta =
    graphTabs.find((g) => g.id === activeGraph) || graphTabs[0];

  const renderGraph = (graphId) => {
    if (viewMode === "pseudo") {
      switch (graphId) {
        case "confidence":
          return <ConfidenceChart graphData={autoLabelResult?.data?.graph_data} />;
        case "boxarea":
          return <BoxAreaChart graphData={autoLabelResult?.data?.graph_data} />;
        case "detections":
          return <DetectionsPerImageChart graphData={autoLabelResult?.data?.graph_data} />;
        case "threshold":
          return <ThresholdChart graphData={autoLabelResult?.data?.graph_data} />;
        case "heatmap":
          return <HeatmapChart graphData={autoLabelResult?.data?.graph_data} />;
        case "confarea":
          return <ConfVsAreaChart graphData={autoLabelResult?.data?.graph_data} />;
        default:
          return null;
      }
    }

    switch (graphId) {
      case "density":
        return (
          <DetectionDensityChart
            graphData={compareResult?.graph_data?.detection_density}
          />
        );
      case "overlap":
        return (
          <ConfidenceOverlapChart
            graphData={compareResult?.graph_data?.confidence_overlap}
            modelAName={compareResult?.model_a?.name}
            modelBName={compareResult?.model_b?.name}
          />
        );
      case "iou":
        return (
          <IoUAgreementChart
            graphData={compareResult?.graph_data?.iou_agreement}
            meanIoU={compareResult?.mean_iou_agreement}
          />
        );
      case "dms":
        return (
          <DMSDistributionChart
            graphData={compareResult?.graph_data?.dms_distribution}
            meanDMS={compareResult?.mean_matching_score_dms}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Layout
      pageTitle={
        viewMode === "compare"
          ? `Model Comparison: ${compareResult?.model_a?.name} vs ${compareResult?.model_b?.name}`
          : "Annotation Insights"
      }
    >
      <div className={styles.container}>
        {/* Hero Section */}
        <PageHero
          eyebrow={
            viewMode === "compare"
              ? "Model Evaluation"
              : "Quality & Analytics"
          }
          title={
            viewMode === "compare"
              ? `Model Comparison: ${compareResult?.model_a?.name} vs ${compareResult?.model_b?.name}`
              : "Annotation Insights"
          }
          description="Analyze dataset confidence distributions, spatial heatmaps, IoU agreement, and model performance across your Vision AI projects."
          actions={
            <div className={styles.heroActions}>
              {viewMode !== "compare" && (
                <div className={styles.selectorWrap}>
                  <ProjectSelector
                    projects={projects}
                    label="Choose The Project For Annotation Insights"
                    value={selectedProject}
                    onChange={setSelectedProject}
                  />
                </div>
              )}
              {viewMode === "compare" ? (
                <Button
                  variant="secondary"
                  icon="fi-rr-arrow-left"
                  onClick={() => {
                    setViewMode("pseudo");
                    setActiveGraph("confidence");
                    setCompareResult(null);
                  }}
                >
                  Back to Annotation Insights
                </Button>
              ) : (
                <Button
                  variant="primary"
                  icon="fi-rr-chart-line-up"
                  onClick={() => {
                    setFormData({
                      project_id: "",
                      project_title: "",
                      modelA: "",
                      modelB: "",
                      confidence: "",
                      max_images: 50
                    });
                    setShowModal("compare");
                  }}
                >
                  Compare Models
                </Button>
              )}
            </div>
          }
        />

        {/* Summary KPI Grid */}
        <section className={styles.kpiGrid} aria-label="Analytics summary metrics">
          {kpiItems.map((item, idx) => (
            <div key={item.label} className={styles.kpiCard}>
              <div className={styles.kpiContent}>
                <span className={styles.kpiLabel}>{item.label}</span>
                <span className={styles.kpiValue}>{item.value}</span>
                <span className={styles.kpiSubtext}>{item.subtext}</span>
              </div>
              <div className={`${styles.kpiIcon} ${KPI_TONES[idx % KPI_TONES.length]}`}>
                <i className={`fi ${item.icon}`} />
              </div>
            </div>
          ))}
        </section>

        {/* Graphs Workspace Card */}
        <section className={styles.workspaceCard}>
          <div className={styles.workspaceHeader}>
            <div className={styles.titleGroup}>
              <div
                className={`${styles.sectionIcon} ${
                  viewMode === "compare" ? styles.sectionIconCompare : ""
                }`}
              >
                <i
                  className={`fi ${
                    viewMode === "compare"
                      ? "fi-rr-chart-line-up"
                      : "fi-rr-stats"
                  }`}
                />
              </div>
              <div>
                <h3 className={styles.sectionTitle}>
                  {viewMode === "compare"
                    ? "Model Comparison Charts"
                    : "Pseudo-Label Analysis Charts"}
                </h3>
                <p className={styles.sectionSubtitle}>
                  {viewMode === "compare"
                    ? `${compareResult?.model_a?.name ?? "Model A"} vs ${
                        compareResult?.model_b?.name ?? "Model B"
                      } • ${graphTabs.length} comparison visualizations`
                    : `${selectedProject?.project_title || "No project selected"} • ${
                        graphTabs.length
                      } diagnostic visualizations`}
                </p>
              </div>
            </div>

            <div className={styles.headerControls}>
              <span
                className={`${styles.modePill} ${
                  viewMode === "compare" ? styles.modePillCompare : ""
                }`}
              >
                <i
                  className={`fi ${
                    viewMode === "compare" ? "fi-rr-layers" : "fi-rr-chart-pie-alt"
                  }`}
                />
                {graphTabs.length} Graphs
              </span>

              <div className={styles.layoutToggle} role="group" aria-label="Chart layout">
                <button
                  type="button"
                  className={`${styles.layoutBtn} ${
                    chartLayout === "single" ? styles.layoutBtnActive : ""
                  }`}
                  onClick={() => setChartLayout("single")}
                >
                  <i className="fi fi-rr-square" />
                  Focus
                </button>
                <button
                  type="button"
                  className={`${styles.layoutBtn} ${
                    chartLayout === "grid" ? styles.layoutBtnActive : ""
                  }`}
                  onClick={() => setChartLayout("grid")}
                >
                  <i className="fi fi-rr-grid" />
                  All
                </button>
              </div>
            </div>
          </div>

          {/* Graph Tabs Strip */}
          {chartLayout === "single" && (
            <div className={styles.tabsBar} role="tablist" aria-label="Select graph">
              {graphTabs.map((tab) => {
                const isActive = activeGraph === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`${styles.tabBtn} ${
                      isActive ? styles.activeTab : ""
                    }`}
                    onClick={() => setActiveGraph(tab.id)}
                  >
                    <i className={`fi ${tab.icon}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Graph Content */}
          {viewMode === "pseudo" && !selectedProject?.id ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconWrap}>
                <i className="fi fi-rr-chart-histogram" />
              </div>
              <div className={styles.emptyTitle}>Select a project to analyze</div>
              <div className={styles.emptySubtitle}>
                Choose a project above to inspect all 6 annotation insight charts, or launch a model comparison.
              </div>
            </div>
          ) : chartLayout === "single" ? (
            <div className={styles.chartBody}>
              <div className={styles.chartHeading}>
                <div className={styles.chartTitleWrap}>
                  <div className={styles.chartIcon}>
                    <i className={`fi ${activeGraphMeta.icon}`} />
                  </div>
                  <div>
                    <h4 className={styles.chartTitle}>{activeGraphMeta.title}</h4>
                    <p className={styles.chartDesc}>
                      {activeGraphMeta.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className={styles.chartCanvas}>
                {renderGraph(activeGraph)}
              </div>
            </div>
          ) : (
            <div className={styles.allChartsBody}>
              <div className={styles.chartsGrid}>
                {graphTabs.map((tab) => (
                  <article key={tab.id} className={styles.miniChartCard}>
                    <div className={styles.miniChartHeader}>
                      <div className={styles.miniChartTitleWrap}>
                        <div className={styles.chartIcon}>
                          <i className={`fi ${tab.icon}`} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h4 className={styles.miniChartTitle}>{tab.title}</h4>
                          <p className={styles.miniChartDesc}>
                            {tab.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.expandChartBtn}
                        title={`Focus ${tab.title}`}
                        onClick={() => {
                          setActiveGraph(tab.id);
                          setChartLayout("single");
                        }}
                      >
                        <i className="fi fi-rr-expand" />
                      </button>
                    </div>
                    <div className={styles.miniChartCanvas}>
                      {renderGraph(tab.id)}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Compare Models Modal */}
      {showModal === "compare" && (
        <Modal
          title="Compare Models"
          onClose={() => {
            setShowModal(null);
          }}
        >
          <Form
            mode="compare"
            formData={formData}
            setFormData={setFormData}
            onCancel={() => {
              setShowModal(null);
            }}
            onSubmit={handleCompareSubmit}
            submitLabel="Compare"
          />
        </Modal>
      )}
    </Layout>
  );
};

export default AnnotationInsights;
