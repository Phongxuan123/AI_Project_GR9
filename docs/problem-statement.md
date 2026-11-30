# Problem Statement – PreOnic

## Team
| Name | Student ID | Starting role |
|------|-----------|---------------|
| Lê Bùi Đăng Khoa | DE180183 | Product/Spec owner |
| Nguyễn Xuân Khánh Phong | DE180385 | Tech lead |
| Phạm Hữu Phúc | DE190048 | QA/Test lead |
| Trần Phú Long | DE180177 | Security & DevOps lead |

Nhóm 4 người nên vai trò Reviewer do các thành viên luân phiên đảm nhận. Các vai trò xoay vòng ở Session 6.

## 1. Who is the user?
Hai nhóm người dùng của giao dịch bao tiêu nông sản:
- **Nông dân / hộ sản xuất** (rau củ, trái cây, cà phê, lúa gạo...) muốn bán sản phẩm theo hợp đồng bao tiêu với doanh nghiệp thu mua.
- **Doanh nghiệp thu mua vừa và nhỏ** (chế biến, phân phối) cần nguồn cung ổn định và muốn kiểm soát hợp đồng, tiền cọc, tiến độ giao hàng.

## 2. What is their pain?
Giả thuyết ban đầu về cách làm hiện nay và điểm đau (cần kiểm chứng bằng phỏng vấn, xem mục 6):
- Thỏa thuận bao tiêu thường qua điện thoại, tin nhắn hoặc giấy tờ rời rạc, mỗi hợp đồng một kiểu, khó đối soát khi có tranh cãi.
- Phải qua nhiều khâu trung gian nên giá và điều kiện thiếu minh bạch.
- Hai bên rủi ro lẫn nhau: bên mua có thể không thanh toán đủ, bên bán có thể giao không đúng số lượng hoặc chất lượng đã hẹn.
- Rủi ro mất mùa và thời tiết bất lợi, nông dân thiếu thông tin cảnh báo sớm.

Bằng chứng: chưa thu thập (cần bổ sung số người đã hỏi và họ nói gì).

## 3. Proposed solution
PreOnic là ứng dụng web giúp nông dân và doanh nghiệp lập, ký và thực hiện hợp đồng bao tiêu trên một quy trình chung. Nông dân đăng sản phẩm; doanh nghiệp tìm nguồn cung và tạo hợp đồng; hai bên ký; doanh nghiệp đặt cọc vào tài khoản ký quỹ (escrow); tiền được giải ngân theo từng mốc giao hàng khi cả hai bên xác nhận; nếu bất đồng, một bên mở tranh chấp để quản trị viên xử lý. Nền tảng thu phí hoa hồng 3% trên giá trị hợp đồng.

## 4. Why now / why us?
Bài toán có phạm vi rõ: một luồng giao dịch giữa hai bên, nên làm được trong 9 tuần. Đề xuất phạm vi trọng tâm: tài khoản và vai trò, đăng sản phẩm, hợp đồng, escrow theo mốc, tranh chấp. Nhắn tin, thông báo và cảnh báo thời tiết xếp ưu tiên thấp hơn.

## 5. First guess at the main user flow
1. Nông dân đăng ký, hoàn thiện hồ sơ và đăng sản phẩm (ảnh, giá, ngày thu hoạch).
2. Doanh nghiệp tìm sản phẩm và tạo đề xuất hợp đồng (số lượng, giá, điều khoản thanh toán).
3. Hai bên xem xét và ký hợp đồng; hệ thống tạo tài khoản escrow.
4. Doanh nghiệp đặt cọc; nông dân giao hàng theo các mốc.
5. Hai bên cùng xác nhận từng mốc; hệ thống giải ngân cho nông dân sau khi trừ hoa hồng.
6. Nếu bất đồng, một bên mở tranh chấp; khi hoàn tất, hai bên đánh giá nhau.

## 6. Risks and open questions
- Chưa có bằng chứng từ người dùng thật: cần phỏng vấn nông dân và doanh nghiệp thu mua để kiểm chứng các giả thuyết ở mục 2.
- Giữ tiền hộ và thanh toán thật: vấn đề pháp lý và kỹ thuật, ban đầu có thể chỉ mô phỏng bằng ví ảo.
- Nông dân có thể ít dùng thiết bị hoặc ngại ký hợp đồng điện tử: cần kiểm chứng.
- Phạm vi dễ phình to: cần giữ đúng danh sách ưu tiên ở mục 4.
