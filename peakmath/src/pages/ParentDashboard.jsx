import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

export default function ParentDashboard() {
  const navigate = useNavigate();
  const [children, setChildren] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // 1. Thêm classCode vào formData
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    pin: '',
    classCode: '', // Mã lớp học (Ví dụ: PEAK-2026)
  });

  const fetchChildren = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const { data, error } = await supabase
        .from('students')
        .select(`
          *,
          classes (class_name) 
        `) // Lấy thêm tên lớp để hiển thị cho phụ huynh yên tâm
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

  // 2. Logic xử lý thêm con và kết nối lớp học
  const handleAddChild = async (e) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    
    let assignedClassId = null;

    // Nếu phụ huynh có nhập mã lớp, kiểm tra xem mã đó có tồn tại không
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
        class_id: assignedClassId, // Lưu ID lớp học vào bảng student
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
          <p className="text-slate-400 italic">Đang tìm dữ liệu...</p>
        ) : children.length === 0 ? (
          <div className="col-span-full bg-white p-16 rounded-[3rem] text-center border-2 border-dashed border-slate-200">
            <p className="text-slate-400 text-lg font-medium">Bạn chưa tạo hồ sơ cho bé. Nhấn nút "Thêm" để bắt đầu!</p>
          </div>
        ) : (
          children.map(child => (
            <div key={child.id} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 relative group transition-all hover:shadow-xl">
              <div className="text-5xl mb-4 bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center">👦</div>
              <h3 className="text-2xl font-black text-slate-800 mb-1">{child.full_name}</h3>
              
              {/* Hiển thị lớp học nếu có */}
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
              
              <div className="space-y-3 border-t pt-6">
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

              <button className="w-full mt-8 py-3 rounded-2xl border-2 border-indigo-50 text-indigo-600 font-bold hover:bg-indigo-50 transition-colors">
                Xem báo cáo chi tiết
              </button>
            </div>
          ))
        )}
      </div>

      {/* Modal Thêm con (Đã cập nhật thêm Mã lớp học) */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white p-10 rounded-[3.5rem] w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh]">
            <h2 className="text-3xl font-black mb-2 text-slate-800">Bé mới tham gia!</h2>
            <p className="text-slate-400 mb-8 font-medium italic text-sm">Điền thông tin để bé bắt đầu leo núi PeakMath.</p>
            
            <form onSubmit={handleAddChild} className="space-y-5">
              <div>
                <label className="text-xs font-black text-slate-400 ml-2 uppercase">Họ và tên của bé</label>
                <input 
                  className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-bold"
                  placeholder="Ví dụ: Bảo Anh"
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                  required
                />
              </div>

              {/* Ô NHẬP MÃ LỚP HỌC */}
              <div className="bg-indigo-50 p-6 rounded-3xl border-2 border-indigo-100">
                <label className="text-xs font-black text-indigo-400 ml-2 uppercase">Mã lớp học (Từ giáo viên)</label>
                <input 
                  className="w-full p-4 bg-white border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-black tracking-widest text-indigo-600"
                  placeholder="Vd: PEAK-2026"
                  value={formData.classCode}
                  onChange={e => setFormData({...formData, classCode: e.target.value})}
                />
                <p className="text-[10px] text-indigo-400 mt-2 italic">* Để trống nếu bé tự học tại nhà</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black text-slate-400 ml-2 uppercase">Username</label>
                  <input 
                    className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-mono"
                    placeholder="baoanh123"
                    value={formData.username}
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-black text-slate-400 ml-2 uppercase">Mã PIN</label>
                  <input 
                    className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-2xl outline-none transition font-black text-center"
                    placeholder="0000"
                    maxLength={4}
                    value={formData.pin}
                    onChange={e => setFormData({...formData, pin: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button type="button" onClick={() => setShowAddForm(false)} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600">Hủy</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100">Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}