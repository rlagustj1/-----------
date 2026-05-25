import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $insertNodes, COMMAND_PRIORITY_EDITOR, createCommand } from "lexical";
import { useEffect } from "react";
import { $createTOCNode } from "../nodes/TOCNode";

export const INSERT_TOC_BLOCK_COMMAND = createCommand("INSERT_TOC_BLOCK_COMMAND");

export default function TOCBlockPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      INSERT_TOC_BLOCK_COMMAND,
      () => {
        const tocNode = $createTOCNode();
        $insertNodes([tocNode]);
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  return null;
}
