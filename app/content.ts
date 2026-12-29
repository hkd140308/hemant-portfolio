/* Every line traces to a repository, a certificate, the résumé or the HPAIR letter. */
export type Project = { id: string; name: string; line: string; stack: string; place: string; live?: string; repo?: string; shot?: { src: string; alt: string; note: string } };
export const projects: Project[] = [
  { id: 'baton', name: 'Baton', line: 'One shared plan for every AI tool a team uses. Each tool reads the same roadmap, knows its task and reports back. Started at NexHack 2.0.', stack: 'Connects to tools through MCP', place: 'The golden ball outside is the plan, handed from tool to tool.' },
  { id: 'llm', name: 'LLM Pipeline Explorer', line: 'Follow a sentence through a language model: tokens, IDs, vectors, a 3D map, then the next word.', stack: 'JavaScript, Three.js', place: 'Each bead over the bowl is a word in your sentence.', live: 'https://llm-pipeline-explorer-s8zq.vercel.app', repo: 'https://github.com/hkd140308/llm-pipeline-explorer' },
  { id: 'mini', name: 'Mini Google', line: 'A PageRank explorer that shows how links, rather than word counts, decide which page comes first.', stack: 'JavaScript, SVG, Node tests', place: 'Each tower is a page. The taller it stands, the higher it ranks.', live: 'https://hkd140308.github.io/mini-google/', repo: 'https://github.com/hkd140308/mini-google' },
  { id: 'hydra', name: 'Hydra', line: 'An AI chat website where three models answer at once and a judge merges the best answer.', stack: 'Next.js, TypeScript, React Three Fiber, Supabase', place: 'Three rings, three models. The core lights up when the judge decides.', live: 'https://hydra-chatbot.vercel.app', repo: 'https://github.com/hkd140308/hydra', shot: { src: '/img/hydra.jpg', alt: 'Hydra’s Council Mode, with three models answering side by side', note: 'Council Mode, captured from the live site.' } },
  { id: 'jaipur', name: 'The Jaipur Journals', line: 'A magazine and trip planner for Jaipur, with a Pink City map and live weather.', stack: 'JavaScript, Leaflet, Open-Meteo', place: 'Outside is Hawa Mahal, the palace of winds. It is on the map too.', live: 'https://jaipur-journals.vercel.app', repo: 'https://github.com/hkd140308/Jaipur-Journals', shot: { src: '/img/jaipur.jpg', alt: 'The Jaipur Journals home page', note: 'The home page, captured from the live site.' } },
];
export const milestones = [
  ['2026', 'Started B.Tech', 'Computer Science and AI at Newton School of Technology, Rishihood University.'],
  ['Jul to Aug 2026', 'Seven AI courses', 'Generative AI, ethics and AI at work, finished between 29 July and 3 August.'],
  ['2026', 'WorldQuant BRAIN', 'Bronze, Silver, then Gold in the WorldQuant Challenge. Approved as a Research Consultant.'],
  ['31 Oct 2026', 'Hacktoberfest Hack Day', 'Attended in person at Rishihood University, Sonipat.'],
  ['6 Nov 2026', 'The Jaipur Journals', 'Published a magazine and trip planner about Jaipur.'],
  ['17 Nov 2026', 'Mini Google', 'Built a PageRank engine, with tests, and a graph you can edit.'],
  ['19 Nov 2026', 'LLM Pipeline Explorer', 'Turned the inside of a language model into something you can walk through.'],
  ['21 Nov 2026', 'Third at Hack The Hunt 3.0', 'An eight-hour cybersecurity treasure hunt at Rishihood University.'],
  ['24 to 25 Nov 2026', 'NexHack 2.0', 'Started Baton at the national-level hackathon at Geeta University, Panipat.'],
  ['28 Nov 2026', 'Hydra', 'Released a chat website where three AI models debate the answer.'],
  ['5 to 7 Feb 2027', 'HPAIR Harvard Conference', 'Selected as a delegate. The theme is “Tuning In: The Search for Signal”.'],
];
export const skills = {
  using: ['Quantitative signal research', 'HTML, CSS and JavaScript', 'Command line and Git', 'AI-assisted development', 'Computer science fundamentals'],
  learning: ['Python', 'Artificial intelligence and machine learning'],
};
export const courses = ['Introduction to Generative AI', 'Career Essentials in Generative AI, by Microsoft and LinkedIn', 'Ethics in the Age of Generative AI', 'Everyday AI Concepts', 'Learning Microsoft 365 Copilot for Work', 'What Is Generative AI?', 'Your Top AI Questions Answered: AI Literacy for Everyone'];
export const links = { github: 'https://github.com/hkd140308', linkedin: 'https://www.linkedin.com/in/hemant-kumar-16a868350', email: 'hkd140308@gmail.com' };
/* id, label, index of its first stop in the world */
export const route: [string, string, number][] = [['top', 'Start', 0], ['about', 'About', 1], ['baton', 'Projects', 2], ['journey', 'Journey', 7], ['research', 'Research', 8], ['github', 'GitHub', 9], ['honours', 'Honours', 10], ['contact', 'Contact', 11]];

/* Places and coordinates from the data file of The Jaipur Journals */
export const places: { name: string; lat: number; lng: number; tip: string }[] = [
  { name: 'Hawa Mahal', lat: 26.9239, lng: 75.8267, tip: 'Cafes across the road give a head-on view.' },
  { name: 'Jantar Mantar', lat: 26.9247, lng: 75.8246, tip: 'Visit mid-morning, when shadows on the sundial are easy to read.' },
  { name: 'Albert Hall', lat: 26.9118, lng: 75.8195, tip: 'Visit after dark to see the building lit up from outside.' },
  { name: 'Rawat sweets', lat: 26.9187, lng: 75.7886, tip: 'Go before 10 a.m. for hot batches.' },
  { name: 'Nahargarh Fort', lat: 26.9372, lng: 75.8155, tip: 'Reach by late afternoon, before golden hour.' },
  { name: 'Jal Mahal', lat: 26.9535, lng: 75.846, tip: 'View it from the lakeside. You cannot enter the palace.' },
  { name: 'Amer Fort', lat: 26.9855, lng: 75.8513, tip: 'Arrive at opening time to beat the heat and the crowds.' },
];
