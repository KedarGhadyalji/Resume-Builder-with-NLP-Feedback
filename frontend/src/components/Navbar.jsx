import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import Wordmark from "./Wordmark";
import api from "../configs/api";
import { logout } from "../app/features/authSlice";

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const logoutUser = async () => {
    // Tell the server first; sign out here even if it cannot be reached.
    await api.post("/api/users/logout").catch(() => {});
    navigate("/");
    dispatch(logout());
  };

  return (
    <header className="bg-desk text-paper">
      <nav className="flex items-center justify-between max-w-7xl mx-auto px-4 sm:px-6 py-4 gap-3">
        <Link to="/app">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link to="/app/account" aria-label="Account settings" className="underline-offset-4 hover:underline">
            <span className="max-sm:hidden">{user?.name}</span>
            <span className="sm:hidden">Account</span>
          </Link>
          <button type="button" onClick={logoutUser} className="border border-paper/40 rounded-sm px-4 py-2 hover:border-paper">
            Logout
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
