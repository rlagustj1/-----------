import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $insertNodes,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  DROP_COMMAND,
} from "lexical";
import { useEffect } from "react";
import { $createImageNode, ImageNode } from "../nodes/ImageNode";
import { mergeRegister } from "@lexical/utils";

export const INSERT_IMAGE_COMMAND = createCommand("INSERT_IMAGE_COMMAND");

async function insertImageFromFile(editor, file) {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      console.error("Failed to upload image");
      alert("이미지 업로드에 실패했습니다.");
      return;
    }

    const data = await response.json();
    if (data.url) {
      editor.dispatchCommand(INSERT_IMAGE_COMMAND, {
        src: data.url,
        altText: file.name || "Pasted Image",
      });
    }
  } catch (error) {
    console.error("Error uploading image:", error);
    alert("이미지 업로드 중 오류가 발생했습니다.");
  }
}

export default function ImagePlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    if (!editor.hasNodes([ImageNode])) {
      throw new Error("ImagePlugin: ImageNode not registered on editor");
    }

    // 네이티브 DOM 이벤트로 클립보드 이미지 처리 (Ctrl+V 스크린샷 지원)
    const handlePaste = (event) => {
      const clipboardData = event.clipboardData;
      if (!clipboardData) return;

      const items = clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === "file" && items[i].type.startsWith("image/")) {
          const file = items[i].getAsFile();
          if (!file) continue;
          event.preventDefault();
          event.stopPropagation();
          insertImageFromFile(editor, file);
          return;
        }
      }
    };

    // 에디터 루트 DOM 엘리먼트에 직접 이벤트 리스너 등록
    const rootElement = editor.getRootElement();
    if (rootElement) {
      rootElement.addEventListener("paste", handlePaste, true); // capture phase
    }

    const unregisterCommands = mergeRegister(
      editor.registerCommand(
        INSERT_IMAGE_COMMAND,
        (payload) => {
          const imageNode = $createImageNode(payload);
          $insertNodes([imageNode]);
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),
      editor.registerCommand(
        DROP_COMMAND,
        (event) => {
          const dataTransfer = event.dataTransfer;
          if (dataTransfer && dataTransfer.files && dataTransfer.files.length > 0) {
            const file = dataTransfer.files[0];
            if (file.type.startsWith("image/")) {
              event.preventDefault();
              insertImageFromFile(editor, file);
              return true;
            }
          }
          return false;
        },
        COMMAND_PRIORITY_EDITOR
      )
    );

    return () => {
      if (rootElement) {
        rootElement.removeEventListener("paste", handlePaste, true);
      }
      unregisterCommands();
    };
  }, [editor]);

  return null;
}
