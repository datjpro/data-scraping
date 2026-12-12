import { Bookmark, History, Link2, Trash2, X } from "lucide-react";
import { formatVnd } from "@/lib/format";
import type { SavedSnapshot, SnapshotDiffResult, WatchlistItem } from "@/lib/snapshots-and-diff";

export type DiffFilterMode = "all" | "new" | "price-down";

export function SnapshotsDrawer({
  hasActiveSheet,
  snapshots,
  onClose,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onCompareSnapshot,
}: {
  hasActiveSheet: boolean;
  snapshots: SavedSnapshot[];
  onClose: () => void;
  onRestoreSnapshot: (snap: SavedSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onCompareSnapshot: (id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-line bg-sheet shadow-(--shadow-card)">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-paper text-ink">
            <History className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-xl leading-tight text-ink">
              Bản chụp mẻ quét ({snapshots.length})
            </h3>
            <p className="text-xs text-muted">
              Mở lại mẻ cũ hoặc đối chiếu biến động giá so với mẻ đang xem
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Đóng danh sách bản chụp"
          onClick={onClose}
          className="inline-flex size-8 items-center justify-center rounded-md border border-line text-muted hover:border-ink hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4">
        {snapshots.length === 0 ? (
          <p className="rounded-md border border-dashed border-line bg-paper/40 px-4 py-6 text-center text-xs text-muted">
            Chưa lưu bản chụp nào. Khi đã có bảng dữ liệu, bấm nút <strong>Lưu bản chụp</strong> ở
            góc trên bảng để theo dõi biến động giá ở lần quét sau.
          </p>
        ) : (
          <ul className="flex max-h-64 flex-col divide-y divide-line overflow-y-auto">
            {snapshots.map((snap) => (
              <li
                key={snap.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{snap.title}</p>
                  <p className="text-muted tabular-nums">
                    {snap.rows.length} dòng · {new Date(snap.createdAt).toLocaleString("vi-VN")}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot(snap);
                      onClose();
                    }}
                    className="min-h-8 rounded-md border border-line bg-paper px-2.5 font-medium text-ink hover:border-ink"
                  >
                    Mở lại
                  </button>
                  {hasActiveSheet && (
                    <button
                      type="button"
                      onClick={() => {
                        onCompareSnapshot(snap.id);
                        onClose();
                      }}
                      className="min-h-8 rounded-md border border-stamp px-2.5 font-medium text-stamp hover:bg-stamp hover:text-sheet"
                    >
                      Đối chiếu
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Xóa bản chụp ${snap.title}`}
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="inline-flex size-8 items-center justify-center rounded-md text-muted hover:text-stamp"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function WatchlistDrawer({
  watchlist,
  onClose,
  onUpdateWatchNote,
  onRemoveWatchItem,
}: {
  watchlist: WatchlistItem[];
  onClose: () => void;
  onUpdateWatchNote: (id: string, note: string) => void;
  onRemoveWatchItem: (id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-line bg-sheet shadow-(--shadow-card)">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-stamp/12 text-stamp">
            <Bookmark className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-xl leading-tight text-ink">
              Sổ ghim mục quan tâm ({watchlist.length})
            </h3>
            <p className="text-xs text-muted">
              Tự động đính kèm thành sheet &ldquo;So ghim&rdquo; riêng khi xuất file Excel
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Đóng sổ ghim"
          onClick={onClose}
          className="inline-flex size-8 items-center justify-center rounded-md border border-line text-muted hover:border-ink hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="p-4">
        {watchlist.length === 0 ? (
          <p className="rounded-md border border-dashed border-line bg-paper/40 px-4 py-6 text-center text-xs text-muted">
            Chưa ghim dòng nào. Bấm biểu tượng đánh dấu ở đầu mỗi dòng tin để lưu lại theo dõi và
            ghi chú.
          </p>
        ) : (
          <ul className="flex max-h-72 flex-col divide-y divide-line overflow-y-auto">
            {watchlist.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-ink">{item.title}</span>
                    {item.price != null && (
                      <span className="shrink-0 font-semibold text-brass tabular-nums">
                        {formatVnd(item.price)}
                      </span>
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
                    className="min-h-8 w-44 rounded-md border border-line bg-paper px-2.5 text-xs text-ink outline-none focus-visible:border-stamp"
                  />
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-line px-2.5 font-medium text-stamp hover:border-stamp"
                    >
                      <Link2 className="size-3.5" aria-hidden="true" />
                      Mở
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label={`Bỏ ghim ${item.title}`}
                    onClick={() => onRemoveWatchItem(item.id)}
                    className="inline-flex size-8 items-center justify-center rounded-md text-muted hover:text-stamp"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function DiffBanner({
  diffResult,
  diffFilter,
  onChangeDiffFilter,
  onClearCompare,
}: {
  diffResult: SnapshotDiffResult;
  diffFilter: DiffFilterMode;
  onChangeDiffFilter: (mode: DiffFilterMode) => void;
  onClearCompare: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-stamp/40 bg-paper px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-semibold text-ink">Biến động so với bản chụp:</span>
        <button
          type="button"
          aria-pressed={diffFilter === "all"}
          onClick={() => onChangeDiffFilter("all")}
          className={
            diffFilter === "all"
              ? "min-h-7 rounded-md bg-ink px-2.5 font-medium text-sheet"
              : "min-h-7 rounded-md border border-line bg-sheet px-2.5 text-ink"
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
              ? "min-h-7 rounded-md bg-stamp px-2.5 font-medium text-sheet"
              : "min-h-7 rounded-md border border-line bg-sheet px-2.5 text-ink"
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
              ? "min-h-7 rounded-md bg-stamp px-2.5 font-medium text-sheet"
              : "min-h-7 rounded-md border border-line bg-sheet px-2.5 text-ink"
          }
        >
          Giảm giá ({diffResult.priceDownCount})
        </button>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-muted tabular-nums">
          Tăng giá: {diffResult.priceUpCount} · Đã ẩn/bán: {diffResult.removedRows.length}
        </span>
        <button type="button" onClick={onClearCompare} className="font-medium text-stamp underline">
          Tắt đối chiếu
        </button>
      </div>
    </div>
  );
}
