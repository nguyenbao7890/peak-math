import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('students');

  // --- DỮ LIỆU ---
  const [teacher, setTeacher] = useState({ name: 'Bảo', email: '' });
  const [myClass, setMyClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [games, setGames] = useState([]);
  const [chats, setChats] = useState([]);

  // --- MODALS & TRẠNG THÁI TẠM ---
  const [viewingReport, setViewingReport] = useState(null); 
  const [viewingStage, setViewingStage] = useState(null); 
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [assigningRoadmap, setAssigningRoadmap] = useState(null); 
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [newGame, setNewGame] = useState({ title: '', source: 'Kahoot!', url: '' });
  const [newChat, setNewChat] = useState('');

  useEffect(() => {
    fetchData();
  }, [currentTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/'); return; }
      setTeacher({ name: user.user_metadata?.full_name || 'Bảo', email: user.email });

      const { data: classData } = await supabase.from('classes').select('*').limit(1).maybeSingle();
      if (classData) setMyClass(classData);

      if (currentTab === 'students' && classData) {
        const { data } = await supabase.from('students').select('*').eq('class_id', classData.id).order('created_at', { ascending: false });
        setStudents(data || []);
      } 
      else if (currentTab === 'library') {
        const { data } = await supabase.from('roadmap_templates').select(`*, roadmap_stages(*)`).order('created_at', { ascending: true });
        if (data) setRoadmaps(data.map(m => ({...m, roadmap_stages: m.roadmap_stages.sort((a,b) => a.stage_order - b.stage_order)})));
      }
      else if (currentTab === 'games') {
        const { data } = await supabase.from('game_links').select('*').order('created_at', { ascending: false });
        setGames(data || []);
      }
      else if (currentTab === 'chat') {
        const { data } = await supabase.from('team_chats').select('*').order('created_at', { ascending: true });
        setChats(data || []);
      }
    } finally {
      setLoading(false);
    }
  };

  // --- TÁC VỤ GIAO BÀI (ĐÃ FIX LỖI ĐƠ) ---
  const handleFinalAssign = async () => {
    if (selectedStudents.length === 0) return alert("Bảo ơi, chọn ít nhất 1 học sinh đã!");
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('students')
        .update({ 
          path_assigned: true, 
          mountain_step: 0, 
          assigned_roadmap_id: assigningRoadmap.id 
        })
        .in('id', selectedStudents);

      if (error) {
        console.error(error);
        alert("Lỗi Database: " + error.message + " (Hãy kiểm tra xem bạn đã chạy SQL thêm cột chưa)");
      } else {
        alert("🎉 Chúc mừng Bảo! Lộ trình đã được giao thành công.");
        setAssigningRoadmap(null);
        setSelectedStudents([]);
        fetchData();
      }
    } catch (err) {
      alert("Lỗi hệ thống: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewStagePreview = async (stageId, stageTitle) => {
    setViewingStage(stageTitle);
    setPreviewQuestions([]);
    const { data } = await supabase.from('mountain_questions').select('*').eq('stage_id', stageId);
    setPreviewQuestions(data || []);
  };

  const handleAddGame = async (e) => {
    e.preventDefault();
    let color = 'bg-rose-500'; let icon = '🏎️';
    if (newGame.source === 'Blooket') { color = 'bg-sky-500'; icon = '🏰'; }
    else if (newGame.source === 'Quizizz') { color = 'bg-violet-500'; icon = '🚀'; }
    await supabase.from('game_links').insert([{ ...newGame, color, icon }]);
    setNewGame({ title: '', source: 'Kahoot!', url: '' }); fetchData();
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!newChat.trim()) return;
    await supabase.from('team_chats').insert([{ sender_name: teacher.name, sender_role: 'teacher', message: newChat }]);
    setNewChat(''); fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* SIDEBAR */}
      <aside className="w-72 bg-white shadow-xl flex flex-col fixed inset-y-0 left-0 border-r border-slate-100">
        <div className="p-8 bg-indigo-700 text-white">
          <h2 className="text-3xl font-black tracking-tighter italic">Peak<span className="text-yellow-400">Math</span></h2>
          <p className="text-indigo-200 text-[10px] font-bold mt-2 truncate uppercase tracking-widest">👤 Giáo viên: {teacher.name}</p>
        </div>
        <div className="flex-1 p-4 space-y-2 mt-4">
          <MenuButton active={currentTab === 'students'} onClick={() => setCurrentTab('students')} icon="📊" label="Quản lý & Báo cáo" />
          <MenuButton active={currentTab === 'library'} onClick={() => setCurrentTab('library')} icon="📚" label="Thư viện Lộ trình" />
          <MenuButton active={currentTab === 'chat'} onClick={() => setCurrentTab('chat')} icon="🏕️" label="Đoàn leo núi (Chat)" />
          <MenuButton active={currentTab === 'games'} onClick={() => setCurrentTab('games')} icon="🕹️" label="Trò chơi & Học liệu" />
        </div>
        <div className="p-6 border-t">
          <button onClick={() => { supabase.auth.signOut(); navigate('/'); }} className="w-full text-slate-400 font-bold hover:text-red-500 flex items-center gap-2">🚪 Thoát</button>
        </div>
      </aside>

      {/* CONTENT */}
      <main className="flex-1 ml-72 overflow-y-auto min-h-screen">
        <header className="bg-white/80 backdrop-blur-md p-6 shadow-sm flex justify-between items-center sticky top-0 z-10 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-black text-slate-800">Lớp: {myClass?.class_name || '...'}</h1>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Mã định danh: {myClass?.class_code}</p>
          </div>
          <button onClick={() => navigator.clipboard.writeText(myClass?.class_code)} className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-xl font-bold text-xs hover:bg-indigo-100 shadow-sm">Copy mã lớp</button>
        </header>

        <div className="p-8">
          {loading ? ( <div className="text-center py-20 font-black text-indigo-400 animate-pulse">ĐANG KẾT NỐI...</div> ) : (
            <>
              {/* 1. QUẢN LÝ HỌC SINH */}
              {currentTab === 'students' && (
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-400 font-black text-[10px] uppercase">
                      <tr><th className="p-6">Tên học sinh</th><th className="p-6">Trạng thái</th><th className="p-6 text-right">Hành động</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {students.map(s => (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-6 font-bold text-slate-700">🧑‍🎓 {s.full_name}</td>
                          <td className="p-6">
                            {s.path_assigned ? <span className="text-emerald-500 font-black text-xs uppercase">Đang leo chặng {s.mountain_step + 1}</span> : <span className="text-slate-300 italic text-xs">Chưa giao bài</span>}
                          </td>
                          <td className="p-6 text-right">
                            <button onClick={() => setViewingReport(s)} className="text-indigo-600 font-black text-xs hover:underline">XEM BÁO CÁO 📊</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 2. THƯ VIỆN & GIAO BÀI */}
              {currentTab === 'library' && (
                <div className="space-y-6">
                  {roadmaps.map(mountain => (
                    <div key={mountain.id} className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-10">
                      <div className="flex-1">
                        <h3 className="text-3xl font-black text-slate-800">🏔️ {mountain.title}</h3>
                        <p className="text-slate-400 my-4 text-sm font-medium">{mountain.description}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6">
                          {mountain.roadmap_stages?.map(stage => (
                            <div key={stage.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                              <span className="font-bold text-slate-600 text-sm">{stage.stage_order}. {stage.stage_title}</span>
                              <button onClick={() => handleViewStagePreview(stage.id, stage.stage_title)} className="text-[9px] font-black text-indigo-500 bg-white px-2 py-1 rounded-lg border">CÂU HỎI</button>
                            </div>
                          ))}
                        </div>
                      </div>
                      <button onClick={() => setAssigningRoadmap(mountain)} className="lg:w-60 bg-indigo-600 text-white font-black py-4 rounded-3xl shadow-lg hover:bg-indigo-700 transition-all">GIAO BÀI CHO LỚP 🎯</button>
                    </div>
                  ))}
                </div>
              )}

              {/* 3. CHAT */}
              {currentTab === 'chat' && (
                <div className="bg-white rounded-[2.5rem] shadow-sm flex flex-col h-[70vh] overflow-hidden border border-slate-100">
                  <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50">
                    {chats.map(msg => (
                      <div key={msg.id} className={`flex gap-3 ${msg.sender_role === 'teacher' ? 'flex-row-reverse' : ''}`}>
                        <div className={`p-4 rounded-2xl text-sm ${msg.sender_role === 'teacher' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white border shadow-sm rounded-tl-none'}`}>
                          <p className="text-[10px] font-black opacity-60 mb-1">{msg.sender_name}</p>
                          {msg.message}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="p-4 bg-white border-t flex gap-2">
                    <input type="text" value={newChat} onChange={e => setNewChat(e.target.value)} className="flex-1 bg-slate-50 p-4 rounded-xl outline-none font-bold" placeholder="Nhắn gì đó..." />
                    <button type="submit" className="bg-indigo-600 text-white px-8 rounded-xl font-black">GỬI</button>
                  </form>
                </div>
              )}

              {/* 4. GAME LINKS */}
              {currentTab === 'games' && (
                <div className="grid lg:grid-cols-3 gap-8">
                  <form onSubmit={handleAddGame} className="bg-white p-8 rounded-3xl border shadow-sm space-y-4 h-fit">
                    <h3 className="font-black text-slate-800">Gắn link bài tập ngoài</h3>
                    <input type="text" required value={newGame.title} onChange={e=>setNewGame({...newGame, title: e.target.value})} placeholder="Tên bài tập" className="w-full p-4 bg-slate-50 rounded-xl outline-none border focus:border-indigo-400" />
                    <select value={newGame.source} onChange={e=>setNewGame({...newGame, source: e.target.value})} className="w-full p-4 bg-slate-50 rounded-xl outline-none border">
                      <option>Kahoot!</option><option>Blooket</option><option>Quizizz</option>
                    </select>
                    <input type="url" required value={newGame.url} onChange={e=>setNewGame({...newGame, url: e.target.value})} placeholder="URL Link" className="w-full p-4 bg-slate-50 rounded-xl outline-none border focus:border-indigo-400" />
                    <button type="submit" className="w-full bg-indigo-600 text-white font-black py-4 rounded-xl">ĐĂNG BÀI</button>
                  </form>
                  <div className="lg:col-span-2 grid md:grid-cols-2 gap-4">
                    {games.map(game => (
                      <div key={game.id} className={`p-8 rounded-3xl text-white shadow-lg ${game.color}`}>
                        <span className="text-[10px] font-black uppercase opacity-60">{game.source}</span>
                        <h4 className="text-xl font-black mt-2">{game.title}</h4>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* MODAL GIAO BÀI */}
      {assigningRoadmap && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black text-center mb-6">Giao: {assigningRoadmap.title}</h3>
            <div className="space-y-2 mb-8 max-h-60 overflow-y-auto pr-2">
              {students.map(s => (
                <label key={s.id} className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all ${selectedStudents.includes(s.id) ? 'border-indigo-500 bg-indigo-50' : 'bg-slate-50 border-slate-50'}`}>
                  <span className="font-bold text-slate-700">{s.full_name}</span>
                  <input type="checkbox" className="w-6 h-6 accent-indigo-600" checked={selectedStudents.includes(s.id)} onChange={(e) => {
                    if (e.target.checked) setSelectedStudents([...selectedStudents, s.id]);
                    else setSelectedStudents(selectedStudents.filter(id => id !== s.id));
                  }} />
                </label>
              ))}
            </div>
            <div className="flex gap-4">
              <button onClick={()=>setAssigningRoadmap(null)} className="flex-1 font-bold text-slate-300">Hủy</button>
              <button onClick={handleFinalAssign} className="flex-[2] bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-lg">XÁC NHẬN GIAO</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW CÂU HỎI */}
      {viewingStage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-[2rem] p-8 w-full max-w-2xl shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h3 className="font-black text-slate-800 uppercase text-sm tracking-widest">Nội dung chặng: {viewingStage}</h3>
              <button onClick={() => setViewingStage(null)} className="text-slate-300 text-2xl hover:text-red-500">✖</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {previewQuestions.length === 0 ? <p className="text-center py-10 text-slate-400">Chặng này chưa có câu hỏi trong Database.</p> : previewQuestions.map((q, i) => (
                <div key={i} className="p-5 bg-slate-50 rounded-2xl border">
                  <p className="font-black text-slate-800 mb-3">{i+1}. {q.content}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt, idx) => (
                      <span key={idx} className={`p-2 rounded-lg text-[10px] font-bold text-center ${opt === q.answer ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' : 'bg-white border text-slate-400'}`}>{opt}</span>
                    ))}
                  </div>
                  <p className="mt-3 text-[9px] font-black text-indigo-400 uppercase tracking-tighter">💡 {q.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL BÁO CÁO NĂNG LỰC */}
      {viewingReport && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-[3.5rem] p-10 w-full max-w-lg shadow-2xl relative">
            <button onClick={() => setViewingReport(null)} className="absolute top-8 right-8 text-slate-300 text-2xl">✖</button>
            <h3 className="text-xl font-black text-slate-800 mb-6 border-b pb-4">Biểu đồ năng lực: {viewingReport.full_name}</h3>
            <div className="space-y-6">
              <SkillBar label="Số học" percent="85%" color="bg-indigo-500" />
              <SkillBar label="Hình học" percent="40%" color="bg-rose-400" />
              <div className="bg-indigo-50 p-6 rounded-[2rem] border border-indigo-100 italic text-[10px] font-bold text-indigo-700 leading-relaxed">
                "Hệ thống PeakMath AI nhận thấy bé đang làm rất tốt phần tính toán nhanh. Tuy nhiên phần tư duy hình học cần được củng cố thêm qua các bài tập thực hành."
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuButton({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-4 p-5 rounded-2xl font-black transition-all ${active ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-400 hover:bg-slate-50'}`}>
      <span className="text-2xl">{icon}</span><span className="text-[10px] uppercase tracking-widest">{label}</span>
    </button>
  );
}

function SkillBar({ label, percent, color }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] font-black uppercase text-slate-400 mb-2"><span>{label}</span><span>{percent}</span></div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`${color} h-full rounded-full`} style={{width: percent}}></div></div>
    </div>
  );
}