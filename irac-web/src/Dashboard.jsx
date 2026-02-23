import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Dashboard() {
  const navigate = useNavigate();
  
  // --- States หลัก ---
  const [user, setUser] = useState(null);
  const [pests, setPests] = useState([]);
  const [selectedPest, setSelectedPest] = useState('');
  const [moaData, setMoaData] = useState({ recommended: [], forbidden: [] });
  const [history, setHistory] = useState([]);
  const [refresh, setRefresh] = useState(0);

  // --- States สำหรับ UI และ Form ---
  const [activeTab, setActiveTab] = useState('status'); // 'status' | 'history'
  const [showForm, setShowForm] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [activeIngredients, setActiveIngredients] = useState([]);
  const [selectedAi, setSelectedAi] = useState('');
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [sprayDate, setSprayDate] = useState(new Date().toISOString().split('T')[0]);

  // 1. โหลดข้อมูลผู้ใช้และรายชื่อแมลง
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      navigate('/');
      return;
    }
    setUser(JSON.parse(userData));

    axios.get('http://localhost:3000/api/pests')
      .then(res => setPests(res.data))
      .catch(err => console.error('Error fetching pests:', err));
  }, [navigate]);

  // 2. โหลดข้อมูลสถานะยาและประวัติ เมื่อมีการเลือกแมลง
  useEffect(() => {
    if (selectedPest && user) {
      axios.get(`http://localhost:3000/api/moa-status/${user.user_id}/${selectedPest}`)
        .then(res => setMoaData(res.data))
        .catch(err => console.error(err));

      axios.get(`http://localhost:3000/api/history/${user.user_id}/${selectedPest}`)
        .then(res => setHistory(res.data))
        .catch(err => console.error(err));
    } else {
      setMoaData({ recommended: [], forbidden: [] });
      setHistory([]);
    }
  }, [selectedPest, user, refresh]);

  // 3. โหลดชื่อสามัญ เมื่อผู้ใช้เลือกกลุ่มยาในฟอร์ม
  useEffect(() => {
    if (selectedGroup) {
      axios.get(`http://localhost:3000/api/active-ingredients/${selectedPest}/${selectedGroup}`)
        .then(res => setActiveIngredients(res.data))
        .catch(err => console.error(err));
    } else {
      setActiveIngredients([]);
      setSelectedAi('');
    }
  }, [selectedGroup, selectedPest]);

  // 4. โหลดยี่ห้อสินค้า เมื่อผู้ใช้เลือกชื่อสามัญ
  useEffect(() => {
    if (selectedAi) {
      axios.get(`http://localhost:3000/api/products/${selectedAi}`)
        .then(res => setProducts(res.data))
        .catch(err => console.error(err));
    } else {
      setProducts([]);
      setSelectedProduct('');
    }
  }, [selectedAi]);

  // ฟังก์ชันออกจากระบบ
  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  // ฟังก์ชันบันทึกข้อมูลการพ่นยา
  const handleSaveRecord = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/usage-history', {
        user_id: user.user_id,
        pest_id: selectedPest,
        p_id: selectedProduct,
        spray_date: sprayDate
      });
      
      setShowForm(false);
      setSelectedGroup('');
      setRefresh(prev => prev + 1); // สั่งให้ระบบดึงประวัติใหม่
      setActiveTab('history');
      alert('บันทึกข้อมูลสำเร็จ!');
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
      console.error(err);
    }
  };

  // ป้องกันการ Render ก่อนโหลด User เสร็จ
  if (!user) return null;

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden text-gray-800">
      
      {/* --- Sidebar (เมนูด้านซ้าย) --- */}
      <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col shadow-sm z-20">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mr-3 font-bold text-xl">
            🌿
          </div>
          <span className="text-xl font-bold text-gray-800">Smart IRAC</span>
        </div>
        
        <div className="flex-1 px-4 py-6">
          <div className="bg-emerald-50 text-emerald-700 px-4 py-3 rounded-xl text-sm font-bold flex items-center border border-emerald-100">
            📊 แดชบอร์ดหลัก
          </div>
        </div>

        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center px-4 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gray-800 text-white flex items-center justify-center font-bold mr-3 uppercase">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <span className="text-sm font-bold truncate">{user?.full_name || 'ผู้ใช้งาน'}</span>
          </div>
          <button 
            onClick={handleLogout} 
            className="w-full text-left px-4 py-2 text-sm text-red-600 font-bold hover:bg-red-50 rounded-lg transition"
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* --- Main Content (พื้นที่ด้านขวา) --- */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* Header (แสดงบนมือถือและคอม) */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm z-10">
          <h1 className="text-lg md:text-xl font-bold">ระบบจัดการการใช้ยา</h1>
          <button onClick={handleLogout} className="md:hidden text-sm font-bold text-red-600 bg-red-50 px-3 py-1 rounded">
            ออก
          </button>
        </header>

        {/* พื้นที่ Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-4xl mx-auto space-y-6">

            {/* กล่อง 1: เลือกศัตรูพืช */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
              <label className="block text-sm font-bold text-gray-500 mb-2 uppercase tracking-wide">
                1. เลือกศัตรูพืชเป้าหมาย
              </label>
              <select 
                className="w-full md:w-1/2 px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-medium"
                value={selectedPest}
                onChange={(e) => { 
                  setSelectedPest(e.target.value); 
                  setShowForm(false); 
                  setActiveTab('status'); 
                }}
              >
                <option value="">-- กรุณาเลือกศัตรูพืช --</option>
                {pests.map(pest => (
                  <option key={pest.pest_id} value={pest.pest_id}>
                    🐛 {pest.pest_name}
                  </option>
                ))}
              </select>
            </div>

            {/* ส่วนแสดงผลข้อมูล (จะแสดงก็ต่อเมื่อเลือกแมลงแล้ว) */}
            {selectedPest && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                
                {/* --- Tabs Header --- */}
                <div className="flex border-b border-gray-200 bg-gray-50">
                  <button 
                    onClick={() => setActiveTab('status')}
                    className={`flex-1 md:flex-none px-6 py-4 text-sm font-bold transition-colors ${
                      activeTab === 'status' 
                      ? 'bg-white text-emerald-600 border-b-2 border-emerald-600' 
                      : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    🛡️ สถานะกลุ่มยา
                  </button>
                  <button 
                    onClick={() => setActiveTab('history')}
                    className={`flex-1 md:flex-none px-6 py-4 text-sm font-bold transition-colors ${
                      activeTab === 'history' 
                      ? 'bg-white text-emerald-600 border-b-2 border-emerald-600' 
                      : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    📋 ประวัติการใช้งาน
                  </button>
                </div>

                {/* --- Tab Content 1: สถานะกลุ่มยา --- */}
                {activeTab === 'status' && (
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white">
                    
                    {/* ยาห้ามใช้ (แดง) */}
                    <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                      <div className="flex items-center mb-4">
                        <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                        <h2 className="text-md font-bold text-red-800">กลุ่มยาห้ามใช้ (ใช้ซ้ำแล้ว)</h2>
                      </div>
                      <div className="space-y-3">
                        {moaData.forbidden.length > 0 ? moaData.forbidden.map(moa => (
                          <div key={moa.g_id} className="bg-white px-4 py-3 rounded-lg border border-red-100 shadow-sm flex items-center justify-between">
                            <span className="font-bold text-red-700">กลุ่ม {moa.g_id}</span>
                            <span className="text-red-500 text-sm truncate ml-2">{moa.g_name}</span>
                          </div>
                        )) : <p className="text-gray-500 text-sm italic">ไม่มีกลุ่มยาที่ติดเงื่อนไข</p>}
                      </div>
                    </div>

                    {/* ยาแนะนำ (เขียว) */}
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                      <div className="flex items-center mb-4">
                        <div className="w-3 h-3 rounded-full bg-emerald-500 mr-2"></div>
                        <h2 className="text-md font-bold text-emerald-800">กลุ่มยาแนะนำ (ปลอดภัย)</h2>
                      </div>
                      <div className="space-y-3">
                        {moaData.recommended.length > 0 ? moaData.recommended.map(moa => (
                          <div key={moa.g_id} className="bg-white px-4 py-3 rounded-lg border border-emerald-100 shadow-sm flex items-center justify-between">
                            <span className="font-bold text-emerald-700">กลุ่ม {moa.g_id}</span>
                            <span className="text-emerald-600 text-sm truncate ml-2">{moa.g_name}</span>
                          </div>
                        )) : <p className="text-gray-500 text-sm italic">ไม่พบกลุ่มยาที่แนะนำ</p>}
                      </div>
                    </div>

                  </div>
                )}

                {/* --- Tab Content 2: ประวัติการใช้งาน & ฟอร์มบันทึก --- */}
                {activeTab === 'history' && (
                  <div className="p-6 bg-white">
                    
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                      <h2 className="text-lg font-bold text-gray-800">ประวัติการพ่นยาล่าสุด</h2>
                      <button 
                        onClick={() => setShowForm(!showForm)} 
                        className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm"
                      >
                        {showForm ? '❌ ปิดฟอร์ม' : '+ เพิ่มประวัติใหม่'}
                      </button>
                    </div>

                    {/* ฟอร์มบันทึกข้อมูล */}
                    {showForm && (
                      <form onSubmit={handleSaveRecord} className="bg-gray-50 p-5 rounded-xl border border-gray-200 mb-8">
                        <h3 className="text-md font-bold text-emerald-700 mb-4">ลงบันทึกการใช้งาน (เลือกได้เฉพาะยาที่ปลอดภัย)</h3>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          
                          <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">กลุ่มยา</label>
                            <select required className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:border-emerald-500 focus:outline-none" value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)}>
                              <option value="">-- เลือก --</option>
                              {moaData.recommended.map(moa => <option key={moa.g_id} value={moa.g_id}>กลุ่ม {moa.g_id}</option>)}
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">ชื่อสามัญ</label>
                            <select required className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:border-emerald-500 focus:outline-none" value={selectedAi} onChange={e => setSelectedAi(e.target.value)} disabled={!selectedGroup}>
                              <option value="">-- เลือก --</option>
                              {activeIngredients.map(ai => <option key={ai.c_id} value={ai.c_id}>{ai.c_name}</option>)}
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">ชื่อการค้า</label>
                            <select required className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:border-emerald-500 focus:outline-none" value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} disabled={!selectedAi}>
                              <option value="">-- เลือก --</option>
                              {products.map(p => <option key={p.p_id} value={p.p_id}>{p.p_name}</option>)}
                            </select>
                          </div>
                          
                          <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">วันที่พ่นยา</label>
                            <input type="date" required className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:border-emerald-500 focus:outline-none" value={sprayDate} onChange={e => setSprayDate(e.target.value)} />
                          </div>

                        </div>
                        <div className="mt-5 flex justify-end">
                          <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-lg text-sm font-bold shadow-sm">
                            💾 บันทึกข้อมูล
                          </button>
                        </div>
                      </form>
                    )}

                    {/* ตารางประวัติ */}
                    {history.length > 0 ? (
                      <div className="border border-gray-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-100 text-gray-600 font-bold">
                            <tr>
                              <th className="p-4 border-b border-gray-200">วันที่พ่นยา</th>
                              <th className="p-4 border-b border-gray-200">กลุ่ม MoA</th>
                              <th className="p-4 border-b border-gray-200">ยี่ห้อ (ชื่อสามัญ)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {history.map(row => (
                              <tr key={row.history_id} className="hover:bg-gray-50">
                                <td className="p-4">{new Date(row.spray_date).toLocaleDateString('th-TH')}</td>
                                <td className="p-4">
                                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gray-800 text-white">
                                    กลุ่ม {row.g_id}
                                  </span>
                                </td>
                                <td className="p-4 font-bold text-emerald-700">
                                  {row.product_name} 
                                  <span className="text-gray-500 font-normal ml-1">({row.active_ingredient})</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="py-12 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
                        <p className="text-gray-500 font-medium">ยังไม่มีประวัติการพ่นยาสำหรับแมลงชนิดนี้</p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            )}
            
          </div>
        </div>
      </main>
    </div>
  );
}