import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ThemeToggle from './components/ThemeToggle';
import Home from './pages/Home';
import StudentLogin from './pages/StudentLogin';
import StudentRegister from './pages/StudentRegister';
import StudentDashboard from './pages/StudentDashboard';
import HallTicketLogin from './pages/HallTicketLogin';
import HallTicket from './pages/HallTicket';
import IdCardLogin from './pages/IdCardLogin';
import IdCard from './pages/IdCard';
import StudentResult from './pages/StudentResult';
import StudentFeeReceipt from './pages/StudentFeeReceipt';
import AdminLogin from './pages/AdminLogin';
import AdminPanel from './pages/AdminPanel';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AdminAuthProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/student-login" element={<StudentLogin />} />
              <Route path="/student-register" element={<StudentRegister />} />
              <Route path="/student-dashboard" element={<StudentDashboard />} />
              <Route path="/hall-ticket-login" element={<HallTicketLogin />} />
              <Route path="/hall-ticket" element={<HallTicket />} />
              <Route path="/id-card-login" element={<IdCardLogin />} />
              <Route path="/id-card" element={<IdCard />} />
              <Route path="/student-result" element={<StudentResult />} />
              <Route path="/student-fee" element={<StudentFeeReceipt />} />
              <Route path="/admin-login" element={<AdminLogin />} />
              <Route path="/admin-panel" element={<AdminPanel />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ThemeToggle />
          </AdminAuthProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
