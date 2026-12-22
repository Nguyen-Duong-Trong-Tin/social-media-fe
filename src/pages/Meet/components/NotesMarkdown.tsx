import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Shows AI notes. Links and pictures lose everything but their text: the notes
 * are made from what anyone in the meeting said.
 */
function NotesMarkdown({ content }: { content: string }) {
  return (
    <div className="break-words [&_h1]:text-lg [&_h1]:font-medium [&_h2]:mt-4 [&_h2]:mb-1 [&_h2]:text-base [&_h2]:font-medium [&_h3]:font-medium [&_li]:my-1 [&_li:has(>input)]:list-none [&_li:has(>input)]:-ml-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-6">
      <Markdown
        remarkPlugins={[remarkGfm]}
        disallowedElements={["a", "img"]}
        unwrapDisallowed
      >
        {content}
      </Markdown>
    </div>
  );
}

export default NotesMarkdown;
