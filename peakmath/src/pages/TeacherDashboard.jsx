import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';

// Component Logo
const Logo = ({ className = "h-20" }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <img src="/logo.png" alt="PeakMath Logo" className="h-full object-contain" />
  </div>
);

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('library');

  // --- DỮ LIỆU CƠ BẢN ---
  const [teacher, setTeacher] = useState({ name: 'Bảo', email: '' });
  const [myClass, setMyClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [games, setGames] = useState([]);
  const [chats, setChats] = useState([]);
  
  // --- BÁO CÁO & NHẬN XÉT ---
  const [viewingReport, setViewingReport] = useState(null); 
  const [studentHistory, setStudentHistory] = useState([]); 
  const [loadingReport, setLoadingReport] = useState(false);
  const [teacherNote, setTeacherNote] = useState(''); 
  const [isSavingNote, setIsSavingNote] = useState(false);

  // --- QUẢN LÝ THƯ VIỆN & CHẶNG ---
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMountain, setNewMountain] = useState({ title: '', description: '' });
  const [isCreating, setIsCreating] = useState(false);
  
  const [stageModal, setStageModal] = useState({ isOpen: false, templateId: null, isEdit: false, stageId: null });
  const [stageForm, setStageForm] = useState({ stage_title: '', stage_order: 1 });

  const [managingQuestionsStage, setManagingQuestionsStage] = useState(null); 
  const [questionsList, setQuestionsList] = useState([]);
  const [questionForm, setQuestionForm] = useState({ content: '', optA: '', optB: '', optC: '', optD: '', answer: '', explanation: '' });
  const [isSavingQuestion, setIsSavingQuestion] = useState(false);

  // --- GIAO BÀI & XEM TRƯỚC ---
  const [viewingStage, setViewingStage] = useState(null); 
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  
  const [assigningRoadmap, setAssigningRoadmap] = useState(null); 
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [isAssigning, setIsAssigning] = useState(false);

  // --- GAME & CHAT ---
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
      setTeacher({ name: user.user_metadata?.full_name || 'Giáo viên', email: user.email });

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
      
      if (classData && currentTab !== 'students') {
          const { data: stData } = await supabase.from('students').select('*').eq('class_id', classData.id);
          setStudents(stData || []);
      }
    } finally {
      setLoading(false);
    }
  };

  // ================= TÁC VỤ BÁO CÁO & LƯU NHẬN XÉT =================
  const handleViewReport = async (student) => {
    setViewingReport(student);
    setLoadingReport(true);
    setStudentHistory([]);
    setTeacherNote(student.teacher_note || ''); 

    try {
      const { data, error } = await supabase.from('student_results').select('*').eq('student_id', student.id).order('created_at', { ascending: true });
      if (error && error.code !== '42P01') throw error;
      setStudentHistory(data || []);
    } catch (err) {
      console.error("Lỗi lấy báo cáo:", err.message);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleSaveNote = async () => {
    if (!viewingReport) return;
    setIsSavingNote(true);
    try {
      const { error } = await supabase.from('students').update({ teacher_note: teacherNote }).eq('id', viewingReport.id);
      if (error) throw error;
      alert("Đã lưu nhận xét cho phụ huynh thành công!");
      fetchData(); 
    } catch (err) {
      alert("Lỗi lưu nhận xét: " + err.message);
    } finally {
      setIsSavingNote(false);
    }
  };

  // ================= QUẢN LÝ THƯ VIỆN & CÂU HỎI =================
  const handleCreateMountain = async (e) => {
    e.preventDefault();
    if (!newMountain.title.trim()) return alert("Tên núi không được để trống!");
    setIsCreating(true);
    try {
      await supabase.from('roadmap_templates').insert([newMountain]);
      alert("Đã tạo lộ trình thành công!");
      setShowCreateModal(false); setNewMountain({ title: '', description: '' }); fetchData();
    } catch (err) { alert("Lỗi: " + err.message); } finally { setIsCreating(false); }
  };

  const handleDeleteMountain = async (id, title) => {
    if (!window.confirm(`XÓA VĨNH VIỄN lộ trình "${title}"? Mọi chặng sẽ bị xóa.`)) return;
    try { await supabase.from('roadmap_templates').delete().eq('id', id); fetchData(); } catch (err) { alert("Lỗi: " + err.message); }
  };

  const openStageModal = (templateId, existingStage = null) => {
    if (existingStage) {
      setStageModal({ isOpen: true, templateId, isEdit: true, stageId: existingStage.id });
      setStageForm({ stage_title: existingStage.stage_title, stage_order: existingStage.stage_order });
    } else {
      setStageModal({ isOpen: true, templateId, isEdit: false, stageId: null });
      setStageForm({ stage_title: '', stage_order: 1 });
    }
  };

  const handleSaveStage = async (e) => {
    e.preventDefault();
    try {
      if (stageModal.isEdit) await supabase.from('roadmap_stages').update(stageForm).eq('id', stageModal.stageId);
      else await supabase.from('roadmap_stages').insert([{ ...stageForm, template_id: stageModal.templateId }]);
      setStageModal({ isOpen: false, templateId: null, isEdit: false, stageId: null }); fetchData();
    } catch (err) { alert("Lỗi: " + err.message); }
  };

  const handleDeleteStage = async (stageId) => {
    if(!window.confirm("Xóa chặng này và toàn bộ câu hỏi bên trong?")) return;
    try { await supabase.from('roadmap_stages').delete().eq('id', stageId); fetchData(); } catch (err) { alert("Lỗi: " + err.message); }
  };

  const openQuestionsManager = async (stage) => {
    setManagingQuestionsStage(stage);
    const { data } = await supabase.from('mountain_questions').select('*').eq('stage_id', stage.id);
    setQuestionsList(data || []);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if(!questionForm.answer || ![questionForm.optA, questionForm.optB, questionForm.optC, questionForm.optD].includes(questionForm.answer)) {
      return alert("Đáp án đúng phải trùng khớp chính xác với 1 trong 4 lựa chọn (A, B, C hoặc D)!");
    }
    setIsSavingQuestion(true);
    try {
      const payload = {
        stage_id: managingQuestionsStage.id, content: questionForm.content,
        options: [questionForm.optA, questionForm.optB, questionForm.optC, questionForm.optD],
        answer: questionForm.answer, explanation: questionForm.explanation
      };
      await supabase.from('mountain_questions').insert([payload]);
      setQuestionForm({ content: '', optA: '', optB: '', optC: '', optD: '', answer: '', explanation: '' });
      openQuestionsManager(managingQuestionsStage);
    } catch (err) { alert(err.message); } finally { setIsSavingQuestion(false); }
  };

  const handleDeleteQuestion = async (qId) => {
    if(!window.confirm("Xóa câu hỏi này?")) return;
    await supabase.from('mountain_questions').delete().eq('id', qId); openQuestionsManager(managingQuestionsStage);
  };

  // ================= TÁC VỤ GIAO BÀI & XEM TRƯỚC =================
  const handleFinalAssign = async () => {
    if (selectedStudents.length === 0) return alert("Vui lòng chọn ít nhất 1 học sinh để giao bài!");
    setIsAssigning(true);
    try {
      const { error } = await supabase.from('students').update({ path_assigned: true, mountain_step: 0, assigned_roadmap_id: assigningRoadmap.id }).in('id', selectedStudents);
      if (error) throw error;
      alert(`🎉 Đã giao lộ trình thành công!`);
      setAssigningRoadmap(null); setSelectedStudents([]); fetchData();
    } catch (err) { alert("Lỗi hệ thống khi giao bài: " + err.message); } finally { setIsAssigning(false); }
  };

  const handleViewStagePreview = async (stageId, stageTitle) => {
    setViewingStage(stageTitle); setLoadingQuestions(true); setPreviewQuestions([]);
    try {
        const { data, error } = await supabase.from('mountain_questions').select('*').eq('stage_id', stageId);
        if (error) throw error;
        setPreviewQuestions(data || []);
    } catch (err) { alert("Lỗi tải câu hỏi: " + err.message); } finally { setLoadingQuestions(false); }
  };

  // ================= TÁC VỤ GAME & CHAT =================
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

  // Tính điểm trung bình để AI nhận xét
  const averageScore = studentHistory.length > 0 ? studentHistory.reduce((acc, curr) => acc + (curr.score / curr.total_questions), 0) / studentHistory.length : 0;
  let aiFeedback = "Bé chưa hoàn thành bài tập nào trên hệ thống.";
  if (studentHistory.length > 0) {
    if (averageScore >= 0.8) aiFeedback = "Tuyệt vời! Học sinh đang nắm bài rất chắc chắn.";
    else if (averageScore >= 0.5) aiFeedback = "Học sinh đang theo kịp tiến độ nhưng thỉnh thoảng vẫn nhầm lẫn.";
    else aiFeedback = "Hệ thống phát hiện học sinh đang gặp khó khăn. Giáo viên cần hỗ trợ thêm.";
  }

  return (
    <div className="min-h-screen bg-[url('/bg-math.png')] bg-cover bg-fixed bg-center bg-no-repeat flex p-4 lg:p-6 font-sans">
      <div className="absolute inset-0 bg-slate-900/5 fixed pointer-events-none z-0"></div>

      {/* ================= SIDEBAR ================= */}
      <aside className="w-72 bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-slate-300/50 border border-white flex flex-col z-10 overflow-hidden transition-all h-[calc(100vh-3rem)] sticky top-6">
        <div className="p-8 flex flex-col items-center border-b border-slate-100 bg-slate-50/50">
          <Logo className="h-16 mb-3 drop-shadow-sm" />
          <h2 className="text-3xl font-black text-slate-800 italic tracking-tighter">Peak<span className="text-blue-500">Math</span></h2>
          <p className="text-slate-400 font-bold tracking-[0.1em] uppercase text-[10px] mt-2">👨‍🏫 GIÁO VIÊN: {teacher.name}</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-2 overflow-y-auto">
          <MenuButton active={currentTab === 'students'} onClick={() => setCurrentTab('students')} icon="📊" label="Quản lý & Báo cáo" />
          <MenuButton active={currentTab === 'library'} onClick={() => setCurrentTab('library')} icon="📚" label="Thư viện Lộ trình" />
          <MenuButton active={currentTab === 'chat'} onClick={() => setCurrentTab('chat')} icon="⛺" label="Đoàn leo núi (Chat)" />
          <MenuButton active={currentTab === 'games'} onClick={() => setCurrentTab('games')} icon="🕹️" label="Trò chơi & Học liệu" />
        </nav>
        
        <div className="p-4 border-t border-slate-100">
          <button onClick={() => { supabase.auth.signOut(); navigate('/'); }} className="w-full flex items-center px-6 py-4 rounded-2xl font-bold text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all">
            <span className="mr-4 text-xl">🚪</span> Thoát
          </button>
        </div>
      </aside>

      {/* ================= CONTENT ================= */}
      <main className="flex-1 ml-6 bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-slate-300/50 border border-white flex flex-col z-10 overflow-hidden h-[calc(100vh-3rem)]">
        <header className="flex justify-between items-center p-8 border-b border-slate-100 bg-white/50">
          <div>
            <h1 className="text-2xl font-black text-slate-800 mb-1">Lớp: {myClass?.class_name || '...'}</h1>
            <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">Mã định danh: {myClass?.class_code || '...'}</p>
          </div>
          <button onClick={() => navigator.clipboard.writeText(myClass?.class_code)} className="bg-blue-50 text-blue-600 px-6 py-3 rounded-full font-bold text-sm hover:bg-blue-100 transition-colors shadow-sm">
            Copy mã lớp
          </button>
        </header>

        <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
          {loading ? ( <div className="text-center py-20 font-black text-blue-400 animate-pulse">ĐANG TẢI DỮ LIỆU...</div> ) : (
            <>
              {/* TAB 1: QUẢN LÝ HỌC SINH */}
              {currentTab === 'students' && (
                <div className="bg-slate-50/50 rounded-3xl border border-slate-100 p-6">
                  <div className="grid grid-cols-3 mb-4 px-6 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    <div>Tên học sinh</div><div className="text-center">Trạng thái</div><div className="text-right">Hành động</div>
                  </div>
                  <div className="space-y-3">
                    {students.length === 0 ? <p className="text-center text-slate-400 py-4 font-bold">Lớp chưa có học sinh nào.</p> : students.map(s => (
                      <div key={s.id} className="grid grid-cols-3 items-center bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                        <div className="flex items-center font-black text-slate-800 text-lg"><span className="mr-3 text-2xl">🧑‍🎓</span>{s.full_name}</div>
                        <div className="text-center font-bold text-sm tracking-wide">
                          {s.path_assigned ? <span className="text-emerald-500 bg-emerald-50 px-3 py-1 rounded-lg">ĐANG LEO CHẶNG {s.mountain_step + 1}</span> : <span className="text-slate-400 bg-slate-100 px-3 py-1 rounded-lg">CHƯA GIAO BÀI</span>}
                        </div>
                        <div className="text-right">
                          <button onClick={() => handleViewReport(s)} className="text-white bg-indigo-500 hover:bg-indigo-600 px-6 py-3 rounded-xl shadow-sm font-black text-xs uppercase tracking-wide transition-colors">XEM BÁO CÁO 📊</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: THƯ VIỆN LỘ TRÌNH (ĐÃ FIX CSS DANH SÁCH DỌC TRÁNH ĐÈ CHỮ) */}
              {currentTab === 'library' && (
                <div className="space-y-8">
                  <div className="flex justify-between items-center bg-white p-5 rounded-3xl border shadow-sm">
                    <p className="font-bold text-slate-500 ml-4 uppercase tracking-widest text-sm">Kho học liệu</p>
                    <button onClick={() => setShowCreateModal(true)} className="px-6 py-3 bg-indigo-500 text-white font-black rounded-xl shadow-md hover:bg-indigo-600 transition-all">➕ TẠO LỘ TRÌNH MỚI</button>
                  </div>

                  {roadmaps.length === 0 && <div className="text-center py-20 font-bold text-slate-400 border-2 border-dashed rounded-3xl">Thư viện trống. Hãy tạo lộ trình đầu tiên!</div>}

                  {roadmaps.map(mountain => (
                    <div key={mountain.id} className="bg-white p-8 rounded-[2rem] shadow-sm border flex flex-col xl:flex-row gap-8">
                      <div className="flex-1 w-full">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">🏔️ {mountain.title}</h3>
                            <p className="text-slate-500 mt-2 text-sm leading-relaxed">{mountain.description}</p>
                          </div>
                          <button onClick={() => handleDeleteMountain(mountain.id, mountain.title)} className="p-2 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 font-bold text-xs transition-colors">🗑️ Xóa lộ trình</button>
                        </div>

                        {/* Danh sách chặng dạng dọc (Flex-col) để không bị đè nút */}
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-6">
                          {mountain.roadmap_stages?.map(stage => (
                            <div key={stage.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-200">
                              <div className="font-bold text-slate-700 text-sm">
                                <span className="bg-slate-200 px-3 py-1 rounded-md text-xs mr-3">Chặng {stage.stage_order}</span>
                                {stage.stage_title}
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => openStageModal(mountain.id, stage)} className="text-[10px] font-black text-slate-500 bg-white border px-3 py-2 rounded-lg hover:text-blue-500 transition-colors">✏️ SỬA TÊN</button>
                                <button onClick={() => handleViewStagePreview(stage.id, stage.stage_title)} className="text-[10px] font-black text-slate-500 bg-white border px-3 py-2 rounded-lg hover:text-blue-500 transition-colors">👀 XEM</button>
                                <button onClick={() => openQuestionsManager(stage)} className="text-[10px] font-black text-white bg-indigo-500 px-3 py-2 rounded-lg hover:bg-indigo-600 shadow-sm shadow-indigo-200 transition-colors">🛠️ QUẢN LÝ CÂU HỎI</button>
                                <button onClick={() => handleDeleteStage(stage.id)} className="text-[10px] font-black text-red-500 bg-red-50 px-3 py-2 rounded-lg hover:bg-red-100 transition-colors">XÓA</button>
                              </div>
                            </div>
                          ))}
                          <button onClick={() => openStageModal(mountain.id)} className="p-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-bold hover:border-blue-400 hover:text-blue-500 bg-white transition-colors">
                            + Thêm chặng mới
                          </button>
                        </div>
                      </div>
                      
                      <div className="w-full xl:w-56 flex flex-col justify-end">
                        <button onClick={() => setAssigningRoadmap(mountain)} className="w-full bg-blue-500 text-white font-black py-5 rounded-[1.5rem] shadow-lg shadow-blue-200 hover:bg-blue-600 transition-all uppercase tracking-widest text-sm">GIAO BÀI CHO LỚP 🎯</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 3: CHAT */}
              {currentTab === 'chat' && (
                <div className="bg-slate-50/50 rounded-3xl flex flex-col h-full border border-slate-100 overflow-hidden">
                  <div className="flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
                    {chats.length === 0 ? <p className="text-center font-bold text-slate-400 py-10">Chưa có tin nhắn nào.</p> : chats.map(msg => (
                      <div key={msg.id} className={`flex gap-3 ${msg.sender_role === 'teacher' ? 'flex-row-reverse' : ''}`}>
                        <div className={`p-4 rounded-2xl text-sm shadow-sm ${msg.sender_role === 'teacher' ? 'bg-indigo-500 text-white rounded-tr-none shadow-indigo-200' : 'bg-white border rounded-tl-none text-slate-700'}`}>
                          <p className={`text-[10px] font-black opacity-70 mb-1 flex items-center gap-1 ${msg.sender_role === 'teacher' ? 'text-yellow-300' : ''}`}>{msg.sender_role === 'teacher' ? '👨‍🏫 GIÁO VIÊN' : msg.sender_name}</p>
                          <p className="leading-relaxed font-medium">{msg.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="p-4 bg-white border-t flex gap-2">
                    <input type="text" value={newChat} onChange={e => setNewChat(e.target.value)} className="flex-1 bg-slate-50 p-4 rounded-2xl outline-none font-bold text-slate-700 border focus:border-indigo-400" placeholder="Nhắn gì đó cho lớp..." />
                    <button type="submit" className="bg-indigo-500 text-white px-8 rounded-2xl font-black hover:bg-indigo-600 shadow-md shadow-indigo-200">GỬI</button>
                  </form>
                </div>
              )}

              {/* TAB 4: GAMES */}
              {currentTab === 'games' && (
                <div className="grid lg:grid-cols-3 gap-8">
                  <form onSubmit={handleAddGame} className="bg-white p-8 rounded-[2.5rem] border shadow-sm space-y-4 h-fit">
                    <h3 className="font-black text-slate-800 text-lg mb-2">Gắn link bài tập ngoài</h3>
                    <input type="text" required value={newGame.title} onChange={e=>setNewGame({...newGame, title: e.target.value})} placeholder="Tên bài tập" className="w-full p-4 bg-slate-50 rounded-2xl outline-none border focus:border-indigo-400 font-bold" />
                    <select value={newGame.source} onChange={e=>setNewGame({...newGame, source: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl outline-none border font-bold">
                      <option>Kahoot!</option><option>Blooket</option><option>Quizizz</option>
                    </select>
                    <input type="url" required value={newGame.url} onChange={e=>setNewGame({...newGame, url: e.target.value})} placeholder="URL Link" className="w-full p-4 bg-slate-50 rounded-2xl outline-none border focus:border-indigo-400 font-bold" />
                    <button type="submit" className="w-full bg-indigo-500 text-white font-black py-4 mt-2 rounded-2xl shadow-md hover:bg-indigo-600">ĐĂNG BÀI</button>
                  </form>
                  <div className="lg:col-span-2 grid md:grid-cols-2 gap-4 auto-rows-max">
                    {games.map(game => (
                      <div key={game.id} className={`p-8 rounded-[2rem] text-white shadow-lg ${game.color}`}>
                        <span className="text-[10px] font-black uppercase opacity-60 tracking-widest">{game.source}</span>
                        <h4 className="text-xl font-black mt-2 leading-tight">{game.title}</h4>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* ================= MODAL BÁO CÁO NĂNG LỰC CHI TIẾT (CSS THUẦN) ================= */}
      {viewingReport && (
        <div className="fixed inset-0 bg-slate-900/60 flex justify-center items-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-[3rem] w-full max-w-5xl shadow-2xl relative border flex flex-col max-h-[95vh] overflow-hidden">
            
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-800">Báo cáo học tập: <span className="text-blue-600">{viewingReport.full_name}</span></h3>
                <p className="text-slate-400 text-xs font-bold mt-1 uppercase tracking-widest">Cập nhật thời gian thực từ dữ liệu làm bài</p>
              </div>
              <button onClick={() => setViewingReport(null)} className="text-slate-300 text-3xl hover:text-red-500 transition-colors">✖</button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar">
              {loadingReport ? (
                 <div className="text-center py-20 font-black text-blue-500 animate-pulse">ĐANG TỔNG HỢP DỮ LIỆU...</div>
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
                                {/* Bẫy lỗi tên chặng rỗng */}
                                <span className="text-[10px] font-bold text-slate-400 mt-2 truncate w-full text-center" title={h.stage_title || `Chặng ${i+1}`}>C{i+1}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="h-40 flex items-center justify-center bg-slate-50 rounded-xl border-dashed border-2 text-slate-400 font-bold text-sm">Học sinh chưa hoàn thành bài tập nào.</div>
                      )}
                    </div>

                    {/* Khung Nhận xét Giáo viên */}
                    <div className="bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100 shadow-sm">
                      <h4 className="font-black text-indigo-800 mb-4 text-sm uppercase tracking-wider flex items-center gap-2">✍️ Nhận xét gửi Phụ huynh</h4>
                      <textarea 
                        value={teacherNote}
                        onChange={(e) => setTeacherNote(e.target.value)}
                        placeholder="Giáo viên nhập nhận xét đánh giá tình hình học tập của bé tại đây..."
                        className="w-full p-4 rounded-2xl bg-white border border-indigo-200 focus:border-indigo-500 outline-none text-sm font-medium text-slate-700 h-28 resize-none shadow-inner"
                      />
                      <div className="flex justify-between items-center mt-4">
                        <p className="italic text-[10px] font-bold text-indigo-500 max-w-[60%]">Gợi ý AI: {aiFeedback}</p>
                        <button 
                          onClick={handleSaveNote}
                          disabled={isSavingNote}
                          className="bg-indigo-600 text-white font-black px-6 py-3 rounded-xl shadow-md hover:bg-indigo-700 transition-colors text-xs uppercase"
                        >
                          {isSavingNote ? "Đang lưu..." : "Lưu Nhận Xét"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* CỘT PHẢI: LỊCH SỬ CHI TIẾT */}
                  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col h-full max-h-[600px]">
                    <h4 className="font-black text-slate-600 mb-4 text-sm uppercase tracking-wider flex justify-between">
                      Lịch sử làm bài chi tiết <span>{studentHistory.length} bài</span>
                    </h4>
                    
                    <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
                      {studentHistory.length === 0 ? (
                        <p className="text-center text-slate-400 font-bold py-10">Học sinh chưa hoàn thành bài tập nào.</p>
                      ) : (
                        studentHistory.map((history, idx) => (
                          <div key={idx} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col gap-3 hover:border-blue-200 transition-colors">
                            <div className="flex justify-between items-start">
                              {/* Bẫy lỗi stage_title rỗng */}
                              <span className="font-bold text-slate-800">{history.stage_title || `Bài số ${idx+1}`}</span>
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
                            <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                              <span>⏱️ Thời gian: {Math.floor(history.time_spent / 60)}p {history.time_spent % 60}s</span>
                              <span>📅 {new Date(history.created_at).toLocaleDateString('vi-VN')}</span>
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

      {/* ================= CÁC MODAL QUẢN LÝ (TẠO, GIAO BÀI, PREVIEW) ================= */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex justify-center items-center z-50 p-4">
          <form onSubmit={handleCreateMountain} className="bg-white p-8 rounded-3xl w-full max-w-md shadow-2xl border border-white">
            <h3 className="font-black text-2xl mb-6 text-slate-800 text-center">Tạo Lộ trình mới</h3>
            <input required placeholder="Tên lộ trình (VD: Đỉnh núi Số học)..." value={newMountain.title} onChange={e=>setNewMountain({...newMountain, title: e.target.value})} className="w-full p-4 border rounded-xl mb-4 bg-slate-50 focus:border-indigo-400 outline-none font-bold text-slate-700" />
            <textarea placeholder="Mô tả mục tiêu..." value={newMountain.description} onChange={e=>setNewMountain({...newMountain, description: e.target.value})} className="w-full p-4 border rounded-xl mb-6 bg-slate-50 focus:border-indigo-400 outline-none font-medium h-24 resize-none" />
            <div className="flex gap-3">
              <button type="button" onClick={()=>setShowCreateModal(false)} className="flex-1 py-4 bg-slate-100 font-bold text-slate-500 rounded-xl hover:bg-slate-200">Hủy</button>
              <button type="submit" disabled={isCreating} className="flex-1 py-4 bg-indigo-600 text-white font-black rounded-xl hover:bg-indigo-700 shadow-md">{isCreating ? "ĐANG TẠO..." : "TẠO MỚI"}</button>
            </div>
          </form>
        </div>
      )}

      {stageModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex justify-center items-center z-[60] p-4">
          <form onSubmit={handleSaveStage} className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl">
            <h3 className="font-black text-xl mb-4 text-slate-800 text-center">{stageModal.isEdit ? "Sửa tên chặng" : "Thêm chặng mới"}</h3>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Tên chặng</label>
            <input required value={stageForm.stage_title} onChange={e=>setStageForm({...stageForm, stage_title: e.target.value})} className="w-full p-3 border rounded-xl mb-4 bg-slate-50 mt-1 font-bold outline-none focus:border-indigo-400" />
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Thứ tự hiển thị (1, 2, 3...)</label>
            <input type="number" required value={stageForm.stage_order} onChange={e=>setStageForm({...stageForm, stage_order: e.target.value})} className="w-full p-3 border rounded-xl mb-6 bg-slate-50 mt-1 font-bold outline-none focus:border-indigo-400" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setStageModal({isOpen: false})} className="flex-1 py-3 bg-slate-100 font-bold rounded-xl text-slate-500 hover:bg-slate-200">Hủy</button>
              <button type="submit" className="flex-1 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700">LƯU CHẶNG</button>
            </div>
          </form>
        </div>
      )}

      {managingQuestionsStage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-slate-50 rounded-[2rem] w-full max-w-6xl shadow-2xl flex flex-col max-h-[95vh] overflow-hidden border border-white">
            <div className="p-6 bg-white border-b flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-800">Quản lý câu hỏi</h3>
                <p className="text-indigo-600 font-bold text-sm mt-1 uppercase tracking-widest">{managingQuestionsStage.stage_title}</p>
              </div>
              <button onClick={() => setManagingQuestionsStage(null)} className="text-slate-400 text-3xl hover:text-red-500">✖</button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 flex flex-col lg:flex-row gap-8 custom-scrollbar">
              <form onSubmit={handleSaveQuestion} className="w-full lg:w-1/3 bg-white p-8 rounded-[2rem] shadow-sm border h-fit space-y-4">
                <h4 className="font-black text-slate-800 mb-2 uppercase tracking-wide border-b pb-4">Thêm câu hỏi mới</h4>
                <textarea required placeholder="Nội dung câu hỏi..." value={questionForm.content} onChange={e=>setQuestionForm({...questionForm, content: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl border focus:border-indigo-400 font-bold text-sm h-32 resize-none outline-none" />
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="Đ.án A" value={questionForm.optA} onChange={e=>setQuestionForm({...questionForm, optA: e.target.value})} className="p-3 bg-slate-50 rounded-xl border font-bold text-sm focus:border-indigo-400 outline-none" />
                  <input required placeholder="Đ.án B" value={questionForm.optB} onChange={e=>setQuestionForm({...questionForm, optB: e.target.value})} className="p-3 bg-slate-50 rounded-xl border font-bold text-sm focus:border-indigo-400 outline-none" />
                  <input required placeholder="Đ.án C" value={questionForm.optC} onChange={e=>setQuestionForm({...questionForm, optC: e.target.value})} className="p-3 bg-slate-50 rounded-xl border font-bold text-sm focus:border-indigo-400 outline-none" />
                  <input required placeholder="Đ.án D" value={questionForm.optD} onChange={e=>setQuestionForm({...questionForm, optD: e.target.value})} className="p-3 bg-slate-50 rounded-xl border font-bold text-sm focus:border-indigo-400 outline-none" />
                </div>
                <input required placeholder="Nhập CHÍNH XÁC đáp án đúng (VD copy text của A)" value={questionForm.answer} onChange={e=>setQuestionForm({...questionForm, answer: e.target.value})} className="w-full p-4 bg-emerald-50 text-emerald-700 font-black rounded-2xl border border-emerald-200 text-sm outline-none focus:ring-2 ring-emerald-300" />
                <textarea placeholder="Giải thích vì sao đúng..." value={questionForm.explanation} onChange={e=>setQuestionForm({...questionForm, explanation: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl border font-medium text-sm h-24 resize-none outline-none focus:border-indigo-400" />
                <button type="submit" disabled={isSavingQuestion} className="w-full py-4 mt-2 bg-indigo-600 text-white font-black rounded-2xl hover:bg-indigo-700 shadow-md transition-all">{isSavingQuestion ? "Đang lưu..." : "LƯU CÂU HỎI 💾"}</button>
              </form>

              <div className="flex-1 space-y-4 pr-2">
                {questionsList.length === 0 && <div className="text-center py-20 text-slate-400 font-bold border-2 border-dashed rounded-3xl">Chặng này chưa có câu hỏi nào.</div>}
                {questionsList.map((q, i) => (
                  <div key={q.id} className="bg-white p-6 rounded-3xl border shadow-sm relative overflow-hidden group">
                    <button onClick={() => handleDeleteQuestion(q.id)} className="absolute top-4 right-4 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white px-3 py-1 rounded-lg font-black text-xs transition-colors opacity-0 group-hover:opacity-100">XÓA</button>
                    <p className="font-black text-slate-800 pr-16 mb-4 text-lg"><span className="text-indigo-500 mr-1">Câu {i+1}:</span> {q.content}</p>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {q.options.map((o, idx) => (
                        <div key={idx} className={`p-3 rounded-xl text-sm font-bold border ${o === q.answer ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                          <span className="mr-2 opacity-50">{['A', 'B', 'C', 'D'][idx]}.</span>{o} {o === q.answer && '✅'}
                        </div>
                      ))}
                    </div>
                    {q.explanation && <p className="text-sm text-indigo-700 bg-indigo-50 p-4 rounded-2xl italic font-medium">💡 Giải thích: {q.explanation}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {assigningRoadmap && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl border border-white">
            <h3 className="text-2xl font-black text-slate-800 text-center mb-2">Giao Lộ Trình</h3>
            <p className="text-center text-indigo-500 font-bold mb-8 uppercase tracking-widest text-sm">{assigningRoadmap.title}</p>
            <div className="bg-slate-50 rounded-2xl border p-4 mb-8">
                <div className="flex justify-between items-center mb-4 px-2">
                    <span className="text-xs font-black text-slate-500 uppercase">Danh sách học sinh</span>
                    <button onClick={() => setSelectedStudents(selectedStudents.length === students.length ? [] : students.map(s => s.id))} className="text-xs font-bold text-indigo-600 hover:underline">{selectedStudents.length === students.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}</button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {students.map(s => (
                    <label key={s.id} className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedStudents.includes(s.id) ? 'border-indigo-500 bg-indigo-50/50' : 'bg-white border-transparent hover:border-slate-200'}`}>
                      <span className="font-bold text-slate-700">🧑‍🎓 {s.full_name}</span>
                      <input type="checkbox" className="w-5 h-5 accent-indigo-600" checked={selectedStudents.includes(s.id)} onChange={(e) => {
                          if (e.target.checked) setSelectedStudents([...selectedStudents, s.id]);
                          else setSelectedStudents(selectedStudents.filter(id => id !== s.id));
                      }} />
                    </label>
                ))}
                </div>
            </div>
            <div className="flex gap-4">
              <button disabled={isAssigning} onClick={()=>setAssigningRoadmap(null)} className="flex-1 font-bold text-slate-500 hover:bg-slate-100 rounded-2xl">Hủy Bỏ</button>
              <button disabled={isAssigning} onClick={handleFinalAssign} className="flex-[2] bg-indigo-500 text-white font-black py-4 rounded-2xl shadow-lg hover:bg-indigo-600">{isAssigning ? "ĐANG XỬ LÝ..." : "XÁC NHẬN GIAO 🚀"}</button>
            </div>
          </div>
        </div>
      )}

      {viewingStage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-4xl shadow-2xl max-h-[90vh] flex flex-col border border-white">
            <div className="flex justify-between items-center mb-6 border-b pb-6 px-2">
              <div>
                  <h3 className="font-black uppercase text-sm tracking-widest text-indigo-500 mb-1">XEM TRƯỚC NỘI DUNG</h3>
                  <h2 className="text-2xl font-black text-slate-800">{viewingStage}</h2>
              </div>
              <button onClick={() => setViewingStage(null)} className="text-slate-300 text-3xl hover:text-red-500 transition-colors">✖</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-6 pr-4 custom-scrollbar">
              {loadingQuestions ? ( <p className="text-center py-10 font-bold text-indigo-400 animate-pulse">Đang tải câu hỏi...</p> ) : previewQuestions.length === 0 ? ( <p className="text-center py-10 font-bold text-slate-400 border-2 border-dashed rounded-3xl">Chưa có dữ liệu câu hỏi.</p> ) : previewQuestions.map((q, i) => (
                <div key={i} className="p-8 bg-slate-50 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-2 h-full bg-indigo-400"></div>
                  <p className="font-black text-slate-800 mb-6 text-xl leading-relaxed"><span className="text-indigo-400 mr-2">Câu {i+1}:</span> {q.content}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {q.options.map((opt, idx) => (
                      <div key={idx} className={`p-4 rounded-xl text-sm font-bold border-2 transition-all ${opt === q.answer ? 'bg-emerald-50 border-emerald-400 text-emerald-700' : 'bg-white border-slate-200 text-slate-500'}`}>
                          <span className="mr-2">{['A', 'B', 'C', 'D'][idx]}.</span> {opt} {opt === q.answer && <span className="float-right">✅</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                      <div className="mt-4 bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100">
                          <p className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-2">💡 Giải thích</p>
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

function MenuButton({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center px-6 py-4 rounded-[1.5rem] font-bold transition-all ${
      active ? 'bg-blue-500 text-white shadow-md shadow-blue-200' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
    }`}>
      <span className="mr-4 text-xl">{icon}</span>
      <span className="text-[11px] uppercase tracking-widest">{label}</span>
    </button>
  );
}