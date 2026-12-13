import { Code2, Coffee } from 'lucide-react';
import {
    siPython,
    siCplusplus,
    siTensorflow,
    siScikitlearn,
    siOpencv,
    siReact,
    siSpringboot,
    siStreamlit,
    siGit,
    siPytorch,
    siDocker,
    siFastapi,
    siJavascript,
    siTypescript,
    siPostgresql,
    siSupabase
} from 'simple-icons';

const logos: Record<string, {
    path: string;
    hex: string
}> = {
    'python': siPython,
    'c++': siCplusplus,
    'tensorflow': siTensorflow,
    'scikit-learn': siScikitlearn,
    'opencv': siOpencv,
    'react': siReact,
    'spring boot': siSpringboot,
    'streamlit': siStreamlit,
    'git': siGit,
    'pytorch': siPytorch,
    'docker': siDocker,
    'fastapi': siFastapi,
    'javascript': siJavascript,
    'typescript': siTypescript,
    'postgresql': siPostgresql,
    'supabase': siSupabase
};

export default function TechIcon({ name }: { name: string }) {
    const logo = logos[name.toLowerCase().trim()];
    return logo ? <span className="tech-icon" aria-hidden="true">
        <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
        >
            <path d={logo.path} fill={'#' + logo.hex} />
        </svg>
    </span> : <span className="tech-icon" aria-hidden="true">{name.toLowerCase() === 'java' ? <Coffee size={23} /> : <Code2 size={23} />}</span>
}
