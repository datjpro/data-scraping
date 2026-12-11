import { useState } from "react";
import { Bookmark, Camera, GitCompareArrows, History, Link2, Trash2 } from "lucide-react";
import { formatVnd } from "@/lib/format";
import type { SavedSnapshot, SnapshotDiffResult, WatchlistItem } from "@/lib/snapshots-and-diff";

export type DiffFilterMode = "all" | "new" | "price-down";

export function WatchlistAndSnapshotsBar({
  hasActiveSheet,
  snapshots,
  compareSnapshotId,
  diffResult,
  diffFilter,
  watchlist,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onChangeCompareId,
  onChangeDiffFilter,
  onUpdateWatchNote,
  onRemoveWatchItem,
}: {
  hasActiveSheet: boolean;
  snapshots: SavedSnapshot[];
  compareSnapshotId: string;
  diffResult: SnapshotDiffResult | null;
  diffFilter: DiffFilterMode;
  watchlist: WatchlistItem[];
  onSaveSnapshot: () => void;
  onRestoreSnapshot: (snap: SavedSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onChangeCompareId: (id: string) => void;
  onChangeDiffFilter: (mode: DiffFilterMode) => void;
  onUpdateWatchNote: (id: string, note: string) => void;
  onRemoveWatchItem: (id: string) => void;
}) {
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [showSnapshots, setShowSnapshots] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-sheet p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {hasActiveSheet && (
            <button
              type="button"
              onClick={onSaveSnapshot}
              className="inline-flex min-h-10 items-center gap-1.5 rounded border border-ink bg-ink px-3 text-xs font-medium text-sheet hover:bg-ink/90"
            >
              <Camera className="size-3.5" aria-hidden="true" />
              Lưu bản chụp (Snapshot)
            </button>
          )}

          <button
            type="button"
            aria-pressed={showSnapshots}
            onClick={() => {
              setShowSnapshots((v) => !v);
              setShowWatchlist(false);
            }}
            className={
              showSnapshots
                ? "inline-flex min-h-10 items-center gap-1.5 rounded border border-stamp bg-stamp px-3 text-xs font-medium text-sheet"
                : "inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-ink"
            }
          >
            <History className="size-3.5" aria-hidden="true" />
            Bản chụp ({snapshots.length})
          </button>

          <button
            type="button"
            aria-pressed={showWatchlist}
            onClick={() => {
              setShowWatchlist((v) => !v);
              setShowSnapshots(false);
            }}
            className={
              showWatchlist
                ? "inline-flex min-h-10 items-center gap-1.5 rounded border border-stamp bg-stamp px-3 text-xs font-medium text-sheet"
                : "inline-flex min-h-10 items-center gap-1.5 rounded border border-line bg-paper px-3 text-xs font-medium text-ink hover:border-ink"
            }
          >
            <Bookmark className="size-3.5" aria-hidden="true" />
            Sổ ghim ({watchlist.length})
          </button>
        </div>

        {hasActiveSheet && snapshots.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-muted">
            <GitCompareArrows className="size-3.5 shrink-0 text-stamp" aria-hidden="true" />
            <span className="hidden sm:inline">Đối chiếu với:</span>
            <select
              aria-label="Chọn bản chụp để đối chiếu biến động"
              value={compareSnapshotId}
              onChange={(e) => onChangeCompareId(e.target.value)}
              className="min-h-10 max-w-56 rounded border border-line bg-paper px-2 text-xs text-ink"
            >
              <option value="">Không đối chiếu</option>
              {snapshots.map((snap) => (
                <option key={snap.id} value={snap.id}>
                  {snap.title} ({snap.rows.length} dòng · {new Date(snap.createdAt).toLocaleTimeString("vi-VN")})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {diffResult && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-stamp/40 bg-paper px-3 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink">Biến động so với bản chụp cũ:</span>
            <button
              type="button"
              aria-pressed={diffFilter === "all"}
              onClick={() => onChangeDiffFilter("all")}
              className={
                diffFilter === "all"
                  ? "min-h-8 rounded-full bg-ink px-2.5 font-medium text-sheet"
                  : "min-h-8 rounded-full border border-line bg-sheet px-2.5 text-ink"
              }
            >
              Tất cả
            </button>
            <button
              type="button"
              aria-pressed={diffFilter === "new"}
              onClick={() => onChangeDiffFilter(diffFilter === "new" ? "all" : "new")}
              className={
                diffFilter === "new"
                  ? "min-h-8 rounded-full bg-stamp px-2.5 font-medium text-sheet"
                  : "min-h-8 rounded-full border border-line bg-sheet px-2.5 text-ink"
              }
            >
              Mới lên (+{diffResult.newCount})
            </button>
            <button
              type="button"
              aria-pressed={diffFilter === "price-down"}
              onClick={() => onChangeDiffFilter(diffFilter === "price-down" ? "all" : "price-down")}
              className={
                diffFilter === "price-down"
                  ? "min-h-8 rounded-full bg-stamp px-2.5 font-medium text-sheet"
                  : "min-h-8 rounded-full border border-line bg-sheet px-2.5 text-ink"
              }
            >
              Giảm giá ({diffResult.priceDownCount})
            </button>
          </div>
          <span className="text-muted tabular-nums">
            Tăng giá: {diffResult.priceUpCount} · Đã ẩn/bán: {diffResult.removedRows.length}
          </span>
        </div>
      )}

      {showSnapshots && (
        <div className="rounded-md border border-line bg-sheet p-3">
          <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            Các bản chụp mẻ quét đã lưu (dùng để mở lại hoặc đối chiếu thay đổi)
          </p>
          {snapshots.length === 0 ? (
            <p className="text-xs text-muted">
              Chưa có bản chụp nào. Sau khi quét một trang web hoặc Chợ Tốt, bấm &ldquo;Lưu bản chụp&rdquo; để theo dõi biến động ở lần quét sau.
            </p>
          ) : (
            <ul className="flex max-h-60 flex-col divide-y divide-line overflow-y-auto">
              {snapshots.map((snap) => (
                <li key={snap.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{snap.title}</p>
                    <p className="text-muted tabular-nums">
                      {snap.rows.length} dòng · {new Date(snap.createdAt).toLocaleString("vi-VN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreSnapshot(snap);
                        setShowSnapshots(false);
                      }}
                      className="min-h-8 rounded border border-line bg-paper px-2.5 font-medium text-ink hover:border-ink"
                    >
                      Mở lại
                    </button>
                    {hasActiveSheet && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeCompareId(snap.id);
                          setShowSnapshots(false);
                        }}
                        className="min-h-8 rounded border border-stamp px-2.5 font-medium text-stamp hover:bg-stamp hover:text-sheet"
                      >
                        Đối chiếu
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Xóa bản chụp ${snap.title}`}
                      onClick={() => onDeleteSnapshot(snap.id)}
                      className="inline-flex size-8 items-center justify-center rounded text-muted hover:text-stamp"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showWatchlist && (
        <div className="rounded-md border border-line bg-sheet p-3">
          <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            Sổ ghim mục quan tâm (tự động đính kèm thành sheet &ldquo;So ghim&rdquo; khi xuất Excel)
          </p>
          {watchlist.length === 0 ? (
            <p className="text-xs text-muted">
              Chưa ghim dòng nào. Bấm biểu tượng đánh dấu ở đầu mỗi dòng dữ liệu để lưu lại và ghi chú.
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col divide-y divide-line overflow-y-auto">
              {watchlist.map((item) => (
                <li key={item.id} className="flex flex-col gap-2 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-ink">{item.title}</span>
                      {item.price != null && (
                        <span className="shrink-0 font-medium text-brass tabular-nums">{formatVnd(item.price)}</span>
                      )}
                    </div>
                    <p className="text-muted">Nguồn: {item.sourceTitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label="Ghi chú cá nhân"
                      placeholder="Ghi chú (VD: Đã hỏi giá)…"
                      value={item.note}
                      maxLength={120}
                      onChange={(e) => onUpdateWatchNote(item.id, e.target.value)}
                      className="min-h-9 w-44 rounded border border-line bg-paper px-2 text-xs text-ink outline-none focus-visible:border-stamp"
                    />
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2 text-stamp hover:border-stamp"
                      >
                        <Link2 className="size-3.5" aria-hidden="true" />
                        Mở
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={`Bỏ ghim ${item.title}`}
                      onClick={() => onRemoveWatchItem(item.id)}
                      className="inline-flex size-9 items-center justify-center rounded text-muted hover:text-stamp"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
