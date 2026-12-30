import SkipLink from "../components/SkipLink";
import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useSelector } from "react-redux";
import Loader from "../components/Loader";
import Login from "./Login";

const Layout = () => {
  const { user, loading } = useSelector((state) => state.auth);

  if (loading) {
    return <Loader />;
  }
  return (
    <div>
      {user ? (
        <div className="min-h-screen bg-desk pb-10">
          <SkipLink />
          <Navbar />
          {/* Not positioned, so printing still places the resume at the page corner. */}
          <main id="main" className="app-sheet max-w-7xl min-h-[75vh] mx-auto bg-paper text-ink shadow-2xl">
            <Outlet />
          </main>
        </div>
      ) : (
        <Login />
      )}
    </div>
  );
};

export default Layout;
