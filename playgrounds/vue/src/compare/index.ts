import { SCENARIOS } from './scenarios';

const select = document.querySelector<HTMLSelectElement>('#scenario');
const frames = { v3: document.querySelector<HTMLIFrameElement>('#v3'), v4: document.querySelector<HTMLIFrameElement>('#v4') };

if (select) {
    for (const name of Object.keys(SCENARIOS)) select.append(new Option(name, name));
    const show = (): void => {
        const scenario = encodeURIComponent(select.value);
        if (frames.v3) frames.v3.src = `/compare/v3.html?s=${scenario}`;
        if (frames.v4) frames.v4.src = `/compare/v4.html?s=${scenario}`;
    };
    select.addEventListener('change', show);
    show();
}
