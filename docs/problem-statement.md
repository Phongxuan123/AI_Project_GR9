# Problem Statement – PreOnic

> Bản NHÁP do Claude Desktop soạn từ mã nguồn và tài liệu trong `E:\K7\exe3\PreOnic`. Mục có đánh dấu **[Giả định]** là suy luận từ thiết kế sản phẩm, KHÔNG có bằng chứng khảo sát trong dự án; nhóm phải xác nhận hoặc thay bằng bằng chứng thật trước khi nộp. Khi nộp, commit thành `docs/problem-statement.md` trong repo của nhóm.

## Team
| Name | Student ID | Starting role |
|------|-----------|---------------|
| Nguyễn Xuân Khánh Phong | DE180385 | (chưa chọn) |
|      |           | |
|      |           | |
|      |           | |
|      |           | |

Vai trò cần phân đủ 5: Product/Spec owner, Tech lead, QA/Test lead, Security & DevOps lead, Reviewer.

## 1. Who is the user?
Hai nhóm người dùng của một sàn bao tiêu nông sản tại Việt Nam:
- **Nông dân / hộ sản xuất** muốn bán nông sản theo hợp đồng bao tiêu (đăng sản phẩm, nhận đề xuất hợp đồng, nhận thanh toán).
- **Doanh nghiệp thu mua** (chế biến, xuất khẩu, phân phối) cần nguồn cung ổn định và muốn quản lý hợp đồng, đặt cọc, theo dõi giao hàng.
(Nguồn: `PROJECT_OVERVIEW.txt`, `docs/USE_CASES.md`, role `farmer | enterprise | admin` trong code.)

**[Cần làm rõ]** Template yêu cầu một nhóm người dùng CỤ THỂ hơn "nông dân nói chung". Nhóm nên chọn một lát cắt (ví dụ: nông dân trồng một loại cây ở một vùng, hoặc một loại doanh nghiệp thu mua) và ghi vào đây.

## 2. What is their pain?
Từ tài liệu dự án, các vấn đề mà sản phẩm được thiết kế để giải:
- Giao dịch bao tiêu truyền thống phải qua nhiều khâu trung gian, thiếu minh bạch (`PROJECT_OVERVIEW.txt`: "Giảm khâu trung gian, tăng minh bạch giao dịch").
- Hai bên rủi ro lẫn nhau: bên mua có thể không trả đủ, bên bán có thể giao không đúng; dự án giải bằng escrow giữ tiền và giải ngân theo mốc có xác nhận hai chiều (`PROJECT_OVERVIEW.txt`, `PREONIC_HO_SO_HE_THONG_HOAN_CHINH.txt`).
- Rủi ro mất mùa và thời tiết: dự án có cảnh báo thời tiết cho nông dân, bảo hiểm và điều khoản chia sẻ rủi ro trong hợp đồng (`USE_CASES.md` UC-C08).
- Quy trình bao tiêu không chuẩn hóa, mỗi hợp đồng một kiểu (`PROJECT_OVERVIEW.txt`: "Chuẩn hóa quy trình bao tiêu trên một hệ thống duy nhất").

**[Giả định]** Dự án KHÔNG chứa khảo sát người dùng, số liệu thực địa hay phỏng vấn nào. Các điểm trên là tuyên bố sản phẩm, không phải bằng chứng. Cần bổ sung ít nhất: nông dân/doanh nghiệp hiện làm bao tiêu bằng cách nào (Zalo, giấy tờ, thương lái), mất bao lâu, từng gặp tranh chấp gì; ghi rõ số người đã hỏi hoặc quan sát trực tiếp.

## 3. Proposed solution
PreOnic là nền tảng web số hóa chuỗi cung ứng nông sản theo mô hình bao tiêu: nông dân đăng bán, doanh nghiệp tìm nguồn cung và tạo hợp đồng theo luồng nhiều bước, hai bên ký, doanh nghiệp đặt cọc vào escrow, tiền được giải ngân theo từng mốc giao hàng khi cả hai bên xác nhận, có kênh tranh chấp, nhắn tin, thông báo, cảnh báo thời tiết và đánh giá đối tác. Nền tảng thu phí hoa hồng 3% trên giá trị hợp đồng. Công nghệ: React 19 (frontend), Express + TypeScript + MongoDB (backend).

## 4. Why now / why us?
- Dự án đã có MVP chạy xuyên suốt FE, BE, DB (khoảng 90% theo `PROJECT_OVERVIEW.txt`, ngày 10/04/2026): xác thực, sản phẩm, hợp đồng, escrow, ví ảo, nhắn tin, thông báo, thời tiết, tranh chấp, admin.
- Còn thiếu để vận hành thật: tích hợp thanh toán thật cho escrow (mới là ví ảo/nạp qua SePay), nhắn tin real-time, dữ liệu thị trường thật thay phần đang hardcode.
- **[Cần xác nhận với giảng viên]** Khóa học coi đây là sản phẩm 9 tuần của nhóm. Nếu nhóm dùng lại dự án đã có sẵn thì cần giảng viên đồng ý, và nên nêu rõ phần nào là kế thừa, phần nào sẽ làm mới trong khóa.

## 5. First guess at the main user flow
1. Nông dân đăng ký, hoàn thiện hồ sơ và đăng sản phẩm (ảnh, giá, ngày thu hoạch).
2. Doanh nghiệp tìm sản phẩm và tạo đề xuất hợp đồng (số lượng, giá, điều khoản thanh toán).
3. Hai bên xem xét và ký hợp đồng; hệ thống tạo escrow.
4. Doanh nghiệp đặt cọc; nông dân giao hàng theo các mốc.
5. Hai bên cùng xác nhận mốc; hệ thống giải ngân cho nông dân (trừ hoa hồng 3%).
6. Nếu bất đồng, một bên mở tranh chấp để admin xử lý; hoàn tất thì hai bên đánh giá nhau.

## 6. Risks and open questions
- Thiếu bằng chứng người dùng thật (xem mục 2): rủi ro lớn nhất khi chấm M0.
- Thanh toán thật: escrow hiện dùng ví ảo, chưa chứng minh được dòng tiền thật và vấn đề pháp lý khi giữ tiền hộ.
- Nông dân có thể ít dùng thiết bị, hay ngại ký hợp đồng điện tử: cần kiểm chứng.
- Phạm vi: sản phẩm đã lớn, cần chọn lát cắt làm trong 9 tuần.
- Cần quyết: nhóm có dùng PreOnic làm sản phẩm chính thức của khóa không.
