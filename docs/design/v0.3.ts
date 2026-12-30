import { bars, board, columns, flow, good, info, plain, quiet, table, tradeoffs, warn } from 'report-kit'

export default board({
  title: 'report-kit 0.3: từ báo cáo tới việc tiếp theo',
  sub: 'Thiết kế và phần đã làm.',
  answers: 'Làm sao để agent chọn đúng cách thể hiện, và bạn đọc xong biết ngay phải trả lời gì?',
  verdict: good('Dạy cách chọn và khép vòng trả lời, chỉ thêm một block', 'Board cũ cho thấy agent ít khi thiếu hình. Nó chọn bảng theo thói quen, và hiếm khi nói bạn trả lời xong thì chuyện gì xảy ra.'),
  body: [
    bars('Board hay viết hình thành chữ, và ít nói bước tiếp theo', [
      ['Viết chuỗi A → B → C trong ô chữ', 114, 'Nhiều chỗ nên là flow'],
      ['Có rủi ro hoặc giả định', 95],
      ['Có lựa chọn A, B, C', 68, 'Bản cũ không có chỗ cho nó'],
      ['Có được và mất', 55, 'Nay là tradeoffs'],
      { name: 'Nói bước tiếp theo', value: 13, tone: 'bad', note: 'Nay là next' },
    ], { of: 384, unit: 'board', note: 'Đếm bằng mẫu chữ trên 384 board cũ, nên là ước lượng.' }),
    flow('Một board là một lượt nói, không phải điểm cuối', [
      ['Gom việc', 'Tự tìm được thì không hỏi'],
      ['Chọn cách kể', '13 loại báo cáo, bảng dấu hiệu để chọn block'],
      info('Vẽ và nhận gợi ý', 'Kit chỉ chỗ nên đổi block'),
      warn('Bạn trả lời', '"ok" hoặc "D1 B, còn lại ok"'),
      good('Agent làm tiếp', 'Đúng việc đang chờ câu đó'),
    ]),
    columns([
      [table('Mỗi phần dựa vào một điều đã biết', ['Điều đã biết', 'Nên trong kit có'], [
        ['Lựa chọn càng giống nhau, model càng dễ chọn sai', 'Mỗi block một câu hỏi riêng, kèm "khi nào không dùng"'],
        ['Người xem nhớ theo tiêu đề', 'Nhắc khi tiêu đề chỉ là tên chủ đề'],
        ['Lỗi báo rõ thì model tự sửa được', 'Gợi ý ghi đúng chỗ và block thay thế'],
        ['Xem cách agent làm giúp tìm lỗi nhanh hơn, nhưng không chính xác hơn', warn('Việc khó quay lại phải trả lời riêng, "ok" không tính')],
      ])],
      [table('Thử trên board thật của bạn', ['Phép thử', 'Kết quả'], [
        ['Gợi ý trên 14 board', good('Bắt được bảng "Bạn chọn" của HUD')],
        ['Vẽ lại board HUD', good('6 câu A, B, C, ảnh cắt làm 4 phần')],
        ['Đọc board cũ', good('Cả 14 board đọc được')],
        ['Agent mới tự dùng guide', warn('Chưa thử')],
      ])],
    ], { wide: 'left' }),
    tradeoffs('Vì sao không thêm thật nhiều block', [
      { what: good('Ít block, dạy chọn kỹ'), gets: ['Agent dễ chọn đúng', 'Board nhìn quen mắt'], pays: ['Hình lạ phải đưa vào bằng ảnh'], fits: 'Phần lớn báo cáo công việc' },
      { what: plain('Thêm nhiều block'), gets: ['Nhiều kiểu hình hơn'], pays: ['Nhiều thứ na ná nhau, dễ chọn sai', 'Guide dài, tốn chỗ trong ngữ cảnh'], fits: 'Có hai board thật phải đi đường vòng' },
      { what: quiet('Giao diện web để bấm chọn'), gets: ['Bấm thay vì gõ'], pays: ['Phải chạy server, trái với VISION', 'Bạn vẫn trả lời nhanh trong chat'], fits: 'Có nhiều người cùng duyệt' },
    ]),
  ],
  decisions: [
    { ask: 'Kiểm chứng guide bằng agent mới, chưa biết gì về kit?', options: [good('Thử 6 việc, so với bản 0.2', 'Biết guide có giúp thật không, nhưng tốn hạn mức của bạn'), ['Dùng thật vài ngày rồi đếm lại', 'Không tốn thêm, nhưng biết muộn hơn'], ['Không cần thử', 'Chỉ dựa vào test hiện có']] },
    { ask: 'Phát hành 0.3 cho mọi nơi đang cài?', byName: true, propose: 'Có, sau khi bạn xem PR', otherwise: 'Agent của bạn vẫn dùng bản 0.2' },
  ],
  next: [
    { do: 'Chạy thử guide và sửa chỗ agent vấp', after: 'D1' },
    { do: 'Merge PR và gắn thẻ v0.3.0', after: 'D2' },
  ],
  basis: {
    ran: '63 bài test, gợi ý trên 14 board thật, vẽ lại board HUD trên bản sao',
    read: 'Hướng dẫn viết skill và tool của Anthropic, tóm tắt nghiên cứu về chọn tool (sơ bộ, 50 việc) và giám sát agent. Phần tiêu đề mới đọc qua kết quả tìm kiếm',
    guessed: 'Guide mới làm agent chọn tốt hơn. Phải thử D1 mới biết',
  },
  sources: [
    ['Anthropic, viết tool cho agent', 'https://www.anthropic.com/engineering/writing-tools-for-agents'],
    ['Anthropic, viết skill', 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices'],
    ['When Tools Look Alike', 'https://neurips.cc/virtual/2026/158000'],
    ['Giám sát agent', 'https://arxiv.org/abs/2602.16844'],
    ['Tiêu đề và trí nhớ khi xem biểu đồ', 'https://vis.mit.edu/pubs/vis-text-balance.pdf'],
  ],
})
