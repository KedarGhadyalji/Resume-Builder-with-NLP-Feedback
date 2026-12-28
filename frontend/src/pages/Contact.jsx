import React from "react";
import TextPage from "../components/site/TextPage";
import { CONTACT_EMAIL, REPO_URL } from "../config/site";

const SECTIONS = [
  ...(CONTACT_EMAIL
    ? [["Email", <p key="p">For privacy requests and anything personal: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>]]
    : []),
  ["Bugs and ideas", <p key="p"><a href={`${REPO_URL}/issues`}>Open an issue on GitHub</a>. Issues are public, so leave out personal details.</p>],
  ["Security problems", <p key="p">Please <a href={`${REPO_URL}/security/advisories/new`}>report them privately</a> instead of opening an issue.</p>],
];

const Contact = () => <TextPage title="Contact" sections={SECTIONS} />;

export default Contact;
