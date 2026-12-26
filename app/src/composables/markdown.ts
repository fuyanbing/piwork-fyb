import DOMPurify from "dompurify";
import { marked, Renderer, type Tokens } from "marked";

class MessageRenderer extends Renderer {
  override table(token: Tokens.Table) {
    return (
      '<div class="table-card"><div class="table-actions"></div><div class="markdown-table">' +
      super.table(token) +
      "</div></div>"
    );
  }
}

export function markdown(text = "", tableActions = false) {
  return DOMPurify.sanitize(
    marked.parse(text, {
      async: false,
      renderer: tableActions ? new MessageRenderer() : undefined,
    }),
    {
      FORBID_TAGS: ["style", "iframe", "form", "input", "button"],
      FORBID_ATTR: ["style"],
    },
  );
}
