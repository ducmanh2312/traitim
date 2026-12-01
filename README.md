# ROSE · Album ảnh 3D

Trang tĩnh HTML/CSS/JavaScript, không cần cài thư viện hoặc build.

## Chạy trên máy
Mở `index.html` trực tiếp hoặc chạy `python -m http.server 8000` tại thư mục repo rồi mở http://localhost:8000.

## Sử dụng
- Kéo album hoặc dùng phím mũi tên khi album được chọn để đổi góc nhìn.
- Cuộn chuột để thu phóng.
- Nhạc `music.mp3` bắt đầu khi chạm hoặc tương tác bàn phím với album.
- Giao diện không có nút điều khiển.
- Tôn trọng cài đặt giảm chuyển động, tạm ngừng hiệu ứng khi tab bị ẩn.
- Trái tim Canvas 2D phát sáng, có vệt sáng chạy quanh viền, hạt sáng và gợn sáng khi chạm.
- Album vẫn hoạt động với nền CSS nếu Canvas không khả dụng.

## Tùy chỉnh
Thay ảnh trong `img/`, thay nhạc `music.mp3`, sửa tiêu đề và mô tả ảnh trong `index.html`. `main.js` điều khiển album; `heart.js` vẽ trái tim và hạt sáng bằng Canvas 2D; `main.css` định dạng giao diện.

Hiệu ứng tự điều chỉnh kích thước theo màn hình, giới hạn mật độ pixel và dừng chuyển động khi bật chế độ giảm chuyển động.

## Kiểm tra cú pháp
```sh
node --check main.js
node --check heart.js
git diff --check
```
