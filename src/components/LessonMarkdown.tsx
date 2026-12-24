import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import '../styles/lesson.css'

export default function LessonMarkdown({markdown}:{markdown: string}){
    return(
       <article className="lesson-markdown">
        <Markdown 
        skipHtml
        remarkPlugins={[remarkGfm]}
        components={{
            h1: ({children}) => <h2>{children}</h2>,
            pre: ({children}) => <pre dir="ltr">{children}</pre>,
            table: ({children}) => (
                <div className="lesson-table" tabIndex={0}>
                  <table>{children}</table>
                </div>
            ),
        }}>
            {markdown}
        </Markdown>
       </article>
    )
}