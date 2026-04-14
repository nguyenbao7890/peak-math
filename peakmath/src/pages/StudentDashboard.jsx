import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';

// Component Logo dùng chung
const Logo = ({ className = "h-16" }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <img src="/logo.png" alt="PeakMath Logo" className="h-full object-contain drop-shadow-md" />
  </div>
);

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('map'); // 'map', 'chat', 'games'
  
  // Dữ liệu cốt lõi
  const [student, setStudent] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [stages, setStages] = useState([]);
  
  // Trạng thái chơi game
  const [playingStage, setPlayingStage] = useState(null);
  const [questions, setQuestions] = useState([]);

  // Dữ liệu Chat & Game
  const [chats, setChats] = useState([]);
  const [newChat, setNewChat] = useState('');
  const [games, setGames] = useState([]);

  useEffect(() => {
    fetchStudentData();
  }, [currentTab]);

  const fetchStudentData = async () => {
    setLoading(true);
    try {
      const studentData = JSON.parse(localStorage.getItem('peakmath_student'));
      if (!studentData) { navigate('/'); return; }

      // Lấy dữ liệu học sinh mới nhất
      const { data: freshStudent, error: stError } = await supabase
        .from('students')
        .select('*')
        .eq('id', studentData.id)
        .single();
      
      if (stError) throw stError;
      setStudent(freshStudent);

      // TAB: BẢN ĐỒ
      if (currentTab === 'map' && freshStudent.assigned_roadmap_id) {
        const { data: mapData } = await supabase.from('roadmap_templates').select('*').eq('id', freshStudent.assigned_roadmap_id).single();
        setRoadmap(mapData);

        const { data: stagesData } = await supabase.from('roadmap_stages').select('*').eq('template_id', freshStudent.assigned_roadmap_id).order('stage_order', { ascending: true });
        setStages(stagesData || []);
      }
      // TAB: CHAT
      else if (currentTab === 'chat') {
        const { data } = await supabase.from('team_chats').select('*').order('created_at', { ascending: true });
        setChats(data || []);
      }
      // TAB: GAME
      else if (currentTab === 'games') {
        const { data } = await supabase.from('game_links').select('*').order('created_at', { ascending: false });
        setGames(data || []);
      }

    } catch (err) {
      console.error(err);
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- LOGIC LÀM BÀI (QUIZ) ---
  const startStage = async (stage) => {
    setPlayingStage(stage);
    setQuestions([]);
    try {
      const { data, error } = await supabase.from('mountain_questions').select('*').eq('stage_id', stage.id);
      if (error) throw error;
      setQuestions(data || []);
    } catch (err) {
      alert("Lỗi tải câu hỏi: " + err.message);
      setPlayingStage(null);
    }
  };

  const handleCompleteStage = async (score, totalQuestions, timeSpent) => {
    try {
      await supabase.from('student_results').insert([{
        student_id: student.id, stage_title: playingStage.stage_title, score, total_questions: totalQuestions, time_spent: timeSpent
      }]);

      const nextStep = student.mountain_step + 1;
      await supabase.from('students').update({ mountain_step: nextStep }).eq('id', student.id);

      alert(`🎉 Tuyệt vời! Bạn đã hoàn thành chặng với ${score}/${totalQuestions} câu đúng!`);
      setPlayingStage(null);
      fetchStudentData(); // Load lại bản đồ để mở chặng tiếp
    } catch (err) {
      alert("Lỗi lưu kết quả: " + err.message);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!newChat.trim()) return;
    await supabase.from('team_chats').insert([{ sender_name: student.full_name, sender_role: 'student', message: newChat }]);
    setNewChat(''); fetchStudentData();
  };

  const handleLogout = () => {
    localStorage.removeItem('peakmath_student');
    navigate('/');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-sky-50 font-black text-blue-500 text-2xl animate-pulse">ĐANG TẢI DỮ LIỆU...</div>;

  // HIỂN THỊ MÀN HÌNH CHƠI QUIZ (Nếu đang chơi thì ẩn Sidebar đi cho tập trung)
  if (playingStage) {
    return <QuizEngine stageTitle={playingStage.stage_title} questions={questions} onComplete={handleCompleteStage} onBack={() => setPlayingStage(null)} />;
  }

  // MÀN HÌNH CHÍNH
  return (
    <div className="min-h-screen bg-[url('/bg-math.png')] bg-cover bg-fixed bg-center bg-no-repeat flex p-4 lg:p-6 font-sans">
      <div className="absolute inset-0 bg-sky-900/10 fixed pointer-events-none z-0"></div>

      {/* ================= SIDEBAR ================= */}
      <aside className="w-72 bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-sky-200/50 border border-white flex flex-col z-10 overflow-hidden transition-all h-[calc(100vh-3rem)] sticky top-6">
        <div className="p-8 flex flex-col items-center border-b border-slate-100 bg-slate-50/50">
          <Logo className="h-16 mb-3 drop-shadow-sm" />
          <h2 className="text-3xl font-black text-slate-800 italic tracking-tighter">Peak<span className="text-blue-500">Math</span></h2>
          <div className="mt-4 bg-blue-50 py-2 px-4 rounded-xl border border-blue-100 text-center">
            <p className="text-blue-600 font-black uppercase text-[10px] tracking-widest mb-1">Học sinh</p>
            <p className="text-slate-800 font-bold">{student?.full_name}</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-2 overflow-y-auto">
          <MenuButton active={currentTab === 'map'} onClick={() => setCurrentTab('map')} icon="🗺️" label="Bản Đồ Của Tôi" />
          <MenuButton active={currentTab === 'chat'} onClick={() => setCurrentTab('chat')} icon="⛺" label="Đoàn Leo Núi" />
          <MenuButton active={currentTab === 'games'} onClick={() => setCurrentTab('games')} icon="🕹️" label="Giải Trí Nhanh" />
        </nav>
        
        <div className="p-4 border-t border-slate-100">
          <button onClick={handleLogout} className="w-full flex items-center px-6 py-4 rounded-2xl font-bold text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all">
            <span className="mr-4 text-xl">🚪</span> Rời khỏi Trại
          </button>
        </div>
      </aside>

      {/* ================= CONTENT CHÍNH ================= */}
      <main className="flex-1 ml-6 bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-sky-200/50 border border-white flex flex-col z-10 overflow-hidden h-[calc(100vh-3rem)]">
        
        <div className="flex-1 p-8 lg:p-10 overflow-y-auto custom-scrollbar">
          
          {/* TAB 1: BẢN ĐỒ LEO NÚI */}
          {currentTab === 'map' && (
            <div className="w-full max-w-4xl mx-auto mt-4">
              {!student?.path_assigned || !roadmap ? (
                <div className="bg-slate-50 p-10 rounded-[3rem] text-center border-2 border-dashed border-slate-200">
                  <span className="text-6xl mb-6 block">🏕️</span>
                  <h2 className="text-2xl font-black text-slate-800 mb-2">Bạn đang nghỉ ngơi ở Trạm Trại</h2>
                  <p className="text-slate-500 font-medium">Giáo viên của bạn chưa giao lộ trình nào mới. Hãy chờ thông báo nhé!</p>
                </div>
              ) : (
                <>
                  <div className="text-center mb-12">
                    <span className="text-5xl mb-4 block drop-shadow-md">🏔️</span>
                    <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">{roadmap.title}</h2>
                    <p className="text-slate-500 mt-3 font-medium bg-slate-50 inline-block px-6 py-2 rounded-full border border-slate-100">{roadmap.description}</p>
                  </div>

                  <div className="space-y-6 relative px-4">
                    <div className="absolute top-10 bottom-10 left-[44px] md:left-[54px] w-1.5 bg-blue-100 rounded-full z-0"></div>

                    {stages.length === 0 && <p className="text-center text-slate-400 font-bold italic">Ngọn núi này chưa có chặng nào.</p>}

                    {stages.map((stage, index) => {
                      const isCompleted = index < student.mountain_step;
                      const isCurrent = index === student.mountain_step;

                      return (
                        <div key={stage.id} className={`relative z-10 flex items-center gap-6 p-6 rounded-3xl border-2 transition-all duration-300 ${
                          isCompleted ? 'bg-emerald-50/80 border-emerald-100 opacity-80' : 
                          isCurrent ? 'bg-white border-blue-400 shadow-xl shadow-blue-100/50 transform scale-[1.02]' : 
                          'bg-slate-50 border-slate-100 opacity-50 grayscale'
                        }`}>
                          
                          <div className={`w-14 h-14 md:w-20 md:h-20 shrink-0 rounded-full flex items-center justify-center text-2xl md:text-3xl shadow-inner border-4 transition-all ${
                            isCompleted ? 'bg-emerald-400 border-emerald-100 shadow-emerald-200 text-white' : 
                            isCurrent ? 'bg-blue-500 border-blue-100 shadow-blue-200 animate-bounce text-white' : 
                            'bg-slate-300 border-slate-50 text-slate-400'
                          }`}>
                            {isCompleted ? '✅' : isCurrent ? '🧗' : '🔒'}
                          </div>

                          <div className="flex-1">
                            <p className={`text-xs font-black uppercase tracking-widest mb-1 ${isCompleted ? 'text-emerald-600' : isCurrent ? 'text-blue-500' : 'text-slate-400'}`}>
                              CHẶNG {stage.stage_order}
                            </p>
                            <h3 className={`text-xl font-black ${isCurrent ? 'text-slate-800' : 'text-slate-600'}`}>
                              {stage.stage_title}
                            </h3>
                          </div>

                          {isCurrent && (
                            <button onClick={() => startStage(stage)} className="px-8 py-5 bg-blue-500 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-600 active:scale-95 transition-all uppercase tracking-wide text-sm shrink-0">
                              BẮT ĐẦU 🚀
                            </button>
                          )}
                          {isCompleted && <span className="font-black text-emerald-500 text-sm bg-emerald-100 px-4 py-2 rounded-xl hidden md:block">ĐÃ QUA</span>}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: ĐOÀN LEO NÚI (CHAT) */}
          {currentTab === 'chat' && (
            <div className="flex flex-col h-full bg-slate-50/50 rounded-[2.5rem] border border-slate-100 overflow-hidden">
              <div className="bg-white p-6 border-b border-slate-100 text-center">
                <h3 className="font-black text-slate-800 text-xl">⛺ Trạm Nghỉ Chân</h3>
                <p className="text-xs text-slate-400 font-bold mt-1">Trò chuyện cùng các bạn và giáo viên trong đoàn</p>
              </div>
              <div className="flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
                {chats.length === 0 ? <p className="text-center text-slate-400 font-bold py-10">Chưa có tin nhắn nào. Hãy gửi lời chào nhé!</p> : chats.map(msg => {
                  const isMe = msg.sender_name === student?.full_name;
                  const isTeacher = msg.sender_role === 'teacher';
                  
                  return (
                    <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                      <div className={`p-4 rounded-2xl text-sm max-w-[70%] shadow-sm ${
                        isTeacher ? 'bg-indigo-500 text-white rounded-tl-none border-indigo-600' : 
                        isMe ? 'bg-blue-500 text-white rounded-tr-none' : 
                        'bg-white border border-slate-200 rounded-tl-none text-slate-700'
                      }`}>
                        <p className={`text-[10px] font-black opacity-70 mb-1 flex items-center gap-1 ${isTeacher ? 'text-yellow-300' : ''}`}>
                          {isTeacher ? '👨‍🏫 GIÁO VIÊN' : msg.sender_name}
                        </p>
                        <p className="leading-relaxed font-medium">{msg.message}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={handleSendChat} className="p-4 bg-white border-t border-slate-100 flex gap-2">
                <input type="text" value={newChat} onChange={e => setNewChat(e.target.value)} className="flex-1 bg-slate-50 p-4 rounded-2xl outline-none font-bold text-slate-700 placeholder-slate-400 border border-slate-200 focus:border-blue-400 transition-colors" placeholder="Gửi tin nhắn cho lớp..." />
                <button type="submit" className="bg-blue-500 text-white px-8 rounded-2xl font-black shadow-md shadow-blue-200 hover:bg-blue-600 transition-colors">GỬI</button>
              </form>
            </div>
          )}

          {/* TAB 3: TRÒ CHƠI NHANH */}
          {currentTab === 'games' && (
            <div>
              <div className="text-center mb-10">
                <span className="text-5xl mb-4 block drop-shadow-md">🎮</span>
                <h2 className="text-2xl font-black text-slate-800">Khu Vui Chơi</h2>
                <p className="text-slate-500 mt-2 font-medium">Làm bài tập qua các game thú vị giáo viên chia sẻ</p>
              </div>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                {games.length === 0 ? <p className="text-slate-400 font-bold italic col-span-full text-center">Giáo viên chưa chia sẻ link trò chơi nào.</p> : games.map(game => (
                  <a key={game.id} href={game.url} target="_blank" rel="noopener noreferrer" className={`block p-8 rounded-[2rem] text-white shadow-lg shadow-slate-200 hover:-translate-y-2 transition-transform ${game.color}`}>
                    <div className="text-4xl mb-4 bg-white/20 w-16 h-16 rounded-full flex items-center justify-center">{game.icon}</div>
                    <span className="text-[10px] font-black uppercase opacity-80 tracking-widest bg-black/10 px-3 py-1 rounded-lg">{game.source}</span>
                    <h4 className="text-xl font-black mt-4 leading-tight">{game.title}</h4>
                    <p className="mt-6 text-xs font-black uppercase tracking-widest opacity-90 flex items-center gap-1">Chơi ngay <span>→</span></p>
                  </a>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

// Hàm render Nút Menu Sidebar
function MenuButton({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center px-6 py-4 rounded-[1.5rem] font-bold transition-all ${
      active ? 'bg-blue-500 text-white shadow-md shadow-blue-200' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
    }`}>
      <span className="mr-4 text-2xl drop-shadow-sm">{icon}</span>
      <span className="text-[11px] uppercase tracking-widest">{label}</span>
    </button>
  );
}

// ================= COMPONENT LÀM BÀI QUIZ (GIỮ NGUYÊN BẢN XỊN NHẤT) =================
function QuizEngine({ stageTitle, questions, onComplete, onBack }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attempts, setAttempts] = useState(0); 
  const [status, setStatus] = useState('playing'); // playing, correct, wrong, failed
  const [score, setScore] = useState(0);
  const [startTime] = useState(Date.now());

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-sky-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[3rem] shadow-xl text-center max-w-lg border border-slate-100">
          <span className="text-5xl block mb-4">🚧</span>
          <h2 className="text-2xl font-black text-slate-800 mb-2">Chặng này đang xây dựng</h2>
          <p className="text-slate-500 font-medium mb-8">Giáo viên chưa thêm câu hỏi nào vào chặng này.</p>
          <button onClick={onBack} className="bg-slate-100 text-slate-600 font-black px-8 py-4 rounded-2xl hover:bg-slate-200 transition-colors">QUAY LẠI BẢN ĐỒ</button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const maxAttempts = 3;

  const handleAnswer = (selectedOption) => {
    if (status === 'correct' || status === 'failed') return;
    if (selectedOption === currentQ.answer) {
      setStatus('correct');
      if (attempts === 0) setScore(score + 1); 
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      if (newAttempts >= maxAttempts) setStatus('failed');
      else {
        setStatus('wrong');
        setTimeout(() => setStatus('playing'), 1500); 
      }
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
      setAttempts(0); setStatus('playing');
    } else {
      const timeSpentSeconds = Math.floor((Date.now() - startTime) / 1000);
      onComplete(score, questions.length, timeSpentSeconds);
    }
  };

  return (
    <div className="min-h-screen bg-[url('/bg-math.png')] bg-cover bg-fixed bg-center bg-no-repeat flex flex-col p-4 lg:p-6">
      <div className="absolute inset-0 bg-slate-900/60 fixed pointer-events-none z-0 backdrop-blur-sm"></div>

      <div className="relative z-10 w-full max-w-4xl mx-auto mt-2 lg:mt-6">
        {/* Nút thoát khẩn cấp */}
        <button onClick={onBack} className="mb-4 text-white/70 hover:text-white font-bold text-sm tracking-widest uppercase flex items-center gap-2 transition-colors">
          <span>←</span> Bỏ cuộc & Rời đi
        </button>

        {/* HEADER QUIZ */}
        <div className="flex justify-between items-center mb-6 bg-white/95 backdrop-blur-md p-6 rounded-3xl shadow-lg border border-white">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stageTitle}</p>
            <div className="font-black text-blue-600 text-xl">CÂU HỎI {currentIndex + 1} / {questions.length}</div>
          </div>
          <div className="flex gap-2 text-3xl">
            {[1, 2, 3].map(heart => (
              <span key={heart} className={`transition-all duration-300 ${heart <= (maxAttempts - attempts) ? "text-red-500 drop-shadow-md scale-100" : "text-slate-200 grayscale scale-75 opacity-50"}`}>❤️</span>
            ))}
          </div>
        </div>

        {/* NỘI DUNG CÂU HỎI */}
        <div className="bg-white/95 backdrop-blur-xl p-8 lg:p-14 rounded-[3rem] shadow-2xl border border-white mb-6">
          <h2 className="text-2xl lg:text-3xl font-black text-slate-800 mb-10 leading-relaxed">
            {currentQ.content}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {currentQ.options.map((opt, idx) => {
              let btnClass = "bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-blue-50 active:scale-95";
              let prefixIcon = ['A', 'B', 'C', 'D'][idx] + ". ";
              
              if (status === 'correct' && opt === currentQ.answer) {
                btnClass = "bg-emerald-500 border-emerald-600 text-white shadow-lg shadow-emerald-200 ring-4 ring-emerald-100 transform scale-[1.02]";
                prefixIcon = "✅ ";
              } else if (status === 'failed' && opt === currentQ.answer) {
                btnClass = "bg-blue-500 border-blue-600 text-white shadow-lg shadow-blue-200 ring-4 ring-blue-100"; 
                prefixIcon = "👉 ";
              } else if ((status === 'correct' || status === 'failed') && opt !== currentQ.answer) {
                btnClass = "bg-slate-50 border-slate-100 text-slate-300 grayscale opacity-40"; 
              }

              return (
                <button 
                  key={idx}
                  onClick={() => handleAnswer(opt)}
                  disabled={status === 'correct' || status === 'failed' || status === 'wrong'}
                  className={`p-6 rounded-[2rem] border-2 font-bold text-lg lg:text-xl transition-all text-left flex items-start ${btnClass}`}
                >
                  <span className="mr-3 opacity-70 w-8 shrink-0">{prefixIcon}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {status === 'wrong' && (
            <div className="mt-8 p-5 bg-red-50 border-2 border-red-200 text-red-600 font-black rounded-2xl text-center animate-bounce text-sm uppercase tracking-widest">
              ❌ CHƯA CHÍNH XÁC! CÒN {maxAttempts - attempts} LẦN THỬ.
            </div>
          )}
          
          {status === 'failed' && (
            <div className="mt-8 p-5 bg-amber-50 border-2 border-amber-200 text-amber-700 font-black rounded-2xl text-center text-sm uppercase tracking-widest">
              💔 HẾT 3 LẦN THỬ! HÃY XEM ĐÁP ÁN VÀ GIẢI THÍCH NHÉ.
            </div>
          )}
        </div>

        {/* BẢNG GIẢI THÍCH */}
        {(status === 'correct' || status === 'failed') && currentQ.explanation && (
          <div className="bg-white/95 backdrop-blur-xl border border-white p-8 lg:p-10 rounded-[3rem] mb-6 shadow-2xl animate-[fadeIn_0.5s_ease-out]">
            <h3 className="font-black text-indigo-500 flex items-center gap-2 mb-4 uppercase tracking-widest text-sm bg-indigo-50 inline-flex px-4 py-2 rounded-xl">
              <span className="text-2xl">💡</span> Giải thích chi tiết
            </h3>
            <p className="text-slate-700 font-medium leading-relaxed text-lg">
              {currentQ.explanation}
            </p>
          </div>
        )}

        {/* NÚT NEXT */}
        {(status === 'correct' || status === 'failed') && (
          <button 
            onClick={handleNext}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-black text-2xl py-6 rounded-[3rem] shadow-xl shadow-blue-300/50 hover:brightness-110 active:scale-95 transition-all tracking-widest uppercase mb-10"
          >
            {currentIndex + 1 === questions.length ? "🚩 KẾT THÚC CHẶNG NÀY" : "🚀 CÂU TIẾP THEO"}
          </button>
        )}

      </div>
    </div>
  );
}