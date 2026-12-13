# Gặt — Sổ Thu Thập, Bóc Tách & Định Giá Dữ Liệu Tin Rao

Ứng dụng web thu thập dữ liệu công khai, tự động bóc tách thông số kỹ thuật đa ngành, phân tích phổ giá thị trường và đối chiếu giá linh kiện PC tham chiếu. Hỗ trợ chạy trực tiếp trên máy cá nhân (Windows / macOS / Linux) hoặc triển khai Serverless trên Vercel.

---

## Tính năng chính

### 1. Thu thập dữ liệu linh hoạt từ 2 chế độ

- **Chợ Tốt (Rao vặt Việt Nam)**: Lọc tin theo từ khóa, danh mục, tỉnh/thành phố, khoảng giá (`triệu VND`) và độ sâu nhiều trang liên tiếp. Chỉ đọc dữ liệu hiển thị công khai, không thu thập số điện thoại.
- **Trang web bất kỳ (HTML / JSON / RSS / Sitemap)**:
  - **Trợ lý Khám phá cấu trúc**: Tự động quét và gợi ý các nguồn dữ liệu có sẵn trên trang gồm bảng HTML (`<table>`), khối thẻ sản phẩm lặp lại, Schema.org (`JSON-LD`), dữ liệu SSR (`__NEXT_DATA__`), JSON API và RSS/Atom/Sitemap.
  - **3 phạm vi quét**: Quét đơn lẻ (**1 trang**), quét phân trang tự động (**Đa trang** qua biến `{page}` hoặc CSS nút _Trang sau_), và quét hàng loạt (**Nhiều URL** gộp chung một bảng).
  - **Tự thiết kế cột & Mẫu quét (Recipes)**: Tùy chỉnh CSS selector con, thuộc tính (`text`, `href`, `src`, `data-*`) cùng bộ biến đổi dữ liệu (tách giá tiền VND, tách số, chuẩn hóa URL tuyệt đối, lọc Regex). Lưu hoặc chia sẻ cấu hình quét dưới dạng JSON.

### 2. Bóc tách thông số chuyên sâu theo ngành

Hệ thống tự động nhận diện ngành hàng từ văn bản tiêu đề & mô tả để tách thành các cột có cấu trúc:

- **Máy tính / Laptop**: `CPU`, `RAM`, `VGA`, `Ổ cứng`, `Nguồn (PSU)`, `Màn hình`, `Bảo hành`.
- **Điện thoại / Tablet**: `Bộ nhớ`, `Pin (% / mAh)`, `Phiên bản (VN/A, LL/A, Lock, Quốc tế)`, `Bảo hành`.
- **Xe máy / Ô tô**: `Đời / Năm`, `Số ODO (km / vạn)`, `Động cơ & Hộp số (cc, Số tự động, ABS…)`.
- **Bất động sản**: `Diện tích (m²)`, `Đơn giá (tr/m²)`, `Kết cấu (PN, WC, tầng)`, `Pháp lý (Sổ hồng riêng, HĐMB…)`.

### 3. Định giá thông minh & Sổ giá linh kiện PC tham khảo

- **Phát hiện giá hời, giá ảo & tin trùng**: Tính trung vị thị trường đã khử nhiễu (loại bỏ các mức giá mồi `< 25%` trung vị), tự động gắn nhãn **Giá hời**, **Nghi giá ảo** và gom lọc **Tin đăng trùng**.
- **Sổ giá linh kiện PC tham khảo (`gia-linh-kien-pc-2026-12-12.json`)**:
  - Tích hợp sẵn danh mục **133 mã linh kiện Desktop** thuộc 7 nhóm (`38 CPU`, `51 VGA / GPU`, `20 Ổ cứng SSD/HDD`, `10 Mainboard`, `4 RAM DDR4`, `5 Nguồn PSU`, `5 Tản nhiệt & Vỏ case`) trải dài từ phổ thông đến Gaming Cao cấp / Flagship (`Ryzen 7800X3D/9800X3D/9950X3D`, `Core i7/i9 Gen 13–14`, `Core Ultra 200S`, `RTX 4070–4090`, `RTX 5070–5090`, `RX 7800 XT–7900 XTX`, `RX 9070 XT`, `SSD Gen 4 DRAM & PCIe Gen 5`) với khung **giá cũ sang tay** và **giá mới (Tray / Box / New)** kèm nguồn đối chiếu thị trường Việt Nam.
  - **Ghép dàn tính giá nhanh**: Chọn linh kiện theo phân khúc (`Gaming Cao cấp` / `Phổ thông`) hoặc dùng cấu hình mẫu để ước tính tổng khung giá cũ/mới của cả thùng máy, áp thẳng sang bộ lọc săn tin bằng 1 cú nhấp.
  - **Đối chiếu trực tiếp trên từng dòng tin**: Tự động nhận diện các linh kiện xuất hiện trong tin rao thùng PC / linh kiện lẻ (phân biệt rõ các biến thể `Ti Super`, `Ti`, `Super`, `XTX`, `XT`, `GRE`, `X3D`, `GT` và bỏ qua Laptop/Điện thoại) để hiển thị nhãn **`TK x LK cũ`** kèm chi tiết từng món khi di chuột.
  - Hỗ trợ nạp file `.json` bảng giá mới hơn ngay trên giao diện trình duyệt.
- **Biểu đồ phân tích thị trường**: Biểu đồ cột phân bổ mức giá (P25 – Trung vị – P75) và thống kê theo khu vực / tỷ lệ người bán cá nhân vs cửa hàng.

### 4. Theo dõi biến động & Xuất báo cáo

- **Bản chụp (Snapshots) & Đối chiếu biến động (Diff)**: Lưu bản chụp mẻ quét vào trình duyệt và so sánh với lần quét sau để lọc nhanh các tin **Mới lên**, **Giảm giá**, **Tăng giá** hoặc **Đã ẩn/bán**.
- **Sổ ghim (Watchlist)**: Đánh dấu các mục đáng chú ý kèm ghi chú riêng.
- **Xuất dữ liệu đúng các cột đang bật**:
  - **Excel (`.xlsx`)**: Tự động xuất báo cáo gồm sheet dữ liệu chính, sheet thống kê phân bổ giá và sheet _Sổ ghim_.
  - **CSV**, **JSON**, **Bảng Markdown** (dán trực tiếp vào Notion / GitHub) và **Chép bảng** (dán thẳng vào Google Sheets / Excel).

---

## Công nghệ sử dụng

- **Framework**: React 19 · TanStack Start & TanStack Router (SSR + Server Functions)
- **Bundler & Runtime**: Vite 8 · Nitro (preset triển khai Vercel) · TypeScript (`strict: true`)
- **Giao diện & Biểu đồ**: Tailwind CSS v4 · Lucide Icons · Recharts
- **Xử lý & Xuất dữ liệu**: Cheerio (HTML/XML/JSON-LD parsing) · SheetJS (`xlsx`)
- **Kiểm thử**: Node.js Test Runner (`node --test` + `--experimental-strip-types`)

---

## Yêu cầu & Cài đặt

- **Node.js**: `>= 22`
- **Trình quản lý gói**: `pnpm >= 9` (dự án sử dụng duy nhất `pnpm`)

```bash
# 1. Cài đặt thư viện
pnpm install

# 2. Chạy máy chủ phát triển (mở tại http://localhost:8080)
pnpm dev
```

### Các lệnh kiểm tra & đóng gói

| Mục đích                             | Lệnh             |
| ------------------------------------ | ---------------- |
| Chạy môi trường dev (`0.0.0.0:8080`) | `pnpm dev`       |
| Kiểm tra kiểu TypeScript             | `pnpm typecheck` |
| Kiểm tra quy chuẩn mã nguồn (ESLint) | `pnpm lint`      |
| Chạy toàn bộ Unit Tests              | `pnpm test`      |
| Định dạng mã nguồn (Prettier)        | `pnpm format`    |
| Build bản Production                 | `pnpm build`     |
| Chạy cổng xác minh đầy đủ            | `pnpm verify`    |

---

## Cấu trúc thư mục chính

```text
data-scraping/
├── gia-linh-kien-pc-2026-12-12.json   # Dữ liệu tham chiếu giá linh kiện PC cũ/mới
├── scripts/
│   ├── with-app-env.mjs               # Wrapper nạp biến môi trường đa nền tảng (Windows/POSIX)
│   └── run-tests.mjs                  # Trình chạy toàn bộ test trong scripts/ và src/
├── src/
│   ├── components/
│   │   ├── harvest-desk.tsx           # Không gian làm việc chính (Bộ lọc, Bảng dữ liệu, Xuất file)
│   │   ├── pc-price-reference-panel.tsx # Ngăn tra cứu giá lẻ & ghép dàn tính giá PC
│   │   ├── custom-scraper-builder.tsx # Cấu hình phạm vi quét, thiết kế cột & Recipes
│   │   ├── site-inspector-panel.tsx   # Trợ lý dò cấu trúc trang web tự động
│   │   ├── market-analytics-panel.tsx # Biểu đồ phân bổ mức giá & nhóm khu vực
│   │   └── watchlist-and-snapshots-bar.tsx # Ngăn Bản chụp, Sổ ghim & thanh lọc biến động
│   ├── lib/
│   │   ├── chotot.server.ts           # Kết nối & chuẩn hóa dữ liệu tin rao công khai Chợ Tốt
│   │   ├── web-inspector.ts           # Phân tích HTML, JSON-LD, __NEXT_DATA__, RSS/Sitemap
│   │   ├── custom-scraper.ts          # Trích xuất theo schema tùy chỉnh & gộp lô đa trang
│   │   ├── specs.ts                   # Nhận diện cấu hình phần cứng máy tính
│   │   ├── domain-extractors.ts       # Bóc tách thông số Điện thoại, Xe cộ, Bất động sản
│   │   ├── deal-analyzer.ts           # Phân tích trung vị sạch, độ hời, giá ảo & tin trùng
│   │   ├── pc-price-reference.ts      # Khớp mã linh kiện PC & ước tính khung giá cũ/mới
│   │   ├── snapshots-and-diff.ts      # Đối chiếu chênh lệch giữa các bản chụp mẻ quét
│   │   ├── market-analytics.ts        # Tính histogram phổ giá & xuất bảng Markdown
│   │   └── export-file.ts             # Xuất báo cáo Excel đa sheet, CSV, JSON, Clipboard
│   ├── routes/                        # Định tuyến TanStack Start (__root.tsx, index.tsx)
│   └── styles.css                     # Hệ thống màu sắc & typography (Tailwind CSS v4)
└── WORKFLOW.md                        # Quy trình phân nhánh, commit & cổng kiểm soát chất lượng
```

---

## Cập nhật dữ liệu giá linh kiện PC tham khảo

Bạn có thể nạp file JSON bảng giá mới trực tiếp qua nút **Giá LK PC → Nạp JSON** trên thanh công cụ đỉnh trang (lưu cục bộ trên trình duyệt), hoặc cập nhật file `gia-linh-kien-pc-YYYY-MM-DD.json` theo cấu trúc:

```json
{
  "metadata": {
    "currency": "VND",
    "updated_date": "2026-12-12",
    "market": "Vietnam (TP.HCM)",
    "note": "Ghi chú thị trường..."
  },
  "components": {
    "cpu": [
      {
        "model": "Intel Core i5-12400F",
        "specs": "6 nhân 12 luồng, Turbo 4.4GHz, LGA 1700",
        "new_tray_price_range": [2650000, 3100000],
        "new_box_price_range": [3690000, 4290000],
        "used_price_range": [2200000, 2600000]
      }
    ],
    "gpu": [],
    "ram_ddr4": [],
    "mainboard": [],
    "storage": [],
    "psu": [],
    "cooling_and_case": []
  }
}
```

Chi tiết quy trình làm việc, phân nhánh và kiểm thử xem thêm tại [WORKFLOW.md](./WORKFLOW.md).
