import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Mathematics from '@tiptap/extension-mathematics'
import { useEffect, useState } from 'react'
import { Bold, Heading2, List, ListChecks, SquareSigma, Link2 } from 'lucide-react'
import { Icon } from './ui'
function doc(s: string) {
  if (s.startsWith('{"type":"doc"')) {
    try {
      const d = JSON.parse(s)
      if (Array.isArray(d.content)) return d
    } catch {}
  }
  return {
    type: 'doc',
    content: s
      .split('\n')
      .map((text) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] })),
  }
}
export function plain(s: string): string {
  const walk = (n: any): string =>
    n.text ??
    n.attrs?.latex ??
    (Array.isArray(n.content) ? n.content.map(walk).join(n.type === 'paragraph' ? '' : '\n') : '')
  try {
    return walk(doc(s))
  } catch {
    return s
  }
}
export function Notes({
  value,
  set,
  label = 'Notes',
}: {
  value: string
  set: (s: string) => void
  label?: string
}) {
  const [mode, show] = useState(''),
    [input, fill] = useState('')
  const ed = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Mathematics.configure({ katexOptions: { throwOnError: false, trust: false } }),
    ],
    content: doc(value),
    editorProps: {
      attributes: { role: 'textbox', 'aria-label': label, 'aria-multiline': 'true' },
      handleKeyDown: (view, event) => {
        if (event.key !== 'Enter') return false
        const line = view.state.selection.$from.parent.textContent.trim()
        if (!['/heading', '/list', '/checklist', '/equation'].includes(line)) return false
        const from = view.state.selection.$from
        view.dispatch(view.state.tr.delete(from.start(), from.end()))
        setTimeout(() => {
          if (line === '/equation') show('Equation')
          else if (line === '/list') ed?.commands.toggleBulletList()
          else if (line === '/heading') ed?.commands.toggleHeading({ level: 2 })
          else ed?.commands.toggleTaskList()
        }, 0)
        return true
      },
    },
    onUpdate: ({ editor }) => set(editor.isEmpty ? '' : JSON.stringify(editor.getJSON())),
  })
  useEffect(() => {
    if (ed && !ed.isFocused && JSON.stringify(ed.getJSON()) !== value)
      ed.commands.setContent(doc(value), { emitUpdate: false })
  }, [value, ed])
  if (!ed) return null
  return (
    <div className="notepad">
      <div className="row tight wrap">
        <strong className="grow">{label}</strong>
        <Icon label="Heading" onClick={() => ed.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </Icon>
        <Icon label="Bold" onClick={() => ed.chain().focus().toggleBold().run()}>
          <Bold />
        </Icon>
        <Icon label="List" onClick={() => ed.chain().focus().toggleBulletList().run()}>
          <List />
        </Icon>
        <Icon label="Checklist" onClick={() => ed.chain().focus().toggleTaskList().run()}>
          <ListChecks />
        </Icon>
        <Icon
          label="Insert equation"
          onClick={() => {
            show('Equation')
            fill('')
          }}
        >
          <SquareSigma />
        </Icon>
        <Icon
          label="Add link"
          onClick={() => {
            show('Link')
            fill(ed.getAttributes('link').href || '')
          }}
        >
          <Link2 />
        </Icon>
      </div>
      {mode && (
        <div className="row">
          <input
            autoFocus
            aria-label={mode}
            placeholder={mode === 'Link' ? 'https://…' : 'LaTeX'}
            value={input}
            onChange={(e) => fill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.nextElementSibling?.dispatchEvent(
                  new MouseEvent('click', { bubbles: true }),
                )
              }
            }}
          />
          <button
            type="button"
            disabled={!input.trim() || (mode === 'Link' && !/^https?:\/\//i.test(input))}
            onClick={() => {
              if (mode === 'Equation') ed.chain().focus().insertInlineMath({ latex: input }).run()
              else if (ed.state.selection.empty)
                ed.chain()
                  .focus()
                  .insertContent({
                    type: 'text',
                    text: input,
                    marks: [{ type: 'link', attrs: { href: input } }],
                  })
                  .run()
              else ed.chain().focus().setLink({ href: input }).run()
              show('')
            }}
          >
            Insert
          </button>
          <button type="button" onClick={() => show('')}>
            Cancel
          </button>
        </div>
      )}
      <EditorContent editor={ed} />
      <div className="row wrap">
        {[
          ...new Set(
            Array.from(ed.getHTML().matchAll(/href="(https?:\/\/[^"]+)"/gi), (m) =>
              m[1].replaceAll('&amp;', '&'),
            ),
          ),
        ].map((url) => (
          <a target="_blank" key={url} rel="noopener noreferrer" href={url}>
            {url}
          </a>
        ))}
      </div>
    </div>
  )
}

export function appendText(value: string, text: string) {
  return JSON.stringify({ type: 'doc', content: [...doc(value).content, ...doc(text).content] })
}
