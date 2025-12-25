Hướng Dẫn Phát Hành Ứng Dụng Lucky Finger (Sử Dụng Expo EAS)

Đây là quy trình đẩy ứng dụng lên CH Play mà không cần mở Android Studio.

1. Chuẩn bị môi trường (Chỉ làm 1 lần)

Mở Terminal (hoặc CMD/PowerShell) và chạy các lệnh sau để cài đặt công cụ dòng lệnh của Expo:

# Cài đặt EAS CLI (Công cụ build & deploy)
`npm install -g eas-cli`

# Đăng nhập vào tài khoản Expo (Nếu chưa có thì tạo tại expo.dev)
`eas login`


2. Cấu hình dự án

Tại thư mục gốc của dự án (nơi chứa file App.tsx), chạy lệnh:

# Tạo file cấu hình eas.json tự động
`eas build:configure`


Chọn Android khi được hỏi.

Nó sẽ tạo ra file eas.json.

3. Tạo bản dựng (Build)

Đây là bước quan trọng nhất. Expo sẽ tải code của bạn lên đám mây và trả về file cài đặt.

Cách A: Build file APK để test trên máy thật (Khuyên dùng trước)

Nếu bạn muốn cài thử vào điện thoại của mình trước khi đưa lên Store:

`eas build -p android --profile preview`


Đợi khoảng 10-15 phút.

Khi xong, nó sẽ hiện một mã QR. Quét mã này để tải file .apk về điện thoại và cài đặt.

Cách B: Build file AAB để đăng lên CH Play (Production)

Khi bạn đã test xong và muốn phát hành:

`eas build -p android`


Hệ thống sẽ hỏi: "Generate a new Android Keystore?" -> Chọn Yes (Nó sẽ tự tạo và quản lý chìa khóa bảo mật cho bạn, không cần dùng keytool thủ công nữa).

Đợi build xong, bạn không cần tải file về nếu dùng bước 4.

4. Đẩy lên Google Play Store (Submit)

Thay vì phải vào web Google Play Console để upload thủ công, bạn dùng lệnh sau:

`eas submit -p android`


Nó sẽ hỏi bạn chọn bản build nào (thường là bản mới nhất vừa tạo ở Bước 3).

Lưu ý: Lần đầu tiên đẩy app, bạn bắt buộc phải upload thủ công file .aab (tải từ trang quản lý Expo) lên Google Play Console để tạo release đầu tiên. Từ lần thứ 2 trở đi, lệnh eas submit sẽ tự động hoàn toàn.

Tóm tắt các lệnh hay dùng

Mục đích

Lệnh

Chạy thử code (Dev)

`npx expo start`

Build bản cài đặt

`eas build -p android`

Đẩy lên Store

`eas submit -p android`