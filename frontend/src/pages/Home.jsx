import React from "react";
import { Link } from "react-router-dom";
import SiteLayout, { focusRing } from "../components/site/SiteLayout";
import SampleSheet from "../components/landing/SampleSheet";

const Home = () => (
  <SiteLayout>
    <div className="mat grid lg:grid-cols-2 gap-12 lg:gap-16 p-6 sm:p-16 items-start">
      <div>
        <h1 className="font-display text-5xl sm:text-7xl leading-[1.05]">Cut what’s vague. Keep what you did.</h1>
        <p className="text-xl mt-6 max-w-prose">
          Write your resume and check it line by line. Each note says what is wrong and why. Our own rules do the
          checking, with no outside AI.
        </p>
        <Link
          to="/app?state=register"
          className={`inline-block mt-8 bg-sun text-ink font-bold border-2 border-ink px-7 py-4 ${focusRing}`}
        >
          Start your resume
        </Link>
        <div className="pin bg-lime p-8 mt-16 -rotate-1">
          <h2 className="font-display text-2xl mb-2">Old PDF?</h2>
          <p>Upload it and our own rules sort it into fields for you to check. Six templates, saved as PDF.</p>
        </div>
      </div>
      <SampleSheet />
    </div>
  </SiteLayout>
);

export default Home;
