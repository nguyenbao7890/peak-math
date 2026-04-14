import { useState } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

// Component Logo
const Logo = ({ className = "h-20" }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <img 
      src="/logo.png" 
      alt="PeakMath Logo" 
      className="h-full object-contain"
    />
  </div>
);

export default function Login() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('student'); 
  const [isSignUp, setIsSignUp] = useState(false); 
  const [signupRole, setSignupRole] = useState('parent'); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (activeTab === 'parent_staff') {
        if (isSignUp) {
          const { error: signUpError } = await supabase.auth.signUp({ 
            email, password, options: { data: { role: signupRole, full_name: email.split('@')[0] } }
          });
          if (signUpError) throw signUpError;
          alert(`Đăng ký thành công! Giờ bạn có thể đăng nhập.`);
          setIsSignUp(false); 
        } else {
          const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
          if (authError) throw authError;

          const userRole = data.user.user_metadata?.role;
          if (userRole === 'admin') navigate('/admin');
          else if (userRole === 'teacher') navigate('/teacher-board');
          else navigate('/parent-dashboard');
        }
      } else {
        const { data: student, error: stError } = await supabase
          .from('students').select('*')
          .eq('username', username.toLowerCase()).eq('pin', pin).single();

        if (stError || !student) throw new Error("Tên đăng nhập hoặc mã PIN không đúng!");
        
        localStorage.setItem('peakmath_student', JSON.stringify(student));
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // Dùng ảnh nền bg-math.png, full màn hình, không lặp lại
    <div className="min-h-screen flex flex-col items-center justify-center p-4 font-sans bg-[url('/bg-math.png')] bg-cover bg-center bg-no-repeat">
      
      {/* Lớp phủ mờ xám nhẹ xíu để ảnh nền không làm lóa mắt (Tùy chọn) */}
      <div className="absolute inset-0 bg-slate-900/5"></div>

      <div className="z-10 w-full max-w-sm flex flex-col items-center">
        {/* Tab Switcher */}
        <div className="flex bg-white/90 backdrop-blur-md p-1.5 rounded-full shadow-sm mb-6 border border-white">
          <button 
            onClick={() => { setActiveTab('student'); setIsSignUp(false); setError(''); }}
            className={`px-8 py-3 rounded-full font-bold transition-colors ${
              activeTab === 'student' ? 'bg-blue-500 text-white' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Học sinh
          </button>
          <button 
            onClick={() => { setActiveTab('parent_staff'); setError(''); }}
            className={`px-8 py-3 rounded-full font-bold transition-colors ${
              activeTab === 'parent_staff' ? 'bg-indigo-500 text-white' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Quản lý
          </button>
        </div>

        {/* Main Login Card - Hơi trong suốt (bg-white/95) để thấy nền họa tiết */}
        <div className="bg-white/95 backdrop-blur-xl rounded-[2.5rem] shadow-2xl shadow-slate-300/50 border border-white p-10 w-full">
          
          {/* LOGO SECTION */}
          <div className="text-center mb-8">
            <Logo className="h-24 mb-4" />
            <h2 className="text-4xl font-black text-slate-800 italic tracking-tighter">
              Peak<span className="text-blue-500">Math</span>
            </h2>
            <p className="text-slate-400 font-bold tracking-[0.2em] uppercase text-[11px] mt-2">
              Đỉnh cao toán học
            </p>
          </div>
          
          {error && <div className="bg-red-50 text-red-500 border border-red-100 p-3 rounded-xl mb-6 text-xs font-bold text-center">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            {activeTab === 'student' ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 ml-2 uppercase tracking-wide">Tên đăng nhập</label>
                  <input type="text" placeholder="Ví dụ: nbao_2026" value={username} onChange={(e)=>setUsername(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-blue-400 focus:bg-white outline-none transition-colors font-semibold text-slate-800 placeholder-slate-400" required />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 ml-2 uppercase tracking-wide">Mã PIN bí mật</label>
                  <input type="password" placeholder="● ● ● ●" maxLength={4} value={pin} onChange={(e)=>setPin(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-blue-400 focus:bg-white outline-none transition-colors text-center text-2xl tracking-[0.5em] font-black text-slate-800 placeholder-slate-300" required />
                </div>
              </>
            ) : (
              <>
                {isSignUp && (
                  <div className="flex bg-slate-50 p-1.5 rounded-2xl mb-5 border border-slate-200">
                    <button type="button" onClick={() => setSignupRole('parent')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-colors ${signupRole === 'parent' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Phụ huynh</button>
                    <button type="button" onClick={() => setSignupRole('teacher')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-colors ${signupRole === 'teacher' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Giáo viên</button>
                  </div>
                )}
                <div className="space-y-4">
                  <input type="email" placeholder="Email đăng nhập" value={email} onChange={(e)=>setEmail(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-400 focus:bg-white outline-none transition-colors font-semibold text-slate-800 placeholder-slate-400" required />
                  <input type="password" placeholder="Mật khẩu" value={password} onChange={(e)=>setPassword(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-400 focus:bg-white outline-none transition-colors font-semibold text-slate-800 placeholder-slate-400" required />
                </div>
              </>
            )}

            <button disabled={loading} className={`w-full py-4 mt-2 rounded-2xl text-white font-bold text-lg transition-colors ${
              activeTab === 'student' ? 'bg-blue-500 hover:bg-blue-600' : 'bg-indigo-500 hover:bg-indigo-600'
            }`}>
              {loading ? "Đang xử lý..." : isSignUp ? "Tạo tài khoản" : "Vào học ngay!"}
            </button>
          </form>

          {activeTab === 'parent_staff' && (
            <div className="mt-8 text-center pt-6 border-t border-slate-100">
              <button onClick={() => { setIsSignUp(!isSignUp); setError(''); }} className="text-xs font-bold text-indigo-500 hover:text-indigo-700 transition-colors">
                {isSignUp ? "Đã có tài khoản? Đăng nhập ngay" : "Chưa có tài khoản? Đăng ký tại đây"}
              </button>
            </div>
          )}
        </div>
      </div>
      
      <p className="mt-8 text-slate-500 text-[10px] font-bold uppercase tracking-widest z-10 bg-white/50 px-4 py-1 rounded-full backdrop-blur-sm">
        © 2026 PeakMath - Education Ecosystem
      </p>
    </div>
  );
}