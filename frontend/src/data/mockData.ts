import { Professor, Review, University, Department } from '../types';

export const universities: University[] = [
 {id:'u1',name:'Đại học Bắc Cầu',city:'Seattle'}, {id:'u2',name:'Viện Công nghệ Hồ Tây',city:'Austin'}, {id:'u3',name:'Đại học Trăng Non',city:'Boston'}
];

export const departments: Department[] = [
 {id:'d1',name:'Khoa học máy tính',universityId:'u1'}, {id:'d2',name:'Toán học',universityId:'u1'}, {id:'d3',name:'Phân tích kinh doanh',universityId:'u2'}, {id:'d4',name:'Tâm lý học',universityId:'u3'}
];

export const tags = ['Chấm điểm rõ ràng','Đề thi khó','Truyền cảm hứng','Nhiều bài tập','Dễ trao đổi','Cần tham gia lớp','Nhiều đồ án','Tập trung bài giảng','Thiên về nghiên cứu','Phản hồi nhanh'];

export const professors: Professor[] = [
 {id:'p1',name:'TS. Evelyn Hart',universityId:'u1',departmentId:'d1',avatarSeed:'EH',rating:4.8,difficulty:3.1,wouldTakeAgain:92,reviewCount:128,tags:['Chấm điểm rõ ràng','Dễ trao đổi','Nhiều đồ án'],saved:true,bio:'Nổi bật với các đồ án hệ thống thực tế và phản hồi rất kỹ.'},
 {id:'p2',name:'GS. Marcus Lee',universityId:'u1',departmentId:'d2',avatarSeed:'ML',rating:4.3,difficulty:4.2,wouldTakeAgain:81,reviewCount:89,tags:['Đề thi khó','Truyền cảm hứng','Phản hồi nhanh'],bio:'Bài giảng chặt chẽ, nhiều buổi giải bài rất đáng học.'},
 {id:'p3',name:'TS. Nadia Flores',universityId:'u2',departmentId:'d3',avatarSeed:'NF',rating:4.6,difficulty:2.8,wouldTakeAgain:88,reviewCount:76,tags:['Chấm điểm rõ ràng','Cần tham gia lớp','Dễ trao đổi'],bio:'Liên hệ kiến thức phân tích dữ liệu với tình huống khởi nghiệp và tài chính thực tế.'},
 {id:'p4',name:'GS. Oliver Grant',universityId:'u3',departmentId:'d4',avatarSeed:'OG',rating:3.9,difficulty:3.7,wouldTakeAgain:69,reviewCount:54,tags:['Tập trung bài giảng','Nhiều bài tập'],bio:'Khối lượng đọc khá nặng, nhưng bài giảng có cấu trúc và dễ nhớ.'},
 {id:'p5',name:'TS. Mina Park',universityId:'u1',departmentId:'d1',avatarSeed:'MP',rating:4.9,difficulty:3.4,wouldTakeAgain:95,reviewCount:144,tags:['Truyền cảm hứng','Thiên về nghiên cứu','Phản hồi nhanh'],bio:'Giảng viên AI được yêu thích, hướng dẫn tốt và tiêu chí chấm điểm rõ ràng.'}
];

export const reviews: Review[] = [
 {id:'r1',professorId:'p1',courseCode:'CS 251',semester:'Học kỳ thu 2025',rating:5,difficulty:3,attendance:'Optional',textbook:'Recommended',grade:'A',content:'Ẩn danh nhưng thật lòng: cô giải thích chủ đề khó mà không làm sinh viên bị lạc. Đồ án tốn thời gian nhưng rất hữu ích.',tags:['Chấm điểm rõ ràng','Nhiều đồ án'],likes:42,dislikes:3,createdAt:'2026-02-10',saved:true},
 {id:'r2',professorId:'p1',courseCode:'CS 180',semester:'Học kỳ xuân 2025',rating:4,difficulty:3,attendance:'Not required',textbook:'Not used',content:'Giảng viên tốt. Đề thi khá giống phong cách bài tập. Giờ hỗ trợ giúp rất nhiều.',tags:['Dễ trao đổi','Phản hồi nhanh'],likes:18,dislikes:1,createdAt:'2025-09-04'},
 {id:'r3',professorId:'p2',courseCode:'MA 265',semester:'Học kỳ thu 2025',rating:4,difficulty:5,attendance:'Mandatory',textbook:'Required',content:'Rất giỏi nhưng không dễ. Phải luyện hằng tuần nếu không thi giữa kỳ sẽ rất căng.',tags:['Đề thi khó','Truyền cảm hứng'],likes:35,dislikes:6,createdAt:'2026-01-18'},
 {id:'r4',professorId:'p3',courseCode:'BA 310',semester:'Học kỳ xuân 2026',rating:5,difficulty:2,attendance:'Optional',textbook:'Not used',content:'Rất thân thiện với sinh viên. Đồ án cuối kỳ thực tế và cách chấm minh bạch.',tags:['Chấm điểm rõ ràng','Dễ trao đổi'],likes:27,dislikes:0,createdAt:'2026-04-02'},
 {id:'r5',professorId:'p5',courseCode:'CS 471',semester:'Học kỳ xuân 2026',rating:5,difficulty:4,attendance:'Optional',textbook:'Recommended',content:'Lớp AI hay nhất mình từng học. Khối lượng học nặng, nhưng cô chia mốc rõ và phản hồi tốt.',tags:['Thiên về nghiên cứu','Truyền cảm hứng'],likes:61,dislikes:2,createdAt:'2026-03-20'}
];
