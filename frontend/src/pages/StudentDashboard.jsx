import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logActivity, studentGetResult, studentLogout } from '../api';
import './StudentDashboard.css';

function hasAnyMarks(result) {
  const subs = result?.subjects;
  if (!Array.isArray(subs)) return false;
  return subs.some((s) => {
    const o = s?.obtained || {};
    return ['th', 'int', 'pr', 'total'].some((k) => {
      const v = o[k];
      return typeof v === 'number' && Number.isFinite(v);
    });
  });
}

export default function StudentDashboard() {
  const { student, token, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [saved, setSaved] = useState(false);
  const [resultAvailable, setResultAvailable] = useState(false);

  useEffect(() => {
    if (!loading && !student) {
      navigate('/student-login', { replace: true });
      return;
    }
    if (student) {
      setProfileName(student.name || '');
      setProfileBio(localStorage.getItem(`bio_${student.studentId}`) || '');
      logActivity(token, 'Viewed dashboard', { page: 'overview' }).catch(() => {});
    }
  }, [student, loading, navigate, token]);

  useEffect(() => {
    if (!token) return;
    studentGetResult(token)
      .then((r) => setResultAvailable(!!r && hasAnyMarks(r)))
      .catch(() => setResultAvailable(false));
  }, [token]);

  const handleSaveProfile = () => {
    if (!student) return;
    localStorage.setItem(`bio_${student.studentId}`, profileBio);
    localStorage.setItem(`name_${student.studentId}`, profileName);
    logActivity(token, 'Updated profile', { name: profileName }).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleViewGrades = () => {
    logActivity(token, 'Viewed grades', {}).catch(() => {});
    setActiveTab('grades');
  };

  const handleViewCourses = () => {
    logActivity(token, 'Viewed courses', {}).catch(() => {});
    setActiveTab('courses');
  };

  if (loading || !student) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" />
        <p>Loading...</p>
      </div>
    );
  }

  const displayName = localStorage.getItem(`name_${student.studentId}`) || student.name;

  return (
    <div className="student-dashboard">
      <header className="dashboard-header">
        <div className="dashboard-header-inner">
          <Link to="/" className="dashboard-logo">
            <img className="dash-logo-mark" src="/crest.svg" alt="" aria-hidden="true" />
            <span>University of Excellence</span>
          </Link>
          <div className="dashboard-user">
            <span className="user-name">{displayName}</span>
            <span className="user-id">ID: {student.studentId}</span>
            <button type="button" className="btn-logout" onClick={() => { studentLogout(token).catch(() => {}); logout(); navigate('/'); }}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <aside className="dashboard-sidebar">
          <nav className="sidebar-nav">
            <button
              type="button"
              className={activeTab === 'overview' ? 'active' : ''}
              onClick={() => setActiveTab('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={activeTab === 'profile' ? 'active' : ''}
              onClick={() => setActiveTab('profile')}
            >
              My Profile
            </button>
            <button
              type="button"
              className={activeTab === 'grades' ? 'active' : ''}
              onClick={handleViewGrades}
            >
              Grades
            </button>
            {resultAvailable && (
              <button
                type="button"
                onClick={() => navigate('/student-result')}
              >
                Result
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/student-fee')}
            >
              Fee Receipt
            </button>
            <button
              type="button"
              className={activeTab === 'courses' ? 'active' : ''}
              onClick={handleViewCourses}
            >
              Courses
            </button>
          </nav>
        </aside>

        <div className="dashboard-content">
          {activeTab === 'overview' && (
            <div className="content-block">
              <h1>Welcome, {displayName}</h1>
              <p className="welcome-text">This is your student dashboard. Use the menu to view your profile, grades, and courses. All your activity is recorded for your records.</p>
              <div className="dashboard-action-buttons">
                {resultAvailable && (
                  <button type="button" className="btn btn-primary" onClick={() => navigate('/student-result')}>
                    View Result
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/student-fee')}>
                  View Fee Receipt
                </button>
              </div>
              <div className="quick-cards">
                <button type="button" className="quick-card" onClick={() => setActiveTab('profile')}>
                  <span className="quick-card-icon">👤</span>
                  <span>My Profile</span>
                </button>
                <button type="button" className="quick-card" onClick={handleViewGrades}>
                  <span className="quick-card-icon">📊</span>
                  <span>Grades</span>
                </button>
                <button type="button" className="quick-card" onClick={handleViewCourses}>
                  <span className="quick-card-icon">📚</span>
                  <span>Courses</span>
                </button>
                {resultAvailable && (
                  <button type="button" className="quick-card" onClick={() => navigate('/student-result')}>
                    <span className="quick-card-icon">🧾</span>
                    <span>Result</span>
                  </button>
                )}
                <button type="button" className="quick-card" onClick={() => navigate('/student-fee')}>
                  <span className="quick-card-icon">💳</span>
                  <span>Fee Receipt</span>
                </button>
              </div>
              <div className="announcement-box">
                <h3>Announcements</h3>
                <ul>
                  <li>Semester exams begin March 15. Check your schedule in Courses.</li>
                  <li>Library extended hours: 7 AM – 11 PM on weekdays.</li>
                  <li>Placement drive registration opens next week.</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="content-block">
              <h1>My Profile</h1>
              <div className="profile-form">
                <label>
                  Display Name
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Bio / Notes
                  <textarea
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    placeholder="A short bio or notes for yourself"
                    rows={4}
                  />
                </label>
                <button type="button" className="btn btn-primary" onClick={handleSaveProfile}>
                  {saved ? 'Saved!' : 'Save Profile'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'grades' && (
            <div className="content-block">
              <h1>Grades</h1>
              <p className="muted">Your academic performance. This view is tracked for records.</p>
              <div className="grades-table-wrap">
                <table className="grades-table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Credits</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Mathematics 101</td><td>4</td><td>A</td></tr>
                    <tr><td>Computer Science 201</td><td>3</td><td>B+</td></tr>
                    <tr><td>English 101</td><td>3</td><td>A-</td></tr>
                    <tr><td>Physics 101</td><td>4</td><td>B</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="content-block">
              <h1>My Courses</h1>
              <p className="muted">Current semester courses. Activity here is recorded.</p>
              <div className="course-cards">
                <div className="course-card">
                  <h3>Mathematics 101</h3>
                  <p>Mon, Wed 9:00 AM – 10:30 AM</p>
                </div>
                <div className="course-card">
                  <h3>Computer Science 201</h3>
                  <p>Tue, Thu 11:00 AM – 12:30 PM</p>
                </div>
                <div className="course-card">
                  <h3>English 101</h3>
                  <p>Mon, Wed 2:00 PM – 3:30 PM</p>
                </div>
                <div className="course-card">
                  <h3>Physics 101</h3>
                  <p>Tue, Thu 8:00 AM – 9:30 AM</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
