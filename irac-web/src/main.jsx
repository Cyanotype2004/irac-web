import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css' // 🌟 ต้องมีบรรทัดนี้นะครับ ระบบถึงจะดึง CSS ไปโชว์\
import axios from 'axios';

// ตั้งค่า URL หลัก ให้ดึงจาก Server จริง หรือใช้ localhost ถ้าเปิดในเครื่อง
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)