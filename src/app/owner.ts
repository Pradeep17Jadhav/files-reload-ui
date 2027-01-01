/**
 * The address of the site, such as `https://example.com`, without a slash at the end. Search engines need it: without it, the build leaves out the
 * sitemap, the official address of each page and the picture for shared links. `SITE_ADDRESS` in the environment of the build wins over it.
 */
export const SITE = "https://filesreload.pradeepjadhav.com";

/** Who runs the site, for everybody to read. `courts` and `law` are for the terms. */
export const OWNER = { name: "Pradeep Jadhav", address: "Mumbai, India", email: "contact@pradeepjadhav.com", law: "India", courts: "Mumbai, India" };
