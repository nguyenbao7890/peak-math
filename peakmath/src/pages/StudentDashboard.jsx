import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState('map');

  // State cho Chat và Games
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [games, setGames] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      const saved = localStorage.getItem('peakmath_student');
      if (!saved) { navigate('/'); return; }
      
      const { data } = await supabase.from('students').select('*').eq('id', JSON.parse(saved).id).single();
      setStudent(data);
      setLoading(false);
    };
    loadData();
  }, [navigate]);

  // Lấy dữ liệu Chat và Games khi chuyển Tab
  useEffect(() => {
    if (currentTab === 'team') fetchChats();
    if (currentTab === 'games') fetchGames();
  }, [currentTab]);

  const fetchChats = async () => {
    const { data } = await supabase.from('team_chats').select('*').order('created_at', { ascending: true });
    if (data) setChatMessages(data);
  };

  const fetchGames = async () => {
    const { data } = await supabase.from('game_links').select('*').eq('is_active', true);
    if (data) setGames(data);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const { error } = await supabase.from('team_chats').insert([
      { 
        sender_name: student.full_name, 
        sender_role: 'student', 
        message: newMessage 
      }
    ]);

    if (!error) {
      setNewMessage('');
      fetchChats(); // Tải lại tin nhắn mới
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('peakmath_student');
    navigate('/');
  };

  if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold text-indigo-400">Đang tải hành trình...</div>;

  if (student.test_status === 'not_started') {
    return (
      <div className="min-h-screen bg-indigo-600 flex flex-col items-center justify-center p-6 text-white text-center">
        <div className="text-8xl mb-8">🎯</div>
        <h1 className="text-4xl font-black mb-4">Sẵn sàng chưa, {student.full_name}?</h1>
        <button onClick={() => navigate('/baseline')} className="bg-white text-indigo-600 px-12 py-5 rounded-3xl font-black text-2xl shadow-2xl hover:bg-yellow-400 active:scale-95">
          BẮT ĐẦU KIỂM TRA 🚀
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      {isSidebarOpen && <div className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>}

      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl transform transition-transform duration-300 lg:relative lg:translate-x-0 flex flex-col ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex justify-between items-center border-b border-slate-100">
          <h2 className="text-2xl font-black text-indigo-600 tracking-tight">PeakMath</h2>
          <button className="lg:hidden text-2xl" onClick={() => setIsSidebarOpen(false)}>✖️</button>
        </div>
        <div className="flex-1 p-4 space-y-2 overflow-y-auto">
          <SidebarButton active={currentTab === 'map'} onClick={() => {setCurrentTab('map'); setIsSidebarOpen(false);}} icon="🗺️" label="Bản đồ leo núi" />
          <SidebarButton active={currentTab === 'team'} onClick={() => {setCurrentTab('team'); setIsSidebarOpen(false);}} icon="🏕️" label="Đoàn leo núi" />
          <SidebarButton active={currentTab === 'games'} onClick={() => {setCurrentTab('games'); setIsSidebarOpen(false);}} icon="🎮" label="Trò chơi & Giải trí" />
        </div>
        <div className="p-4 border-t border-slate-100">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 p-4 rounded-2xl text-slate-500 font-bold hover:bg-red-50 hover:text-red-500">
            <span>🚪</span> Đăng xuất
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen relative">
        <header className="bg-white/80 backdrop-blur-md px-6 py-4 flex justify-between items-center shadow-sm z-30">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-2xl p-2 bg-slate-100 rounded-xl" onClick={() => setIsSidebarOpen(true)}>🍔</button>
            <div>
              <h1 className="text-lg font-black text-slate-800">Chào {student.full_name}!</h1>
            </div>
          </div>
          <div className="bg-yellow-100 px-4 py-2 rounded-2xl flex items-center gap-2 border-2 border-yellow-200">
            <span className="font-black text-yellow-700">{student.total_stars}</span><span>⭐</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto relative">
          
          {/* TAB 1: BẢN ĐỒ */}
          {currentTab === 'map' && (
            student.path_assigned ? <MountainView student={student} navigate={navigate} /> : 
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-sky-50">
              <div className="text-9xl mb-4 animate-bounce">⏳</div>
              <h2 className="text-3xl font-black text-slate-800 mb-3">Đang đợi Bản đồ...</h2>
              <p className="text-slate-500 max-w-md font-medium">Giáo viên đang vẽ lộ trình leo núi cho bạn. Hãy qua Đoàn leo núi giao lưu nhé!</p>
            </div>
          )}

          {/* TAB 2: ĐOÀN LEO NÚI (CHAT THẬT) */}
          {currentTab === 'team' && (
            <div className="flex flex-col h-full bg-slate-100">
              <div className="bg-white p-4 shadow-sm flex items-center gap-4 z-10">
                <div className="text-4xl bg-indigo-100 p-2 rounded-2xl">🏕️</div>
                <div>
                  <h2 className="font-black text-slate-800 text-lg">Trạm Dừng Chân</h2>
                  <p className="text-xs text-slate-500 font-bold">Nơi giao lưu của Đoàn leo núi</p>
                </div>
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                {chatMessages.map(msg => (
                  <ChatMessage 
                    key={msg.id} 
                    isMe={msg.sender_name === student.full_name} 
                    sender={msg.sender_name} 
                    avatar={msg.sender_role === 'teacher' ? '👩‍🏫' : '🧑‍🎓'} 
                    text={msg.message} 
                    isSystem={msg.sender_name === 'Hệ thống'}
                  />
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="bg-white p-4 flex gap-2 shadow-lg">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Gửi tin nhắn cho đoàn..." 
                  className="flex-1 bg-slate-100 rounded-2xl px-6 font-medium outline-none focus:ring-2 focus:ring-indigo-400" 
                />
                <button type="submit" className="text-white p-3 px-6 bg-indigo-600 font-black rounded-2xl hover:bg-indigo-700">GỬI</button>
              </form>
            </div>
          )}

          {/* TAB 3: TRÒ CHƠI (TỪ DATABASE) */}
          {currentTab === 'games' && (
            <div className="p-6 lg:p-10">
              <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">🕹️ Trò chơi & Học liệu do Giáo viên gửi</h2>
              {games.length === 0 ? (
                <p className="text-slate-400 italic">Hiện tại chưa có trò chơi nào được mở.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {games.map(game => (
                    <GameCard key={game.id} title={game.title} source={game.source} url={game.url} color={game.color} icon={game.icon} />
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function SidebarButton({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center justify-between p-4 rounded-2xl font-bold transition-all ${active ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-600 hover:bg-slate-100'}`}>
      <div className="flex items-center gap-4"><span className="text-2xl">{icon}</span><span>{label}</span></div>
    </button>
  );
}

function ChatMessage({ isMe, sender, avatar, text, isSystem }) {
  if (isSystem) return <div className="text-center text-xs font-bold text-slate-400 my-2 italic">{text}</div>;
  return (
    <div className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
      <div className="text-3xl bg-slate-200 w-10 h-10 rounded-full flex items-center justify-center">{avatar}</div>
      <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
        <span className="text-[10px] font-bold text-slate-400 mb-1 px-2">{sender}</span>
        <div className={`p-4 rounded-3xl ${isMe ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white text-slate-700 rounded-tl-sm shadow-sm'}`}>{text}</div>
      </div>
    </div>
  );
}

function GameCard({ title, source, url, color, icon }) {
  return (
    <div onClick={() => window.open(url, '_blank')} className={`p-6 rounded-[2rem] text-white shadow-lg relative overflow-hidden group cursor-pointer hover:-translate-y-2 transition-all ${color}`}>
      <div className="absolute -right-4 -top-4 text-8xl opacity-20 group-hover:scale-110 transition-transform">{icon}</div>
      <span className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">{source}</span>
      <h3 className="text-2xl font-black mt-4 mb-8 leading-tight">{title}</h3>
      <button className="bg-white text-slate-800 font-black px-6 py-3 rounded-xl shadow-md pointer-events-none">Chơi ngay ↗</button>
    </div>
  );
}

function MountainView({ student, navigate }) {
  return (
    <div className="relative min-h-full p-6 pb-32">
      <div className="absolute top-10 right-0 left-0 flex justify-center opacity-10 pointer-events-none">
        <div className="text-[25rem] font-black text-sky-600 leading-none">▲</div>
      </div>
      <div className="max-w-md mx-auto relative flex flex-col items-center gap-16 pt-10 z-10">
        {[...Array(5)].reverse().map((_, i) => {
          const step = 4 - i;
          const isCurrent = step === student.mountain_step;
          const isCompleted = step < student.mountain_step;
          return (
            <div key={step} className={`relative flex items-center transition-all duration-500 ${step % 2 === 0 ? 'translate-x-12' : '-translate-x-12'}`}>
              <button disabled={!isCurrent} onClick={() => navigate('/exercise')} className={`w-24 h-24 rounded-full border-8 flex items-center justify-center text-4xl shadow-2xl transition-all ${isCompleted ? 'bg-green-400 border-green-200 text-white cursor-default' : isCurrent ? 'bg-indigo-600 border-indigo-200 text-white scale-125 animate-bounce shadow-indigo-300' : 'bg-slate-200 border-white text-slate-400 opacity-50'}`}>
                {isCompleted ? '🚩' : step === 4 ? '🏔️' : step + 1}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}