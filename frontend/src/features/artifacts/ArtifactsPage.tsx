import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileBox,
  Download,
  Eye,
  FileCode,
  Search,
  Check,
  Copy,
  Clock,
  ExternalLink,
  Layers,
  X,
} from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Dialog } from "../../components/ui/Dialog";
import { EmptyState } from "../../components/ui/EmptyState";
import { CardSkeleton } from "../../components/ui/LoadingSkeleton";
import { useWorkspace } from "../../app/providers";
import { api } from "../../services/api";
import { Artifact } from "../../types";
import { formatDate } from "../../lib/utils";

const TYPE_FILTERS = [
  { id: "", label: "All Artifacts" },
  { id: "report", label: "Reports" },
  { id: "analysis", label: "Analyses" },
  { id: "code", label: "Code & Architecture" },
  { id: "schema", label: "Schemas" },
];

export function ArtifactsPage() {
  const navigate = useNavigate();
  const { currentWorkspace } = useWorkspace();
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  // Preview modal state
  const [previewArtifact, setPreviewArtifact] = useState<Artifact | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  useEffect(() => {
    if (!currentWorkspace) return;
    setLoading(true);
    api
      .listArtifacts(currentWorkspace.id)
      .then((res) => setArtifacts(res.items || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentWorkspace]);

  const openPreview = async (art: Artifact) => {
    setPreviewArtifact(art);
    setPreviewContent(null);
    setLoadingPreview(true);
    try {
      const fullArt = await api.getArtifact(art.id);
      setPreviewContent(fullArt.content_text || "No preview content available.");
    } catch (err) {
      setPreviewContent("Failed to load artifact content.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleCopyPreview = () => {
    if (!previewContent) return;
    navigator.clipboard.writeText(previewContent);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 2000);
  };

  const filteredArtifacts = artifacts.filter((art) => {
    if (typeFilter && art.artifact_type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return art.title.toLowerCase().includes(q) || art.artifact_type.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Generated Deliverables & Artifacts
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Publication briefs, market research dossiers, and system architectures authored by your workforce.
          </p>
        </div>

        <span className="text-xs text-text-muted self-start sm:self-auto font-mono">
          {artifacts.length} deliverable{artifacts.length === 1 ? "" : "s"} produced
        </span>
      </div>

      {/* Control Bar: Filters and Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setTypeFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                typeFilter === f.id
                  ? "bg-accent text-white shadow-sm shadow-accent/20"
                  : "bg-background-card hover:bg-background-hover border border-border text-text-secondary hover:text-text-primary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {(searchQuery || typeFilter) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("");
              }}
              className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-white px-2.5 py-1.5 rounded-lg bg-white/5 border border-border hover:bg-white/10 transition-colors shrink-0"
              title="Reset search and filters"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          <div className="w-full md:w-64 shrink-0">
            <Input
              placeholder="Search deliverables..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Artifacts Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : filteredArtifacts.length === 0 ? (
        <EmptyState
          icon={<FileBox className="w-10 h-10 text-accent" />}
          title={searchQuery || typeFilter ? "No matching deliverables found" : "No deliverables generated yet"}
          description={
            searchQuery || typeFilter
              ? "Try adjusting your search query or filter tags to discover deliverables."
              : "When your autonomous workforce completes research or writing tasks, deliverables are automatically saved and presented here."
          }
          actionLabel={searchQuery || typeFilter ? "Clear Filters" : "Create Objective"}
          onAction={() => {
            if (searchQuery || typeFilter) {
              setSearchQuery("");
              setTypeFilter("");
            } else {
              navigate("/tasks/new");
            }
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredArtifacts.map((art) => (
            <Card
              key={art.id}
              hoverEffect
              className="p-5 flex flex-col justify-between space-y-4 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-accent/10 border border-accent/20 text-[10px] font-semibold uppercase text-accent">
                      {art.artifact_type}
                    </span>
                    <span className="text-[11px] text-text-muted font-mono uppercase">
                      {art.content_format}
                    </span>
                  </div>
                  <span className="text-[11px] text-text-muted font-mono">
                    {(art.size_bytes / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white tracking-tight leading-snug">
                    {art.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] text-text-muted mt-2">
                    <Clock className="w-3 h-3" />
                    <span>Authored {formatDate(art.created_at)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => openPreview(art)}
                >
                  <Eye className="w-3.5 h-3.5 mr-1.5" />
                  Instant Preview
                </Button>
                <a
                  href={api.getArtifactDownloadUrl(art.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Instant Preview Dialog Modal */}
      {previewArtifact && (
        <Dialog
          isOpen={true}
          onClose={() => setPreviewArtifact(null)}
          title={previewArtifact.title}
          description={`${previewArtifact.artifact_type.toUpperCase()} • ${previewArtifact.content_format}`}
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border text-xs text-text-muted">
              <span>Size: {(previewArtifact.size_bytes / 1024).toFixed(1)} KB</span>
              <div className="flex items-center gap-2">
                <Button size="xs" variant="secondary" onClick={handleCopyPreview}>
                  {copiedPreview ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copy Content
                    </>
                  )}
                </Button>
                <a
                  href={api.getArtifactDownloadUrl(previewArtifact.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center px-2.5 py-1 rounded text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors"
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  Download File
                </a>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-black/40 border border-border max-h-[60vh] overflow-y-auto font-mono text-xs text-text-primary whitespace-pre-wrap leading-relaxed">
              {loadingPreview ? (
                <div className="py-12 text-center text-xs text-text-muted">
                  Loading deliverable content...
                </div>
              ) : (
                previewContent
              )}
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
