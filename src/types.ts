export const kinds = [
    'profile',
    'project',
    'skill',
    'experience',
    'research',
    'education',
    'certification',
    'achievement'
] as const;
export type Kind = typeof kinds[number];

export interface Entry {
    id: string;
    kind: Kind;
    title: string;
    subtitle: string;
    description: string;
    tags: string[];
    link: string;
    secondary_link: string;
    image_path: string;
    file_path: string;
    featured: boolean;
    published: boolean;
    position: number;
    contact_email?: string;
}

export const names: Record<Kind, string> = {
    profile: 'Profile',
    project: 'Projects',
    skill: 'Skills',
    experience: 'Experience',
    research: 'Research',
    education: 'Education',
    certification: 'Certifications',
    achievement: 'Achievements'
};
export const blank = (kind: Kind): Entry => ({
    id: crypto.randomUUID(),
    kind,
    title: '',
    subtitle: '',
    description: '',
    tags: [],
    link: '',
    secondary_link: '',
    image_path: '',
    file_path: '',
    featured: false,
    published: false,
    position: 10,
    contact_email: ''
});
