import { useState } from 'react';
import { supabase } from '../services/supabase';
import { useNavigate } from 'react-router-dom';

// Component Logo dùng chung để dễ dàng quản lý kích thước
const Logo = ({ className = "h-20" }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <img 
      src="/logo.png" // Đường dẫn logo bạn đã cung cấp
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
            email, 
            password,
            options: {
              data: {
                role: signupRole, 
                full_name: email.split('@')[0], 
              }
            }
          });
          if (signUpError) throw signUpError;
          alert(`Đăng ký thành công! Giờ bạn có thể đăng nhập.`);
          setIsSignUp(false); 
        } else {
          const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
          if (authError) throw authError;

          const userRole = data.user.user_metadata?.role;
          
          if (userRole === 'admin') {
            navigate('/admin');
          } else if (userRole === 'teacher') {
            navigate('/teacher-board');
          } else {
            navigate('/parent-dashboard');
          }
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
    <div className="min-h-screen bg-sky-50 flex flex-col items-center justify-center p-4 font-sans">
      
      {/* Tab Switcher */}
      <div className="flex bg-white p-1 rounded-full shadow-md mb-8">
        <button 
          onClick={() => { setActiveTab('student'); setIsSignUp(false); setError(''); }}
          className={`px-8 py-3 rounded-full font-bold transition-all ${activeTab === 'student' ? 'bg-blue-500 text-white shadow-lg' : 'text-gray-500'}`}
        >
          🎓 Học sinh
        </button>
        <button 
          onClick={() => { setActiveTab('parent_staff'); setError(''); }}
          className={`px-8 py-3 rounded-full font-bold transition-all ${activeTab === 'parent_staff' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500'}`}
        >
          👨‍🏫 Quản lý
        </button>
      </div>

      {/* Login Card */}
      <div className="bg-white rounded-[3rem] shadow-2xl p-10 w-full max-w-sm border-t-8 border-blue-400">
        
        {/* LOGO & TITLE SECTION */}
        <div className="text-center mb-8">
          <Logo className="h-24 mb-4" /> {/* Logo xuất hiện ở đây */}
          <h2 className="text-4xl font-black text-gray-800 italic tracking-tighter">
            Peak<span className="text-blue-500">Math</span>
          </h2>
          <p className="text-slate-400 font-bold tracking-widest uppercase text-[10px] mt-2">
            Hệ sinh thái giáo dục thông minh
          </p>
        </div>
        
        {error && <div className="bg-red-50 text-red-500 p-3 rounded-xl mb-4 text-xs font-bold text-center border border-red-100">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          {activeTab === 'student' ? (
            <>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 ml-2 uppercase">Tên đăng nhập</label>
                <input type="text" placeholder="Ví dụ: nbao_2026" value={username} onChange={(e)=>setUsername(e.target.value)}
                  className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-blue-400 outline-none transition font-bold" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 ml-2 uppercase">Mã PIN bí mật</label>
                <input type="password" placeholder="● ● ● ●" maxLength={4} value={pin} onChange={(e)=>setPin(e.target.value)}
                  className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-blue-400 outline-none transition text-center text-2xl tracking-[0.5em] font-black" required />
              </div>
            </>
          ) : (
            <>
              {isSignUp && (
                <div className="flex bg-gray-100 p-1 rounded-2xl mb-4 border border-gray-200">
                  <button type="button" onClick={() => setSignupRole('parent')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${signupRole === 'parent' ? 'bg-white shadow-md text-indigo-600' : 'text-gray-400'}`}>Tôi là Phụ huynh</button>
                  <button type="button" onClick={() => setSignupRole('teacher')} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${signupRole === 'teacher' ? 'bg-white shadow-md text-indigo-600' : 'text-gray-400'}`}>Tôi là Giáo viên</button>
                </div>
              )}
              <input type="email" placeholder="Email đăng nhập" value={email} onChange={(e)=>setEmail(e.target.value)}
                className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-indigo-400 outline-none transition font-bold" required />
              <input type="password" placeholder="Mật khẩu" value={password} onChange={(e)=>setPassword(e.target.value)}
                className="w-full p-4 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-indigo-400 outline-none transition font-bold" required />
            </>
          )}

          <button disabled={loading} className={`w-full py-5 rounded-[1.5rem] text-white font-black text-lg shadow-xl transform active:scale-95 transition-all ${activeTab === 'student' ? 'bg-blue-500 hover:bg-blue-600 shadow-blue-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}`}>
            {loading ? "Đang xử lý..." : isSignUp ? "TẠO TÀI KHOẢN" : "VÀO HỌC NGAY!"}
          </button>
        </form>

        {activeTab === 'parent_staff' && (
          <div className="mt-8 text-center border-t border-slate-50 pt-6">
            <button onClick={() => { setIsSignUp(!isSignUp); setError(''); }} className="text-xs font-black text-indigo-600 hover:underline uppercase tracking-wider">
              {isSignUp ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký ngay"}
            </button>
          </div>
        )}
      </div>
      
      <p className="mt-10 text-slate-300 text-[10px] font-black uppercase tracking-[0.2em]">© 2026 PeakMath - Education Ecosystem</p>
    </div>
  );
}