# capcut-export-demo

Demo: xuất một timeline (nhiều video, ảnh, text) thành **ZIP** để mở và sửa trong **CapCut Desktop (Windows)**.

CapCut không có nút Import cho định dạng này. Người dùng giải nén ZIP, copy thư mục project vào thư mục nháp của CapCut, rồi mở project trong CapCut. Mỗi video, ảnh, text vẫn là một đối tượng riêng trên timeline.

## Chạy thử

```bash
npm install
npm test                 # unit + e2e
npm run export:sample    # tạo out/CapCut_Demo.zip từ samples/timeline.sample.json
npm start                # trang demo http://localhost:3000, API POST /export
```

Trang demo (`public/`): hiển thị timeline mẫu thành các thanh theo thời gian, cho sửa JSON, nút
"Xuất sang CapCut" tải ZIP về, kèm 4 bước mở trong CapCut. Lỗi từ server (ví dụ fps sai) hiện ngay dưới nút.

```bash
curl -X POST http://localhost:3000/export -H "Content-Type: application/json" \
  --data-binary @samples/timeline.sample.json -o CapCut_Demo.zip
```

Mở thử trong CapCut:

1. Đóng hẳn CapCut. Giải nén `CapCut_Demo.zip`.
2. Copy thư mục `CapCut_Demo` vào `%LOCALAPPDATA%\CapCut\User Data\Projects\com.lveditor.draft`.
3. Mở CapCut, mở project `CapCut_Demo`. Không được hiện hộp thoại "Link media".

## Deploy lên Vercel

Repo đã có `vercel.json` và `api/index.js` (hàm serverless nạp bản build trong `dist/`). Trang tĩnh trong `public/`
do Vercel phục vụ; `/export` và `/export/sample` đi qua hàm serverless. GitHub Pages không dùng được vì không chạy server.

Cách 1 (dashboard): vercel.com > Add New > Project > chọn repo này > Deploy. Không cần cấu hình thêm.

Cách 2 (CLI):

```bash
npx vercel login
npx vercel --prod
```

Lưu ý: endpoint công khai và không có đăng nhập; demo chỉ đọc media mẫu trong repo. Với bản dùng thật hãy thêm xác thực,
giới hạn kích thước request và tần suất gọi. Giới hạn của Vercel áp dụng (ví dụ response không streaming tối đa 4,5 MB;
ZIP mẫu 2,7 MB).

## Cấu trúc

```
src/capcut-export/core/     lõi, KHÔNG phụ thuộc NestJS (copy thư mục này sang web)
  types.ts                  timeline đầu vào, MediaSource
  config.ts                 token và hằng số của CapCut (đổi ở đây khi CapCut cập nhật)
  validate.ts               kiểm tra timeline, báo lỗi rõ
  build-draft.ts            sinh draft_content.json và draft_meta_info.json
  json.ts                   ghi số thực dạng 1.0 như file CapCut đã kiểm
  media-source.ts           FsMediaSource (đọc từ thư mục); web thật cài MediaSource riêng
  export-zip.ts             exportCapcutZip(timeline, options) -> Readable ZIP
src/capcut-export/*.ts      controller + service + module NestJS (mỏng)
public/                     trang demo (HTML/CSS/JS thuần, không thư viện)
samples/                    timeline mẫu, media mẫu, ảnh bìa
test/                       golden test so với project V2-D đã mở thành công trong CapCut
```

Tích hợp vào web: copy `src/capcut-export/core/`, viết hàm chuyển timeline của web sang `Timeline`
(xem `types.ts`), cài `MediaSource` đọc từ storage của web, tạo ảnh bìa JPEG, rồi gọi `exportCapcutZip`.
Cần thêm dependency `archiver` (^7, CommonJS).

## Điều quan trọng về định dạng CapCut

- `path` của media trong `draft_content.json` phải bắt đầu bằng
  `##_draftpath_placeholder_0E685133-18CE-45ED-8CB8-2904A212EC80_##/media/<file>`.
  Đây là chuỗi hằng số cứng trong các DLL của CapCut 9.9.0.4252. Dùng ID draft hoặc UUID ngẫu nhiên làm token
  thì CapCut báo "Media lost".
- `file_Path` trong `draft_meta_info.json` là `./media/<file>`.
- Số thực phải ghi `1.0` (không phải `1`) để giống file đã kiểm; xem `json.ts`.

## Phạm vi và giới hạn

Đã hỗ trợ: video, ảnh, text tiếng Việt, nhiều track, vị trí/tỉ lệ clip, cắt đoạn video (`sourceStartMs`).

Chưa hỗ trợ: audio riêng, đổi tốc độ, transition, hiệu ứng, animation, keyframe, font tùy chỉnh.

Đã kiểm trên CapCut Windows **9.9.0.4252**, một máy. Máy khác và phiên bản khác chưa kiểm.

Mức kiểm chứng: project mẫu V2-D (dựng tay) đã mở, phát, sửa và xuất MP4 được trong CapCut. Code này sinh ra
cùng nội dung đó, được chứng minh bằng golden test (`test/golden.spec.ts`: khớp từng byte, chỉ khác giá trị ID).
Bản ZIP do chính code này sinh ra (`CapCut_Demo`) cũng đã được người kiểm thử mở trong CapCut 9.9.0.4252 và báo là
chạy được; chưa lưu ảnh chụp hay ghi chép từng bước sửa.
Đây là định dạng nội bộ, không chính thức của CapCut: có thể hỏng khi CapCut cập nhật.

Chưa có LICENSE cho repo này.
