import { BrowserRouter, Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import HomePage from './pages/HomePage'
import PlaceholderPage from './pages/PlaceholderPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<PlaceholderPage />} />
          <Route path="/doctors" element={<PlaceholderPage />} />
          <Route path="/doctors/:id" element={<PlaceholderPage />} />
          <Route path="/login" element={<PlaceholderPage />} />
          <Route path="/register" element={<PlaceholderPage />} />
          <Route path="/book" element={<PlaceholderPage />} />
          <Route path="/patient/dashboard" element={<PlaceholderPage />} />
          <Route path="/patient/appointments" element={<PlaceholderPage />} />
          <Route path="/admin" element={<PlaceholderPage />} />
          <Route path="/admin/appointments" element={<PlaceholderPage />} />
          <Route path="/admin/doctors" element={<PlaceholderPage />} />
          <Route path="/admin/patients" element={<PlaceholderPage />} />
          <Route path="/admin/schedules" element={<PlaceholderPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
