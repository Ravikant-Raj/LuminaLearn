import type { Editor } from "@tiptap/react";
import { Bold, CheckSquare, Code2, Heading1, Heading2, Heading3, Highlighter, Image as ImageIcon, Italic, Link2, List, ListOrdered, Minus, PenTool, Quote, Redo2, Table2, Underline as UnderlineIcon, Undo2 } from "lucide-react";

function Action({ label, disabled, active, children, onClick }: { label: string; disabled?: boolean; active?: boolean; children: React.ReactNode; onClick: () => void }) {
  return <button type="button" className={`editor-tool${active ? " active" : ""}`} disabled={disabled} title={label} aria-label={label} onClick={onClick}>{children}</button>;
}

export function NoteEditorToolbar({ editor, onCreateDrawing }: { editor: Editor; onCreateDrawing: () => void }) {
  const ask = (label: string, initial = "") => window.prompt(label, initial);
  return <div className="note-editor-toolbar" role="toolbar" aria-label="Note formatting">
    <Action label="Heading 1" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 size={16}/></Action>
    <Action label="Heading 2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16}/></Action>
    <Action label="Heading 3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16}/></Action>
    <span className="editor-tool-separator"/>
    <Action label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15}/></Action>
    <Action label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15}/></Action>
    <Action label="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={15}/></Action>
    <Action label="Text color" onClick={() => { const color = ask("Text color (hex)", "#4f46e5"); if (color && /^#[0-9a-f]{6}$/i.test(color)) editor.chain().focus().setColor(color).run(); }}><span className="text-color-glyph">A</span></Action>
    <Action label="Highlight" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight({ color: "#fde68a" }).run()}><Highlighter size={15}/></Action>
    <span className="editor-tool-separator"/>
    <Action label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16}/></Action>
    <Action label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16}/></Action>
    <Action label="Checklist" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()}><CheckSquare size={15}/></Action>
    <Action label="Code block" active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}><Code2 size={15}/></Action>
    <Action label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={15}/></Action>
    <Action label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={15}/></Action>
    <Action label="Insert link" active={editor.isActive("link")} onClick={() => { const href = ask("Link URL", editor.getAttributes("link").href ?? "https://"); if (href) editor.chain().focus().setLink({ href }).run(); else editor.chain().focus().unsetLink().run(); }}><Link2 size={15}/></Action>
    <Action label="Insert image URL" onClick={() => { const src = ask("Image URL"); if (src) editor.chain().focus().setImage({ src, alt: "" }).run(); }}><ImageIcon size={15}/></Action>
    <span className="editor-tool-separator"/>
    <button type="button" className="editor-tool editor-tool-draw" title="Draw in this note" aria-label="Draw in this note" onClick={onCreateDrawing}><PenTool size={15}/><span>Draw</span></button>
    <Action label="Horizontal divider" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={15}/></Action>
    <span className="editor-tool-separator"/>
    <Action label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={15}/></Action>
    <Action label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={15}/></Action>
  </div>;
}
