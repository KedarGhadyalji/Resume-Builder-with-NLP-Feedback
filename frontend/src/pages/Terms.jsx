import React from "react";
import { Link } from "react-router-dom";
import TextPage from "../components/site/TextPage";

const SECTIONS = [
  ["The service", <p key="p">A free portfolio project for writing resumes and getting feedback on them. It may change, pause or stop, and can be slow to wake after a quiet spell. Keep your own copy of anything important.</p>],
  ["Your account", <p key="p">You must be 18 or older. Keep your password and security answers to yourself.</p>],
  ["Your content", <p key="p">Your resumes remain yours. You allow us to store and process them only to run the service, as the <Link to="/privacy">Privacy page</Link> describes.</p>],
  ["Fair use", <p key="p">Do not break the law, upload other people’s data without permission, or try to disrupt or probe the service without agreement.</p>],
  ["No promises", <p key="p">Feedback and PDF import come from simple rules. They can be wrong, and they do not promise an interview or a job. Check everything before you send it. The service is provided as it is, without warranty, as far as the law allows.</p>],
];

const Terms = () => <TextPage title="Terms" updated="28 December 2026" sections={SECTIONS} />;

export default Terms;
