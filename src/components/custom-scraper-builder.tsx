import { useState } from "react";
import { BookmarkPlus, Copy, FolderDown, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import type { FormState } from "@/lib/catalog";
import {
  parseBatchUrls,
  sanitizeFieldKey,
  type CrawlMode,
  type CustomFieldRule,
  type FieldTransform,
} from "@/lib/custom-scraper";
import { BUILT_IN_TEMPLATES, type ScraperTemplate } from "@/lib/scraper-templates";

const inputCls =
  "min-h-11 w-full rounded-md border border-line bg-sheet px-3 text-sm text-ink outline-none focus-visible:border-stamp";

const compactCls =
  "min-h-10 w-full rounded-md border border-line bg-sheet px-2.5 text-xs text-ink outline-none focus-visible:border-stamp";

export function CustomScraperBuilder({
  form,
  userTemplates,
  onPatch,
  onSaveTemplate,
  onDeleteTemplate,
  onImportTemplate,
  onNotice,
}: {
  form: FormState;
  userTemplates: ScraperTemplate[];
  onPatch: (partial: Partial<FormState>) => void;
  onSaveTemplate: (name: string) => void;
  onDeleteTemplate: (id: string) => void;
  onImportTemplate: (tpl: ScraperTemplate) => void;
  onNotice: (msg: string) => void;
}) {
  const [tplName, setTplName] = useState("");
  const [showSaveBox, setShowSaveBox] = useState(false);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importJson, setImportJson] = useState("");

  const allTemplates = [...userTemplates, ...BUILT_IN_TEMPLATES];
  const batchCount = parseBatchUrls(form.batchUrls).length;

  function applyTemplate(id: string) {
    const found = allTemplates.find((t) => t.id === id);
    if (!found) return;
    onPatch({
      crawlMode: found.crawlMode,
      pageUrl: found.pageUrl,
      batchUrls: found.batchUrls,
      startPage: found.startPage,
      maxPages: found.maxPages,
      nextSelector: found.nextSelector,
      targetId: found.targetId,
      rowSelector: found.rowSelector,
      useCustomSchema: found.useCustomSchema,
      customFields: found.customFields.map((f) => ({ ...f })),
      userAgent: found.userAgent,
    });
    onNotice(`Đã nạp mẫu quét: ${found.name}`);
  }

  function updateField(id: string, partial: Partial<CustomFieldRule>) {
    const next = form.customFields.map((field, index) => {
      if (field.id !== id) return field;
      const merged = { ...field, ...partial };
      if (partial.label !== undefined) {
        merged.key = sanitizeFieldKey(partial.label, index);
      }
      return merged;
    });
    onPatch({ customFields: next });
  }

  function addField() {
    if (form.customFields.length >= 14) return;
    const idx = form.customFields.length + 1;
    const next: CustomFieldRule = {
      id: `col-${Date.now()}-${idx}`,
      key: `cot_${idx}`,
      label: `Cột ${idx}`,
      selector: "",
      attr: "text",
      transform: "text",
    };
    onPatch({ useCustomSchema: true, customFields: [...form.customFields, next] });
  }

  function removeField(id: string) {
    const next = form.customFields.filter((f) => f.id !== id);
    onPatch({ customFields: next });
  }

  async function copyCurrentConfig() {
    const payload: ScraperTemplate = {
      id: `tpl-${Date.now()}`,
      name: tplName.trim() || "Mẫu quét tùy chỉnh",
      crawlMode: form.crawlMode,
      pageUrl: form.pageUrl,
      batchUrls: form.batchUrls,
      startPage: form.startPage,
      maxPages: form.maxPages,
      nextSelector: form.nextSelector,
      targetId: form.targetId,
      rowSelector: form.rowSelector,
      useCustomSchema: form.useCustomSchema,
      customFields: form.customFields,
      userAgent: form.userAgent,
    };
    await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    onNotice("Đã chép cấu hình mẫu quét (JSON) vào bộ nhớ tạm.");
  }

  function handleImportJson() {
    try {
      const parsed = JSON.parse(importJson) as Partial<ScraperTemplate>;
      if (!parsed || typeof parsed !== "object") throw new Error("JSON không hợp lệ.");
      const imported: ScraperTemplate = {
        id: `user-${Date.now()}`,
        name: String(parsed.name || "Mẫu nhập từ JSON").slice(0, 60),
        crawlMode: parsed.crawlMode === "pagination" || parsed.crawlMode === "batch" ? parsed.crawlMode : "single",
        pageUrl: String(parsed.pageUrl || ""),
        batchUrls: String(parsed.batchUrls || ""),
        startPage: Number(parsed.startPage) || 1,
        maxPages: Math.min(8, Math.max(1, Number(parsed.maxPages) || 2)),
        nextSelector: String(parsed.nextSelector || ""),
        targetId: String(parsed.targetId || "auto"),
        rowSelector: String(parsed.rowSelector || ""),
        useCustomSchema: Boolean(parsed.useCustomSchema),
        customFields: Array.isArray(parsed.customFields) ? parsed.customFields : form.customFields,
        userAgent: parsed.userAgent === "mobile" ? "mobile" : "desktop",
      };
      onImportTemplate(imported);
      setImportJson("");
      setShowImportBox(false);
    } catch {
      onNotice("Không đọc được JSON mẫu quét. Hãy kiểm tra lại nội dung dán.");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-md border border-line bg-sheet p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-medium tracking-wide text-muted uppercase">Mẫu quét (Recipes)</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowSaveBox((v) => !v);
                setShowImportBox(false);
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2 text-xs text-ink hover:border-ink"
            >
              <BookmarkPlus className="size-3.5" aria-hidden="true" />
              Lưu mẫu
            </button>
            <button
              type="button"
              onClick={copyCurrentConfig}
              title="Chép JSON cấu hình quét"
              className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2 text-xs text-ink hover:border-ink"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setShowImportBox((v) => !v);
                setShowSaveBox(false);
              }}
              className="inline-flex min-h-9 items-center gap-1 rounded border border-line px-2 text-xs text-ink hover:border-ink"
            >
              <FolderDown className="size-3.5" aria-hidden="true" />
              Nhập
            </button>
          </div>
        </div>

        <select
          aria-label="Chọn mẫu cấu hình quét"
          className={inputCls}
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              applyTemplate(e.target.value);
              e.target.value = "";
            }
          }}
        >
          <option value="">Chọn mẫu quét dựng sẵn hoặc đã lưu…</option>
          {userTemplates.length > 0 && (
            <optgroup label="Mẫu của bạn">
              {userTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Mẫu tham khảo tích hợp">
            {BUILT_IN_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </optgroup>
        </select>

        {userTemplates.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {userTemplates.map((tpl) => (
              <span
                key={tpl.id}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink"
              >
                <button type="button" onClick={() => applyTemplate(tpl.id)} className="hover:underline">
                  {tpl.name}
                </button>
                <button
                  type="button"
                  aria-label={`Xóa mẫu ${tpl.name}`}
                  onClick={() => onDeleteTemplate(tpl.id)}
                  className="text-muted hover:text-stamp"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}

        {showSaveBox && (
          <div className="mt-2.5 flex gap-2">
            <input
              className={inputCls}
              placeholder="Đặt tên mẫu (VD: Giá sách Fahasa)…"
              value={tplName}
              maxLength={60}
              onChange={(e) => setTplName(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                if (!tplName.trim()) return;
                onSaveTemplate(tplName.trim());
                setTplName("");
                setShowSaveBox(false);
              }}
              className="min-h-11 shrink-0 rounded-md bg-stamp px-3 text-sm font-medium text-sheet"
            >
              Lưu
            </button>
          </div>
        )}

        {showImportBox && (
          <div className="mt-2.5 flex flex-col gap-2">
            <textarea
              rows={3}
              className="w-full rounded-md border border-line bg-paper p-2 text-xs text-ink outline-none focus-visible:border-stamp"
              placeholder="Dán chuỗi JSON mẫu quét vào đây…"
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
            <button
              type="button"
              onClick={handleImportJson}
              className="min-h-10 rounded-md bg-ink px-3 text-xs font-medium text-sheet"
            >
              Nạp mẫu từ JSON
            </button>
          </div>
        )}
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted uppercase">Phạm vi quét</span>
        <div className="grid grid-cols-3 rounded-md border border-line bg-sheet p-1">
          {(
            [
              { id: "single", label: "1 trang" },
              { id: "pagination", label: "Đa trang" },
              { id: "batch", label: "Nhiều URL" },
            ] as { id: CrawlMode; label: string }[]
          ).map((mode) => {
            const active = form.crawlMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ crawlMode: mode.id })}
                className={
                  active
                    ? "min-h-10 rounded-sm bg-ink px-2 text-xs font-medium text-sheet"
                    : "min-h-10 rounded-sm px-2 text-xs text-muted hover:text-ink"
                }
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {form.crawlMode === "batch" ? (
        <label className="block">
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-xs font-medium tracking-wide text-muted uppercase">Danh sách URL cần quét</span>
            <span className="text-xs text-brass tabular-nums">{batchCount}/25 URL hợp lệ</span>
          </div>
          <textarea
            rows={4}
            required
            className="w-full rounded-md border border-line bg-sheet p-3 text-sm text-ink outline-none focus-visible:border-stamp"
            placeholder={"https://example.com/san-pham-1\nhttps://example.com/san-pham-2"}
            value={form.batchUrls}
            onChange={(e) => onPatch({ batchUrls: e.target.value })}
          />
          <span className="mt-1 block text-xs text-muted">
            Mỗi dòng một đường dẫn http/https. Hệ thống quét lần lượt và gộp chung thành một bảng.
          </span>
        </label>
      ) : null}

      {form.crawlMode === "pagination" ? (
        <div className="flex flex-col gap-3 rounded-md border border-line bg-paper/60 p-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Trang bắt đầu</span>
              <input
                type="number"
                min={1}
                max={999}
                className={inputCls}
                value={form.startPage}
                onChange={(e) => onPatch({ startPage: Math.max(1, Number(e.target.value) || 1) })}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Số trang tối đa</span>
              <select
                className={inputCls}
                value={String(form.maxPages)}
                onChange={(e) => onPatch({ maxPages: Number(e.target.value) })}
              >
                <option value="2">2 trang</option>
                <option value="3">3 trang</option>
                <option value="5">5 trang</option>
                <option value="8">8 trang</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              CSS nút &ldquo;Trang sau&rdquo; (nếu URL không có {"{page}"})
            </span>
            <input
              className={inputCls}
              placeholder="Để trống tự tìm rel=next, hoặc nhập: li.next > a, a.next…"
              value={form.nextSelector}
              maxLength={160}
              onChange={(e) => onPatch({ nextSelector: e.target.value })}
            />
          </label>
          <p className="text-xs text-muted">
            Mẹo: Chèn <code className="rounded bg-sheet px-1 text-ink">{"{page}"}</code> vào URL (VD:{" "}
            <code className="rounded bg-sheet px-1 text-ink">?page={"{page}"}</code>) hoặc dùng bộ chọn nút Trang sau.
          </p>
        </div>
      ) : null}

      <div className="rounded-md border border-line bg-sheet p-3">
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              className="size-4"
              checked={form.useCustomSchema}
              onChange={(e) => onPatch({ useCustomSchema: e.target.checked })}
            />
            <SlidersHorizontal className="size-4 text-stamp" aria-hidden="true" />
            Tự thiết kế cột dữ liệu
          </label>
          <button
            type="button"
            onClick={addField}
            className="inline-flex min-h-9 items-center gap-1 rounded border border-line bg-paper px-2.5 text-xs font-medium text-ink hover:border-ink"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Thêm cột
          </button>
        </div>

        {form.useCustomSchema && (
          <div className="mt-3 flex flex-col gap-2.5 border-t border-line pt-3">
            {form.customFields.map((field, idx) => (
              <div key={field.id} className="rounded border border-line bg-paper/70 p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    Cột #{idx + 1} · mã: <code className="text-ink">{field.key}</code>
                  </span>
                  {form.customFields.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Xóa cột ${field.label}`}
                      onClick={() => removeField(field.id)}
                      className="inline-flex size-7 items-center justify-center rounded text-muted hover:text-stamp"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    aria-label="Tên cột"
                    className={compactCls}
                    placeholder="Tên cột (VD: Giá bán)"
                    value={field.label}
                    maxLength={48}
                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                  />
                  <input
                    aria-label="Bộ chọn CSS con"
                    className={compactCls}
                    placeholder="CSS con (VD: .price, h3 a, :scope)"
                    value={field.selector}
                    maxLength={140}
                    onChange={(e) => updateField(field.id, { selector: e.target.value })}
                  />
                  <input
                    aria-label="Thuộc tính cần lấy"
                    list={`attr-list-${field.id}`}
                    className={compactCls}
                    placeholder="text, href, src, data-price…"
                    value={field.attr}
                    maxLength={40}
                    onChange={(e) => updateField(field.id, { attr: e.target.value })}
                  />
                  <datalist id={`attr-list-${field.id}`}>
                    <option value="text" />
                    <option value="href" />
                    <option value="src" />
                    <option value="title" />
                    <option value="content" />
                    <option value="datetime" />
                    <option value="data-price" />
                    <option value="html" />
                  </datalist>

                  <select
                    aria-label="Kiểu biến đổi dữ liệu"
                    className={compactCls}
                    value={field.transform}
                    onChange={(e) => updateField(field.id, { transform: e.target.value as FieldTransform })}
                  >
                    <option value="text">Văn bản sạch</option>
                    <option value="price-vnd">Tách giá tiền</option>
                    <option value="number">Tách con số</option>
                    <option value="url">Link / Ảnh tuyệt đối</option>
                    <option value="regex">Lọc bằng Regex</option>
                  </select>
                </div>

                {field.transform === "regex" && (
                  <input
                    aria-label="Biểu thức Regex"
                    className={`${compactCls} mt-2`}
                    placeholder="Nhập Regex, ưu tiên nhóm ngoặc đơn (VD: SKU:\\s*([A-Z0-9-]+))"
                    value={field.regex ?? ""}
                    maxLength={160}
                    onChange={(e) => updateField(field.id, { regex: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
