import { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

export default function BaselineTest() {
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBaselineQuestions();
  }, []);

  // Đếm ngược 15s cho mỗi câu
  useEffect(() => {
    if (questions.length === 0 || isSubmitting) return;

    if (timeLeft === 0) {
      handleNext(false); // Hết giờ = Sai
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, questions, isSubmitting]);

  const fetchBaselineQuestions = async () => {
    // Lấy 20 câu hỏi đánh giá đã nạp trong DB
    const { data, error } = await supabase.from('questions').select('*').limit(20);
    if (!error && data) {
      setQuestions(data);
    }
  };

  const handleNext = (isCorrect) => {
    if (isCorrect) {
      setScore(prev => prev + 1);
    }
    
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(prev => prev + 1);
      setTimeLeft(15); // Reset thời gian cho câu mới
    } else {
      finishTest(score + (isCorrect ? 1 : 0)); // Chuyển điểm thực tế vào hàm
    }
  };

  const finishTest = async (finalScore) => {
    setIsSubmitting(true);
    const saved = localStorage.getItem('peakmath_student');
    
    if (!saved) {
      navigate('/');
      return;
    }

    const studentData = JSON.parse(saved);
    const newStars = (studentData.total_stars || 0) + (finalScore * 10); // Mỗi câu đúng 10 sao

    // Logic đánh giá trình độ:
    // Dưới 10 câu: Chân núi (Level 1)
    // Từ 10 - 15 câu: Lưng chừng (Level 2)
    // Trên 15 câu: Gần đỉnh (Level 3)
    let recommendedLevel = 1;
    if (finalScore >= 16) recommendedLevel = 3;
    else if (finalScore >= 10) recommendedLevel = 2;

    // Cập nhật lên Supabase
    const { error } = await supabase
      .from('students')
      .update({ 
        test_status: 'completed',
        total_stars: newStars,
        mountain_level: recommendedLevel
      })
      .eq('id', studentData.id);

    if (!error) {
      // Cập nhật lại bộ nhớ tạm
      const updatedStudent = { 
        ...studentData, 
        test_status: 'completed', 
        total_stars: newStars,
        mountain_level: recommendedLevel
      };
      localStorage.setItem('peakmath_student', JSON.stringify(updatedStudent));
      
      alert(`🎉 Chúc mừng! Bạn đã đúng ${finalScore}/20 câu.\n⭐ Bạn được thưởng ${finalScore * 10} Sao!\n\nHãy chờ giáo viên phân bổ lộ trình Ngọn núi cho bạn nhé.`);
      navigate('/dashboard');
    } else {
      alert("Có lỗi khi lưu kết quả: " + error.message);
      setIsSubmitting(false);
    }
  };

  if (questions.length === 0) return (
    <div className="min-h-screen bg-purple-700 flex flex-col items-center justify-center text-white font-sans">
      <div className="text-6xl mb-4 animate-bounce">⏳</div>
      <div className="text-2xl font-black">Đang chuẩn bị đấu trường...</div>
    </div>
  );

  const q = questions[currentIdx];

  return (
    <div className="min-h-screen bg-purple-700 p-8 flex flex-col items-center text-white font-sans relative overflow-hidden">
      {/* Decor nền */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle, white 2px, transparent 2px)', backgroundSize: '30px 30px' }}>
      </div>

      <div className="w-full max-w-4xl flex justify-between items-center mb-10 relative z-10">
        <div className="bg-white/20 px-6 py-2 rounded-full text-xl font-black">
          Câu {currentIdx + 1}/{questions.length}
        </div>
        
        {/* Vòng tròn đếm ngược */}
        <div className={`text-4xl font-black w-24 h-24 rounded-full border-8 flex items-center justify-center shadow-xl transition-colors duration-300
          ${timeLeft <= 5 ? 'border-red-500 text-red-400 animate-pulse bg-white' : 'border-white bg-purple-800'}`}>
          {timeLeft}
        </div>
        
        <div className="bg-yellow-400 text-yellow-900 px-6 py-2 rounded-full text-xl font-black shadow-lg">
          Điểm: {score}
        </div>
      </div>

      {/* Thẻ câu hỏi */}
      <div className="bg-white text-slate-800 w-full max-w-4xl rounded-[3rem] p-12 shadow-2xl mb-12 min-h-[300px] flex items-center justify-center relative z-10">
        <h2 className="text-4xl font-black text-center leading-snug">{q.content}</h2>
      </div>

      {/* 4 Nút đáp án (Chỉ hiện khi có options) */}
      <div className="grid grid-cols-2 gap-6 w-full max-w-4xl relative z-10">
        {q.options && q.options.map((opt, i) => (
          <button 
            key={i}
            disabled={isSubmitting}
            onClick={() => handleNext(opt === q.answer)}
            className={`p-8 rounded-[2rem] text-2xl font-black transition-all transform active:scale-95 text-white shadow-xl hover:-translate-y-1
              ${i === 0 ? 'bg-rose-500 hover:bg-rose-400 border-b-8 border-rose-700' : 
                i === 1 ? 'bg-blue-500 hover:bg-blue-400 border-b-8 border-blue-700' : 
                i === 2 ? 'bg-amber-500 hover:bg-amber-400 border-b-8 border-amber-700' : 
                'bg-emerald-500 hover:bg-emerald-400 border-b-8 border-emerald-700'}`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}