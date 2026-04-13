import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import ParentDashboard from './pages/ParentDashboard';
import TeacherDashboard from './pages/TeacherDashboard'; 
import BaselineTest from './pages/BaselineTest';
import Exercise from './pages/Exercise'; 

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        
        {/* Phía Học sinh */}
        <Route path="/dashboard" element={<StudentDashboard />} />
        <Route path="/baseline" element={<BaselineTest />} />
        <Route path="/exercise" element={<Exercise />} />
        
        {/* Phía Phụ huynh */}
        <Route path="/parent-dashboard" element={<ParentDashboard />} />
        
        {/* Phía Giáo viên - Đã cập nhật URL theo ý bạn */}
        <Route path="/teacher-board" element={<TeacherDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;