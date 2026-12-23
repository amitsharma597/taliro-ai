import { Menu } from "lucide-react";

function Navbar({ toggleSidebar }) {
  return (
    <header className="app-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu size={18} strokeWidth={1.9} />
        </button>

        <span className="logo">
          Taliro<span>.</span>
        </span>
      </div>

      <div className="model-badge" aria-label="AI Assistant Live">
        <div className="model-badge-inner">
          <span className="model-badge-dot" aria-hidden="true" />
          <span className="model-badge-title">AI Assistant</span>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
