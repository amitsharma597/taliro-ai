import { Menu } from "lucide-react";

function Navbar({ toggleSidebar }) {
  return (
    <header className="app-navbar">
      <div className="navbar-left">
        <button
          className="icon-button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={19} />
        </button>

        <h2 className="logo">
          Taliro<span>.</span>
        </h2>
      </div>

      <span className="model-badge">AI Assistant</span>
    </header>
  );
}

export default Navbar;
