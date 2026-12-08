"use client";

import React, { useEffect, useRef } from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  Alignment,
  Autoformat,
  BlockQuote,
  Bold,
  ClassicEditor,
  CodeBlock,
  Essentials,
  FileRepository,
  GeneralHtmlSupport,
  Heading,
  HorizontalLine,
  Image,
  ImageCaption,
  ImageInsert,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  ImageUpload,
  Indent,
  Italic,
  Link,
  List,
  Paragraph,
  PasteFromOffice,
  Plugin,
  RemoveFormat,
  SourceEditing,
  Strikethrough,
  Table,
  TableToolbar,
  Underline,
  Undo,
  type Editor,
  type FileLoader,
  type UploadAdapter,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";

class GamMediaUploadAdapter implements UploadAdapter {
  private loader: FileLoader;
  private controller = new AbortController();

  constructor(loader: FileLoader) {
    this.loader = loader;
  }

  async upload(): Promise<{ default: string }> {
    const file = await this.loader.file;
    if (!file) throw new Error("No file selected");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/media", {
      method: "POST",
      body: fd,
      signal: this.controller.signal,
    });
    const data = (await res.json()) as { file?: { url: string }; error?: string };
    if (!res.ok || !data.file?.url) {
      throw new Error(data.error || "Image upload failed");
    }
    return { default: data.file.url };
  }

  abort(): void {
    this.controller.abort();
  }
}

class GamUploadAdapterPlugin extends Plugin {
  static get requires() {
    return [FileRepository];
  }

  init(): void {
    const fileRepo = this.editor.plugins.get(FileRepository);
    fileRepo.createUploadAdapter = (loader) => new GamMediaUploadAdapter(loader);
  }
}

export interface CkEditorFieldProps {
  value: string;
  onChange: (html: string) => void;
  mountTarget?: HTMLElement | null;
  onReady?: (editor: ClassicEditor) => void;
}

export default function CkEditorField({
  value,
  onChange,
  mountTarget,
  onReady,
}: CkEditorFieldProps) {
  const editorRef = useRef<ClassicEditor | null>(null);

  useEffect(() => {
    if (editorRef.current && mountTarget) {
      editorRef.current.ui.view.body.attachToDom(mountTarget);
    }
  }, [mountTarget]);

  return (
    <div className="adm-ck-wrap">
      <CKEditor
        editor={ClassicEditor}
        data={value}
        config={{
          licenseKey: "GPL",
          plugins: [
            Essentials,
            Paragraph,
            Heading,
            Bold,
            Italic,
            Underline,
            Strikethrough,
            RemoveFormat,
            Link,
            List,
            Indent,
            BlockQuote,
            Alignment,
            HorizontalLine,
            CodeBlock,
            Table,
            TableToolbar,
            Image,
            ImageToolbar,
            ImageCaption,
            ImageStyle,
            ImageResize,
            ImageUpload,
            ImageInsert,
            Autoformat,
            PasteFromOffice,
            SourceEditing,
            GeneralHtmlSupport,
            Undo,
            GamUploadAdapterPlugin,
          ],
          toolbar: {
            items: [
              "undo",
              "redo",
              "|",
              "heading",
              "|",
              "bold",
              "italic",
              "underline",
              "strikethrough",
              "removeFormat",
              "|",
              "link",
              "insertImage",
              "blockQuote",
              "insertTable",
              "horizontalLine",
              "codeBlock",
              "|",
              "bulletedList",
              "numberedList",
              "outdent",
              "indent",
              "alignment",
              "|",
              "sourceEditing",
            ],
            shouldNotGroupWhenFull: true,
          },
          heading: {
            options: [
              { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
              { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" },
              { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" },
              { model: "heading4", view: "h4", title: "Heading 4", class: "ck-heading_heading4" },
            ],
          },
          image: {
            toolbar: [
              "imageTextAlternative",
              "toggleImageCaption",
              "|",
              "imageStyle:inline",
              "imageStyle:block",
              "imageStyle:side",
            ],
          },
          table: {
            contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
          },
          htmlSupport: {
            allow: [
              {
                name: /.*/,
                attributes: true,
                classes: true,
                styles: true,
              },
            ],
          },
          placeholder: "Write your moving guide or article here...",
        }}
        onReady={(editor: Editor) => {
          const classic = editor as ClassicEditor;
          editorRef.current = classic;
          if (mountTarget) {
            classic.ui.view.body.attachToDom(mountTarget);
          }
          onReady?.(classic);
        }}
        onChange={(_event, editor) => {
          onChange(editor.getData());
        }}
      />
    </div>
  );
}
