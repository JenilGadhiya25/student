import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="home-page">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img className="sidebar-logo" src="/crest.svg" alt="University logo" />
          <span>University of Excellence</span>
        </div>

        <nav className="sidebar-nav">
          <a href="#about" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">🏠</span>
            <span>About</span>
          </a>
          <a href="#campus" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">🎓</span>
            <span>Campus</span>
          </a>
          <a href="#gallery" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">🖼️</span>
            <span>Gallery</span>
          </a>
          <Link to="/student-login" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">👤</span>
            <span>Student Portal</span>
          </Link>
          <Link to="/hall-ticket-login" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">🧾</span>
            <span>Hall Ticket</span>
          </Link>
          <Link to="/id-card-login" className="sidebar-link" onClick={closeSidebar}>
            <span className="sidebar-icon">🪪</span>
            <span>ID Card</span>
          </Link>
          <Link to="/admin-login" className="sidebar-link active" onClick={closeSidebar}>
            <span className="sidebar-icon">⚙️</span>
            <span>Admin</span>
          </Link>
        </nav>
      </aside>

      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className={`header-toggle ${sidebarOpen ? 'open' : ''}`}
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
          >
            <span aria-hidden="true" />
          </button>

          <h1 className="logo">
            <img className="logo-mark" src="/crest.svg" alt="" aria-hidden="true" />
            <span>University of Excellence</span>
          </h1>

          <nav className="main-nav">
            <a href="#about">About</a>
            <a href="#campus">Campus</a>
            <a href="#gallery">Gallery</a>
            <Link to="/student-login" onClick={closeSidebar}>Student Portal</Link>
            <Link to="/hall-ticket-login" onClick={closeSidebar}>Hall Ticket</Link>
            <Link to="/id-card-login" onClick={closeSidebar}>ID Card</Link>
            <Link to="/admin-login" className="nav-admin" onClick={closeSidebar}>Admin</Link>
          </nav>
        </div>

        <div className={`nav-backdrop ${sidebarOpen ? 'active' : ''}`} onClick={closeSidebar} />
      </header>

      <section className="hero">
        <div className="hero-video-wrap">
          <video className="hero-video" autoPlay muted loop playsInline poster="https://images.unsplash.com/photo-1562774053-701939374585?w=1920&q=80">
            <source src="https://cdn.coverr.co/videos/coverr-aerial-view-of-a-university-campus-4173648/4173648_preview.mp4" type="video/mp4" />
          </video>
          <div className="hero-overlay" />
        </div>
        <div className="hero-content">
          <h2>Shape Your Future With Us</h2>
          <p>Excellence in education, innovation, and community since 1985.</p>
          <div className="hero-cta">
            <Link to="/student-login" className="btn btn-primary">Student Login</Link>
            <Link to="/student-register" className="btn btn-secondary">New Student? Register</Link>
            <Link to="/hall-ticket-login" className="btn btn-secondary">Get Hall Ticket</Link>
            <Link to="/id-card-login" className="btn btn-secondary">Get ID Card</Link>
          </div>
        </div>
      </section>

      <section id="about" className="section about-section">
        <div className="container">
          <h2 className="section-title">About Our College</h2>
          <p className="about-lead">
            We are committed to providing a world-class education that combines academic rigor with real-world experience. Our campus is home to over 15,000 students and 800 faculty members.
          </p>
          <div className="about-stats">
            <div className="stat">
              <span className="stat-num">15K+</span>
              <span className="stat-label">Students</span>
            </div>
            <div className="stat">
              <span className="stat-num">800+</span>
              <span className="stat-label">Faculty</span>
            </div>
            <div className="stat">
              <span className="stat-num">120+</span>
              <span className="stat-label">Programs</span>
            </div>
            <div className="stat">
              <span className="stat-num">98%</span>
              <span className="stat-label">Placement Rate</span>
            </div>
          </div>
        </div>
      </section>

      <section id="campus" className="section campus-section">
        <div className="container">
          <h2 className="section-title">Our Campus</h2>
          <p className="section-subtitle">A vibrant environment for learning and growth.</p>
          <div className="campus-grid">
            <div className="campus-card">
              <img src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&q=80" alt="Library" />
              <div className="campus-card-content">
                <h3>Central Library</h3>
                <p>Over 2 million volumes and 24/7 study spaces.</p>
              </div>
            </div>
            <div className="campus-card">
              <img src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&q=80" alt="Students" />
              <div className="campus-card-content">
                <h3>Student Life</h3>
                <p>Clubs, sports, and events for every interest.</p>
              </div>
            </div>
            <div className="campus-card">
              <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" alt="Labs" />
              <div className="campus-card-content">
                <h3>Labs & Research</h3>
                <p>State-of-the-art facilities for innovation.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="section gallery-section">
        <div className="container">
          <h2 className="section-title">Campus Gallery</h2>
          <div className="gallery-grid">
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1562774053-701939374585?w=600&q=80" alt="Campus 1" /></div>
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1519452575412-0e213f6a1f2e?w=600&q=80" alt="Campus 2" /></div>
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=600&q=80" alt="Campus 3" /></div>
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1523240795612-9a05468c4e67?w=600&q=80" alt="Campus 4" /></div>
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=600&q=80" alt="Campus 5" /></div>
            <div className="gallery-item"><img src="https://images.unsplash.com/photo-1549861833-3f8d0c2d4c5a?w=600&q=80" alt="Campus 6" /></div>
          </div>
        </div>
      </section>

      <section className="section cta-section">
        <div className="container">
          <h2 className="section-title">Ready to Get Started?</h2>
          <p>Log in to your student dashboard to access courses, grades, and more.</p>
          <Link to="/student-login" className="btn btn-primary btn-lg">Student Portal Login</Link>
          <div className="cta-secondary-row">
            <Link to="/hall-ticket-login" className="btn btn-secondary btn-lg">Hall Ticket</Link>
            <Link to="/id-card-login" className="btn btn-secondary btn-lg">ID Card</Link>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <h3>University of Excellence</h3>
              <p>123 Education Boulevard, Academic City</p>
            </div>
            <div>
              <h4>Quick Links</h4>
              <Link to="/student-login">Student Login</Link>
              <Link to="/hall-ticket-login">Hall Ticket</Link>
              <Link to="/id-card-login">ID Card</Link>
              <Link to="/admin-login">Admin</Link>
            </div>
            <div>
              <h4>Contact</h4>
              <p>info@university.edu</p>
              <p>+1 (555) 123-4567</p>
            </div>
          </div>
          <p className="footer-copy">&copy; {new Date().getFullYear()} University of Excellence. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
