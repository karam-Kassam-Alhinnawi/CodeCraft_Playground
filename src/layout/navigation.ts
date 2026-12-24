import {BookOpen, FlaskConical, LayoutDashboard, Settings, Trophy} from 'lucide-react'

export const navigation = [
    {id: 'dashboard', icon: LayoutDashboard},
    {id: 'learn', icon: BookOpen},
    {id: 'labs', icon: FlaskConical},
    {id: 'achievements', icon: Trophy},
    {id: 'settings', icon: Settings},
] as const

export function sectionFor(pathname: string) {
    const segment = pathname.split('/')[1].toLowerCase()
    if(segment === 'lesson') return 'learn'
    return navigation.find(({id}) => id === segment)?.id
}