import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

export default function ParentDashboard() {
  const navigate = useNavigate();
  const [children, setChildren] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    pin: '',
    classCode: '', 
  });

  // --- STATE BÁO CÁO CỦA CON ---
  const [viewingReport, setViewingReport] = useState(null); 
  const [studentHistory, setStudentHistory] = useState([]); 
  const [loadingReport, setLoadingReport] = useState(false);

  // --- STATE XEM ĐỀ BÀI (DÀNH CHO PHỤ HUYNH) ---
  const [viewingStageQuestions, setViewingStageQuestions] = useState(null);
  const [stagePreviewTitle, setStagePreviewTitle] = useState('');
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const fetchChildren = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          classes (class_name) 
        `) 
        .eq('parent_id', user.id);
      if (!error) setChildren(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchChildren();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const handleAddChild = async (e) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    let assignedClassId = null;

    if (formData.classCode.trim()) {
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('id')
        .eq('class_code', formData.classCode.trim().toUpperCase())
        .single();
      if (classError || !classData) {
        alert("⚠️ Mã lớp học không chính xác. Vui lòng kiểm tra lại hoặc để trống để bổ sung sau.");
        return;
      }
      assignedClassId = classData.id;
    }

    const { error } = await supabase.from('students').insert([
      {
        full_name: formData.fullName,
        username: formData.username.toLowerCase().trim(),
        pin: formData.pin,
        parent_id: user.id,
        class_id: assignedClassId, 
        total_stars: 0
      }
    ]);

    if (error) {
      alert("Lỗi: " + error.message);
    } else {
      alert("🎉 Tạo tài khoản cho bé thành công! Bé đã được kết nối với lớp học.");
      setShowAddForm(false);
      setFormData({ fullName: '', username: '', pin: '', classCode: '' });
      fetchChildren();
    }
  };

  // --- HÀM LẤY BÁO CÁO TỔNG QUAN ---
  const handleViewReport = async (child) => {
    setViewingReport(child);
    setLoadingReport(true);
    setStudentHistory([]);

    try {
      const { data, error } = await supabase
        .from('student_results')
        .select('*')
        .eq('student_id', child.id)
        .order('created_at', { ascending: true });
      if (error && error.code !== '42P01') throw error;
      setStudentHistory(data || []);
    } catch (err) {
      console.error("Lỗi lấy báo cáo:", err.message);
    } finally {
      setLoadingReport(false);
    }
  };

  // --- HÀM XEM NỘI DUNG ĐỀ BÀI MÀ CON ĐÃ LÀM ---
  const handleViewExercise = async (stageTitle) => {
    setStagePreviewTitle(stageTitle);
    setViewingStageQuestions([]); // Mở modal trống trước
    setLoadingQuestions(true);
    try {
      // Tìm ID của chặng dựa vào Tên chặng
      const { data: stageData } = await supabase
        .from('roadmap_stages')
        .select('id')
        .eq('stage_title', stageTitle)
        .limit(1)
        .maybeSingle();

      if (stageData) {
        // Lấy danh sách câu hỏi của chặng đó
        const { data: qData } = await supabase
          .from('mountain_questions')
          .select('*')
          .eq('stage_id', stageData.id);
        setViewingStageQuestions(qData || []);
      } else {
        setViewingStageQuestions([]); // Nếu giáo viên đã đổi tên/xóa chặng
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const averageScore = studentHistory.length > 0 ? studentHistory.reduce((acc, curr) => acc + (curr.score / curr.total_questions), 0) / studentHistory.length : 0;
  let aiFeedback = "Bé chưa hoàn thành bài tập nào.";
  if (studentHistory.length > 0) {
    if (averageScore >= 0.8) aiFeedback = "Bé đang nắm bài rất chắc chắn và có tư duy tốt.";
    else if (averageScore >= 0.5) aiFeedback = "Bé đang theo kịp tiến độ nhưng thỉnh thoảng vẫn nhầm lẫn. Ba mẹ nên nhắc bé luyện tập thêm.";
    else aiFeedback = "Bé đang gặp một chút khó khăn với các bài tập gần đây. Ba mẹ hãy đồng hành cùng bé nhé.";
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans">
      {/* Header */}
      <div className="max-w-6xl mx-auto flex justify-between items-center mb-10 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            PeakMath <span className="text-indigo-500 text-xl font-bold">Family</span>
          </h1>
          <p className="text-slate-500 font-medium">Quản lý tài khoản học tập của con</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg hover:bg-indigo-700 transition-all active:scale-95 text-sm"
          >
            + Thêm hồ sơ con
          </button>
          <button onClick={handleLogout} className="text-slate-400 hover:text-red-500 font-bold text-sm transition-colors border-l pl-4 border-slate-200">
            🚪 Thoát
          </button>
        </div>
      </div>

      {/* Danh sách các con */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          <p className="text-slate-400 italic font-bold">Đang tải dữ liệu...</p>
        ) : children.length === 0 ? (
          <div className="col-span-full bg-white p-16 rounded-[3rem] text-center border-2 border-dashed border-slate-200">
            <p className="text-slate-400 text-lg font-medium">Bạn chưa tạo hồ sơ cho bé. Nhấn nút "Thêm" để bắt đầu!</p>
          </div>
        ) : (
          children.map(child => (
            <div key={child.id} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 relative group transition-all hover:shadow-xl">
              <div className="text-5xl mb-4 bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center">👦</div>
              <h3 className="text-2xl font-black text-slate-800 mb-1">{child.full_name}</h3>
              <div className="mb-6">
                {child.classes ? (
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    🏫 Lớp: {child.classes.class_name}
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    🏠 Tự học (Chưa vào lớp)
                  </span>
                )}
              </div>
              <div className="space-y-3 border-t border-slate-100 pt-6">
                <div className="flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-400 uppercase text-[10px]">Tài khoản</span>
                  <span className="text-slate-700 font-mono">{child.username}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-400 uppercase text-[10px]">Mã PIN</span>
                  <span className="text-slate-700 font-mono">{child.pin}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-slate-400 uppercase text-[10px] font-bold">Tổng Sao</span>
                  <span className="text-yellow-500 font-black text-lg">{child.total_stars} ⭐</span>
                </div>
              </div>
              <button 
                onClick={() => handleViewReport(child)}
                className="w-full mt-8 py-4 rounded-2xl border-2 border-indigo-50 text-indigo-600 font-bold hover:bg-indigo-50 hover:border-indigo-100 transition-colors shadow-sm"
              >
                Xem báo cáo chi tiết 📊
              </button>
            </div>
          ))
        )}
      </div>

      {/* Modal Thêm con */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white p-10 rounded-[3.5rem] w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh]">
            <h2 className="text-3xl font-black mb-2 text-slate-800">Bé mới tham gia!</h2>
            <p className="text-slate-400 mb-8 font-medium italic text-sm">Điền thông tin để bé bắt đầu leo núi PeakMath.</p>
            <form onSubmit={handleAddChild} className="space-y-5">
              <div>
                <label className="text-xs font-black text-slate-400 ml-2 uppercase">Họ và tên của bé</label>
                <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-bold" placeholder="Ví dụ: Bảo Anh" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} required />
              </div>
              <div className="bg-indigo-50 p-6 rounded-3xl border-2 border-indigo-100">
                <label className="text-xs font-black text-indigo-400 ml-2 uppercase">Mã lớp học (Từ giáo viên)</label>
                <input className="w-full p-4 bg-white border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-black tracking-widest text-indigo-600" placeholder="Vd: PEAK-2026" value={formData.classCode} onChange={e => setFormData({...formData, classCode: e.target.value})} />
                <p className="text-[10px] text-indigo-400 mt-2 italic">* Để trống nếu bé tự học tại nhà</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-slate-400 ml-2 uppercase">Username</label>
                  <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-mono" placeholder="baoanh123" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} required />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-400 ml-2 uppercase">Mã PIN</label>
                  <input className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-black text-center" placeholder="0000" maxLength={4} value={formData.pin} onChange={e => setFormData({...formData, pin: e.target.value})} required />
                </div>
              </div>
              <div className="flex gap-4 pt-6">
                <button type="button" onClick={() => setShowAddForm(false)} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 rounded-2xl hover:bg-slate-100">Hủy</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700">Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL BÁO CÁO CỦA CON ================= */}
      {viewingReport && (
        <div className="fixed inset-0 bg-slate-900/60 flex justify-center items-center z-[50] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-[3.5rem] w-full max-w-5xl shadow-2xl relative border flex flex-col max-h-[95vh] overflow-hidden">
            
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-800">Hồ sơ năng lực: <span className="text-indigo-600">{viewingReport.full_name}</span></h3>
                <p className="text-slate-400 text-xs font-bold mt-1 uppercase tracking-widest">Báo cáo tiến độ học tập chi tiết</p>
              </div>
              <button onClick={() => setViewingReport(null)} className="text-slate-300 text-3xl hover:text-red-500 transition-colors">✖</button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar">
              {loadingReport ? (
                 <div className="text-center py-20 font-black text-indigo-400 animate-pulse">ĐANG TỔNG HỢP DỮ LIỆU CỦA BÉ...</div>
              ) : (
                <div className="grid lg:grid-cols-2 gap-10">
                  
                  {/* CỘT TRÁI: BIỂU ĐỒ & NHẬN XÉT */}
                  <div className="space-y-6">
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                      <h4 className="font-black text-slate-600 mb-6 text-sm uppercase tracking-wider">Tiến độ điểm số (%)</h4>
                      {studentHistory.length > 0 ? (
                        <div className="flex items-end gap-3 h-48 border-b-2 border-slate-100 pb-2">
                          {studentHistory.map((h, i) => {
                            const percent = Math.round((h.score / h.total_questions) * 100);
                            const isHigh = percent >= 80;
                            const isMid = percent >= 50 && percent < 80;
                            return (
                              <div key={i} className="flex flex-col items-center flex-1 group relative h-full justify-end">
                                <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-xs font-black text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {percent}%
                                </span>
                                <div 
                                  className={`w-full max-w-[40px] rounded-t-xl transition-all duration-500 shadow-sm ${isHigh ? 'bg-emerald-400' : isMid ? 'bg-amber-400' : 'bg-red-400'}`}
                                  style={{ height: `${percent}%`, minHeight: '5%' }}
                                ></div>
                                <span className="text-[10px] font-bold text-slate-400 mt-2 truncate w-full text-center" title={h.stage_title || `Chặng ${i+1}`}>C{i+1}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="h-40 flex items-center justify-center bg-slate-50 rounded-xl border-dashed border-2 text-slate-400 font-bold text-sm">Bé chưa hoàn thành bài tập nào.</div>
                      )}
                    </div>

                    <div className="bg-indigo-50/80 p-6 rounded-[2rem] border border-indigo-100 shadow-sm">
                      <h4 className="font-black text-indigo-800 mb-4 text-sm uppercase tracking-wider flex items-center gap-2">👨‍🏫 Lời nhắn từ Giáo Viên</h4>
                      {viewingReport.teacher_note ? (
                        <div className="bg-white p-5 rounded-2xl text-slate-700 font-medium leading-relaxed shadow-sm text-sm border border-indigo-50">
                          {viewingReport.teacher_note}
                        </div>
                      ) : (
                        <div className="bg-white/50 p-5 rounded-2xl text-slate-400 font-medium italic text-sm text-center border border-dashed border-indigo-200">
                          Giáo viên chưa để lại nhận xét nào cho bé.
                        </div>
                      )}
                      <div className="mt-4 flex items-start gap-3 bg-white p-4 rounded-xl shadow-sm">
                        <span className="text-xl">🤖</span>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">PeakMath AI Phân tích</p>
                          <p className="text-xs font-bold text-slate-700 leading-relaxed">{aiFeedback}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CỘT PHẢI: LỊCH SỬ CHI TIẾT KÈM NÚT "XEM ĐỀ BÀI" */}
                  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col h-full max-h-[600px]">
                    <h4 className="font-black text-slate-600 mb-4 text-sm uppercase tracking-wider flex justify-between items-center">
                      Lịch sử làm bài <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-lg text-xs">{studentHistory.length} bài</span>
                    </h4>
                    
                    <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                      {studentHistory.length === 0 ? (
                        <p className="text-center text-slate-400 font-bold py-10">Bé chưa làm bài nào.</p>
                      ) : (
                        studentHistory.map((history, idx) => (
                          <div key={idx} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col gap-3 hover:border-indigo-100 transition-colors">
                            
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-slate-800">{history.stage_title || `Bài tập số ${idx+1}`}</span>
                              <span className={`font-black px-3 py-1.5 rounded-lg text-xs shadow-sm ${
                                (history.score / history.total_questions) >= 0.8 ? 'bg-emerald-500 text-white' : 
                                (history.score / history.total_questions) >= 0.5 ? 'bg-amber-400 text-white' : 'bg-red-500 text-white'
                              }`}>
                                {history.score}/{history.total_questions} ĐÚNG
                              </span>
                            </div>

                            <div className="w-full bg-slate-200 rounded-full h-1.5">
                              <div className={`h-1.5 rounded-full ${
                                (history.score / history.total_questions) >= 0.8 ? 'bg-emerald-500' : 
                                (history.score / history.total_questions) >= 0.5 ? 'bg-amber-400' : 'bg-red-500'
                              }`} style={{ width: `${(history.score / history.total_questions) * 100}%` }}></div>
                            </div>
                            
                            {/* Khu vực Ngày giờ & Nút xem Đề bài */}
                            <div className="flex justify-between items-center mt-2 border-t border-slate-200 pt-3">
                              <div className="flex flex-col text-[10px] font-bold text-slate-400 uppercase gap-1">
                                <span>⏱️ Thời gian làm bài: {Math.floor(history.time_spent / 60)}p {history.time_spent % 60}s</span>
                                <span>📅 Nộp lúc: {new Date(history.created_at).toLocaleDateString('vi-VN')}</span>
                              </div>
                              <button 
                                onClick={() => handleViewExercise(history.stage_title)}
                                className="bg-indigo-100 text-indigo-600 font-black px-4 py-2 rounded-xl text-[11px] uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-colors"
                              >
                                👀 Xem đề bài
                              </button>
                            </div>

                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL HIỂN THỊ CHI TIẾT CÂU HỎI VÀ ĐÁP ÁN DÀNH CHO PHỤ HUYNH ================= */}
      {viewingStageQuestions !== null && (
        <div className="fixed inset-0 bg-slate-900/60 flex justify-center items-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-4xl shadow-2xl max-h-[90vh] flex flex-col border border-white">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-6 px-2">
              <div>
                  <h3 className="font-black text-slate-400 uppercase text-xs tracking-widest mb-1">NỘI DUNG ĐỀ BÀI CON ĐÃ LÀM</h3>
                  <h2 className="text-2xl font-black text-indigo-600">{stagePreviewTitle}</h2>
              </div>
              <button onClick={() => setViewingStageQuestions(null)} className="text-slate-300 text-3xl hover:text-red-500 transition-colors">✖</button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pr-4 custom-scrollbar">
              {loadingQuestions ? (
                <p className="text-center py-10 font-bold text-indigo-400 animate-pulse">Đang tải nội dung bài làm...</p>
              ) : viewingStageQuestions.length === 0 ? (
                <p className="text-center py-10 font-bold text-slate-400 border-2 border-dashed rounded-3xl">Không tìm thấy dữ liệu câu hỏi cho bài này (Có thể giáo viên đã ẩn hoặc xóa).</p>
              ) : viewingStageQuestions.map((q, i) => (
                <div key={i} className="p-8 bg-slate-50 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-2 h-full bg-indigo-400"></div>
                  <p className="font-black text-slate-800 mb-6 text-xl leading-relaxed">
                      <span className="text-indigo-400 mr-2">Câu {i+1}:</span> {q.content}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {q.options.map((opt, idx) => (
                      <div key={idx} className={`p-4 rounded-xl text-sm font-bold border-2 transition-all ${
                          opt === q.answer
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-700 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}>
                          <span className="mr-2">{['A', 'B', 'C', 'D'][idx]}.</span> {opt}
                          {opt === q.answer && <span className="float-right font-black">✅ Đáp án đúng</span>}
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                      <div className="mt-4 bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100">
                          <p className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-2 flex items-center gap-2">💡 Giáo viên giải thích</p>
                          <p className="text-indigo-900 font-medium text-sm leading-relaxed">{q.explanation}</p>
                      </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}