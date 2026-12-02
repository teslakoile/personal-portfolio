// /projects shares the home card until it gets its own. Its page metadata sets
// `openGraph` without `images`, which drops the root card, so re-export it here.
export { default, alt, size, contentType } from "../opengraph-image";
