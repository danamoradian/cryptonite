import { NavLink } from "react-router";

interface NavbarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

export default function Navbar({
  searchTerm,
  onSearchChange,
}: NavbarProps) {
  return (
    <header className="navbar">
      <NavLink className="logo" to="/">
        Cryptonite
      </NavLink>

      <nav className="nav-links">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/live-reports">Live Reports</NavLink>
        <NavLink to="/ai-recommendation">
          AI Recommendation
        </NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>

      <input
        className="search-input"
        type="search"
        value={searchTerm}
        placeholder="Search coins..."
        aria-label="Search coins"
        onChange={(event) => {
          onSearchChange(event.target.value);
        }}
      />
    </header>
  );
}