import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Experience from './pages/Experience'
import AdminLogin from './pages/AdminLogin'
import AdminUpload from './pages/AdminUpload'

function App() {
  return (
    <div className="min-h-screen text-phosphor flex flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/deneyim" element={<Experience />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/upload" element={<AdminUpload />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App