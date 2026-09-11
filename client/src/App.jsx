import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Experience from './pages/Experience'
import Projects from './pages/Projects'
import Events from './pages/Events'
import About from './pages/About'
import AdminLogin from './pages/AdminLogin'
import AdminPanel from './pages/admin/AdminPanel'

function App() {
  return (
    <div className="min-h-screen text-phosphor flex flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/deneyim" element={<Experience />} />
          <Route path="/projeler" element={<Projects />} />
          <Route path="/etkinlikler" element={<Events />} />
          <Route path="/hakkinda" element={<About />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/upload" element={<AdminPanel />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App