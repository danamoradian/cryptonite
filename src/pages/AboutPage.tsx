export default function AboutPage() {
  return (
    <main className="page about-page">
      <section className="about-card">
        <div className="about-content">
          <span className="about-label">
            About The Project
          </span>

          <h1>Cryptonite</h1>

          <p>
            Cryptonite is a cryptocurrency
            information platform built with
            React and TypeScript.
          </p>

          <p>
            The application displays information
            about popular cryptocurrencies,
            allows users to select coins, view
            additional market information,
            follow live price reports and receive
            AI-generated cryptocurrency
            assessments.
          </p>

          <div className="about-technologies">
            <span>React</span>
            <span>TypeScript</span>
            <span>Redux</span>
            <span>REST API</span>
            <span>Recharts</span>
            <span>AI</span>
          </div>
        </div>
      </section>

      <section className="developer-card">
        <div className="developer-image-wrapper">
          <img
            className="developer-image"
            src="/profile.png"
            alt="Project developer"
          />
        </div>

        <div className="developer-details">
          <span className="about-label">
            Developer
          </span>

          <h2>Dana Moradian</h2>

          <p>
            Full Stack Web Development Student
          </p>

          <p>
            This project was created as part of
            the Full Stack Web Developer course.
          </p>
        </div>
      </section>
    </main>
  );
}