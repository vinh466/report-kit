import { board, branch, cards, code, columns, flow, good, info, plain, quiet, table, tree, warn } from 'report-kit'

export default board({
  title: 'report-kit 0.2: báo cáo viết bằng code',
  sub: 'Một vòng qua bộ kit, vẽ bằng chính nó.',
  answers: 'Bộ kit này làm được gì, cài và mở rộng ra sao?',
  verdict: info('Agent viết điều cần nói, kit lo phần vẽ', 'Người xem mở ra là đọc và sửa được trên Excalidraw. Agent khác đọc lại được cả board lẫn chỗ người đã sửa.'),
  body: [
    flow('Một báo cáo đi qua năm bước', [
      plain('Câu hỏi', 'Ai đọc, muốn biết gì, xem xong làm gì'),
      plain('Công thức', '10 loại báo cáo, mỗi loại có thứ tự các phần'),
      info('File .ts', 'Chỉ có nội dung, không có tọa độ'),
      plain('Kiểm và vẽ', 'Báo hết lỗi một lượt, kèm chỗ sai và cách sửa'),
      good('Đọc lại', 'Ra chữ, kèm chỗ người đã sửa tay'),
    ]),
    columns([
      [
        tree('15 khối, chọn theo câu hỏi của người đọc', branch(info('Người đọc hỏi'), [
          branch('Khác nhau chỗ nào?', ['table', 'bars', 'quadrant']),
          branch('Đang ra sao?', ['cards', 'numbers']),
          branch('Khi nào?', ['timeline', 'trend']),
          branch('Diễn ra thế nào?', ['flow', 'sequence']),
          branch('Gồm những gì?', ['diagram', 'tree']),
          branch('Trông ra sao?', ['screens', 'shots']),
          branch('Còn gì nữa?', ['code', 'list']),
        ])),
      ],
      [
        cards('Cách bày đổi theo cách đọc', [
          plain('board', 'Khung rộng, để khám phá và quay lại'),
          plain('page', 'Một cột hẹp, đọc một lượt'),
          plain('slides', 'Mỗi phần một khung 16:9, để dẫn từng bước'),
          warn('sketch', 'Nét vẽ tay: ý còn mở, mời viết lên'),
          quiet('ink', 'Để in đen trắng'),
          info('brand(màu)', 'Màu của bạn, tự chỉnh cho đủ dễ đọc'),
        ]),
        table('Mở rộng: lấy bước đầu tiên đủ dùng', ['Muốn', 'Làm', 'Phải sửa kit?'], [
          ['Một phần lặp lại ở nhiều báo cáo', 'Viết một hàm cạnh các board', good('Không')],
          ['Màu, góc bo, nền riêng', 'Đổi vài trường của style', good('Không')],
          ['Một loại báo cáo mới', 'Thêm công thức và một ví dụ', 'Thêm chữ'],
          ['Một kiểu hình mới', 'Thêm một file trong src/blocks', 'Một file, hai dòng'],
        ]),
      ],
    ]),
    table('Cài thẳng từ repo, không cần đăng lên npm', ['Dùng ở đâu', 'Cài', 'Nâng cấp'], [
      [info('Claude Code'), 'claude plugin install report-kit --marketplace vinh466/report-kit', 'claude plugin update report-kit@report-kit'],
      ['Agent khác', 'npx skills add vinh466/report-kit', 'npx skills update'],
      ['Terminal, script', 'npm install -g github:vinh466/report-kit', 'Chạy lại đúng lệnh đó'],
    ], { note: 'Quên thì gõ report-kit version: nó tự biết mình được cài kiểu nào và in ra lệnh nâng cấp.' }),
    columns([
      [code('Thử ngay', 'report-kit guide\nreport-kit guide timeline\nreport-kit render bao-cao.ts\nreport-kit read bao-cao.excalidraw')],
      [cards('Những gì kit cố tình không làm', [quiet('Vẽ tự do', 'Hình nào khối không vẽ được thì đưa vào bằng ảnh'), quiet('Chấm đúng sai', 'Kit chỉ bắt người viết nói rõ dựa vào đâu')])],
    ]),
  ],
  basis: {
    ran: 'Cài, nâng cấp và vẽ thử trong một thư mục người dùng trống, bằng đúng các lệnh plugin và npm ở trên, với git trỏ về bản trên máy',
    read: 'Tài liệu plugin của Claude Code; nghiên cứu về lỗi của LLM khi viết ngôn ngữ vẽ',
    guessed: 'Rằng 15 khối là đủ: đếm từ 105 board cũ, chưa qua dùng thật',
  },
  sources: [
    ['Claude Code, plugin', 'https://code.claude.com/docs/en/plugins'],
    ['Where LLMs Fail with Visualization DSLs', 'https://arxiv.org/pdf/2610.01873'],
    ['FT Visual Vocabulary', 'https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary'],
  ],
})
