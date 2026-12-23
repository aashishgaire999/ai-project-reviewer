// Names shared by the server's check and the instructions shown to owners.
export const OPT_OUT_FILE = "repocred-hide.txt";
export const SITE_OPT_OUT_PATH = `/.well-known/${OPT_OUT_FILE}`;
// Some sites answer every address with the same page, so a site's file must
// also start with this word.
export const SITE_OPT_OUT_TEXT = "repocred-hide";
