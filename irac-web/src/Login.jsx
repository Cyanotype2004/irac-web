import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Login() {
  const [isRegistering, setIsRegistering] = useState(false); // สวิตช์สลับหน้า ล็อกอิน/สมัคร
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(''); // เพิ่มฟิลด์ชื่อ-สกุล สำหรับตอนสมัคร
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  // ฟังก์ชันจัดการ เข้าสู่ระบบ
  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    try {
      const response = await axios.post('http://localhost:3000/api/login', { username, password });
      if (response.data.success) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  // ฟังก์ชันจัดการ สมัครสมาชิก
  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    try {
      const response = await axios.post('http://localhost:3000/api/register', { 
        username, 
        password, 
        full_name: fullName 
      });
      if (response.data.success) {
        setSuccessMsg('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
        setIsRegistering(false); // สลับกลับไปหน้าล็อกอิน
        setPassword(''); // เคลียร์รหัสผ่านทิ้งเพื่อความปลอดภัย
      }
    } catch (err) {
      setError(err.response?.data?.message || 'เกิดข้อผิดพลาดในการสมัครสมาชิก');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 font-sans">
      <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 w-full max-w-md">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mb-4 font-bold text-2xl">
            🌿
          </div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Smart IRAC</h2>
          <p className="text-sm text-gray-500 mt-1">
            {isRegistering ? 'สร้างบัญชีผู้ใช้ใหม่' : 'เข้าสู่ระบบเพื่อจัดการข้อมูล'}
          </p>
        </div>
        
        {/* กล่องข้อความแจ้งเตือน Error / Success */}
        {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm text-center border border-red-100">{error}</div>}
        {successMsg && <div className="bg-emerald-50 text-emerald-600 px-4 py-3 rounded-lg mb-4 text-sm text-center border border-emerald-100">{successMsg}</div>}

        <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
          
          {/* ช่องชื่อ-สกุล จะโชว์เฉพาะตอนสมัครสมาชิก */}
          {isRegistering && (
            <div>
              <label className="block text-gray-600 text-sm font-medium mb-1">ชื่อ-นามสกุล (ที่แสดงในระบบ)</label>
              <input 
                type="text" 
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
                value={fullName} onChange={(e) => setFullName(e.target.value)} required={isRegistering} placeholder="เช่น สมชาย ใจดี"
              />
            </div>
          )}

          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">ชื่อผู้ใช้ (Username)</label>
            <input 
              type="text" 
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
              value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="ตั้งชื่อผู้ใช้ภาษาอังกฤษ"
            />
          </div>

          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">รหัสผ่าน</label>
            <input 
              type="password" 
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
              value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••"
            />
          </div>

          <button type="submit" className="w-full bg-gray-900 text-white font-medium py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors mt-2 shadow-sm">
            {isRegistering ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* ปุ่มสลับโหมด */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            {isRegistering ? 'มีบัญชีอยู่แล้ว?' : 'ยังไม่มีบัญชี?'} 
            <button 
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError(''); setSuccessMsg(''); setPassword('');
              }}
              className="ml-1 text-emerald-600 font-bold hover:underline focus:outline-none"
            >
              {isRegistering ? 'เข้าสู่ระบบเลย' : 'สมัครสมาชิก'}
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}