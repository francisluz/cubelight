import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Download, FileText, Grid2x2, Layers, Maximize2, X } from 'lucide-react';
import type { ReferenceSheet } from '../data/manualSteps';
import type { BuildProject } from '../types/project';

interface ReferencesViewProps {
  project: BuildProject;
  initialSheetIndex?: number | null;
  onJumpToStep: (stepId: number) => void;
  onOpenBlueprints: () => void;
}

export const ReferencesView: React.FC<ReferencesViewProps> = ({
  project,
  initialSheetIndex,
  onJumpToStep,
  onOpenBlueprints,
}) => {
  const sheets = project.referenceSheets;
  const pdf = project.referencePdf;
  const [zoomed, setZoomed] = useState<ReferenceSheet | null>(() =>
    initialSheetIndex !== undefined && initialSheetIndex !== null
      ? sheets[initialSheetIndex] ?? null
      : null
  );
  const [failedImages, setFailedImages] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    setZoomed(
      initialSheetIndex !== undefined && initialSheetIndex !== null
        ? sheets[initialSheetIndex] ?? null
        : null
    );
    setFailedImages(new Set());
  }, [project.id, initialSheetIndex, sheets]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0D9488]">
          Project {project.projectNumber} · {project.title}
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A] mt-0.5">
          Reference Concept Sheets
        </h1>
        <p className="text-sm text-[#475569] mt-0.5">
          Visual architectural blueprints paired with direct jumps to the matching Vanilla-verified 3D manual steps.
        </p>
      </div>

      {pdf && (
        <article className="bg-white border border-[#DCE4EE] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0 text-[#1D4ED8]">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-[#64748B]">{pdf.subtitle}</p>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">{pdf.title}</h2>
                <p className="text-xs text-[#475569] mt-0.5 max-w-3xl leading-relaxed">
                  {pdf.caption}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={pdf.url}
                download
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Blueprint PDF</span>
              </a>
              <button
                type="button"
                onClick={onOpenBlueprints}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE4EE] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0D9488] hover:text-[#0D9488] transition-colors whitespace-nowrap"
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>2D Coordinate Grids</span>
              </button>
            </div>
          </div>

          <div className="bg-[#EFF4F9] border-b border-[#DCE4EE]">
            <iframe
              src={pdf.url}
              title={pdf.title}
              className="w-full h-[560px] border-0 block"
            />
          </div>

          <div className="p-5">
            <p className="text-xs font-semibold text-[#0F172A] mb-2.5">
              Jump to Verified Vanilla 3D Build Steps
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {project.steps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onJumpToStep(step.id)}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] hover:border-[#0D9488] hover:bg-white text-left transition-colors"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-[#0D9488] tabular-nums">
                      Step {String(step.id).padStart(2, '0')}
                    </span>
                    <p className="text-xs font-medium text-[#0F172A] truncate">
                      {step.shortLabel}
                    </p>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </article>
      )}

      {sheets.length === 0 && !pdf ? (
        <div className="bg-white border border-[#DCE4EE] rounded-xl p-8 text-center max-w-2xl mx-auto">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Procedural 3D &amp; 2D Blueprint Project
          </h2>
          <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
            {project.title} is defined directly as a deterministic Vanilla voxel model ({project.dimensionsLabel} · {project.steps.length} steps) without separate static concept sheets. Use the interactive 3D manual or 2D coordinate grid to inspect every block.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onJumpToStep(project.steps[0]?.id ?? 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Open 3D Step Manual</span>
            </button>
            <button
              type="button"
              onClick={onOpenBlueprints}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE4EE] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>Inspect 2D Blueprints</span>
            </button>
          </div>
        </div>
      ) : sheets.length > 0 ? (
        <div className="grid grid-cols-1 gap-6">
          {sheets.map((sheet) => {
            const isFailed = failedImages.has(sheet.id);
            return (
              <article
                key={sheet.id}
                className="bg-white border border-[#DCE4EE] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)] items-stretch"
              >
                {/* Image Preview */}
                <div className="relative bg-[#EFF4F9] border-b lg:border-b-0 lg:border-r border-[#DCE4EE] flex items-center justify-center min-h-[280px]">
                  {!isFailed ? (
                    <>
                      <img
                        src={sheet.imageUrl}
                        alt={sheet.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => new Set(prev).add(sheet.id))
                        }
                        className="w-full h-full object-contain max-h-[520px] block"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomed(sheet)}
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A]/85 text-white text-xs font-medium hover:bg-[#0F172A] transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Zoom Sheet</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-8 text-center">
                      <p className="font-display text-base font-semibold text-[#0F172A]">
                        {sheet.title}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">{sheet.subtitle}</p>
                    </div>
                  )}
                </div>

                {/* Companion Step Links */}
                <div className="p-6 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#64748B] mb-1">{sheet.subtitle}</p>
                    <h2 className="font-display text-xl font-bold text-[#0F172A]">{sheet.title}</h2>
                    <p className="text-sm text-[#475569] leading-relaxed mt-2">{sheet.caption}</p>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0]">
                    <p className="text-xs font-semibold text-[#0F172A] mb-2.5">
                      Jump to Matching Vanilla Steps
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {sheet.coveredSteps.map((stepId) => {
                        const step = project.steps.find((s) => s.id === stepId);
                        if (!step) return null;
                        return (
                          <button
                            key={stepId}
                            type="button"
                            onClick={() => onJumpToStep(stepId)}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#DCE4EE] bg-[#F8FAFC] hover:border-[#0D9488] hover:bg-white text-left transition-colors"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[11px] font-semibold text-[#0D9488] tabular-nums">
                                Step {String(step.id).padStart(2, '0')}
                              </span>
                              <p className="text-xs font-medium text-[#0F172A] truncate">
                                {step.shortLabel}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {/* Lightbox Modal for full-resolution inspection */}
      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.title}
          className="fixed inset-0 z-50 bg-[#0F172A]/85 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative max-w-6xl w-full bg-white rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#E2E8F0]">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">{zoomed.title}</h3>
                <p className="text-xs text-[#64748B]">{zoomed.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                aria-label="Close zoom preview"
                className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5FA] hover:text-[#0F172A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-[#EFF4F9] p-3 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={zoomed.imageUrl}
                alt={zoomed.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
