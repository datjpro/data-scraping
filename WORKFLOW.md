# Quy Trình Làm Việc & Quản Lý Mã Nguồn (Engineering Workflow)

Tài liệu này quy định tiêu chuẩn quản lý gói (`pnpm`), chiến lược phân nhánh Git, quy ước Conventional Commits và cổng kiểm soát chất lượng (Quality Gate) cho dự án **Gặt (Data Scraping & Market Desk)**.

---

## 1. Quản lý gói: Chỉ sử dụng `pnpm`

- **Trình quản lý gói duy nhất:** `pnpm` (`>= 9`, Node `>= 22`).
- **Cấm tạo/commit:** `package-lock.json` và `yarn.lock`. Mọi thay đổi thư viện phải đồng bộ qua `pnpm-lock.yaml`.
- **Các lệnh tiêu chuẩn:**

| Mục đích | Lệnh |
| --- | --- |
| Cài đặt thư viện | `pnpm install` (CI/Deploy: `pnpm install --frozen-lockfile`) |
| Chạy môi trường phát triển | `pnpm dev` |
| Kiểm tra kiểu TypeScript | `pnpm typecheck` |
| Kiểm tra quy tắc mã nguồn | `pnpm lint` |
| Chạy toàn bộ Unit Test | `pnpm test` |
| Định dạng mã nguồn | `pnpm format` |
| Đóng gói Production | `pnpm build` |
| **Cổng xác minh toàn diện** | `pnpm verify` (`typecheck` → `lint` → `test` → `build`) |

---

## 2. Chiến lược phân nhánh (Trunk-Based Feature Branches)

Nhánh `main` luôn ở trạng thái **sẵn sàng deploy (always deployable)**. Mọi task lớn hoặc nhóm nghiệp vụ đều phải tách nhánh riêng từ `main`:

```text
main ──●───────────────────●───────────────────●───────────────────●── (luôn xanh & deploy được)
        \                 / \                 / \                 /
         ●──●──● (chore/*)   ●──●──● (feat/*)    ●──●──● (feat/*)
```

### Quy tắc đặt tên nhánh

- `feat/<ten-nghiep-vu>`: Thêm tính năng / miền nghiệp vụ mới (ví dụ: `feat/multi-domain-extractors`, `feat/advanced-web-scraper`, `feat/watchlist-snapshots-diff`, `feat/market-analytics-export`).
- `fix/<ten-loi>`: Sửa lỗi logic, giao diện hoặc bảo mật.
- `refactor/<pham-vi>`: Tái cấu trúc mã nguồn không làm đổi hành vi.
- `chore/<cong-viec>`: Hạ tầng, cấu hình build, CI/CD, quản lý gói (`chore/migrate-to-pnpm-and-workflow`).
- `docs/<noi-dung>`: Tài liệu kiến trúc, hướng dẫn vận hành.

---

## 3. Quy chuẩn Commit (Atomic & Conventional Commits)

Mỗi nhánh lớn được chia thành các **atomic commits** (mỗi commit giải quyết trọn vẹn 1 lát cắt logic như: core logic + unit test → server integration → UI component):

```text
<type>(<scope>): <mô tả ngắn gọn bằng tiếng Anh hoặc tiếng Việt nhất quán, không dấu chấm cuối>

<body tùy chọn giải thích lý do (why) và các quyết định kỹ thuật quan trọng>
```

- **Các `type` hợp lệ:** `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`.
- **Nguyên tắc Save-Point:**
  1. Viết logic thuần trong `src/lib/` tách biệt khỏi React UI.
  2. Viết Unit Test (`*.test.ts`) kiểm chứng các ca biên (edge cases).
  3. Chạy `pnpm test` & `pnpm typecheck` xanh mới tạo commit.
  4. Không trộn lẫn thay đổi format diện rộng với thay đổi logic nghiệp vụ.

---

## 4. Cổng kiểm soát chất lượng trước khi Merge (Definition of Done)

Trước khi hợp nhất bất kỳ nhánh nào về `main` (sử dụng `git merge --no-ff <branch>` để bảo toàn lịch sử phân nhánh rõ ràng):

1. `pnpm typecheck` — Không có lỗi TypeScript (`strict: true`).
2. `pnpm lint` — Không có lỗi ESLint.
3. `pnpm test` — 100% unit tests trong `scripts/` và `src/lib/` đều PASS.
4. `pnpm build` — Build SSR + Client bundle của Vite/Nitro thành công, không phát sinh cảnh báo gãy module.
5. Dọn dẹp hoặc giữ tag/nhánh lịch sử gọn gàng, kiểm tra `git status` sạch sẽ.
