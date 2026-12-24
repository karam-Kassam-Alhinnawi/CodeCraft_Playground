import {useEffect, useState} from 'react'
import {useTranslation} from 'react-i18next'

import {LanguageSwitcher} from './components/LanguageSwitcher'
import {
    Badge, Button, Card, Input, LoadingSpinner, Modal, ProgressBar, Tabs, Textarea, Tooltip,
} from './components/ui'

export function DesignSystemPreview() {
    const {t} = useTranslation()
    useEffect(() => {
        document.title = t('pageTitle')
    }, [t])

    const [modalOpen, setModalOpen] = useState(false);
    const [projectName, setProjectName] = useState("");
    const [showError, setShowError] = useState(false);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
    const [progress, setProgress] = useState(60)

    async function simulateSave() {
        setSaveState('saving')
        await new Promise((resolve) => setTimeout(resolve, 750))
        setSaveState('saved')
    }

    return(
        <main className="preview">
            <header className="preview__header">
                <div>
                    <p className="preview__brand" lang="en" dir="ltr">CodeCraft Playground</p>
                    <h1>{t('title')}</h1>
                    <p className="preview__intro">{t('intro')}</p>
                </div>
                <LanguageSwitcher className="preview__language"/>
            </header>

            <div className="preview__grid">
                <Card className="preview__actions">
                    <h2>{t('actions')}</h2>
                    <div className="preview__row">
                        <Button onClick={() => setModalOpen(true)}>{t('primary')}</Button>
                        <Button
                        variant="secondary"
                        onClick={simulateSave}
                        loading={saveState==='saving'}
                        >

                          {saveState==='saving' ? t('loading') : t('secondary')}

                        </Button>

                        <Button variant="outline" onClick={simulateSave} disabled={saveState==='saving'}>
                            {t('outline')}
                        </Button>

                        <Button variant="ghost" disabled>{t('disabled')}</Button>

                    </div>
                    <div className="preview__status" role="status">
                        {saveState==='saving' && <><LoadingSpinner size="sm"/>{t('loading')}</>}
                        {saveState==='saved' && t('saved')}
                    </div>
                </Card>

                <Card>
                    <h2>{t('status')}</h2>
                    <div className="preview__row">
                        <Badge>{t('draft')}</Badge>
                        <Badge variant="secondary">{t('active')}</Badge>
                        <Badge variant="success">{t('done')}</Badge>
                        <Badge variant="primary">{t('featured')}</Badge>
                    </div>
                </Card>

                <Card>
                    <h2>{t('progress')}</h2>
                    <ProgressBar value={progress} label={t('progressLabel')} showValue/>
                    <div className="preview__row preview__row--spaced">
                        <Button 
                        size="sm" variant="secondary" disabled={progress === 100} onClick={() => setProgress((value) => Math.min(100, value+20))}>
                            {t('more')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setProgress(0)}>
                            {t('reset')}
                        </Button>
                    </div>
                </Card>

                <Card className="preview__navigation">
                    <div className="preview__section-header">
                        <h2>{t('navigation')}</h2>
                        <Tooltip content={t('tip')}>
                          <Button variant="ghost" size="sm" className="preview__help">{t('help')}</Button>
                        </Tooltip>
                    </div>
                    <Tabs 
                    label={t('navigation')}
                    items={[
                        {id: 'overview', label: t('overview'), content: t('overviewBody')},
                        {id: 'review', label: t('locked'), content: null, disabled: true},
                        {id: 'notes', label: t('notes'), content: t('notesBody')}
                    ]}/>

                </Card>

                <Card className="preview__fields">
                    <h2>{t('fields')}</h2>
                    <form 
                    className="preview__form"
                    onSubmit={(event) => {
                        event.preventDefault()
                        if(!projectName.trim()) {
                            setShowError(true);
                            event.currentTarget.querySelector('input')?.focus()
                            return
                        }
                        setModalOpen(true)
                    }}
                    >

                   <Input
                   name="projectName"
                   label={t('name')}
                   placeholder={t('namePlaceholder')}
                   error={showError ? t('nameError') : undefined}
                   value={projectName}
                   onChange={(event) => {
                    setProjectName(event.target.value)
                    setShowError(false)
                   }} />

                   <Textarea name="description" label={t('description')} description={t('descriptionHelp')}/>

                   <Button type="submit">{t('submit')}</Button>

                    </form>
                </Card>
            </div>


            <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={t('modalTitle')}
            description={t('modalDescription')}
            closeLabel={t('close')}

            footer={
                <>
                <Button variant='outline' onClick={() => setModalOpen(false)}>{t('cancel')}</Button>
                <Button onClick={() => {
                    setModalOpen(false);
                    void simulateSave()
                }}>
                    {t('submit')}
                </Button>
                </>
            } >
                <p>
                    {t('modalBody')}
                </p>
            </Modal>

        </main>
    )
}