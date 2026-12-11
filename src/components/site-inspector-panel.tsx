import { Check, Compass, Database, FileCode2, Layers, Link2, Rss, Sparkles, Table2 } from "lucide-react";
import type { DiscoveredSource, DiscoveryKind, PageInspection } from "@/lib/web-inspector";

function SourceIcon({ kind }: { kind: DiscoveryKind }) {
  const cls = "size-4 shrink-0 text-stamp";
  switch (kind) {
    case "json-api":
    case "next-data":
      return <Database className={cls} aria-hidden="true" />;
    case "json-ld":
      return <Sparkles className={cls} aria-hidden="true" />;
    case "rss-feed":
      return <Rss className={cls} aria-hidden="true" />;
    case "html-table":
      return <Table2 className={cls} aria-hidden="true" />;
    case "repeating-cards":
      return <Layers className={cls} aria-hidden="true" />;
    case "page-links":
      return <Link2 className={cls} aria-hidden="true" />;
    default:
      return <FileCode2 className={cls} aria-hidden="true" />;
  }
}

export function SiteInspectorPanel({
  inspection,
  inspecting,
  selectedTargetId,
  selectedSelector,
  disabled,
  onInspect,
  onPickSource,
}: {
  inspection: PageInspection | null;
  inspecting: boolean;
  selectedTargetId: string;
  selectedSelector: string;
  disabled: boolean;
  onInspect: () => void;
  onPickSource: (source: DiscoveredSource) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-paper/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">Trợ lý dò cấu trúc</p>
          <p className="text-xs text-muted">
            Tự tìm bảng HTML, khối thẻ lặp, JSON-LD, Next.js state và RSS trên trang.
          </p>
        </div>
        <button
          type="button"
          disabled={disabled || inspecting}
          onClick={onInspect}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-ink bg-sheet px-3 text-sm font-medium text-ink hover:bg-ink hover:text-sheet disabled:opacity-50"
        >
          <Compass className="size-4" aria-hidden="true" />
          {inspecting ? "Đang dò…" : "Khám phá"}
        </button>
      </div>

      {inspection && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-xs font-medium text-ink">{inspection.title}</span>
            <span className="shrink-0 text-xs text-muted tabular-nums">
              {inspection.sources.length} nguồn dữ liệu
            </span>
          </div>

          {inspection.sources.length === 0 ? (
            <p className="text-xs text-muted">
              Chưa phát hiện cấu trúc danh sách rõ ràng. Trang có thể tải hoàn toàn bằng client JS.
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5">
              {inspection.sources.map((source) => {
                const isSelected =
                  (source.kind === "repeating-cards" &&
                    Boolean(source.selector) &&
                    selectedSelector === source.selector) ||
                  (source.kind !== "repeating-cards" && selectedTargetId === source.id && !selectedSelector);

                return (
                  <li key={source.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onPickSource(source)}
                      className={
                        isSelected
                          ? "w-full rounded-md border border-stamp bg-sheet p-2.5 text-left"
                          : "w-full rounded-md border border-line bg-sheet p-2.5 text-left hover:border-ink"
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                          <SourceIcon kind={source.kind} />
                          <span className="line-clamp-1">{source.label}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-brass tabular-nums">
                          {isSelected && <Check className="size-3 text-stamp" aria-hidden="true" />}
                          {source.itemCount} mục
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">{source.description}</p>
                      {source.sampleColumns.length > 0 && (
                        <p className="mt-1.5 truncate text-xs text-ink">
                          <span className="text-muted">Cột: </span>
                          {source.sampleColumns.join(" · ")}
                        </p>
                      )}
                      {source.samplePreview && (
                        <p className="mt-0.5 truncate text-xs text-muted italic">Mẫu: {source.samplePreview}</p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
