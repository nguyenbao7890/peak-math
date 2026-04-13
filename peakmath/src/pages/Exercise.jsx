import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

export default function Exercise() {
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  
  // State của trò chơi
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  
  // Trạng thái màn hình
  const [status, setStatus] = useState('playing'); // 'playing', 'gameover', 'victory'

  useEffect(() => {
    loadInitialData();
  }, [navigate]);

  const loadInitialData = async () => {
    const saved = localStorage.getItem('peakmath_student');
    if (!saved) { navigate('/'); return; }
    
    const studentData = JSON.parse(saved);
    setStudent(studentData);

    // Lấy 5 câu hỏi ngẫu nhiên từ kho cho chặng này
    const { data, error } = await supabase.from('questions').select('*').limit(5);
    if (!error && data) setQuestions(data);
  };

  // Logic đếm ngược 15s
  useEffect(() => {
    if (status !== 'playing' || questions.length === 0) return;

    if (timeLeft === 0) {
      handleAnswer(false); // Hết giờ tự động tính là sai
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, status, questions]);

  const handleAnswer = (isCorrect) => {
    if (isCorrect) {
      setScore(prev => prev + 10); // Thưởng 10 sao
    } else {
      const newLives = lives - 1;
      setLives(newLives);
      if (newLives === 0) {
        setStatus('gameover'); // Hết 3 mạng -> Rớt núi
        return;
      }
    }

    // Chuyển câu hỏi
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(prev => prev + 1);
      setTimeLeft(15); // Reset đồng hồ
    } else {
      setStatus('victory'); // Qua trọn vẹn 5 câu -> Vượt chặng
      saveProgress();
    }
  };

  const saveProgress = async () => {
    if (!student) return;
    
    // Cập nhật bước leo núi và cộng sao vào DB
    const newStars = (student.total_stars || 0) + score + 10; // +10 do câu cuối đúng
    const newStep = student.mountain_step + 1;

    await supabase
      .from('students')
      .update({ total_stars: newStars, mountain_step: newStep })
      .eq('id', student.id);

    // Cập nhật bộ nhớ tạm
    localStorage.setItem('peakmath_student', JSON.stringify({
      ...student, total_stars: newStars, mountain_step: newStep
    }));
  };

  const handleRetry = () => {
    // Reset lại từ đầu chặng
    setCurrentIdx(0);
    setTimeLeft(15);
    setLives(3);
    setScore(0);
    setStatus('playing');
  };

  if (questions.length === 0) return <div className="min-h-screen bg-emerald-600 flex items-center justify-center text-white font-black text-2xl">Đang thiết lập trạm leo núi...</div>;

  // --- GIAO DIỆN RỚT NÚI (GAME OVER) ---
  if (status === 'gameover') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center text-white">
        <div className="text-8xl mb-6 animate-bounce">🧗‍♂️💥</div>
        <h1 className="text-4xl font-black text-red-500 mb-4">Ôi không! Trượt chân rồi!</h1>
        <p className="text-slate-300 mb-8 max-w-md">Bạn đã hết trái tim bảo vệ. Đừng nản chí, các chiến binh leo núi luôn biết cách đứng lên và thử lại!</p>
        <div className="flex gap-4">
          <button onClick={() => navigate('/dashboard')} className="px-8 py-4 bg-slate-800 rounded-2xl font-bold text-slate-300 hover:bg-slate-700">Về Trạm nghỉ</button>
          <button onClick={handleRetry} className="px-8 py-4 bg-emerald-500 rounded-2xl font-black text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/50">Leo lại chặng này 🔄</button>
        </div>
      </div>
    );
  }

  // --- GIAO DIỆN VƯỢT CHẶNG (VICTORY) ---
  if (status === 'victory') {
    return (
      <div className="min-h-screen bg-emerald-500 flex flex-col items-center justify-center p-6 text-center text-white">
        <div className="text-8xl mb-6 animate-pulse">🚩</div>
        <h1 className="text-5xl font-black text-yellow-300 mb-4">Tuyệt vời!</h1>
        <p className="text-xl font-bold mb-8">Bạn đã cắm cờ thành công tại chặng {student?.mountain_step + 1}.</p>
        <div className="bg-white/20 p-6 rounded-3xl mb-8 flex gap-8">
          <div><p className="text-sm uppercase tracking-widest">Thưởng</p><p className="text-3xl font-black text-yellow-300">+{score + 10} ⭐</p></div>
          <div><p className="text-sm uppercase tracking-widest">Trái tim giữ được</p><p className="text-3xl font-black text-rose-300">{lives} ❤️</p></div>
        </div>
        <button onClick={() => navigate('/dashboard')} className="px-12 py-5 bg-white text-emerald-600 rounded-full font-black text-2xl shadow-xl hover:scale-105 transition-transform">
          ĐI TIẾP NÀO! 🚀
        </button>
      </div>
    );
  }

  // --- GIAO DIỆN CHƠI GAME (PLAYING) ---
  const q = questions[currentIdx];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-300 to-emerald-400 p-6 flex flex-col items-center font-sans relative overflow-hidden">
      
      {/* Thanh trạng thái (HUD) */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-8 bg-white/40 backdrop-blur-md p-4 rounded-3xl shadow-sm z-10">
        <div className="flex gap-2 text-3xl">
          {/* Vẽ trái tim dựa trên số mạng */}
          {[...Array(3)].map((_, i) => (
            <span key={i} className={i < lives ? "text-rose-500 animate-pulse" : "text-slate-400 opacity-30 grayscale"}>❤️</span>
          ))}
        </div>
        
        {/* Đồng hồ 15s */}
        <div className={`text-4xl font-black w-20 h-20 rounded-full border-8 flex items-center justify-center bg-white shadow-lg transition-colors
          ${timeLeft <= 5 ? 'border-red-500 text-red-500 animate-bounce' : 'border-emerald-500 text-emerald-600'}`}>
          {timeLeft}
        </div>
        
        <div className="bg-yellow-400 text-yellow-900 px-6 py-2 rounded-2xl text-xl font-black shadow-md border-b-4 border-yellow-600">
          {score} ⭐
        </div>
      </div>

      <div className="text-white font-black text-xl mb-4 bg-black/20 px-4 py-1 rounded-full z-10">
        Câu {currentIdx + 1} / 5
      </div>

      {/* Thẻ câu hỏi */}
      <div className="bg-white text-slate-800 w-full max-w-4xl rounded-[3rem] p-10 shadow-2xl mb-8 min-h-[250px] flex items-center justify-center z-10 border-b-8 border-slate-200">
        <h2 className="text-3xl md:text-4xl font-black text-center leading-snug">{q.content}</h2>
      </div>

      {/* Các nút đáp án */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl z-10">
        {q.options && q.options.map((opt, i) => (
          <button 
            key={i}
            onClick={() => handleAnswer(opt === q.answer)}
            className="p-6 rounded-3xl text-2xl font-black transition-all transform active:scale-95 text-slate-700 bg-white border-4 border-slate-100 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 shadow-md"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}