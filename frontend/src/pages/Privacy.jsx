import React from "react";
import { Link } from "react-router-dom";
import TextPage from "../components/site/TextPage";

const SECTIONS = [
  ["What this is", <p key="p">A portfolio project. This page says in plain words what happens to your data. It was written with India’s Digital Personal Data Protection Act in mind, but it is not legal advice and claims no certification or compliance.</p>],
  ["What is stored", <><p>Your name, email, a hash of your password, your two security questions with hashed answers, and your signed-in sessions.</p><p>Your resumes, including any phone number, location, work history, education and photo you add.</p></>],
  ["Where it goes", <><p>The database holds your account and resumes. Photos are uploaded to ImageKit, an image host.</p><p>The Feedback check sends resume text and any job posting to our own analyzer service, which does not save it.</p><p><b>AI features:</b> when you use an AI button or import a PDF, that text is sent to a third-party AI provider, under its own terms. We ask before the first time, and you can withdraw that on the Account page. The Feedback check works without them.</p><p>The hosting companies that run the site may log technical details such as your IP address.</p></>],
  ["In your browser", <p key="p">Sign-in tokens are kept in your browser’s storage until you log out. We add no advertising or analytics trackers.</p>],
  ["Public resumes", <p key="p">If you make a resume public, anyone with its link can read all of it, including your contact details. You can make it private again at any time.</p>],
  ["Keeping and deleting", <><p>Data is kept until you delete it or ask us to. Deleting a resume or your account also removes its uploaded photos. Photos uploaded before 29 December 2026 may stay at the image host until removed on request.</p><p>On the Account page you can download your data or delete your account.</p></>],
  ["Your choices", <p key="p">You can ask to see, correct or erase your data, or raise a complaint. See <Link to="/contact">Contact</Link>.</p>],
];

const Privacy = () => <TextPage title="Privacy" updated="29 December 2026" sections={SECTIONS} />;

export default Privacy;
