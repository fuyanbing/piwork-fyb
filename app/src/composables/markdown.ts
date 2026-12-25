import DOMPurify from "dompurify";
import { marked } from "marked";
export function markdown(text = "") {
  return DOMPurify.sanitize(marked.parse(text, { async: false }), {
    FORBID_TAGS: ["style", "iframe", "form", "input", "button"],
    FORBID_ATTR: ["style"],
  });
}
