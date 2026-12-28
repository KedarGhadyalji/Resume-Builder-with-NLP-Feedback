// react-pdftotext points pdf.js at a public CDN. Serve the worker from this site instead.
// Import this after react-pdftotext so that it wins.
import { pdfjs } from "react-pdf";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
