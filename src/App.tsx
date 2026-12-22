import { useState } from 'react'

import {
  Badge, Button, Card, Input, LoadingSpinner, Modal, ProgressBar, Tabs, Textarea, Tooltip,
} from './components/ui'

const copy = {
  ar: {
    title: 'نظام التصميم',
    intro: 'مكوّنات واجهة CodeCraft Playground',
    actions: 'الأزرار وحالاتها',
    primary: 'افتح النافذة',
    secondary: 'احفظ كمسودة',
    outline: 'جرّب حفظ المشروع',
    disabled: 'غير متاح',
    loading: 'عم نحفظ…',
    saved: 'انحفظ المشروع',
    status: 'حالة المشروع',
    draft: 'مسودة',
    active: 'قيد العمل',
    done: 'مكتمل',
    featured: 'مميّز',
    progress: 'التقدّم',
    progressLabel: 'إنجاز التمرين',
    more: 'كمّل خطوة',
    reset: 'ابدأ من جديد',
    navigation: 'التنقّل',
    overview: 'نظرة عامة',
    notes: 'ملاحظات',
    locked: 'المراجعة',
    overviewBody: 'هون بتلاقي ملخّص عن مشروعك.',
    notesBody: 'سجّل ملاحظاتك قبل ما تكمّل.',
    fields: 'بيانات المشروع',
    name: 'اسم المشروع',
    namePlaceholder: 'مثلاً: حاسبة المعدّل',
    description: 'وصف المشروع',
    descriptionHelp: 'اكتب بجملة شو رح يعمل مشروعك.',
    nameError: 'اكتب اسم للمشروع.',
    submit: 'احفظ المشروع',
    modalTitle: 'احفظ مشروعك',
    modalDescription: 'تأكّد من بيانات المشروع قبل ما تحفظ.',
    modalBody: 'بتقدر تعدّل الاسم والوصف بأي وقت.',
    close: 'إغلاق',
    cancel: 'إلغاء',
    help: 'مساعدة',
    tip: 'جرّب التنقّل بين التبويبات بأسهم الكيبورد.',
  },
  en: {
    title: 'Design system',
    intro: 'CodeCraft Playground interface components',
    actions: 'Buttons and states',
    primary: 'Open dialog',
    secondary: 'Save draft',
    outline: 'Try saving',
    disabled: 'Unavailable',
    loading: 'Saving…',
    saved: 'Project saved',
    status: 'Project status',
    draft: 'Draft',
    active: 'In progress',
    done: 'Complete',
    featured: 'Featured',
    progress: 'Progress',
    progressLabel: 'Exercise completion',
    more: 'Complete a step',
    reset: 'Reset progress',
    navigation: 'Navigation',
    overview: 'Overview',
    notes: 'Notes',
    locked: 'Review',
    overviewBody: 'See a summary of your project here.',
    notesBody: 'Add your notes before you continue.',
    fields: 'Project details',
    name: 'Project name',
    namePlaceholder: 'Example: Grade calculator',
    description: 'Project description',
    descriptionHelp: 'Describe what your project does in one sentence.',
    nameError: 'Enter a project name.',
    submit: 'Save project',
    modalTitle: 'Save your project',
    modalDescription: 'Check the project details before saving.',
    modalBody: 'You can edit the name and description at any time.',
    close: 'Close',
    cancel: 'Cancel',
    help: 'Help',
    tip: 'Use the arrow keys to move between tabs.',
  },
} as const

export function App() {
  const [language, setLanguage] = useState<'ar' | 'en'>('ar')
  const [modalOpen, setModalOpen] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [showError, setShowError] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [progress, setProgress] = useState(60)
  const t = copy[language]

  function changeLanguage() {
    const next = language === 'ar' ? 'en' : 'ar'
    document.documentElement.lang = next
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr'
    setLanguage(next)
  }

  async function simulateSave() {
    setSaveState('saving')
    await new Promise((resolve) => setTimeout(resolve, 750))
    setSaveState('saved')
  }

  return (
    <main className="preview">
      <header className="preview__header">
        <div>
          <p className="preview__brand" lang="en" dir="ltr">CodeCraft Playground</p>
          <h1>{t.title}</h1>
          <p className="preview__intro">{t.intro}</p>
        </div>
        <Button
          className="preview__language"
          onClick={changeLanguage}
          variant="outline"
          lang={language === 'ar' ? 'en' : 'ar'}
        >
          {language === 'ar' ? 'English' : 'العربية'}
        </Button>
      </header>

      <div className="preview__grid">
        <Card className="preview__actions">
          <h2>{t.actions}</h2>
          <div className="preview__row">
            <Button onClick={() => setModalOpen(true)}>{t.primary}</Button>
            <Button
              variant="secondary"
              onClick={simulateSave}
              loading={saveState === 'saving'}
            >
              {saveState === 'saving' ? t.loading : t.secondary}
            </Button>
            <Button variant="outline" onClick={simulateSave} disabled={saveState === 'saving'}>
              {t.outline}
            </Button>
            <Button variant="ghost" disabled>{t.disabled}</Button>
          </div>
          <div className="preview__status" role="status">
            {saveState === 'saving' && <><LoadingSpinner size="sm" />{t.loading}</>}
            {saveState === 'saved' && t.saved}
          </div>
        </Card>

        <Card>
          <h2>{t.status}</h2>
          <div className="preview__row">
            <Badge>{t.draft}</Badge>
            <Badge variant="secondary">{t.active}</Badge>
            <Badge variant="success">{t.done}</Badge>
            <Badge variant="primary">{t.featured}</Badge>
          </div>
        </Card>

        <Card>
          <h2>{t.progress}</h2>
          <ProgressBar value={progress} label={t.progressLabel} showValue />
          <div className="preview__row preview__row--spaced">
            <Button
              size="sm"
              variant="secondary"
              disabled={progress === 100}
              onClick={() => setProgress((value) => Math.min(100, value + 20))}
            >
              {t.more}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setProgress(0)}>
              {t.reset}
            </Button>
          </div>
        </Card>

        <Card className="preview__navigation">
          <div className="preview__section-header">
            <h2>{t.navigation}</h2>
            <Tooltip content={t.tip}>
              <Button variant="ghost" size="sm" className="preview__help">{t.help}</Button>
            </Tooltip>
          </div>
          <Tabs
            label={t.navigation}
            items={[
              { id: 'overview', label: t.overview, content: t.overviewBody },
              { id: 'review', label: t.locked, content: null, disabled: true },
              { id: 'notes', label: t.notes, content: t.notesBody },
            ]}
          />
        </Card>

        <Card className="preview__fields">
          <h2>{t.fields}</h2>
          <form
            className="preview__form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!projectName.trim()) {
                setShowError(true)
                event.currentTarget.querySelector('input')?.focus()
                return
              }
              setModalOpen(true)
            }}
          >
            <Input
              name="projectName"
              label={t.name}
              placeholder={t.namePlaceholder}
              error={showError ? t.nameError : undefined}
              value={projectName}
              onChange={(event) => {
                setProjectName(event.target.value)
                setShowError(false)
              }}
            />
            <Textarea name="description" label={t.description} description={t.descriptionHelp} />
            <Button type="submit">{t.submit}</Button>
          </form>
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modalTitle}
        description={t.modalDescription}
        closeLabel={t.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>{t.cancel}</Button>
            <Button onClick={() => {
              setModalOpen(false)
              void simulateSave()
            }}>
              {t.submit}
            </Button>
          </>
        }
      >
        <p>{t.modalBody}</p>
      </Modal>
    </main>
  )
}
