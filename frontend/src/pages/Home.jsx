import React from "react";
import { Link } from "react-router-dom";
import SiteLayout, { focusRing } from "../components/site/SiteLayout";
import SampleSheet from "../components/landing/SampleSheet";
import CheckList from "../components/landing/CheckList";

const Home = () => (
  <SiteLayout>
    <section className="grid lg:grid-cols-[5fr_7fr] gap-10 lg:gap-16 pt-8 pb-20 items-start">
      <div>
        <h1 className="font-display text-4xl sm:text-6xl font-semibold leading-tight">
          A resume builder with an editor’s eye for every line.
        </h1>
        <p className="text-lg mt-6 mb-8 max-w-prose opacity-85">
          Write your resume, then run the check. It flags weak verbs, passive voice, missing results and job-posting
          keywords, and tells you why. Our own rules do the checking, with no outside AI.
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <Link to="/app?state=register" className={`bg-pen-light text-desk font-semibold px-6 py-3.5 rounded-sm ${focusRing}`}>
            Start a resume
          </Link>
          <a href="#sample" className={`underline ${focusRing}`}>See a marked-up bullet</a>
        </div>
        <p className="font-mono text-xs text-sage mt-10">
          Sample bullets. The notes beside them come from the app’s rule-based checker.
        </p>
      </div>
      <SampleSheet />
    </section>
    <CheckList />
  </SiteLayout>
);

export default Home;
