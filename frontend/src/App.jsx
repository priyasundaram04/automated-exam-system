import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Welcome          from "./pages/Welcome";
import Login            from "./pages/Login";
import Register         from "./pages/Register";
import AdminDashboard   from "./pages/AdminDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StaffDashboard   from "./pages/StaffDashboard";
import FeedbackForm     from "./pages/FeedbackForm";
import FeedbackAnalytics from "./pages/FeedbackAnalytics";
import DatabaseView     from "./pages/DatabaseView";

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/"         element={<Welcome />} />
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/feedback" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <FeedbackAnalytics />
          </ProtectedRoute>
        } />

        <Route path="/admin/database" element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <DatabaseView />
          </ProtectedRoute>
        } />

        {/* Student */}
        <Route path="/student" element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        } />
        <Route path="/feedback" element={
          <ProtectedRoute allowedRoles={["student"]}>
            <FeedbackForm />
          </ProtectedRoute>
        } />

        {/* Staff */}
        <Route path="/staff" element={
          <ProtectedRoute allowedRoles={["staff"]}>
            <StaffDashboard />
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;