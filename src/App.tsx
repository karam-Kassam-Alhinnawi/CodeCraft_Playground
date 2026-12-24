import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom'
import {curriculumError, labs} from './data/catalog'
import {AppLayout} from './layout/AppLayout'
import {Dashboard, Achievements, Settings, NotFound} from './pages/Overview'
import {Learn, Course, Lesson} from './pages/Learning'
import {Labs, Lab} from './pages/Labs'
import {DesignSystemPreview} from './DesignSystemPreview'
import { useTranslation } from 'react-i18next'

export function App(){
  const {i18n} = useTranslation();
  if(curriculumError) {
    return (
      <main className="app-content" role="alert">
        <h1>{i18n.resolvedLanguage === 'en' ? 'Course data is invalid' : 'يوجد خطأ في بيانات الدورة'}</h1>
        {import.meta.env.DEV && <pre dir="ltr">{curriculumError.message}</pre>}
      </main>
    )
  }
  return(
    <BrowserRouter>
     <Routes>
       <Route path="/" element={<Navigate to="dashboard" replace/>}/>
       <Route element={<AppLayout/>}>
       <Route path="dashboard" element={<Dashboard/>} />
       <Route path="learn" element={<Learn/>}/>
       <Route path="learn/:courseId" element={<Course/>} />
       <Route path="lesson/:lessonId" element={<Lesson/>} />
       <Route path="labs" element={<Labs/>}/>
       {labs.map((lab) => (
        <Route key={lab.id} path={`labs/${lab.id}`} element={<Lab lab={lab}/>}/>
       ))}
       <Route path="achievements" element={<Achievements/>} />
       <Route path="settings" element={<Settings/>}/>
       <Route path="*" element={<NotFound/>} />

</Route>
{import.meta.env.DEV && <Route path="/design-system" element={<DesignSystemPreview/>}/>}
</Routes>

    </BrowserRouter>
  )
}