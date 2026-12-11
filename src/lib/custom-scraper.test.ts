import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyFieldTransform,
  buildPaginatedUrls,
  detectNextPageUrl,
  extractWithCustomRules,
  mergeHarvestBatches,
  parseBatchUrls,
  type CustomFieldRule,
} from "./custom-scraper.ts";

describe("custom-scraper transforms and custom schema extraction", () => {
  it("transforms text, VND prices, numbers, URLs, and regex capture groups", () => {
    assert.equal(applyFieldTransform("  15,8 triệu  ", "price-vnd", "https://ex.com"), 15_800_000);
    assert.equal(applyFieldTransform("Đã bán 1.250 chiếc", "number", "https://ex.com"), 1250);
    assert.equal(applyFieldTransform("Đánh giá: 4,8/5", "number", "https://ex.com"), 4.8);
    assert.equal(applyFieldTransform("/sp/laptop-x1", "url", "https://ex.com/danh-muc"), "https://ex.com/sp/laptop-x1");
    assert.equal(
      applyFieldTransform("Mã SP: SKU-9921-VN | Còn hàng", "regex", "https://ex.com", "SKU-([0-9]+-[A-Z]+)"),
      "9921-VN",
    );
  });

  it("extracts structured columns according to user-defined CustomFieldRules", () => {
    const html = `
      <html>
        <body>
          <h1>Danh sách Khoá học</h1>
          <div class="course-list">
            <div class="course-item" data-code="CS-101">
              <img data-src="/thumbs/cs101.png" />
              <h2 class="c-title"><a href="/courses/cs101" title="Nhập môn Khoa học Máy tính">CS101</a></h2>
              <span class="c-fee">1.200.000₫</span>
              <span class="c-meta">Thời lượng: 24 buổi</span>
            </div>
            <div class="course-item" data-code="DS-202">
              <img src="/thumbs/ds202.png" />
              <h2 class="c-title"><a href="/courses/ds202" title="Phân tích Dữ liệu Thực chiến">DS202</a></h2>
              <span class="c-fee">2.450.000₫</span>
              <span class="c-meta">Thời lượng: 36 buổi</span>
            </div>
          </div>
          <a class="next-page" href="/courses?page=2">Trang sau</a>
        </body>
      </html>
    `;

    const rules: CustomFieldRule[] = [
      { id: "1", key: "code", label: "Mã khoá", selector: ":scope", attr: "data-code", transform: "text" },
      { id: "2", key: "image", label: "Ảnh", selector: "img", attr: "src", transform: "url" },
      { id: "3", key: "title", label: "Tên đầy đủ", selector: ".c-title a", attr: "title", transform: "text" },
      { id: "4", key: "price", label: "Học phí", selector: ".c-fee", attr: "text", transform: "price-vnd" },
      {
        id: "5",
        key: "sessions",
        label: "Số buổi",
        selector: ".c-meta",
        attr: "text",
        transform: "regex",
        regex: "(\\d+)\\s*buổi",
      },
      { id: "6", key: "url", label: "Link", selector: ".c-title a", attr: "href", transform: "url" },
    ];

    const result = extractWithCustomRules(html, "https://edu.example.com/courses", ".course-item", rules);
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0].cells.code, "CS-101");
    assert.equal(result.rows[0].cells.image, "https://edu.example.com/thumbs/cs101.png");
    assert.equal(result.rows[0].cells.title, "Nhập môn Khoa học Máy tính");
    assert.equal(result.rows[0].cells.price, 1_200_000);
    assert.equal(result.rows[0].cells.sessions, "24");
    assert.equal(result.rows[1].cells.url, "https://edu.example.com/courses/ds202");

    const nextUrl = detectNextPageUrl(html, "https://edu.example.com/courses", "a.next-page");
    assert.equal(nextUrl, "https://edu.example.com/courses?page=2");
  });

  it("builds paginated URL lists, parses batch URL queues, and merges multi-page batches", () => {
    const pages = buildPaginatedUrls("https://shop.vn/list?page={page}", 2, 3);
    assert.deepEqual(pages, [
      "https://shop.vn/list?page=2",
      "https://shop.vn/list?page=3",
      "https://shop.vn/list?page=4",
    ]);

    const batch = parseBatchUrls(`
      # Danh sách sản phẩm cần quét
      https://a.com/p1
      https://a.com/p2
      https://a.com/p1
      not-a-url
    `);
    assert.deepEqual(batch, ["https://a.com/p1", "https://a.com/p2"]);

    const merged = mergeHarvestBatches(
      [
        {
          sourceUrl: "https://a.com/p1",
          harvest: {
            title: "P1",
            finalUrl: "https://a.com/p1",
            note: null,
            columns: [{ key: "title", label: "Tiêu đề", kind: "text" }],
            rows: [{ id: "r1", cells: { title: "SP 1" } }],
          },
        },
        {
          sourceUrl: "https://a.com/p2",
          harvest: {
            title: "P2",
            finalUrl: "https://a.com/p2",
            note: null,
            columns: [
              { key: "title", label: "Tiêu đề", kind: "text" },
              { key: "price", label: "Giá", kind: "number" },
            ],
            rows: [{ id: "r2", cells: { title: "SP 2", price: 500_000 } }],
          },
        },
      ],
      true,
    );

    assert.equal(merged.rows.length, 2);
    assert.equal(merged.columns.length, 3);
    assert.equal(merged.rows[0].cells._sourceUrl, "https://a.com/p1");
    assert.equal(merged.rows[1].cells.price, 500_000);
  });
});
