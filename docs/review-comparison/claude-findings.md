# Findings của reviewer phía "Claude" (đọc diff của PR #8 và PR #10, chưa chạy gì)

Phạm vi: diff thật của hai PR đã merge vào `main` (PR #8: confirm/release + deposit atomic; PR #10: dispute).
Reviewer đọc diff trong ~25 phút, không chạy test. Mỗi dòng là một comment; Codex phải xác minh từng dòng (đúng/sai) bằng cách chạy code.

| # | PR | Thể loại | Mức | File:vùng | Nhận xét |
|---|----|----------|-----|-----------|----------|
| C1 | 10 | ux | M | client/src/pages/contracts-page.tsx `onSubmitDispute` | `onMilestoneAction` nuốt lỗi (catch gán `listError`), nên `setDispute(null)` luôn chạy sau đó: nếu API trả 400/404/500, form đóng và lý do người dùng vừa gõ mất. |
| C2 | 10 | correctness | H | server/src/routes/contracts.ts `release` + `dispute` | Điều kiện giải ngân cần được bảo đảm ngay tại bước ghi dữ liệu. Trình tự tái hiện chi tiết đã được lược bỏ. |
| C3 | 8 | correctness | M | server/src/routes/contracts.ts `confirm` | Kiểm tra `status === "signed"` rồi mới `update`, hai bước tách rời. Hợp đồng bị hủy/đổi trạng thái ở giữa vẫn nhận xác nhận. Ngoài ra không chặn confirm trên milestone đã released hoặc đang disputed. |
| C4 | 8 | correctness | L | server/src/routes/contracts.ts `sendContract` | `full as ContractWithMilestones` ép kiểu kết quả `findUnique` có thể là null; nếu hợp đồng bị xóa giữa chừng, `toResponse(null)` ném lỗi 500 thay vì 404. |
| C5 | 8 | api-design | L | server/src/routes/contracts.ts `deposit` | Kiểm tra `total - amount` ở hai nơi (pre-check và `updateMany`) với hai thông điệp lỗi giống nhau; nếu `status` đổi giữa chừng thì lỗi báo "exceed total" sai nguyên nhân. |
| C6 | 10 | correctness | L | server/src/schemas/milestones.ts `disputeInputSchema` | `maxLength={500}` ở client và `.max(500)` ở server cùng đếm đơn vị UTF-16, khớp nhau; nhưng cột DB/giới hạn payload khác chưa được kiểm tra. Cần xác nhận có giới hạn body của express.json. |
| C7 | 10 | tests | M | server/src/__tests__ (dispute) | Không có test cho trường hợp dispute song song với release (C2) và không có test cho form dispute khi API lỗi (C1). |
| C8 | 10 | ux | L | client contracts-page | Nút Confirm vẫn hiện trên milestone đang disputed trong khi Release bị ẩn; người dùng không biết xác nhận có tác dụng gì. |
| C9 | 10 | api-design | L | routes dispute | Không có endpoint gỡ/giải quyết dispute; milestone disputed vĩnh viễn (PRD đã ghi là câu hỏi mở). |
| C10 | 8 | security | L | cả hai | `party` do client tự khai, không đăng nhập: bất kỳ ai cũng giả mạo bên kia để xác nhận/mở dispute (đã biết ở PRD v1). |
