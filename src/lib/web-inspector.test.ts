import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractPayload, inspectPayload, parseSmartPriceOrNumber } from "./web-inspector.ts";

describe("parseSmartPriceOrNumber", () => {
  it("parses Vietnamese million/billion shorthand and formatted VND", () => {
    assert.equal(parseSmartPriceOrNumber("14,5 triệu"), 14_500_000);
    assert.equal(parseSmartPriceOrNumber("2.4 tỷ"), 2_400_000_000);
    assert.equal(parseSmartPriceOrNumber("12.990.000₫"), 12_990_000);
    assert.equal(parseSmartPriceOrNumber("8,500,000 VNĐ"), 8_500_000);
    assert.equal(parseSmartPriceOrNumber("$49.99"), 49.99);
    assert.equal(parseSmartPriceOrNumber("Liên hệ"), null);
  });
});

describe("inspectPayload & extractPayload", () => {
  it("discovers and extracts Schema.org JSON-LD ItemList products with nested offers", () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Cửa hàng Laptop</title>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "item": {
                    "@type": "Product",
                    "name": "ThinkPad X1 Carbon Gen 11",
                    "url": "/laptop/thinkpad-x1",
                    "offers": { "@type": "Offer", "price": "32500000", "priceCurrency": "VND" }
                  }
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "item": {
                    "@type": "Product",
                    "name": "MacBook Air M3 16GB",
                    "url": "/laptop/macbook-air-m3",
                    "offers": { "@type": "Offer", "price": "27900000", "priceCurrency": "VND" }
                  }
                }
              ]
            }
          </script>
        </head>
        <body><h1>Laptop nổi bật</h1></body>
      </html>
    `;

    const inspection = inspectPayload(html, "https://shop.example.com/laptops", "text/html");
    const ldSource = inspection.sources.find((s) => s.kind === "json-ld");
    assert.ok(ldSource, "expected JSON-LD source to be discovered");
    assert.equal(ldSource.itemCount, 2);

    const extracted = extractPayload(html, "https://shop.example.com/laptops", "text/html", {
      targetId: "json-ld",
    });
    assert.equal(extracted.rows.length, 2);
    assert.equal(extracted.rows[0].cells.name, "ThinkPad X1 Carbon Gen 11");
    assert.equal(extracted.rows[0].cells.price, 32_500_000);
    assert.equal(extracted.rows[0].cells.url, "https://shop.example.com/laptop/thinkpad-x1");
  });

  it("discovers and extracts Next.js __NEXT_DATA__ state arrays", () => {
    const html = `
      <html>
        <head><title>Việc làm IT</title></head>
        <body>
          <div id="__next"><h1>Việc làm mới</h1></div>
          <script id="__NEXT_DATA__" type="application/json">
            {
              "props": {
                "pageProps": {
                  "jobs": [
                    { "id": "j1", "title": "Senior Backend Engineer", "company": "Fintech VN", "salary": "2500 USD", "url": "/jobs/j1" },
                    { "id": "j2", "title": "Data Engineer", "company": "Cloud Corp", "salary": "2200 USD", "url": "/jobs/j2" },
                    { "id": "j3", "title": "Frontend React", "company": "Product Lab", "salary": "1800 USD", "url": "/jobs/j3" }
                  ]
                }
              }
            }
          </script>
        </body>
      </html>
    `;

    const inspection = inspectPayload(html, "https://jobs.example.com/", "text/html");
    const nextSource = inspection.sources.find((s) => s.kind === "next-data");
    assert.ok(nextSource, "expected __NEXT_DATA__ source");
    assert.equal(nextSource.id, "next-data:pageProps.jobs");
    assert.equal(nextSource.itemCount, 3);

    const extracted = extractPayload(html, "https://jobs.example.com/", "text/html", {
      targetId: nextSource.id,
    });
    assert.equal(extracted.rows.length, 3);
    assert.equal(extracted.rows[0].cells.title, "Senior Backend Engineer");
    assert.equal(extracted.rows[1].cells.url, "https://jobs.example.com/jobs/j2");
  });

  it("parses RSS 2.0 XML feeds cleanly", () => {
    const rss = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <title>Tin Công Nghệ</title>
          <item>
            <title>Ra mắt chip AI thế hệ mới</title>
            <link>https://news.example.com/ai-chip</link>
            <pubDate>Fri, 12 Dec 2026 08:00:00 GMT</pubDate>
            <category>AI</category>
            <description><![CDATA[<p>Hiệu năng tăng 40% so với thế hệ trước.</p>]]></description>
          </item>
          <item>
            <title>Bản cập nhật trình duyệt mới</title>
            <link>https://news.example.com/browser</link>
            <pubDate>Fri, 12 Dec 2026 09:00:00 GMT</pubDate>
            <category>Web</category>
            <description>Tối ưu bộ nhớ.</description>
          </item>
        </channel>
      </rss>`;

    const inspection = inspectPayload(rss, "https://news.example.com/rss.xml", "application/rss+xml");
    assert.equal(inspection.sources[0]?.kind, "rss-feed");
    assert.equal(inspection.sources[0]?.itemCount, 2);

    const harvest = extractPayload(rss, "https://news.example.com/rss.xml", "application/rss+xml");
    assert.equal(harvest.rows.length, 2);
    assert.equal(harvest.rows[0].cells.title, "Ra mắt chip AI thế hệ mới");
    assert.equal(harvest.rows[0].cells.description, "Hiệu năng tăng 40% so với thế hệ trước.");
  });

  it("discovers multiple HTML tables and repeating card blocks with suggested child selectors", () => {
    const html = `
      <html>
        <body>
          <h1>Bảng giá & Sản phẩm</h1>
          <table>
            <tr><th>Gói</th><th>Giá</th></tr>
            <tr><td>Cơ bản</td><td>199.000₫</td></tr>
            <tr><td>Chuyên nghiệp</td><td>499.000₫</td></tr>
          </table>
          <div class="product-grid">
            <article class="product-card">
              <img src="/img/a.jpg" />
              <h3 class="product-title"><a href="/p/a">Bàn phím cơ A</a></h3>
              <span class="product-price">1.450.000₫</span>
            </article>
            <article class="product-card">
              <img src="/img/b.jpg" />
              <h3 class="product-title"><a href="/p/b">Bàn phím cơ B</a></h3>
              <span class="product-price">1.890.000₫</span>
            </article>
            <article class="product-card">
              <img src="/img/c.jpg" />
              <h3 class="product-title"><a href="/p/c">Bàn phím cơ C</a></h3>
              <span class="product-price">2.150.000₫</span>
            </article>
          </div>
        </body>
      </html>
    `;

    const inspection = inspectPayload(html, "https://gear.example.com/", "text/html");
    const tableSource = inspection.sources.find((s) => s.id === "table:0");
    const cardSource = inspection.sources.find((s) => s.kind === "repeating-cards");
    assert.ok(tableSource);
    assert.ok(cardSource);
    assert.equal(cardSource.selector, "article.product-card");
    assert.ok(cardSource.suggestedFields && cardSource.suggestedFields.some((f) => f.key === "price"));

    const fromCards = extractPayload(html, "https://gear.example.com/", "text/html", {
      rowSelector: cardSource.selector,
    });
    assert.equal(fromCards.rows.length, 3);
    assert.equal(fromCards.rows[0].cells.price, 1_450_000);
    assert.equal(fromCards.rows[0].cells.image, "https://gear.example.com/img/a.jpg");
  });
});
